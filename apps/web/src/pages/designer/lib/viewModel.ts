import { hasHandler, portName, type DatabaseNode, type Diagram, type EdgeKind } from '@ark-lab/architecture-model';
import { databaseContent, queuedByNode, TICK_MS, type SimState, type TimedMessage } from '@ark-lab/sim-engine';
import { MarkerType } from '@xyflow/react';
import type { CanvasEdge, CanvasNode, CanvasSelection } from '../components/designer-canvas';
import type { ConsoleEvent, ConsoleSection } from '../components/event-console';

export const formatTime = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** Riga dello storico di un collegamento; per le chiamate REST: `POST /x {…} → 201 {…}`. */
export function formatEdgeMessage(kind: EdgeKind, m: TimedMessage): string {
  const msg = m.message;
  if (kind === 'rest' && msg && typeof msg === 'object' && !Array.isArray(msg)) {
    const body = msg.body === null || msg.body === undefined ? '' : ` ${JSON.stringify(msg.body)}`;
    return `${formatTime(m.time)}  ${String(msg.richiesta)}${body} → ${String(msg.status)} ${JSON.stringify(msg.risposta)}`;
  }
  return `${formatTime(m.time)}  ${JSON.stringify(msg)}`;
}

/** Componenti del diagramma nel formato del canvas, con lo stato della simulazione. */
export function buildCanvasNodes(
  diagram: Diagram,
  sim: SimState,
  selection: CanvasSelection,
  onFire: (id: string) => void,
): CanvasNode[] {
  const queued = queuedByNode(sim);
  const connectedPorts: Record<string, string[]> = {};
  for (const e of diagram.edges) {
    for (const end of [e.source, e.target]) (connectedPorts[end.nodeId] ??= []).push(end.portId);
  }
  return diagram.nodes.map((n): CanvasNode => {
    const base = { id: n.id, position: n.position, selected: selection?.kind === 'node' && selection.id === n.id };
    const error = sim.nodeErrors[n.id];
    const connected = connectedPorts[n.id] ?? [];
    switch (n.type) {
      case 'microservice':
        return {
          ...base,
          type: 'microservice',
          data: {
            name: n.name,
            inputs: n.inputs.map((p) => ({ ...p, hasHandler: hasHandler(n, p.id) })),
            outputs: n.outputs,
            endpoints: n.endpoints.map((e) => ({ ...e, hasHandler: hasHandler(n, e.id) })),
            connected,
            queued: queued[n.id] ?? 0,
            error,
          },
        };
      case 'topic':
        return { ...base, type: 'topic', data: { name: n.name, connected, queued: queued[n.id] ?? 0, error } };
      case 'database':
        return { ...base, type: 'database', data: { name: n.name, connected, keys: Object.keys(databaseContent(sim, n)).length, error } };
      case 'manualTrigger':
      case 'intervalTrigger':
        return {
          ...base,
          type: 'trigger',
          data: {
            name: n.name,
            variant: n.type === 'manualTrigger' ? 'manual' : 'interval',
            intervalMs: n.type === 'intervalTrigger' ? n.intervalMs : undefined,
            fired: sim.triggerCounts[n.id] ?? 0,
            connected,
            error,
            onFire: n.type === 'manualTrigger' ? () => onFire(n.id) : undefined,
          },
        };
    }
  });
}

const EDGE_COLOR: Record<EdgeKind, string> = { message: 'var(--slate-500)', database: 'var(--teal-700)', rest: 'var(--sky-600)' };
const ACTIVE_COLOR: Record<EdgeKind, string> = { message: 'var(--indigo-600)', database: 'var(--indigo-600)', rest: 'var(--sky-700)' };
const EDGE_LABEL: Record<EdgeKind, string> = { message: 'Collegamento', database: 'Accesso al database', rest: 'Chiamate REST' };

/** Metodo HTTP dell'endpoint a cui arriva una chiamata REST. */
function restMethod(diagram: Diagram, target: { nodeId: string; portId: string }): string | undefined {
  const node = diagram.nodes.find((n) => n.id === target.nodeId);
  return node?.type === 'microservice' ? node.endpoints.find((ep) => ep.id === target.portId)?.method : undefined;
}

/** Collegamenti nel formato del canvas: evidenziati se attraversati nell'ultimo passo. */
export function buildCanvasEdges(diagram: Diagram, sim: SimState, selection: CanvasSelection): CanvasEdge[] {
  return diagram.edges.map((e) => {
    const last = sim.edgeActivity[e.id];
    const active = sim.time > 0 && last !== undefined && last >= sim.time - TICK_MS;
    const selected = selection?.kind === 'edge' && selection.id === e.id;
    const isDb = e.kind === 'database';
    const color = selected ? 'var(--slate-900)' : active ? ACTIVE_COLOR[e.kind] : EDGE_COLOR[e.kind];
    const count = sim.edgeMessages[e.id]?.length ?? 0;
    const method = e.kind === 'rest' ? restMethod(diagram, e.target) : undefined;
    const label = method ? (count > 0 ? `${method} · ${count}` : method) : !isDb && count > 0 ? String(count) : undefined;
    return {
      id: e.id,
      source: e.source.nodeId,
      sourceHandle: e.source.portId,
      target: e.target.nodeId,
      targetHandle: e.target.portId,
      selected,
      animated: active && !isDb,
      label,
      style: { stroke: color, strokeWidth: selected || active ? 3 : 2, strokeDasharray: isDb ? '6 5' : undefined },
      markerEnd: isDb ? undefined : { type: MarkerType.ArrowClosed, color },
      ariaLabel: `${EDGE_LABEL[e.kind]} da ${diagram.nodes.find((n) => n.id === e.source.nodeId)?.name ?? ''} a ${diagram.nodes.find((n) => n.id === e.target.nodeId)?.name ?? ''}`,
    };
  });
}

export function buildConsoleEvents(sim: SimState): ConsoleEvent[] {
  return sim.events.map((e) => ({ id: e.id, time: formatTime(e.time), text: e.text, tone: e.kind }));
}

export function buildTopicSections(diagram: Diagram, sim: SimState): ConsoleSection[] {
  return diagram.nodes
    .filter((n) => n.type === 'topic')
    .map((n) => ({
      id: n.id,
      name: n.name,
      content: (sim.topicMessages[n.id] ?? []).map((m) => `${formatTime(m.time)}  ${JSON.stringify(m.message)}`).join('\n') || '(nessun messaggio)',
    }));
}

export function buildDatabaseSections(diagram: Diagram, sim: SimState): ConsoleSection[] {
  return diagram.nodes
    .filter((n): n is DatabaseNode => n.type === 'database')
    .map((n) => ({ id: n.id, name: n.name, content: JSON.stringify(databaseContent(sim, n), null, 2) }));
}

/** Descrizione leggibile di un'estremità di collegamento: `nome.porta`. */
export function describePort(diagram: Diagram, nodeId: string, portId: string, withPort: boolean): string {
  const node = diagram.nodes.find((n) => n.id === nodeId);
  return withPort ? `${node?.name ?? '?'}.${portName(node, portId)}` : (node?.name ?? '?');
}
