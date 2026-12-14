import { describe, expect, it } from 'vitest';
import { validateConnection } from './connections';
import { exportDrawio } from './drawio';
import { createExampleDiagram } from './example';
import { endpointTemplate } from './factory';
import { addEndpoint, addNode, removeEndpoint, setHandler, updateEndpoint } from './operations';
import { endpointLabel, endpointPathError, getPorts } from './ports';
import { parseDiagram, serializeDiagram } from './serialization';
import type { MicroserviceNode } from './types';

const ref = (nodeId: string, portId: string) => ({ nodeId, portId });
const ms = (d: ReturnType<typeof createExampleDiagram>, id: string) => d.nodes.find((n) => n.id === id) as MicroserviceNode;

describe('chiamate REST nel modello', () => {
  const d = createExampleDiagram();

  it('ogni microservizio ha API REST e client REST', () => {
    const ports = getPorts(ms(d, 'm2')).map((p) => `${p.id}:${p.direction}`);
    expect(ports).toContain('api:api');
    expect(ports).toContain('http:http');
  });

  it('collega client REST → API REST, normalizzando il verso', () => {
    const expected = { ok: true, edge: { kind: 'rest', source: ref('m2', 'http'), target: ref('m1', 'api') } };
    expect(validateConnection(d, ref('m2', 'http'), ref('m1', 'api'))).toEqual(expected);
    expect(validateConnection(d, ref('m1', 'api'), ref('m2', 'http'))).toEqual(expected);
  });

  it('rifiuta le chiamate REST verso porte di altro tipo, a sé stessi e duplicate', () => {
    expect(validateConnection(d, ref('m2', 'http'), ref('m1', 'i1')).ok).toBe(false);
    expect(validateConnection(d, ref('m2', 'http'), ref('m3', 'http')).ok).toBe(false);
    expect(validateConnection(d, ref('m2', 'api'), ref('d1', 'db')).ok).toBe(false);
    expect(validateConnection(d, ref('m2', 'http'), ref('m2', 'api')).ok).toBe(false);
    expect(validateConnection(d, ref('m3', 'http'), ref('m4', 'api'))).toEqual({ ok: false, reason: 'Questo collegamento esiste già.' });
  });

  it('aggiunge, modifica ed elimina endpoint con la loro funzione', () => {
    const { diagram, nodeId } = addNode(d, 'microservice', { x: 0, y: 0 });
    expect(ms(diagram, nodeId).endpoints).toEqual([]);
    const a = addEndpoint(diagram, nodeId);
    const b = addEndpoint(a.diagram, nodeId);
    expect(ms(b.diagram, nodeId).endpoints).toEqual([
      { id: 'r1', method: 'GET', path: '/risorse' },
      { id: 'r2', method: 'GET', path: '/risorse-2' },
    ]);
    let next = updateEndpoint(b.diagram, nodeId, 'r1', { method: 'POST', path: '/ordini' });
    next = setHandler(next, nodeId, 'r1', endpointTemplate({ method: 'POST', path: '/ordini' }));
    expect(ms(next, nodeId).endpoints[0]).toEqual({ id: 'r1', method: 'POST', path: '/ordini' });
    expect(ms(next, nodeId).handlers.r1).toContain('status: 201');
    next = removeEndpoint(next, nodeId, 'r1');
    expect(ms(next, nodeId).endpoints.map((e) => e.id)).toEqual(['r2']);
    expect(ms(next, nodeId).handlers.r1).toBeUndefined();
  });

  it('valida i percorsi degli endpoint', () => {
    expect(endpointPathError('/')).toBeUndefined();
    expect(endpointPathError('/ordini/:id/righe')).toBeUndefined();
    expect(endpointPathError('/v1.2/ordini-aperti/')).toBeUndefined();
    expect(endpointPathError('ordini')).toMatch('iniziare');
    expect(endpointPathError('/ordini//x')).toMatch('vuoto');
    expect(endpointPathError('/ordini/:1d')).toMatch('Parametro');
    expect(endpointPathError('/ordini?x=1')).toMatch('Segmento');
    expect(endpointLabel({ method: 'GET', path: '/a' })).toBe('GET /a');
  });

  it('rilegge i diagrammi salvati prima degli endpoint REST', () => {
    const old = JSON.parse(serializeDiagram(d)) as { nodes: Record<string, unknown>[] };
    for (const n of old.nodes) delete n.endpoints;
    const parsed = parseDiagram(JSON.stringify(old));
    expect(ms(parsed, 'm1').endpoints).toEqual([]);
    expect(ms(parsed, 'm4').endpoints).toEqual([]);
  });

  it('rifiuta endpoint non validi', () => {
    const bad = JSON.parse(serializeDiagram(d)) as { nodes: Record<string, unknown>[] };
    bad.nodes.find((n) => n.id === 'm4')!.endpoints = [{ id: 'r1', method: 'FETCH', path: '/x' }];
    expect(() => parseDiagram(JSON.stringify(bad))).toThrow('endpoint');
  });

  it('esporta in draw.io API, client, endpoint e chiamate REST', () => {
    const xml = exportDrawio(d);
    expect(xml).toContain('id="p-m4-api"');
    expect(xml).toContain('id="p-m3-http"');
    expect(xml).toMatch(/id="e-e8"[^>]*strokeColor=#0284c7[^>]*source="p-m3-http" target="p-m4-api"/);
    expect(xml).toContain('&lt;b&gt;POST&lt;/b&gt; /pagamenti');
  });
});
