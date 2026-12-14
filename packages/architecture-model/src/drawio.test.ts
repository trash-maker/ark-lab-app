import { describe, expect, it } from 'vitest';
import { drawioIds, drawioNodeSize, exportDrawio } from './drawio';
import { createExampleDiagram } from './example';
import { addNode } from './operations';
import type { Diagram, MicroserviceNode } from './types';

const ids = (xml: string) => [...xml.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
const refs = (xml: string, name: 'source' | 'target' | 'parent') =>
  [...xml.matchAll(new RegExp(`\\s${name}="([^"]*)"`, 'g'))].map((m) => m[1]);

describe('export draw.io', () => {
  const diagram = createExampleDiagram();
  const xml = exportDrawio(diagram);

  it('produce un mxfile con le celle radice', () => {
    expect(xml.startsWith('<mxfile host="Ark Lab"')).toBe(true);
    expect(xml).toContain(`<diagram id="ark-lab" name="${diagram.name}">`);
    expect(xml).toContain('<mxCell id="0" />');
    expect(xml).toContain('<mxCell id="1" parent="0" />');
    expect(xml.trimEnd().endsWith('</mxfile>')).toBe(true);
  });

  it('usa id univoci e riferimenti a celle esistenti', () => {
    const all = ids(xml);
    expect(new Set(all).size).toBe(all.length);
    const known = new Set(all);
    for (const ref of [...refs(xml, 'source'), ...refs(xml, 'target'), ...refs(xml, 'parent')]) {
      expect(known.has(ref), ref).toBe(true);
    }
  });

  it('crea una forma per ogni componente e un collegamento per ogni arco, da porta a porta', () => {
    for (const node of diagram.nodes) expect(xml).toContain(`id="${drawioIds.node(node.id)}"`);
    for (const edge of diagram.edges) {
      const source = drawioIds.port(edge.source.nodeId, edge.source.portId);
      const target = drawioIds.port(edge.target.nodeId, edge.target.portId);
      expect(xml).toMatch(new RegExp(`id="${drawioIds.edge(edge.id)}"[^>]*source="${source}" target="${target}"`));
    }
  });

  it('distingue i collegamenti ai database (tratteggiati, senza freccia)', () => {
    const dbEdge = diagram.edges.find((e) => e.kind === 'database')!;
    const msgEdge = diagram.edges.find((e) => e.kind === 'message')!;
    const styleOf = (id: string) => xml.match(new RegExp(`id="${drawioIds.edge(id)}" value="" style="([^"]*)"`))![1];
    expect(styleOf(dbEdge.id)).toContain('dashed=1');
    expect(styleOf(dbEdge.id)).toContain('endArrow=none');
    expect(styleOf(msgEdge.id)).toContain('endArrow=block');
  });

  it('porta il codice delle funzioni nei tooltip', () => {
    const ms = diagram.nodes.find((n): n is MicroserviceNode => n.type === 'microservice')!;
    const [inputId, code] = Object.entries(ms.handlers)[0]!;
    const firstLine = code.split('\n')[0]!.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    expect(xml).toContain(`id="${drawioIds.label(ms.id, inputId)}"`);
    expect(xml).toContain(firstLine);
  });

  it('segnala gli input senza funzione', () => {
    const { diagram: d, nodeId } = addNode(createExampleDiagram(), 'microservice', { x: 0, y: 0 });
    const out = exportDrawio(d);
    expect(out).toContain('nessuna funzione, i messaggi vengono ignorati');
    const port = (d.nodes.find((n) => n.id === nodeId) as MicroserviceNode).inputs[0]!;
    expect(out).toMatch(new RegExp(`id="${drawioIds.port(nodeId, port.id)}"><mxCell style="[^"]*dashed=1`));
  });

  it('esegue l\'escape di nomi e codice', () => {
    const d: Diagram = {
      version: 1,
      name: 'A & B "<test>"',
      nodes: [{ id: 'd', type: 'database', name: '<db> & co', position: { x: 0, y: 0 }, initialData: '[{"a":"<b>"}]\n' }],
      edges: [],
    };
    const out = exportDrawio(d);
    expect(out).toContain('name="A &amp; B &quot;&lt;test&gt;&quot;"');
    // Nome nell'etichetta HTML: escape HTML e poi XML.
    expect(out).toContain('&amp;lt;db&amp;gt; &amp;amp; co');
    expect(out).toContain('tooltip="Dati iniziali:&#10;[{&quot;a&quot;:&quot;&lt;b&gt;&quot;}]&#10;"');
    expect(out).not.toMatch(/<db>|<b>"/);
  });

  it('ignora i collegamenti verso componenti inesistenti', () => {
    const d = createExampleDiagram();
    d.edges.push({ id: 'x', kind: 'message', source: { nodeId: 'nope', portId: 'out' }, target: { nodeId: d.nodes[0]!.id, portId: 'in' } });
    expect(exportDrawio(d)).not.toContain('id="e-x"');
  });

  it('dimensiona i microservizi in base al numero di porte', () => {
    const ms = diagram.nodes.find((n): n is MicroserviceNode => n.type === 'microservice')!;
    const more = { ...ms, inputs: [...ms.inputs, { id: 'z1', name: 'a' }, { id: 'z2', name: 'b' }, { id: 'z3', name: 'c' }] };
    expect(drawioNodeSize(more).height).toBeGreaterThan(drawioNodeSize(ms).height);
  });
});
