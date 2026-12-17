import { DIAGRAM_VERSION, HTTP_METHODS, type Diagram } from './types';

const NODE_TYPES = new Set(['microservice', 'topic', 'database', 'manualTrigger', 'intervalTrigger']);
const EDGE_KINDS = new Set(['message', 'database', 'rest']);
const METHODS = new Set<string>(HTTP_METHODS);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Converte il diagramma in JSON leggibile. */
export function serializeDiagram(diagram: Diagram): string {
  return JSON.stringify(diagram, null, 2);
}

/**
 * Legge un diagramma da JSON, verificandone la struttura essenziale.
 * @throws Error con un messaggio leggibile se il contenuto non è un diagramma valido.
 */
export function parseDiagram(text: string): Diagram {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Il file non contiene JSON valido.');
  }
  if (!isRecord(data)) throw new Error('Il file non contiene un diagramma.');
  if (data.version !== DIAGRAM_VERSION) throw new Error(`Versione del diagramma non supportata: ${String(data.version)}.`);
  if (typeof data.name !== 'string' || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
    throw new Error('Il diagramma deve avere name, nodes ed edges.');
  }
  const ids = new Set<string>();
  for (const n of data.nodes) {
    if (!isRecord(n) || typeof n.id !== 'string' || typeof n.name !== 'string' || !NODE_TYPES.has(String(n.type))) {
      throw new Error('Il diagramma contiene un componente non valido.');
    }
    if (!isRecord(n.position) || typeof n.position.x !== 'number' || typeof n.position.y !== 'number') {
      throw new Error(`Il componente «${n.name}» non ha una posizione valida.`);
    }
    if (n.type === 'microservice') {
      if (!Array.isArray(n.inputs) || !Array.isArray(n.outputs) || !isRecord(n.handlers)) {
        throw new Error(`Il microservizio «${n.name}» non è valido.`);
      }
      // I diagrammi salvati prima degli endpoint REST non hanno il campo: si parte da nessun endpoint.
      n.endpoints ??= [];
      if (
        !Array.isArray(n.endpoints) ||
        !n.endpoints.every((e) => isRecord(e) && typeof e.id === 'string' && METHODS.has(String(e.method)) && typeof e.path === 'string')
      ) {
        throw new Error(`Gli endpoint del microservizio «${n.name}» non sono validi.`);
      }
    }
    ids.add(n.id);
  }
  for (const e of data.edges) {
    if (!isRecord(e) || !isRecord(e.source) || !isRecord(e.target) || !EDGE_KINDS.has(String(e.kind))) {
      throw new Error('Il diagramma contiene un collegamento non valido.');
    }
    if (!ids.has(String(e.source.nodeId)) || !ids.has(String(e.target.nodeId))) {
      throw new Error('Un collegamento punta a un componente inesistente.');
    }
    if (e.kind === 'rest') {
      const { source, target } = e;
      const nodes = data.nodes as Record<string, unknown>[];
      const callee = nodes.find((n) => n.id === target.nodeId);
      const caller = nodes.find((n) => n.id === source.nodeId);
      const endpoints = Array.isArray(callee?.endpoints) ? (callee.endpoints as Record<string, unknown>[]) : [];
      const fromTrigger = (caller?.type === 'manualTrigger' || caller?.type === 'intervalTrigger') && source.portId === 'out';
      const fromService = caller?.type === 'microservice' && source.portId === 'http';
      if (!(fromTrigger || fromService) || !endpoints.some((ep) => ep.id === target.portId)) {
        throw new Error('Una chiamata REST deve partire da «chiamate REST» o da un trigger e arrivare a un endpoint esistente.');
      }
    }
  }
  return data as unknown as Diagram;
}
