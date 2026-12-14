import { describe, expect, it } from 'vitest';
import { createExampleDiagram } from './example';
import { addEdge, addNode, addPort, removeNode, removePort, renamePort, setHandler } from './operations';
import type { MicroserviceNode } from './types';

const ms = (d: ReturnType<typeof createExampleDiagram>, id: string) => d.nodes.find((n) => n.id === id) as MicroserviceNode;

describe('operazioni sul diagramma', () => {
  it('aggiunge un microservizio senza funzioni con id e nome univoci', () => {
    const d = createExampleDiagram();
    const { diagram, nodeId } = addNode(d, 'microservice', { x: 1, y: 2 });
    expect(nodeId).toBe('n1');
    expect(ms(diagram, 'n1')).toMatchObject({ name: 'servizio-5', handlers: {}, position: { x: 1, y: 2 } });
    expect(d.nodes).toHaveLength(10); // immutabile
  });

  it('rinominando un input mantiene collegamenti e funzione', () => {
    const d = renamePort(createExampleDiagram(), 'm1', 'inputs', 'i1', 'nuovi-ordini');
    expect(ms(d, 'm1').inputs[0]).toEqual({ id: 'i1', name: 'nuovi-ordini' });
    expect(ms(d, 'm1').handlers.i1).toBeDefined();
    expect(d.edges.filter((e) => e.target.nodeId === 'm1' && e.target.portId === 'i1')).toHaveLength(2);
  });

  it('eliminando un input rimuove collegamenti e funzione', () => {
    const d = removePort(createExampleDiagram(), 'm1', 'inputs', 'i1');
    expect(ms(d, 'm1').inputs.map((p) => p.id)).toEqual(['i2']);
    expect(ms(d, 'm1').handlers.i1).toBeUndefined();
    expect(d.edges.some((e) => e.target.nodeId === 'm1' && e.target.portId === 'i1')).toBe(false);
  });

  it('aggiunge porte con id stabili e nomi liberi', () => {
    const { diagram, portId } = addPort(createExampleDiagram(), 'm1', 'outputs');
    expect(portId).toBe('o3');
    expect(ms(diagram, 'm1').outputs.at(-1)).toEqual({ id: 'o3', name: 'out1' });
  });

  it('crea e rimuove funzioni', () => {
    let d = setHandler(createExampleDiagram(), 'm1', 'i2', 'async () => {}');
    expect(ms(d, 'm1').handlers.i2).toBe('async () => {}');
    d = setHandler(d, 'm1', 'i2', null);
    expect('i2' in ms(d, 'm1').handlers).toBe(false);
  });

  it('eliminando un componente elimina i suoi collegamenti; i nuovi collegamenti hanno id univoci', () => {
    const d = removeNode(createExampleDiagram(), 'k1');
    expect(d.edges.some((e) => e.source.nodeId === 'k1' || e.target.nodeId === 'k1')).toBe(false);
    const { edgeId } = addEdge(d, { kind: 'message', source: { nodeId: 'm1', portId: 'o1' }, target: { nodeId: 'm2', portId: 'i1' } });
    expect(edgeId).toBe('e4');
  });
});
