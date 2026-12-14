import {
  hasHandler,
  portName,
  PORT_OUT,
  type ArchitectureNode,
  type DatabaseNode,
  type Diagram,
  type Json,
  type JsonObject,
  type TriggerNode,
} from '@ark-lab/architecture-model';
import type { HandlerExecutor, SimEvent, SimEventKind, SimState, TimedMessage } from './types';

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
  const edges = diagram.edges.filter((e) => e.kind === 'message' && e.source.nodeId === node.id && e.source.portId === portId);
  const from = `${node.name}.${portName(node, portId)}`;
  if (edges.length === 0) {
    addEvent(s, 'info', `${from} → (nessun collegamento) ${short(message)}`, node.id);
    return;
  }
  for (const edge of edges) {
    const target = diagram.nodes.find((n) => n.id === edge.target.nodeId);
    s.queue.push({ id: ++s.seq, targetNodeId: edge.target.nodeId, targetPortId: edge.target.portId, edgeId: edge.id, message });
    s.edgeMessages[edge.id] = pushTimed(s.edgeMessages[edge.id], { time: s.time, message }, MAX_EDGE_MESSAGES);
    s.edgeActivity[edge.id] = s.time;
    addEvent(s, 'message', `${from} → ${target?.name ?? '?'}.${portName(target, edge.target.portId)}  ${short(message)}`, node.id);
  }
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
  if (next) await deliver(diagram, s, next.targetNodeId, next.targetPortId, next.message, executor);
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

  const dbEdges = diagram.edges.filter((e) => e.kind === 'database' && e.source.nodeId === node.id);
  const dbNodes = dbEdges
    .map((e) => diagram.nodes.find((n) => n.id === e.target.nodeId))
    .filter((n): n is DatabaseNode => n?.type === 'database');
  const databases: Record<string, JsonObject> = {};
  for (const db of dbNodes) databases[db.name] = databaseContent(s, db);

  const result = await executor.run({
    code: node.handlers[portId] ?? '',
    sharedCode: node.sharedCode,
    message,
    databases,
    outputs: node.outputs.map((o) => o.name),
  });

  for (const line of result.logs) addEvent(s, 'log', `${node.name}: ${line}`, node.id);
  if (result.error) {
    s.nodeErrors[node.id] = result.error;
    addEvent(s, 'error', `${node.name}.${inputName}: ${result.error}`, node.id);
    return;
  }
  delete s.nodeErrors[node.id];

  const touched = new Set(result.operations.map((op) => op.database));
  for (const db of dbNodes) {
    const updated = result.databases[db.name];
    if (updated && touched.has(db.name)) s.databases[db.id] = updated;
  }
  for (const op of result.operations) {
    const db = dbNodes.find((d) => d.name === op.database);
    const edge = db && dbEdges.find((e) => e.target.nodeId === db.id);
    if (edge) s.edgeActivity[edge.id] = s.time;
    addEvent(s, 'database', `${node.name} → ${op.database}.${op.op}(${op.key !== undefined ? JSON.stringify(op.key) : '…'})`, node.id);
  }
  for (const out of result.emits) {
    const port = node.outputs.find((o) => o.name === out.output);
    if (port) emitFrom(diagram, s, node, port.id, out.message);
  }
}

/** Numero di messaggi in coda per componente. */
export function queuedByNode(state: SimState): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const m of state.queue) counts[m.targetNodeId] = (counts[m.targetNodeId] ?? 0) + 1;
  return counts;
}
