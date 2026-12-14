import { DIAGRAM_VERSION, type Diagram } from './types';

const forward = (service: string) =>
  [
    'async (message, { emit, log }) => {',
    `  log('${service} elabora ' + message.id);`,
    `  emit('out', { ...message, elaboratoDa: '${service}' });`,
    '}',
  ].join('\n');

/** Diagramma d'esempio: ordini da trigger → order-service (+ database) → topic → due servizi. */
export function createExampleDiagram(): Diagram {
  return {
    version: DIAGRAM_VERSION,
    name: 'Ordini v1',
    nodes: [
      { id: 't1', type: 'intervalTrigger', name: 'tick-5s', position: { x: 0, y: 40 }, intervalMs: 5000, payload: '{ "id": "T-$n", "importo": 120 }' },
      { id: 't2', type: 'manualTrigger', name: 'nuovo-ordine', position: { x: 0, y: 180 }, payload: '{ "id": "M-$n", "importo": 900 }' },
      { id: 't3', type: 'manualTrigger', name: 'pagamento', position: { x: 0, y: 320 }, payload: '{ "id": "M-1", "pagato": true }' },
      {
        id: 'm1',
        type: 'microservice',
        name: 'order-service',
        position: { x: 300, y: 120 },
        inputs: [
          { id: 'i1', name: 'ordini' },
          { id: 'i2', name: 'pagamenti' },
        ],
        outputs: [
          { id: 'o1', name: 'out' },
          { id: 'o2', name: 'errori' },
        ],
        sharedCode: ['const SOGLIA_IMPORTO = 500;', '', 'function chiaveOrdine(id) {', "  return 'ordine:' + id;", '}'].join('\n'),
        handlers: {
          i1: [
            'async (message, { emit, db, log }) => {',
            '  if (message.importo > SOGLIA_IMPORTO) {',
            "    emit('errori', { id: message.id, errore: 'importo troppo alto' });",
            '    return;',
            '  }',
            '  db.ordersDb.set(chiaveOrdine(message.id), message);',
            "  emit('out', { ...message, stato: 'nuovo' });",
            '}',
          ].join('\n'),
        },
      },
      { id: 'k1', type: 'topic', name: 'orders', position: { x: 620, y: 150 }, retention: 10 },
      {
        id: 'm2',
        type: 'microservice',
        name: 'notification-service',
        position: { x: 900, y: 40 },
        inputs: [{ id: 'i1', name: 'in' }],
        outputs: [{ id: 'o1', name: 'out' }],
        sharedCode: '',
        handlers: { i1: forward('notification-service') },
      },
      {
        id: 'm3',
        type: 'microservice',
        name: 'billing-service',
        position: { x: 900, y: 260 },
        inputs: [{ id: 'i1', name: 'in' }],
        outputs: [{ id: 'o1', name: 'out' }],
        sharedCode: '',
        handlers: { i1: forward('billing-service') },
      },
      { id: 'd1', type: 'database', name: 'ordersDb', position: { x: 320, y: 420 }, initialData: '{}' },
    ],
    edges: [
      { id: 'e1', kind: 'message', source: { nodeId: 't1', portId: 'out' }, target: { nodeId: 'm1', portId: 'i1' } },
      { id: 'e2', kind: 'message', source: { nodeId: 't2', portId: 'out' }, target: { nodeId: 'm1', portId: 'i1' } },
      { id: 'e3', kind: 'message', source: { nodeId: 't3', portId: 'out' }, target: { nodeId: 'm1', portId: 'i2' } },
      { id: 'e4', kind: 'message', source: { nodeId: 'm1', portId: 'o1' }, target: { nodeId: 'k1', portId: 'in' } },
      { id: 'e5', kind: 'message', source: { nodeId: 'k1', portId: 'out' }, target: { nodeId: 'm2', portId: 'i1' } },
      { id: 'e6', kind: 'message', source: { nodeId: 'k1', portId: 'out' }, target: { nodeId: 'm3', portId: 'i1' } },
      { id: 'e7', kind: 'database', source: { nodeId: 'm1', portId: 'db' }, target: { nodeId: 'd1', portId: 'db' } },
    ],
  };
}
