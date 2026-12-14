import type { ArchitectureNode, MicroserviceNode } from './types';

/** Id fissi delle porte dei componenti diversi dai microservizi. */
export const PORT_IN = 'in';
export const PORT_OUT = 'out';
export const PORT_DB = 'db';

export type PortDirection = 'in' | 'out' | 'db';

export interface PortInfo {
  id: string;
  name: string;
  direction: PortDirection;
}

/** Tutte le porte di un componente, nell'ordine di visualizzazione. */
export function getPorts(node: ArchitectureNode): PortInfo[] {
  switch (node.type) {
    case 'microservice':
      return [
        ...node.inputs.map((p) => ({ id: p.id, name: p.name, direction: 'in' as const })),
        ...node.outputs.map((p) => ({ id: p.id, name: p.name, direction: 'out' as const })),
        { id: PORT_DB, name: 'database', direction: 'db' },
      ];
    case 'topic':
      return [
        { id: PORT_IN, name: 'in', direction: 'in' },
        { id: PORT_OUT, name: 'out', direction: 'out' },
      ];
    case 'database':
      return [{ id: PORT_DB, name: 'database', direction: 'db' }];
    case 'manualTrigger':
    case 'intervalTrigger':
      return [{ id: PORT_OUT, name: 'out', direction: 'out' }];
  }
}

export function findPort(node: ArchitectureNode, portId: string): PortInfo | undefined {
  return getPorts(node).find((p) => p.id === portId);
}

export function portName(node: ArchitectureNode | undefined, portId: string): string {
  if (!node) return portId;
  return findPort(node, portId)?.name ?? portId;
}

export function hasHandler(node: MicroserviceNode, inputId: string): boolean {
  return Object.prototype.hasOwnProperty.call(node.handlers, inputId);
}
