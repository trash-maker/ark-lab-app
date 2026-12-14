import { createNode, nextPortId } from './factory';
import type { ArchitectureEdge, ArchitectureNode, Diagram, Endpoint, MicroserviceNode, NodeType, Position } from './types';

/**
 * Operazioni immutabili sul diagramma: ognuna restituisce un nuovo diagramma
 * senza modificare quello ricevuto.
 */

type PortList = 'inputs' | 'outputs';

/** Id non ancora usato, nella forma `<prefisso><numero>`. */
export function nextId(prefix: string, used: Iterable<string>): string {
  const taken = new Set(used);
  let k = 1;
  while (taken.has(`${prefix}${k}`)) k++;
  return `${prefix}${k}`;
}

export function renameDiagram(d: Diagram, name: string): Diagram {
  return { ...d, name };
}

export function addNode(d: Diagram, type: NodeType, position: Position): { diagram: Diagram; nodeId: string } {
  const id = nextId('n', d.nodes.map((n) => n.id));
  const node = createNode(type, id, position, d.nodes);
  return { diagram: { ...d, nodes: [...d.nodes, node] }, nodeId: id };
}

/** Aggiorna i campi di un componente; il tipo non può cambiare. */
export function updateNode<T extends ArchitectureNode>(d: Diagram, id: string, patch: Partial<Omit<T, 'id' | 'type'>>): Diagram {
  return { ...d, nodes: d.nodes.map((n) => (n.id === id ? ({ ...n, ...patch } as ArchitectureNode) : n)) };
}

export function moveNode(d: Diagram, id: string, position: Position): Diagram {
  return updateNode(d, id, { position });
}

export function removeNode(d: Diagram, id: string): Diagram {
  return {
    ...d,
    nodes: d.nodes.filter((n) => n.id !== id),
    edges: d.edges.filter((e) => e.source.nodeId !== id && e.target.nodeId !== id),
  };
}

export function addEdge(d: Diagram, edge: Omit<ArchitectureEdge, 'id'>): { diagram: Diagram; edgeId: string } {
  const id = nextId('e', d.edges.map((e) => e.id));
  return { diagram: { ...d, edges: [...d.edges, { id, ...edge }] }, edgeId: id };
}

export function removeEdge(d: Diagram, id: string): Diagram {
  return { ...d, edges: d.edges.filter((e) => e.id !== id) };
}

function updateMicroservice(d: Diagram, id: string, fn: (n: MicroserviceNode) => MicroserviceNode): Diagram {
  return { ...d, nodes: d.nodes.map((n) => (n.id === id && n.type === 'microservice' ? fn(n) : n)) };
}

export function addPort(d: Diagram, nodeId: string, list: PortList): { diagram: Diagram; portId: string } {
  const node = d.nodes.find((n): n is MicroserviceNode => n.id === nodeId && n.type === 'microservice');
  if (!node) return { diagram: d, portId: '' };
  const portId = nextPortId(node, list);
  const base = list === 'inputs' ? 'in' : 'out';
  const name = nextId(base, node[list].map((p) => p.name));
  return { diagram: updateMicroservice(d, nodeId, (n) => ({ ...n, [list]: [...n[list], { id: portId, name }] })), portId };
}

/** Rinomina un input o un output: collegamenti e funzione restano associati all'id. */
export function renamePort(d: Diagram, nodeId: string, list: PortList, portId: string, name: string): Diagram {
  return updateMicroservice(d, nodeId, (n) => ({ ...n, [list]: n[list].map((p) => (p.id === portId ? { ...p, name } : p)) }));
}

/** Elimina un input o un output, con i suoi collegamenti e (per un input) la sua funzione. */
export function removePort(d: Diagram, nodeId: string, list: PortList, portId: string): Diagram {
  const side = list === 'inputs' ? 'target' : 'source';
  const next = updateMicroservice(d, nodeId, (n) => {
    const handlers = { ...n.handlers };
    delete handlers[portId];
    return { ...n, [list]: n[list].filter((p) => p.id !== portId), handlers };
  });
  return { ...next, edges: next.edges.filter((e) => !(e[side].nodeId === nodeId && e[side].portId === portId)) };
}

/** Imposta la funzione di un input o di un endpoint; `null` la rimuove. */
export function setHandler(d: Diagram, nodeId: string, inputId: string, code: string | null): Diagram {
  return updateMicroservice(d, nodeId, (n) => {
    const handlers = { ...n.handlers };
    if (code === null) delete handlers[inputId];
    else handlers[inputId] = code;
    return { ...n, handlers };
  });
}

export function setSharedCode(d: Diagram, nodeId: string, sharedCode: string): Diagram {
  return updateMicroservice(d, nodeId, (n) => ({ ...n, sharedCode }));
}

/** Aggiunge un endpoint `GET` con un percorso non ancora usato dal microservizio. */
export function addEndpoint(d: Diagram, nodeId: string): { diagram: Diagram; endpointId: string } {
  const node = d.nodes.find((n): n is MicroserviceNode => n.id === nodeId && n.type === 'microservice');
  if (!node) return { diagram: d, endpointId: '' };
  const endpointId = nextPortId(node, 'endpoints');
  const paths = new Set(node.endpoints.map((e) => e.path));
  let path = '/risorse';
  for (let k = 2; paths.has(path); k++) path = `/risorse-${k}`;
  const endpoint: Endpoint = { id: endpointId, method: 'GET', path };
  return { diagram: updateMicroservice(d, nodeId, (n) => ({ ...n, endpoints: [...n.endpoints, endpoint] })), endpointId };
}

/** Cambia metodo o percorso di un endpoint: la funzione resta associata all'id. */
export function updateEndpoint(d: Diagram, nodeId: string, endpointId: string, patch: Partial<Omit<Endpoint, 'id'>>): Diagram {
  return updateMicroservice(d, nodeId, (n) => ({ ...n, endpoints: n.endpoints.map((e) => (e.id === endpointId ? { ...e, ...patch } : e)) }));
}

/** Elimina un endpoint, la sua funzione e le chiamate REST collegate a lui. */
export function removeEndpoint(d: Diagram, nodeId: string, endpointId: string): Diagram {
  const next = updateMicroservice(d, nodeId, (n) => {
    const handlers = { ...n.handlers };
    delete handlers[endpointId];
    return { ...n, endpoints: n.endpoints.filter((e) => e.id !== endpointId), handlers };
  });
  return { ...next, edges: next.edges.filter((e) => !(e.target.nodeId === nodeId && e.target.portId === endpointId)) };
}
