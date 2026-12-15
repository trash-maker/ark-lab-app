import { describe, expect, it } from 'vitest';
import { createEmptyDiagram, createExampleDiagram } from './example';
import { addNode } from './operations';
import { parseDiagram, serializeDiagram } from './serialization';

describe('diagrammi di partenza', () => {
  it('il diagramma vuoto non ha componenti né collegamenti e si salva e rilegge', () => {
    const empty = createEmptyDiagram();
    expect(empty).toMatchObject({ name: 'Nuovo diagramma', nodes: [], edges: [] });
    expect(parseDiagram(serializeDiagram(empty))).toEqual(empty);
    expect(createEmptyDiagram('Pagamenti').name).toBe('Pagamenti');
  });

  it('nel diagramma vuoto i nuovi componenti partono dai primi id e nomi', () => {
    const { diagram, nodeId } = addNode(createEmptyDiagram(), 'microservice', { x: 0, y: 0 });
    expect(nodeId).toBe('n1');
    expect(diagram.nodes[0]?.name).toBe('servizio-1');
  });

  it('l’esempio si salva e rilegge senza perdite', () => {
    const example = createExampleDiagram();
    expect(parseDiagram(serializeDiagram(example))).toEqual(example);
  });
});
