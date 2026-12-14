import { createExampleDiagram, type Diagram, type MicroserviceNode } from '@ark-lab/architecture-model';
import { describe, expect, it } from 'vitest';
import { createSimState, fireTrigger, step, TICK_MS } from './engine';
import { executeService } from './execute';
import type { ExecutionRequest, HandlerExecutor, ServiceContext, SimState } from './types';

const executor: HandlerExecutor = { run: executeService };

async function run(diagram: Diagram, state: SimState, steps: number) {
  let s = state;
  for (let i = 0; i < steps; i++) s = await step(diagram, s, executor);
  return s;
}

describe('simulazione del diagramma d’esempio', () => {
  it('trigger a intervallo → servizio → database e topic → ascoltatori', async () => {
    const d = createExampleDiagram();
    const s = await run(d, createSimState(), 5);
    expect(s.time).toBe(5 * TICK_MS);
    expect(s.databases.d1).toEqual({ 'ordine:T-1': { id: 'T-1', importo: 120 } });
    expect(s.topicMessages.k1?.[0]?.message).toEqual({ id: 'T-1', importo: 120, stato: 'nuovo' });
    const texts = s.events.map((e) => e.text);
    expect(texts).toContain('notification-service: notification-service elabora T-1');
    expect(texts).toContain('billing-service: pagamento T-1: 201 autorizzato');
  });

  it('usa l’output errori sopra la soglia e non scrive nel database', async () => {
    const d = createExampleDiagram();
    let s = fireTrigger(d, createSimState(), 't2');
    s = await step(d, s, executor); // tick-5s scatta, consegna nuovo-ordine
    expect(s.events.some((e) => e.text.startsWith('order-service.errori → (nessun collegamento)'))).toBe(true);
    expect(s.databases.d1).toBeUndefined();
  });

  it('ignora i messaggi sugli input senza funzione', async () => {
    const d = createExampleDiagram();
    let s = fireTrigger(d, createSimState(), 't3');
    s = await step(d, s, executor);
    expect(s.events[0]).toMatchObject({ kind: 'ignored', text: 'order-service.pagamenti: nessuna funzione, messaggio ignorato' });
  });

  it('fa scattare i trigger a intervallo ogni intervalMs', async () => {
    const d = createExampleDiagram();
    const s = await run(d, createSimState(), 21);
    expect(s.triggerCounts.t1).toBe(3); // 0.5 s, 5.5 s, 10.5 s
  });

  it('registra gli errori del codice senza applicare emissioni né scritture', async () => {
    const d = createExampleDiagram();
    const ms = d.nodes.find((n) => n.id === 'm1') as MicroserviceNode;
    ms.handlers.i1 = "async (m, { emit, db }) => { db.ordersDb.set('x', 1); emit('out', m); throw new Error('boom'); }";
    const s = await run(d, createSimState(), 2);
    expect(s.nodeErrors.m1).toBe('boom');
    expect(s.databases.d1).toBeUndefined();
    expect(s.queue).toHaveLength(0);
  });
});

describe('executeService: un solo microservizio', () => {
  const service = (code: string, sharedCode = ''): ExecutionRequest => {
    const ctx: ServiceContext = {
      id: 's',
      name: 'svc',
      sharedCode,
      handlers: { i1: code },
      endpoints: [],
      outputs: ['out'],
      databases: { store: 'd' },
      calls: {},
    };
    return { entry: { serviceId: 's', inputId: 'i1', inputName: 'in', message: { a: 1 } }, services: { s: ctx }, databases: { d: { k: 1 } } };
  };
  const errorOf = async (code: string) => (await executeService(service(code))).trace.find((t) => t.type === 'done')?.error;

  it('offre get, set, read e write sul database', async () => {
    const r = await executeService(
      service("(m, { db, emit }) => { const v = db.store.get('k'); db.store.set('k', v + 1); emit('out', db.store.read()); db.store.write({ nuovo: true }); }"),
    );
    expect(r.trace).toEqual([
      { type: 'database', serviceId: 's', databaseId: 'd', database: 'store', op: 'set', key: 'k' },
      { type: 'database', serviceId: 's', databaseId: 'd', database: 'store', op: 'write' },
      { type: 'emit', serviceId: 's', output: 'out', message: { k: 2 } },
      { type: 'done', serviceId: 's', label: 'svc.in' },
    ]);
    expect(r.databases).toEqual({ d: { nuovo: true } });
  });

  it('segnala output inesistenti, errori di sintassi e codice che non è una funzione', async () => {
    expect(await errorOf("(m, { emit }) => emit('nope', m)")).toContain('«nope» non esiste');
    expect(await errorOf('(m) => {')).toContain('sintassi');
    expect(await errorOf('42')).toContain('deve essere una funzione');
  });

  it('rende disponibile il codice comune', async () => {
    const r = await executeService(service("(m, { emit }) => emit('out', K)", 'const K = 7;'));
    expect(r.trace).toContainEqual({ type: 'emit', serviceId: 's', output: 'out', message: 7 });
  });

  it('non conferma scritture né messaggi se la funzione fallisce, ma conserva i log', async () => {
    const r = await executeService(service("(m, { db, emit, log }) => { log('prima'); db.store.set('x', 1); emit('out', m); throw new Error('boom'); }"));
    expect(r.trace).toEqual([
      { type: 'log', serviceId: 's', text: 'prima' },
      { type: 'done', serviceId: 's', label: 'svc.in', error: 'boom' },
    ]);
    expect(r.databases).toEqual({});
  });

  it('rifiuta le chiamate verso servizi non collegati', async () => {
    expect(await errorOf("async (m, { http }) => { await http.get('altro', '/x'); }")).toContain('non è collegato a «altro»');
  });
});
