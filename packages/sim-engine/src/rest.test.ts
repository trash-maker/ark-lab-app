import {
  addEdge,
  addEndpoint,
  addNode,
  createExampleDiagram,
  setHandler,
  updateEndpoint,
  type Diagram,
} from '@ark-lab/architecture-model';
import { describe, expect, it } from 'vitest';
import { createSimState, executionScope, fireTrigger, step } from './engine';
import { executeService, matchPath, MAX_CALL_DEPTH } from './execute';
import type { HandlerExecutor, SimState } from './types';

const executor: HandlerExecutor = { run: executeService };

async function run(diagram: Diagram, state: SimState, steps: number) {
  let s = state;
  for (let i = 0; i < steps; i++) s = await step(diagram, s, executor);
  return s;
}

const texts = (s: SimState) => [...s.events].reverse().map((e) => e.text);

/** Diagramma minimo: trigger → caller.in; caller —REST→ endpoint di api (con database). */
function restDiagram(
  callerCode: string,
  endpoints: { method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; path: string; code?: string; linked?: false }[],
) {
  let d: Diagram = { version: 1, name: 'rest', nodes: [], edges: [] };
  d = addNode(d, 'manualTrigger', { x: 0, y: 0 }).diagram; // n1
  d = addNode(d, 'microservice', { x: 0, y: 0 }).diagram; // n2: caller
  d = addNode(d, 'microservice', { x: 0, y: 0 }).diagram; // n3: api
  d = addNode(d, 'database', { x: 0, y: 0 }).diagram; // n4
  d = {
    ...d,
    nodes: d.nodes.map((n) => (n.id === 'n2' ? { ...n, name: 'caller' } : n.id === 'n3' ? { ...n, name: 'api' } : n.id === 'n4' ? { ...n, name: 'store' } : n)),
  };
  d = addEdge(d, { kind: 'message', source: { nodeId: 'n1', portId: 'out' }, target: { nodeId: 'n2', portId: 'i1' } }).diagram;
  d = addEdge(d, { kind: 'database', source: { nodeId: 'n3', portId: 'db' }, target: { nodeId: 'n4', portId: 'db' } }).diagram;
  d = setHandler(d, 'n2', 'i1', callerCode);
  for (const e of endpoints) {
    const added = addEndpoint(d, 'n3');
    d = updateEndpoint(added.diagram, 'n3', added.endpointId, { method: e.method, path: e.path });
    if (e.code) d = setHandler(d, 'n3', added.endpointId, e.code);
    if (e.linked !== false) {
      d = addEdge(d, { kind: 'rest', source: { nodeId: 'n2', portId: 'http' }, target: { nodeId: 'n3', portId: added.endpointId } }).diagram;
    }
  }
  return d;
}

async function fire(d: Diagram) {
  return step(d, fireTrigger(d, createSimState(), 'n1'), executor);
}

describe('matchPath', () => {
  it('estrae i parametri e ignora la barra finale', () => {
    expect(matchPath('/ordini/:id', '/ordini/42')).toEqual({ id: '42' });
    expect(matchPath('/ordini/:id/righe/:n', '/ordini/A%2FB/righe/3/')).toEqual({ id: 'A/B', n: '3' });
    expect(matchPath('/', '/')).toEqual({});
    expect(matchPath('/ordini/:id', '/ordini')).toBeUndefined();
    expect(matchPath('/ordini', '/clienti')).toBeUndefined();
  });
});

describe('chiamate REST nella simulazione', () => {
  it('nel diagramma d’esempio billing-service chiede il pagamento a payment-gateway', async () => {
    const d = createExampleDiagram();
    const s = await run(d, createSimState(), 7);
    const log = texts(s);
    expect(log).toContain('billing-service → payment-gateway  POST /pagamenti  {"ordine":"T-1","importo":120}');
    expect(log).toContain('payment-gateway → billing-service  201 Created  {"ordine":"T-1","esito":"autorizzato"}');
    expect(log).toContain('billing-service: pagamento T-1: 201 autorizzato');
    expect(s.databases.d2).toEqual({ 'T-1': { ordine: 'T-1', importo: 120, esito: 'autorizzato' } });
    expect(s.edgeMessages.e8?.[0]?.message).toEqual({
      richiesta: 'POST /pagamenti',
      body: { ordine: 'T-1', importo: 120 },
      status: 201,
      risposta: { ordine: 'T-1', esito: 'autorizzato' },
    });
    // La risposta arriva prima che billing-service emetta il suo messaggio.
    const request = log.indexOf('billing-service → payment-gateway  POST /pagamenti  {"ordine":"T-1","importo":120}');
    expect(request).toBeLessThan(log.indexOf('billing-service: pagamento T-1: 201 autorizzato'));
  });

  it('passa parametri, query e body; GET legge ciò che POST ha scritto', async () => {
    const d = restDiagram(
      [
        'async (m, { http, log }) => {',
        "  const created = await http.post('api', '/ordini', { id: 'A1', qta: 2 });",
        "  const read = await http.get('api', '/ordini/A1?campi=qta');",
        "  log(created.status, read.status, read.body);",
        '}',
      ].join('\n'),
      [
        { method: 'POST', path: '/ordini', code: "async (req, { db }) => { db.store.set(req.body.id, req.body); return { status: 201, body: { id: req.body.id } }; }" },
        { method: 'GET', path: '/ordini/:id', code: "async (req, { db }) => ({ ordine: db.store.get(req.params.id), query: req.query })" },
      ],
    );
    const s = await fire(d);
    expect(texts(s)).toContain('caller: 201 200 {"ordine":{"id":"A1","qta":2},"query":{"campi":"qta"}}');
  });

  it('risponde 404, 405 e 501 senza far fallire il chiamante', async () => {
    const d = restDiagram(
      "async (m, { http, log }) => { for (const [mth, p] of [['get', '/nulla'], ['delete', '/ordini'], ['post', '/ordini']]) log((await http[mth]('api', p)).status); }",
      [{ method: 'POST', path: '/ordini' }],
    );
    const s = await fire(d);
    expect(texts(s).filter((t) => t.startsWith('caller: '))).toEqual(['caller: 404', 'caller: 405', 'caller: 501']);
    expect(s.nodeErrors.n2).toBeUndefined();
  });

  it('chiamare un endpoint non collegato è un errore del chiamante', async () => {
    const d = restDiagram("async (m, { http, log }) => { log((await http.post('api', '/ordini', {})).status); await http.get('api', '/ordini/7'); }", [
      { method: 'POST', path: '/ordini', code: 'async () => ({ status: 201 })' },
      { method: 'GET', path: '/ordini/:id', code: 'async () => ({})', linked: false },
    ]);
    const s = await fire(d);
    expect(texts(s)).toContain('caller: 201');
    expect(s.nodeErrors.n2).toBe(
      "http.get(): GET /ordini/:id di api non è collegato a caller: collega «chiamate REST» a quell'endpoint.",
    );
    expect(d.edges.filter((e) => e.kind === 'rest' && s.edgeMessages[e.id]).length).toBe(1);
  });

  it('un errore nell’endpoint diventa una risposta 500 e un errore del servizio chiamato', async () => {
    const d = restDiagram("async (m, { http, log }) => { const r = await http.get('api', '/x'); log(r.status, r.body.errore); }", [
      { method: 'GET', path: '/x', code: "async () => { throw new Error('database non raggiungibile'); }" },
    ]);
    const s = await fire(d);
    expect(texts(s)).toContain('api GET /x: database non raggiungibile');
    expect(texts(s)).toContain('caller: 500 database non raggiungibile');
    expect(s.nodeErrors.n3).toBe('database non raggiungibile');
    expect(s.nodeErrors.n2).toBeUndefined();
  });

  it('se il chiamante fallisce dopo la chiamata, gli effetti del servizio chiamato restano', async () => {
    const d = restDiagram("async (m, { http }) => { await http.post('api', '/ordini', { id: 'B2' }); throw new Error('dopo'); }", [
      { method: 'POST', path: '/ordini', code: "async (req, { db }) => { db.store.set(req.body.id, req.body); return { status: 201 }; }" },
    ]);
    const s = await fire(d);
    expect(s.databases.n4).toEqual({ B2: { id: 'B2' } });
    expect(s.nodeErrors.n2).toBe('dopo');
  });

  it('il chiamante vede le scritture confermate dal servizio chiamato', async () => {
    let d = restDiagram(
      "async (m, { http, db, log }) => { db.store.set('mio', 1); await http.post('api', '/w', {}); log(JSON.stringify(db.store.read())); }",
      [{ method: 'POST', path: '/w', code: "async (req, { db }) => { db.store.set('suo', 2); return { status: 204 }; }" }],
    );
    // Anche il chiamante usa lo stesso database.
    d = addEdge(d, { kind: 'database', source: { nodeId: 'n2', portId: 'db' }, target: { nodeId: 'n4', portId: 'db' } }).diagram;
    const s = await fire(d);
    expect(texts(s)).toContain('caller: {"mio":1,"suo":2}');
    expect(s.databases.n4).toEqual({ suo: 2, mio: 1 });
  });

  it('interrompe i cicli di chiamate oltre la profondità massima', async () => {
    let d = restDiagram("async (m, { http, log }) => { const r = await http.get('api', '/ping'); log(r.status, r.body.errore); }", [
      { method: 'GET', path: '/ping', code: "async (req, { http }) => (await http.get('caller', '/ping')).body" },
    ]);
    const added = addEndpoint(d, 'n2');
    d = updateEndpoint(added.diagram, 'n2', added.endpointId, { path: '/ping' });
    d = addEdge(d, { kind: 'rest', source: { nodeId: 'n3', portId: 'http' }, target: { nodeId: 'n2', portId: added.endpointId } }).diagram;
    d = setHandler(d, 'n2', added.endpointId, "async (req, { http }) => { const r = await http.get('api', '/ping'); return { status: r.status, body: r.body }; }");
    const s = await fire(d);
    expect(texts(s).some((t) => t.includes(`troppe chiamate annidate (massimo ${MAX_CALL_DEPTH})`))).toBe(true);
    expect(s.nodeErrors.n2).toBeUndefined();
  });

  it('include nel contesto solo i servizi raggiungibili via REST e i loro database', () => {
    const d = createExampleDiagram();
    const scope = executionScope(d, createSimState(), 'm3');
    expect(Object.keys(scope.services).sort()).toEqual(['m3', 'm4']);
    expect(scope.services.m3?.calls).toEqual({ 'payment-gateway': { id: 'm4', endpoints: ['r1'] } });
    expect(scope.services.m4?.databases).toEqual({ paymentsDb: 'd2' });
    expect(Object.keys(scope.databases)).toEqual(['d2']);
  });
});
