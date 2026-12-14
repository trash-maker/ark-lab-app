import { describe, expect, it } from 'vitest';
import { validateConnection } from './connections';
import { createExampleDiagram } from './example';
import { parseDiagram, serializeDiagram } from './serialization';

const d = createExampleDiagram();
const ref = (nodeId: string, portId: string) => ({ nodeId, portId });

describe('validateConnection', () => {
  it('accetta trigger → ingresso di microservizio', () => {
    const r = validateConnection(d, ref('t1', 'out'), ref('m2', 'i1'));
    expect(r).toEqual({ ok: true, edge: { kind: 'message', source: ref('t1', 'out'), target: ref('m2', 'i1') } });
  });

  it('normalizza il verso se si parte dall’ingresso', () => {
    const r = validateConnection(d, ref('k1', 'in'), ref('m2', 'o1'));
    expect(r.ok && r.edge.source).toEqual(ref('m2', 'o1'));
  });

  it('accetta microservizio → microservizio', () => {
    expect(validateConnection(d, ref('m2', 'o1'), ref('m3', 'i1')).ok).toBe(true);
  });

  it('rifiuta topic → topic', () => {
    const d2 = { ...d, nodes: [...d.nodes, { id: 'k2', type: 'topic' as const, name: 'altro', position: { x: 0, y: 0 }, retention: 5 }] };
    expect(validateConnection(d2, ref('k1', 'out'), ref('k2', 'in'))).toEqual({ ok: false, reason: 'Un topic può inviare solo a microservizi.' });
  });

  it('rifiuta uscita → uscita e autocollegamenti', () => {
    expect(validateConnection(d, ref('m2', 'o1'), ref('m3', 'o1')).ok).toBe(false);
    expect(validateConnection(d, ref('m2', 'o1'), ref('m2', 'i1')).ok).toBe(false);
  });

  it('collega database solo a microservizi, normalizzando il verso', () => {
    expect(validateConnection(d, ref('d1', 'db'), ref('m2', 'db'))).toEqual({
      ok: true,
      edge: { kind: 'database', source: ref('m2', 'db'), target: ref('d1', 'db') },
    });
    expect(validateConnection(d, ref('d1', 'db'), ref('k1', 'in')).ok).toBe(false);
  });

  it('rifiuta i duplicati', () => {
    expect(validateConnection(d, ref('t1', 'out'), ref('m1', 'i1'))).toEqual({ ok: false, reason: 'Questo collegamento esiste già.' });
  });
});

describe('serializzazione', () => {
  it('rilegge ciò che scrive', () => {
    expect(parseDiagram(serializeDiagram(d))).toEqual(d);
  });

  it('segnala JSON e strutture non valide', () => {
    expect(() => parseDiagram('{')).toThrow('JSON valido');
    expect(() => parseDiagram('{"version":2}')).toThrow('Versione');
    expect(() => parseDiagram(JSON.stringify({ ...d, edges: [{ ...d.edges[0], target: { nodeId: 'x', portId: 'in' } }] }))).toThrow('inesistente');
  });
});
