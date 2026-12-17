import { addEdge, createExampleDiagram, updateNode, type Diagram, type IntervalTriggerNode, type ManualTriggerNode } from '@ark-lab/architecture-model';
import { describe, expect, it } from 'vitest';
import { createSimState, fireTrigger, step } from './engine';
import { executeService } from './execute';
import type { HandlerExecutor, SimState } from './types';

const executor: HandlerExecutor = { run: executeService };
const texts = (s: SimState) => [...s.events].reverse().map((e) => e.text);

/** Esempio con il trigger manuale «pagamento» (t3) collegato anche a un endpoint di payment-gateway (m4). */
function withTriggerOn(endpointId: 'r1' | 'r2', payload: string): Diagram {
  let d = createExampleDiagram();
  d = updateNode<ManualTriggerNode>(d, 't3', { payload });
  return addEdge(d, { kind: 'rest', source: { nodeId: 't3', portId: 'out' }, target: { nodeId: 'm4', portId: endpointId } }).diagram;
}

async function fireAndStep(d: Diagram, steps: number) {
  let s = fireTrigger(d, createSimState(), 't3');
  for (let i = 0; i < steps; i++) s = await step(d, s, executor);
  return s;
}

describe('trigger collegati a un endpoint REST', () => {
  it('POST: il messaggio diventa il corpo e la funzione dell’endpoint scrive nel database', async () => {
    const d = withTriggerOn('r1', '{ "ordine": "P-$n", "importo": 80 }');
    const s = await fireAndStep(d, 2);
    const log = texts(s);
    expect(log).toContain('pagamento → payment-gateway  POST /pagamenti  {"ordine":"P-1","importo":80}');
    expect(log).toContain('payment-gateway → pagamento  201 Created  {"ordine":"P-1","esito":"autorizzato"}');
    expect(s.databases.d2).toEqual({ 'P-1': { ordine: 'P-1', importo: 80, esito: 'autorizzato' } });
    const edge = d.edges.find((e) => e.source.nodeId === 't3' && e.kind === 'rest')!;
    expect(s.edgeMessages[edge.id]).toHaveLength(1);
    expect(s.edgeActivity[edge.id]).toBe(s.time);
  });

  it('GET: i parametri del percorso vengono dai campi del messaggio, gli altri vanno in query', async () => {
    const d = withTriggerOn('r2', '{ "ordine": "nessuno", "formato": "breve" }');
    const s = await fireAndStep(d, 2);
    expect(texts(s)).toContain('pagamento → payment-gateway  GET /pagamenti/nessuno?formato=breve');
    expect(texts(s).some((t) => t.startsWith('payment-gateway → pagamento  404 Not Found'))).toBe(true);
  });

  it('un parametro mancante è un errore del trigger e non parte nessuna richiesta', async () => {
    const d = withTriggerOn('r2', '{ "id": "M-1" }');
    const s = await fireAndStep(d, 3);
    expect(s.nodeErrors.t3).toContain('il campo «ordine»');
    expect(texts(s).some((t) => t.startsWith('pagamento → payment-gateway  GET'))).toBe(false);
    // Il collegamento a messaggi dello stesso trigger funziona comunque.
    expect(texts(s).some((t) => t.startsWith('pagamento.out → order-service.pagamenti'))).toBe(true);
  });

  it('un trigger a intervallo invia la richiesta a ogni scatto', async () => {
    let d = createExampleDiagram();
    d = updateNode<IntervalTriggerNode>(d, 't1', { payload: '{ "ordine": "T-$n", "importo": 500 }', intervalMs: 500 });
    d = addEdge(d, { kind: 'rest', source: { nodeId: 't1', portId: 'out' }, target: { nodeId: 'm4', portId: 'r1' } }).diagram;
    let s = createSimState();
    for (let i = 0; i < 6; i++) s = await step(d, s, executor);
    const requests = texts(s).filter((t) => t.startsWith('tick-5s → payment-gateway  POST /pagamenti'));
    expect(requests.length).toBeGreaterThanOrEqual(2);
    expect(texts(s)).toContain('payment-gateway → tick-5s  201 Created  {"ordine":"T-1","esito":"da verificare"}');
  });
});
