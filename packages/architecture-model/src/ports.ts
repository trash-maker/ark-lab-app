import type { ArchitectureNode, MicroserviceNode } from './types';

/** Id fissi delle porte dei componenti diversi dai microservizi. */
export const PORT_IN = 'in';
export const PORT_OUT = 'out';
export const PORT_DB = 'db';
/** Chiamate REST di un microservizio (a destra): si collega agli endpoint degli altri. */
export const PORT_HTTP = 'http';

/**
 * - `in` / `endpoint`: a sinistra, ciò che entra (messaggi, richieste REST);
 * - `out` / `http`: a destra, ciò che esce (messaggi, chiamate REST);
 * - `db`: in basso, l'accesso ai database.
 */
export type PortDirection = 'in' | 'out' | 'db' | 'endpoint' | 'http';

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
        ...node.endpoints.map((e) => ({ id: e.id, name: endpointLabel(e), direction: 'endpoint' as const })),
        ...node.outputs.map((p) => ({ id: p.id, name: p.name, direction: 'out' as const })),
        { id: PORT_HTTP, name: 'chiamate REST', direction: 'http' },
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

/** Vero se l'input o l'endpoint con questo id ha una funzione. */
export function hasHandler(node: MicroserviceNode, inputId: string): boolean {
  return Object.prototype.hasOwnProperty.call(node.handlers, inputId);
}

/** Etichetta di un endpoint, es. `POST /ordini/:id`. */
export function endpointLabel(endpoint: { method: string; path: string }): string {
  return `${endpoint.method} ${endpoint.path}`;
}

const PATH_SEGMENT = /^(:[A-Za-z_][\w]*|[\w.~-]+)$/;

/** Errore leggibile se il percorso di un endpoint non è valido, altrimenti `undefined`. */
export function endpointPathError(path: string): string | undefined {
  if (!path.startsWith('/')) return 'Il percorso deve iniziare con «/».';
  if (path === '/') return undefined;
  const segments = path.slice(1).replace(/\/$/, '').split('/');
  for (const segment of segments) {
    if (!PATH_SEGMENT.test(segment)) {
      return segment.startsWith(':')
        ? `Parametro non valido: «${segment}» (usa :nome, con lettere, cifre e _).`
        : `Segmento non valido: «${segment || '(vuoto)'}» (usa lettere, cifre, - . _ ~).`;
    }
  }
  return undefined;
}
