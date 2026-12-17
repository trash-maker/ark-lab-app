import { endpointLabel, HTTP_METHODS, type HttpMethod, type Json, type JsonObject } from '@ark-lab/architecture-model';
import type { ExecutionRequest, ExecutionResult, ServiceContext, TraceEntry } from './types';

/** Profondità massima delle chiamate REST annidate (A chiama B che chiama C…). */
export const MAX_CALL_DEPTH = 8;

const CONTEXT_HINT = '{ emit, db, http, log }';

function clone<T extends Json | undefined>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

function toJson(value: unknown, what: string): Json {
  if (value === undefined) return null;
  try {
    return JSON.parse(JSON.stringify(value)) as Json;
  } catch {
    throw new Error(`${what} non è serializzabile in JSON.`);
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Confronta un percorso con lo schema di un endpoint (`/ordini/:id`).
 * Restituisce i parametri se corrisponde, altrimenti `undefined`. La barra finale è ignorata.
 */
export function matchPath(pattern: string, path: string): Record<string, string> | undefined {
  const split = (p: string) => p.replace(/\/+$/, '').split('/').slice(1);
  const expected = split(pattern);
  const actual = split(path);
  if (expected.length !== actual.length) return undefined;
  const params: Record<string, string> = {};
  for (let i = 0; i < expected.length; i++) {
    const want = expected[i]!;
    const got = actual[i]!;
    if (want.startsWith(':')) {
      if (!got) return undefined;
      try {
        params[want.slice(1)] = decodeURIComponent(got);
      } catch {
        params[want.slice(1)] = got;
      }
    } else if (want !== got) {
      return undefined;
    }
  }
  return params;
}

type DbOp = { databaseId: string; database: string; op: 'set'; key: string; value: Json } | { databaseId: string; database: string; op: 'write'; value: JsonObject };

/** Esecuzione di una funzione: le sue scritture e i suoi messaggi valgono solo se termina senza errori. */
interface Frame {
  service: ServiceContext;
  label: string;
  /** Copie di lavoro dei database, create al primo accesso. */
  locals: Map<string, JsonObject>;
  ops: DbOp[];
  emits: { output: string; message: Json }[];
}

function applyOp(target: JsonObject, op: DbOp): JsonObject {
  if (op.op === 'write') return clone(op.value);
  target[op.key] = clone(op.value);
  return target;
}

/**
 * Esegue la consegna di un messaggio all'input di un microservizio, o di una richiesta di un trigger
 * a un suo endpoint, comprese le chiamate REST
 * che il suo codice fa ad altri microservizi (e quelle che fanno loro, fino a {@link MAX_CALL_DEPTH}).
 *
 * Il codice di input ed endpoint è un'espressione che vale una funzione, preceduta dal codice comune:
 * - input: `async (message, { emit, db, http, log }) => { … }`;
 * - endpoint: `async (request, { emit, db, http, log }) => ({ status, body })`, con
 *   `request = { method, path, params, query, body }`.
 *
 * `http.get|post|put|patch|delete(servizio, percorso, body?)` restituisce `{ status, body }` e non
 * lancia errori per le risposte 4xx/5xx, come `fetch`. Ogni funzione conferma scritture e messaggi
 * quando termina senza errori: se il chiamante fallisce dopo una chiamata riuscita, gli effetti del
 * servizio chiamato restano, come tra servizi reali.
 *
 * Non isola il codice: nel browser va chiamata dentro un Web Worker.
 */
export async function executeService(request: ExecutionRequest): Promise<ExecutionResult> {
  const committed: Record<string, JsonObject> = {};
  for (const [id, data] of Object.entries(request.databases)) committed[id] = clone(data);
  const changed = new Set<string>();
  const trace: TraceEntry[] = [];
  const active = new Set<Frame>();
  let callSeq = 0;

  const local = (frame: Frame, databaseId: string): JsonObject => {
    let data = frame.locals.get(databaseId);
    if (!data) {
      data = clone(committed[databaseId] ?? {});
      frame.locals.set(databaseId, data);
    }
    return data;
  };

  const commit = (frame: Frame) => {
    active.delete(frame);
    for (const op of frame.ops) {
      committed[op.databaseId] = applyOp(committed[op.databaseId] ?? {}, op);
      changed.add(op.databaseId);
      // Chi è in attesa della risposta vede subito le scritture confermate.
      for (const other of active) {
        const data = other.locals.get(op.databaseId);
        if (data) other.locals.set(op.databaseId, applyOp(data, op));
      }
      trace.push({
        type: 'database',
        serviceId: frame.service.id,
        databaseId: op.databaseId,
        database: op.database,
        op: op.op,
        ...(op.op === 'set' ? { key: op.key } : {}),
      });
    }
    for (const e of frame.emits) trace.push({ type: 'emit', serviceId: frame.service.id, output: e.output, message: e.message });
    trace.push({ type: 'done', serviceId: frame.service.id, label: frame.label });
  };

  const fail = (frame: Frame, error: unknown) => {
    active.delete(frame);
    trace.push({ type: 'done', serviceId: frame.service.id, label: frame.label, error: message(error) });
  };

  const context = (frame: Frame, depth: number) => {
    const { service } = frame;
    const db = Object.fromEntries(
      Object.entries(service.databases).map(([name, databaseId]) => [
        name,
        Object.freeze({
          get: (key: string) => clone(local(frame, databaseId)[String(key)]),
          set: (key: string, value: unknown) => {
            const json = toJson(value, `Il valore per «${String(key)}»`);
            const op: DbOp = { databaseId, database: name, op: 'set', key: String(key), value: json };
            frame.locals.set(databaseId, applyOp(local(frame, databaseId), op));
            frame.ops.push(op);
          },
          read: () => clone(local(frame, databaseId)),
          write: (value: unknown) => {
            const json = toJson(value, 'Il contenuto del database');
            if (!isRecord(json)) throw new Error(`write(): il contenuto di «${name}» deve essere un oggetto.`);
            const op: DbOp = { databaseId, database: name, op: 'write', value: json };
            frame.locals.set(databaseId, applyOp(local(frame, databaseId), op));
            frame.ops.push(op);
          },
        }),
      ]),
    );

    const emit = (output: string, msg: unknown) => {
      if (!service.outputs.includes(output)) {
        throw new Error(`emit(): l'output «${output}» non esiste. Output disponibili: ${service.outputs.join(', ') || 'nessuno'}.`);
      }
      frame.emits.push({ output, message: toJson(msg, 'Il messaggio') });
    };

    const log = (...args: unknown[]) => {
      trace.push({ type: 'log', serviceId: service.id, text: args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ') });
    };

    const call = async (method: HttpMethod, target: unknown, path: unknown, body?: unknown) => {
      const fn = `http.${method.toLowerCase()}()`;
      const reachable = Object.keys(service.calls);
      if (typeof target !== 'string') throw new Error(`${fn}: il primo argomento è il nome del microservizio da chiamare.`);
      const link = service.calls[target];
      const callee = link && request.services[link.id];
      if (!link || !callee) {
        throw new Error(
          `${fn}: «${service.name}» non è collegato a «${target}». Collega «chiamate REST» a un endpoint di «${target}». ` +
            `Servizi chiamabili: ${reachable.join(', ') || 'nessuno'}.`,
        );
      }
      if (typeof path !== 'string' || !path.startsWith('/')) throw new Error(`${fn}: il percorso deve iniziare con «/», es. '/ordini/42'.`);
      const routed = route(callee, method, path);
      const endpointId = routed.match?.endpoint.id;
      if (routed.match && !link.endpoints.includes(routed.match.endpoint.id)) {
        throw new Error(
          `${fn}: ${endpointLabel(routed.match.endpoint)} di ${callee.name} non è collegato a ${service.name}: ` +
            `collega «chiamate REST» a quell'endpoint.`,
        );
      }
      if (depth >= MAX_CALL_DEPTH) {
        throw new Error(`${fn}: troppe chiamate annidate (massimo ${MAX_CALL_DEPTH}). C'è un ciclo di chiamate?`);
      }
      const requestBody = toJson(body, 'Il corpo della richiesta');
      const callId = ++callSeq;
      trace.push({ type: 'request', callId, from: service.id, to: callee.id, endpointId, method, path, body: requestBody });
      const response = await handle(callee, method, routed, requestBody, depth + 1);
      trace.push({ type: 'response', callId, from: service.id, to: callee.id, endpointId, method, path, requestBody, ...response });
      return { status: response.status, body: clone(response.body) };
    };

    const http = Object.freeze(
      Object.fromEntries(
        HTTP_METHODS.map((m) => [m.toLowerCase(), (target: unknown, path: unknown, body?: unknown) => call(m, target, path, body)]),
      ),
    );

    return Object.freeze({ emit, db: Object.freeze(db), http, log });
  };

  /** Compila il codice comune e la funzione; lancia un errore leggibile se non è una funzione. */
  const compile = (service: ServiceContext, code: string, signature: string): ((arg: Json, ctx: object) => unknown) => {
    let fn: unknown;
    try {
      // eslint-disable-next-line @typescript-eslint/no-implied-eval
      fn = new Function(`"use strict";\n${service.sharedCode}\n;return (\n${code}\n);`)();
    } catch (error) {
      throw error instanceof SyntaxError ? new Error(`Errore di sintassi: ${error.message}`) : error;
    }
    if (typeof fn !== 'function') throw new Error(`Il codice deve essere una funzione: ${signature}`);
    return fn as (arg: Json, ctx: object) => unknown;
  };

  const newFrame = (service: ServiceContext, label: string): Frame => {
    const frame: Frame = { service, label, locals: new Map(), ops: [], emits: [] };
    active.add(frame);
    return frame;
  };

  /** Endpoint di un microservizio che corrisponde a una richiesta. */
  const route = (service: ServiceContext, method: HttpMethod, rawPath: string) => {
    const [path = '/', queryString = ''] = rawPath.split('?');
    const query = Object.fromEntries(new URLSearchParams(queryString));
    const matches = service.endpoints.map((e) => ({ endpoint: e, params: matchPath(e.path, path) })).filter((m) => m.params);
    return { path, query, matches, match: matches.find((m) => m.endpoint.method === method) };
  };

  /** Risposta di un microservizio a una richiesta REST. */
  async function handle(
    service: ServiceContext,
    method: HttpMethod,
    { path, query, matches, match }: ReturnType<typeof route>,
    body: Json,
    depth: number,
  ): Promise<{ status: number; body: Json }> {
    if (!match) {
      if (matches.length > 0) {
        const allowed = matches.map((m) => m.endpoint.method).join(', ');
        return { status: 405, body: { errore: `${method} non consentito su ${path}: metodi disponibili ${allowed}.` } };
      }
      return { status: 404, body: { errore: `Nessun endpoint ${method} ${path} su ${service.name}.` } };
    }
    const { endpoint } = match;
    const code = service.handlers[endpoint.id];
    if (code === undefined) {
      return { status: 501, body: { errore: `${endpointLabel(endpoint)} su ${service.name} non ha ancora una funzione.` } };
    }

    const frame = newFrame(service, `${service.name} ${endpointLabel(endpoint)}`);
    try {
      const fn = compile(service, code, `async (request, ${CONTEXT_HINT}) => ({ status, body })`);
      const req = { method, path, params: match.params ?? {}, query, body: clone(body) };
      const result = await fn(req, context(frame, depth));
      const response =
        isRecord(result) && typeof result.status === 'number'
          ? { status: result.status, body: toJson(result.body, 'Il corpo della risposta') }
          : { status: 200, body: toJson(result, 'Il corpo della risposta') };
      if (!Number.isInteger(response.status) || response.status < 100 || response.status > 599) {
        throw new Error(`Status HTTP non valido: ${response.status} (usa un intero tra 100 e 599).`);
      }
      commit(frame);
      return response;
    } catch (error) {
      fail(frame, error);
      return { status: 500, body: { errore: message(error) } };
    }
  }

  const { entry } = request;
  const service = request.services[entry.serviceId];
  if (!service) return { trace, databases: {}, error: 'Microservizio non trovato.' };

  if (entry.kind === 'request') {
    // Richiesta di un trigger: come una chiamata http.*, ma senza un microservizio chiamante.
    const routed = route(service, entry.method, entry.path);
    const endpointId = routed.match?.endpoint.id;
    const callId = ++callSeq;
    const base = { callId, from: entry.callerId, to: service.id, endpointId, method: entry.method, path: entry.path };
    trace.push({ type: 'request', ...base, body: entry.body });
    const response = await handle(service, entry.method, routed, entry.body, 1);
    trace.push({ type: 'response', ...base, requestBody: entry.body, ...response });
    return { trace, databases: Object.fromEntries([...changed].map((id) => [id, committed[id]!])) };
  }

  const frame = newFrame(service, `${service.name}.${entry.inputName}`);
  try {
    const fn = compile(service, service.handlers[entry.inputId] ?? '', `async (message, ${CONTEXT_HINT}) => { … }`);
    await fn(clone(entry.message), context(frame, 0));
    commit(frame);
  } catch (error) {
    fail(frame, error);
  }

  return { trace, databases: Object.fromEntries([...changed].map((id) => [id, committed[id]!])) };
}
