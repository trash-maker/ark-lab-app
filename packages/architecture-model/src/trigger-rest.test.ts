import { describe, expect, it } from 'vitest';
import { validateConnection } from './connections';
import { exportDrawio } from './drawio';
import { createExampleDiagram } from './example';
import { addEdge } from './operations';
import { buildTriggerRequest } from './rest-request';
import { parseDiagram, serializeDiagram } from './serialization';

const ref = (nodeId: string, portId: string) => ({ nodeId, portId });

describe('trigger collegati a un endpoint REST', () => {
  const d = createExampleDiagram();

  it('collega l’uscita di un trigger a un endpoint, in entrambi i versi', () => {
    const expected = { ok: true, edge: { kind: 'rest', source: ref('t3', 'out'), target: ref('m4', 'r2') } };
    expect(validateConnection(d, ref('t3', 'out'), ref('m4', 'r2'))).toEqual(expected);
    expect(validateConnection(d, ref('m4', 'r2'), ref('t3', 'out'))).toEqual(expected);
  });

  it('un trigger non si collega a «chiamate REST» e un endpoint non riceve da un topic', () => {
    expect(validateConnection(d, ref('t3', 'out'), ref('m4', 'http')).ok).toBe(false);
    expect(validateConnection(d, ref('k1', 'out'), ref('m4', 'r1')).ok).toBe(false);
  });

  it('salva, rilegge ed esporta il collegamento', () => {
    const next = addEdge(d, { kind: 'rest', source: ref('t3', 'out'), target: ref('m4', 'r2') }).diagram;
    expect(parseDiagram(serializeDiagram(next))).toEqual(next);
    expect(exportDrawio(next)).toMatch(/source="p-t3-out" target="p-m4-r2"/);
    const bad = JSON.parse(serializeDiagram(next)) as { edges: { kind: string; source: { nodeId: string; portId: string } }[] };
    bad.edges.find((e) => e.kind === 'rest' && e.source.nodeId === 't3')!.source.portId = 'altro';
    expect(() => parseDiagram(JSON.stringify(bad))).toThrow('da un trigger');
  });
});

describe('buildTriggerRequest', () => {
  it('POST: il messaggio è il corpo e i parametri vengono dai suoi campi', () => {
    expect(buildTriggerRequest({ method: 'POST', path: '/ordini/:id/righe' }, { id: 'A 1', qta: 2 })).toEqual({
      ok: true,
      method: 'POST',
      path: '/ordini/A%201/righe',
      body: { id: 'A 1', qta: 2 },
      usedFields: ['id'],
    });
  });

  it('GET: niente corpo, i campi semplici rimasti diventano query string', () => {
    expect(buildTriggerRequest({ method: 'GET', path: '/pagamenti/:ordine' }, { ordine: 'M-1', dettagli: true, x: { y: 1 } })).toMatchObject({
      ok: true,
      path: '/pagamenti/M-1?dettagli=true',
      body: null,
    });
    expect(buildTriggerRequest({ method: 'DELETE', path: '/cache' }, 'tutto')).toMatchObject({ ok: true, path: '/cache', body: null });
  });

  it('segnala un parametro mancante o non semplice', () => {
    const result = buildTriggerRequest({ method: 'GET', path: '/pagamenti/:ordine' }, { id: 'M-1' });
    expect(result).toEqual({ ok: false, error: expect.stringContaining('il campo «ordine»') });
    expect(buildTriggerRequest({ method: 'PUT', path: '/x/:id' }, { id: { a: 1 } }).ok).toBe(false);
  });
});
