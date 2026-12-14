import type { ArchitectureNode, Endpoint, MicroserviceNode, NodeType, Position } from './types';

export const NODE_TYPE_LABELS: Record<NodeType, string> = {
  microservice: 'Microservizio',
  topic: 'Topic Kafka',
  database: 'Database',
  manualTrigger: 'Trigger manuale',
  intervalTrigger: 'Trigger a intervallo',
};

const NAME_PREFIX: Record<NodeType, string> = {
  microservice: 'servizio',
  topic: 'topic',
  database: 'database',
  manualTrigger: 'trigger',
  intervalTrigger: 'timer',
};

/** Crea un componente con valori predefiniti. Un nuovo microservizio non ha funzioni. */
export function createNode(type: NodeType, id: string, position: Position, existing: ArchitectureNode[]): ArchitectureNode {
  const count = existing.filter((n) => n.type === type).length + 1;
  const name = `${NAME_PREFIX[type]}-${count}`;
  switch (type) {
    case 'microservice':
      return { id, type, name, position, inputs: [{ id: 'i1', name: 'in' }], outputs: [{ id: 'o1', name: 'out' }], endpoints: [], handlers: {}, sharedCode: '' };
    case 'topic':
      return { id, type, name, position, retention: 10 };
    case 'database':
      return { id, type, name, position, initialData: '{}' };
    case 'manualTrigger':
      return { id, type, name, position, payload: '{ "id": "$n" }' };
    case 'intervalTrigger':
      return { id, type, name, position, payload: '{ "id": "$n" }', intervalMs: 3000 };
  }
}

/** Genera un id non usato per un input (`i…`), un output (`o…`) o un endpoint (`r…`). */
export function nextPortId(node: MicroserviceNode, kind: 'inputs' | 'outputs' | 'endpoints'): string {
  const prefix = kind === 'inputs' ? 'i' : kind === 'outputs' ? 'o' : 'r';
  const used = new Set([...node.inputs, ...node.outputs, ...node.endpoints].map((p) => p.id));
  let k = node[kind].length + 1;
  while (used.has(`${prefix}${k}`)) k++;
  return `${prefix}${k}`;
}

/** Codice di partenza per la funzione di un input. */
export function handlerTemplate(node: MicroserviceNode, inputName: string): string {
  const output = node.outputs[0]?.name ?? 'out';
  return [
    'async (message, { emit, db, http, log }) => {',
    `  log('${inputName}: ricevuto ' + JSON.stringify(message));`,
    `  emit('${output}', message);`,
    '}',
  ].join('\n');
}

/** Codice di partenza per la funzione di un endpoint REST. */
export function endpointTemplate(endpoint: Pick<Endpoint, 'method' | 'path'>): string {
  const created = endpoint.method === 'POST';
  return [
    'async (request, { db, emit, http, log }) => {',
    `  log('${endpoint.method} ' + request.path + ' ' + JSON.stringify(request.body));`,
    `  return { status: ${created ? 201 : 200}, body: { ok: true, params: request.params } };`,
    '}',
  ].join('\n');
}
