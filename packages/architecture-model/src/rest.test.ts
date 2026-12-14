import { describe, expect, it } from 'vitest';
import { validateConnection } from './connections';
import { exportDrawio } from './drawio';
import { createExampleDiagram } from './example';
import { callSnippet, endpointTemplate, handlerTemplate, restTargets } from './factory';
import { addEndpoint, addNode, removeEndpoint, setHandler, updateEndpoint } from './operations';
import { endpointLabel, endpointPathError, getPorts } from './ports';
import { parseDiagram, serializeDiagram } from './serialization';
import type { MicroserviceNode } from './types';

const ref = (nodeId: string, portId: string) => ({ nodeId, portId });
const ms = (d: ReturnType<typeof createExampleDiagram>, id: string) => d.nodes.find((n) => n.id === id) as MicroserviceNode;

describe('chiamate REST nel modello', () => {
  const d = createExampleDiagram();

  it('gli endpoint sono porte a sinistra, «chiamate REST» a destra', () => {
    const ports = getPorts(ms(d, 'm4')).map((p) => `${p.id}:${p.direction}:${p.name}`);
    expect(ports).toContain('r1:endpoint:POST /pagamenti');
    expect(ports).toContain('r2:endpoint:GET /pagamenti/:ordine');
    expect(ports).toContain('http:http:chiamate REST');
    expect(ports.some((p) => p.startsWith('api:'))).toBe(false);
  });

  it('collega «chiamate REST» → endpoint, normalizzando il verso', () => {
    const expected = { ok: true, edge: { kind: 'rest', source: ref('m2', 'http'), target: ref('m4', 'r2') } };
    expect(validateConnection(d, ref('m2', 'http'), ref('m4', 'r2'))).toEqual(expected);
    expect(validateConnection(d, ref('m4', 'r2'), ref('m2', 'http'))).toEqual(expected);
  });

  it('rifiuta le chiamate REST verso porte di altro tipo, a sé stessi e duplicate', () => {
    expect(validateConnection(d, ref('m2', 'http'), ref('m1', 'i1')).ok).toBe(false);
    expect(validateConnection(d, ref('m2', 'http'), ref('m3', 'http')).ok).toBe(false);
    expect(validateConnection(d, ref('m4', 'r1'), ref('d1', 'db')).ok).toBe(false);
    expect(validateConnection(d, ref('m4', 'r1'), ref('m3', 'o1')).ok).toBe(false);
    expect(validateConnection(d, ref('m4', 'http'), ref('m4', 'r1')).ok).toBe(false);
    expect(validateConnection(d, ref('m3', 'http'), ref('m4', 'r1'))).toEqual({ ok: false, reason: 'Questo collegamento esiste già.' });
  });

  it('elimina con l’endpoint anche le chiamate REST collegate', () => {
    const next = removeEndpoint(d, 'm4', 'r1');
    expect(next.edges.some((e) => e.id === 'e8')).toBe(false);
    expect(next.edges).toHaveLength(d.edges.length - 1);
    const renamed = updateEndpoint(d, 'm4', 'r1', { path: '/pagamenti-nuovi' });
    expect(renamed.edges.find((e) => e.id === 'e8')?.target).toEqual(ref('m4', 'r1'));
  });

  it('suggerisce il codice per chiamare gli endpoint collegati', () => {
    expect(restTargets(d, 'm3').map((t) => `${t.service} ${t.endpoint.method} ${t.endpoint.path}`)).toEqual(['payment-gateway POST /pagamenti']);
    expect(callSnippet('payment-gateway', { method: 'POST', path: '/pagamenti' })).toBe(
      "const res = await http.post('payment-gateway', '/pagamenti', { /* corpo */ });",
    );
    expect(callSnippet('payment-gateway', { method: 'GET', path: '/pagamenti/:ordine' })).toBe(
      "const res = await http.get('payment-gateway', `/pagamenti/${encodeURIComponent(ordine)}`);",
    );
    const code = handlerTemplate(ms(d, 'm3'), 'in', restTargets(d, 'm3'));
    expect(code).toContain("  // const res = await http.post('payment-gateway', '/pagamenti'");
    expect(endpointTemplate({ method: 'GET', path: '/x' })).not.toContain('//');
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
    const before = old as { nodes: Record<string, unknown>[]; edges: { kind: string }[] };
    for (const n of before.nodes) delete n.endpoints;
    before.edges = before.edges.filter((e) => e.kind !== 'rest');
    const parsed = parseDiagram(JSON.stringify(old));
    expect(ms(parsed, 'm1').endpoints).toEqual([]);
    expect(ms(parsed, 'm4').endpoints).toEqual([]);
  });

  it('rifiuta endpoint non validi', () => {
    const bad = JSON.parse(serializeDiagram(d)) as { nodes: Record<string, unknown>[] };
    bad.nodes.find((n) => n.id === 'm4')!.endpoints = [{ id: 'r1', method: 'FETCH', path: '/x' }];
    expect(() => parseDiagram(JSON.stringify(bad))).toThrow('endpoint');
  });

  it('rifiuta chiamate REST verso endpoint inesistenti', () => {
    const bad = JSON.parse(serializeDiagram(d)) as { edges: { id: string; target: { portId: string } }[] };
    bad.edges.find((e) => e.id === 'e8')!.target.portId = 'api';
    expect(() => parseDiagram(JSON.stringify(bad))).toThrow('endpoint esistente');
  });

  it('esporta in draw.io endpoint e chiamate REST come rombi', () => {
    const xml = exportDrawio(d);
    expect(xml).not.toContain('p-m4-api');
    expect(xml).toMatch(/<mxCell style="[^"]*shape=rhombus[^"]*"[^>]*>[^]*?<\/mxCell><\/UserObject>/);
    expect(xml).toMatch(/id="p-m4-r1"/);
    expect(xml).toMatch(/id="p-m3-http"/);
    expect(xml).toMatch(/id="e-e8"[^>]*strokeColor=#0284c7[^>]*source="p-m3-http" target="p-m4-r1"/);
    expect(xml).toContain('&lt;b&gt;POST&lt;/b&gt; /pagamenti');
  });
});
