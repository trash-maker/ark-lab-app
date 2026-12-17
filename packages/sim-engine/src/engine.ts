import {
  buildTriggerRequest,
  hasHandler,
  portName,
  PORT_OUT,
  type ArchitectureEdge,
  type ArchitectureNode,
  type DatabaseNode,
  type Diagram,
  type Json,
  type JsonObject,
  type MicroserviceNode,
  type TriggerNode,
} from '@ark-lab/architecture-model';
import type {
  ExecutionRequest,
  HandlerExecutor,
  QueuedMessage,
  ServiceContext,
  SimEvent,
  SimEventKind,
  SimState,
  TimedMessage,
  TraceEntry,
} from './types';

/** Avanzamento del tempo simulato a ogni passo, in ms. */
export const TICK_MS = 500;
const MAX_EVENTS = 500;
const MAX_EDGE_MESSAGES = 20;

export function createSimState(): SimState {
  return {
    time: 0,
    seq: 0,
    queue: [],
    databases: {},
    topicMessages: {},
    edgeMessages: {},
    edgeActivity: {},
    triggerCounts: {},
    nextFire: {},
    nodeErrors: {},
    events: [],
  };
}

/** Copia superficiale: le funzioni del motore sostituiscono le strutture interne, non le modificano. */
function draft(state: SimState): SimState {
  return {
    ...state,
    queue: [...state.queue],
    databases: { ...state.databases },
    topicMessages: { ...state.topicMessages },
    edgeMessages: { ...state.edgeMessages },
    edgeActivity: { ...state.edgeActivity },
    triggerCounts: { ...state.triggerCounts },
    nextFire: { ...state.nextFire },
    nodeErrors: { ...state.nodeErrors },
  };
}

function addEvent(s: SimState, kind: SimEventKind, text: string, nodeId?: string) {
  const event: SimEvent = { id: ++s.seq, time: s.time, kind, text, nodeId };
  s.events = [event, ...s.events].slice(0, MAX_EVENTS);
}

function pushTimed(list: TimedMessage[] | undefined, item: TimedMessage, max: number): TimedMessage[] {
  return [item, ...(list ?? [])].slice(0, max);
}

const short = (message: Json) => JSON.stringify(message);

/** Legge il contenuto iniziale di un database; se non è un oggetto JSON restituisce un errore. */
export function parseInitialData(node: DatabaseNode): { ok: true; value: JsonObject } | { ok: false; error: string } {
  try {
    const value: unknown = JSON.parse(node.initialData || '{}');
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return { ok: false, error: 'Il contenuto iniziale deve essere un oggetto JSON.' };
    }
    return { ok: true, value: value as JsonObject };
  } catch {
    return { ok: false, error: 'Il contenuto iniziale non è JSON valido.' };
  }
}

/** Contenuto attuale di un database: quello simulato o, se non ancora usato, quello iniziale. */
export function databaseContent(state: SimState, node: DatabaseNode): JsonObject {
  const current = state.databases[node.id];
  if (current) return current;
  const initial = parseInitialData(node);
  return initial.ok ? initial.value : {};
}

function emitFrom(diagram: Diagram, s: SimState, node: ArchitectureNode, portId: string, message: Json) {
  // I trigger possono essere collegati anche a endpoint REST: ogni invio diventa una richiesta.
  const fromTrigger = node.type === 'manualTrigger' || node.type === 'intervalTrigger';
  const edges = diagram.edges.filter(
    (e) => (e.kind === 'message' || (fromTrigger && e.kind === 'rest')) && e.source.nodeId === node.id && e.source.portId === portId,
  );
  const from = `${node.name}.${portName(node, portId)}`;
  if (edges.length === 0) {
    addEvent(s, 'info', `${from} → (nessun collegamento) ${short(message)}`, node.id);
    return;
  }
  for (const edge of edges) {
    const target = diagram.nodes.find((n) => n.id === edge.target.nodeId);
    if (edge.kind === 'rest') {
      queueRequest(s, node, edge, target, message);
      continue;
    }
    s.queue.push({ id: ++s.seq, targetNodeId: edge.target.nodeId, targetPortId: edge.target.portId, edgeId: edge.id, message });
    s.edgeMessages[edge.id] = pushTimed(s.edgeMessages[edge.id], { time: s.time, message }, MAX_EDGE_MESSAGES);
    s.edgeActivity[edge.id] = s.time;
    addEvent(s, 'message', `${from} → ${target?.name ?? '?'}.${portName(target, edge.target.portId)}  ${short(message)}`, node.id);
  }
}

/** Mette in coda la richiesta che un trigger invia a un endpoint; un parametro mancante è un errore del trigger. */
function queueRequest(s: SimState, trigger: ArchitectureNode, edge: ArchitectureEdge, target: ArchitectureNode | undefined, message: Json) {
  const endpoint = target?.type === 'microservice' ? target.endpoints.find((e) => e.id === edge.target.portId) : undefined;
  if (!target || !endpoint) return;
  const request = buildTriggerRequest(endpoint, message);
  if (!request.ok) {
    s.nodeErrors[trigger.id] = request.error;
    addEvent(s, 'error', `${trigger.name} → ${target.name}: ${request.error}`, trigger.id);
    return;
  }
  const { method, path, body } = request;
  s.queue.push({ id: ++s.seq, targetNodeId: target.id, targetPortId: endpoint.id, edgeId: edge.id, message, request: { method, path, body } });
}

function fire(diagram: Diagram, s: SimState, trigger: TriggerNode) {
  const count = (s.triggerCounts[trigger.id] ?? 0) + 1;
  s.triggerCounts[trigger.id] = count;
  let message: Json;
  try {
    message = JSON.parse(trigger.payload.split('$n').join(String(count))) as Json;
  } catch {
    s.nodeErrors[trigger.id] = 'Il messaggio non è JSON valido.';
    addEvent(s, 'error', `${trigger.name}: il messaggio non è JSON valido`, trigger.id);
    return;
  }
  delete s.nodeErrors[trigger.id];
  addEvent(s, 'trigger', `${trigger.name} scatta (invio n. ${count})`, trigger.id);
  emitFrom(diagram, s, trigger, PORT_OUT, message);
}

/** Fa scattare subito un trigger (tipicamente quello manuale). */
export function fireTrigger(diagram: Diagram, state: SimState, triggerId: string): SimState {
  const trigger = diagram.nodes.find((n) => n.id === triggerId);
  if (!trigger || (trigger.type !== 'manualTrigger' && trigger.type !== 'intervalTrigger')) return state;
  const s = draft(state);
  fire(diagram, s, trigger);
  return s;
}

/**
 * Avanza la simulazione di un passo: fa scattare i trigger a intervallo scaduti
 * e consegna il primo messaggio in coda.
 */
export async function step(diagram: Diagram, state: SimState, executor: HandlerExecutor): Promise<SimState> {
  const s = draft(state);
  s.time += TICK_MS;

  for (const node of diagram.nodes) {
    if (node.type !== 'intervalTrigger') continue;
    const interval = Math.max(TICK_MS, Number(node.intervalMs) || TICK_MS);
    const due = s.nextFire[node.id] ?? TICK_MS;
    if (s.time >= due) {
      fire(diagram, s, node);
      s.nextFire[node.id] = due + interval;
    }
  }

  const next = s.queue.shift();
  if (next?.request) await deliverRequest(diagram, s, next, executor);
  else if (next) await deliver(diagram, s, next.targetNodeId, next.targetPortId, next.message, executor);
  return s;
}

async function deliver(diagram: Diagram, s: SimState, nodeId: string, portId: string, message: Json, executor: HandlerExecutor) {
  const node = diagram.nodes.find((n) => n.id === nodeId);
  if (!node) return;

  if (node.type === 'topic') {
    const retention = Math.max(1, Number(node.retention) || 1);
    s.topicMessages[node.id] = pushTimed(s.topicMessages[node.id], { time: s.time, message }, retention);
    emitFrom(diagram, s, node, PORT_OUT, message);
    return;
  }
  if (node.type !== 'microservice') return;

  const inputName = portName(node, portId);
  if (!hasHandler(node, portId)) {
    addEvent(s, 'ignored', `${node.name}.${inputName}: nessuna funzione, messaggio ignorato`, node.id);
    return;
  }

  const result = await executor.run({
    entry: { serviceId: node.id, inputId: portId, inputName, message },
    ...executionScope(diagram, s, node.id),
  });

  if (result.error) {
    s.nodeErrors[node.id] = result.error;
    addEvent(s, 'error', `${node.name}.${inputName}: ${result.error}`, node.id);
    return;
  }
  applyTrace(diagram, s, result.trace);
  Object.assign(s.databases, result.databases);
}

/** Esegue la richiesta REST di un trigger: richiesta, risposta e passi dell'endpoint finiscono nella console. */
async function deliverRequest(diagram: Diagram, s: SimState, queued: QueuedMessage, executor: HandlerExecutor) {
  const node = diagram.nodes.find((n): n is MicroserviceNode => n.id === queued.targetNodeId && n.type === 'microservice');
  const edge = diagram.edges.find((e) => e.id === queued.edgeId);
  if (!node || !edge || !queued.request) return;
  const result = await executor.run({
    entry: { kind: 'request', serviceId: node.id, callerId: edge.source.nodeId, ...queued.request },
    ...executionScope(diagram, s, node.id),
  });
  if (result.error) {
    s.nodeErrors[node.id] = result.error;
    addEvent(s, 'error', `${node.name} ${queued.request.method} ${queued.request.path}: ${result.error}`, node.id);
    return;
  }
  applyTrace(diagram, s, result.trace);
  Object.assign(s.databases, result.databases);
}

const nodeName = (diagram: Diagram, id: string) => diagram.nodes.find((n) => n.id === id)?.name ?? '?';

/**
 * Microservizi e database che un'esecuzione può raggiungere partendo da un microservizio:
 * lui stesso e, seguendo i collegamenti REST, tutti i servizi che può chiamare direttamente o indirettamente.
 */
export function executionScope(diagram: Diagram, s: SimState, serviceId: string): Pick<ExecutionRequest, 'services' | 'databases'> {
  const services: Record<string, ServiceContext> = {};
  const databases: Record<string, JsonObject> = {};
  const pending = [serviceId];
  while (pending.length > 0) {
    const id = pending.pop()!;
    const node = diagram.nodes.find((n): n is MicroserviceNode => n.id === id && n.type === 'microservice');
    if (!node || services[id]) continue;
    const context: ServiceContext = {
      id,
      name: node.name,
      sharedCode: node.sharedCode,
      handlers: node.handlers,
      endpoints: node.endpoints,
      outputs: node.outputs.map((o) => o.name),
      databases: {},
      calls: {},
    };
    for (const edge of diagram.edges) {
      if (edge.source.nodeId !== id) continue;
      const target = diagram.nodes.find((n) => n.id === edge.target.nodeId);
      if (edge.kind === 'database' && target?.type === 'database') {
        context.databases[target.name] = target.id;
        databases[target.id] = databaseContent(s, target);
      } else if (edge.kind === 'rest' && target?.type === 'microservice') {
        const link = (context.calls[target.name] ??= { id: target.id, endpoints: [] });
        link.endpoints.push(edge.target.portId);
        pending.push(target.id);
      }
    }
    services[id] = context;
  }
  return { services, databases };
}

/** Riporta nello stato della simulazione i passi di un'esecuzione, nell'ordine in cui sono avvenuti. */
function applyTrace(diagram: Diagram, s: SimState, trace: TraceEntry[]) {
  /** Collegamento della chiamata: quello verso l'endpoint, o il primo verso il servizio se nessun endpoint corrisponde. */
  const restEdge = (from: string, to: string, endpointId?: string) => {
    const edges = diagram.edges.filter((e) => e.kind === 'rest' && e.source.nodeId === from && e.target.nodeId === to);
    return edges.find((e) => e.target.portId === endpointId) ?? edges[0];
  };
  for (const step of trace) {
    switch (step.type) {
      case 'log':
        addEvent(s, 'log', `${nodeName(diagram, step.serviceId)}: ${step.text}`, step.serviceId);
        break;
      case 'request': {
        const edge = restEdge(step.from, step.to, step.endpointId);
        if (edge) s.edgeActivity[edge.id] = s.time;
        addEvent(s, 'rest', `${nodeName(diagram, step.from)} → ${nodeName(diagram, step.to)}  ${step.method} ${step.path}${step.method === 'GET' || step.method === 'DELETE' ? '' : `  ${short(step.body)}`}`, step.from);
        break;
      }
      case 'response': {
        const edge = restEdge(step.from, step.to, step.endpointId);
        if (edge) {
          s.edgeActivity[edge.id] = s.time;
          const exchange: Json = { richiesta: `${step.method} ${step.path}`, body: step.requestBody, status: step.status, risposta: step.body };
          s.edgeMessages[edge.id] = pushTimed(s.edgeMessages[edge.id], { time: s.time, message: exchange }, MAX_EDGE_MESSAGES);
        }
        const status = [step.status, HTTP_STATUS[step.status]].filter(Boolean).join(' ');
        addEvent(s, 'rest', `${nodeName(diagram, step.to)} → ${nodeName(diagram, step.from)}  ${status}  ${short(step.body)}`, step.to);
        break;
      }
      case 'database': {
        const edge = diagram.edges.find((e) => e.kind === 'database' && e.source.nodeId === step.serviceId && e.target.nodeId === step.databaseId);
        if (edge) s.edgeActivity[edge.id] = s.time;
        addEvent(s, 'database', `${nodeName(diagram, step.serviceId)} → ${step.database}.${step.op}(${step.key !== undefined ? JSON.stringify(step.key) : '…'})`, step.serviceId);
        break;
      }
      case 'emit': {
        const node = diagram.nodes.find((n): n is MicroserviceNode => n.id === step.serviceId && n.type === 'microservice');
        const port = node?.outputs.find((o) => o.name === step.output);
        if (node && port) emitFrom(diagram, s, node, port.id, step.message);
        break;
      }
      case 'done':
        if (step.error) {
          s.nodeErrors[step.serviceId] = step.error;
          addEvent(s, 'error', `${step.label}: ${step.error}`, step.serviceId);
        } else {
          delete s.nodeErrors[step.serviceId];
        }
        break;
    }
  }
}

/** Testo dei codici di stato HTTP più comuni, per il registro eventi. */
const HTTP_STATUS: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  202: 'Accepted',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  422: 'Unprocessable Entity',
  500: 'Internal Server Error',
  501: 'Not Implemented',
  503: 'Service Unavailable',
};

/** Numero di messaggi in coda per componente. */
export function queuedByNode(state: SimState): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const m of state.queue) counts[m.targetNodeId] = (counts[m.targetNodeId] ?? 0) + 1;
  return counts;
}
