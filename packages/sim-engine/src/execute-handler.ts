import type { Json, JsonObject } from '@ark-lab/architecture-model';
import type { DatabaseOperation, HandlerRequest, HandlerResult } from './types';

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

/**
 * Esegue la funzione di un input di un microservizio.
 *
 * Il codice è un'espressione che vale una funzione `(message, { emit, db, log }) => …`
 * (anche async), preceduta dal codice comune del microservizio. Le modifiche ai database
 * e i messaggi emessi sono restituiti solo se l'esecuzione termina senza errori.
 *
 * Non isola il codice: nel browser va chiamata dentro un Web Worker.
 */
export async function executeHandler(request: HandlerRequest): Promise<HandlerResult> {
  const emits: HandlerResult['emits'] = [];
  const logs: string[] = [];
  const operations: DatabaseOperation[] = [];
  const stores: Record<string, { data: JsonObject }> = {};
  for (const [name, data] of Object.entries(request.databases)) stores[name] = { data: clone(data) };

  const db = Object.fromEntries(
    Object.entries(stores).map(([name, store]) => [
      name,
      Object.freeze({
        get: (key: string) => clone(store.data[String(key)]),
        set: (key: string, value: unknown) => {
          store.data[String(key)] = toJson(value, `Il valore per «${String(key)}»`);
          operations.push({ database: name, op: 'set', key: String(key) });
        },
        read: () => clone(store.data),
        write: (value: unknown) => {
          const json = toJson(value, 'Il contenuto del database');
          if (typeof json !== 'object' || json === null || Array.isArray(json)) {
            throw new Error(`write(): il contenuto di «${name}» deve essere un oggetto.`);
          }
          store.data = json;
          operations.push({ database: name, op: 'write' });
        },
      }),
    ]),
  );

  const emit = (output: string, message: unknown) => {
    if (!request.outputs.includes(output)) {
      throw new Error(`emit(): l'output «${output}» non esiste. Output disponibili: ${request.outputs.join(', ') || 'nessuno'}.`);
    }
    emits.push({ output, message: toJson(message, 'Il messaggio') });
  };
  const log = (...args: unknown[]) => {
    logs.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '));
  };

  const fail = (error: unknown): HandlerResult => ({
    emits: [],
    logs,
    databases: request.databases,
    operations: [],
    error: error instanceof Error ? error.message : String(error),
  });

  let handler: unknown;
  try {
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const factory = new Function(`"use strict";\n${request.sharedCode}\n;return (\n${request.code}\n);`);
    handler = factory();
  } catch (error) {
    return fail(error instanceof SyntaxError ? new Error(`Errore di sintassi: ${error.message}`) : error);
  }
  if (typeof handler !== 'function') return fail(new Error('Il codice deve essere una funzione: async (message, { emit, db, log }) => { … }'));

  try {
    await (handler as (m: Json, ctx: object) => unknown)(clone(request.message), Object.freeze({ emit, db: Object.freeze(db), log }));
  } catch (error) {
    return fail(error);
  }

  return {
    emits,
    logs,
    databases: Object.fromEntries(Object.entries(stores).map(([name, s]) => [name, s.data])),
    operations,
  };
}
