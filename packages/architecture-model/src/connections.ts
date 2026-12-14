import { findPort, PORT_API, PORT_DB, PORT_HTTP } from './ports';
import type { ArchitectureEdge, Diagram, PortRef } from './types';

export type ConnectionResult =
  | { ok: true; edge: Omit<ArchitectureEdge, 'id'> }
  | { ok: false; reason: string };

/**
 * Verifica se due porte possono essere collegate e restituisce il collegamento normalizzato
 * (da uscita a ingresso; da microservizio a database). L'ordine di `a` e `b` è indifferente.
 *
 * Regole:
 * - trigger → ingresso di microservizio o topic;
 * - uscita di microservizio → topic o ingresso di microservizio;
 * - topic → solo ingresso di microservizio;
 * - database ↔ solo attacco database di un microservizio;
 * - client REST di un microservizio → API REST di un altro microservizio.
 */
export function validateConnection(diagram: Diagram, a: PortRef, b: PortRef): ConnectionResult {
  const nodeA = diagram.nodes.find((n) => n.id === a.nodeId);
  const nodeB = diagram.nodes.find((n) => n.id === b.nodeId);
  if (!nodeA || !nodeB) return { ok: false, reason: 'Componente non trovato.' };
  const portA = findPort(nodeA, a.portId);
  const portB = findPort(nodeB, b.portId);
  if (!portA || !portB) return { ok: false, reason: 'Porta non trovata.' };
  if (nodeA.id === nodeB.id) return { ok: false, reason: 'Un componente non può collegarsi a sé stesso.' };

  let edge: Omit<ArchitectureEdge, 'id'>;

  const rest = (d: string) => d === 'api' || d === 'http';
  if (rest(portA.direction) || rest(portB.direction)) {
    if (!rest(portA.direction) || !rest(portB.direction) || portA.direction === portB.direction) {
      return { ok: false, reason: 'Una chiamata REST collega il client REST di un microservizio all’API REST di un altro.' };
    }
    const [caller, callee] = portA.direction === 'http' ? [nodeA, nodeB] : [nodeB, nodeA];
    edge = { kind: 'rest', source: { nodeId: caller.id, portId: PORT_HTTP }, target: { nodeId: callee.id, portId: PORT_API } };
  } else if (portA.direction === 'db' || portB.direction === 'db') {
    if (portA.direction !== 'db' || portB.direction !== 'db') {
      return { ok: false, reason: 'Un database si collega solo all’attacco database di un microservizio.' };
    }
    const ms = nodeA.type === 'microservice' ? nodeA : nodeB.type === 'microservice' ? nodeB : undefined;
    const db = nodeA.type === 'database' ? nodeA : nodeB.type === 'database' ? nodeB : undefined;
    if (!ms || !db) return { ok: false, reason: 'Collega un microservizio a un database.' };
    edge = { kind: 'database', source: { nodeId: ms.id, portId: PORT_DB }, target: { nodeId: db.id, portId: PORT_DB } };
  } else {
    if (portA.direction === portB.direction) {
      return {
        ok: false,
        reason: portA.direction === 'out' ? 'Collega un’uscita a un ingresso.' : 'Collega un ingresso a un’uscita.',
      };
    }
    const [src, dst] = portA.direction === 'out' ? [a, b] : [b, a];
    const srcNode = src === a ? nodeA : nodeB;
    const dstNode = dst === a ? nodeA : nodeB;
    if (srcNode.type === 'topic' && dstNode.type !== 'microservice') {
      return { ok: false, reason: 'Un topic può inviare solo a microservizi.' };
    }
    edge = { kind: 'message', source: src, target: dst };
  }

  const duplicate = diagram.edges.some(
    (e) =>
      e.source.nodeId === edge.source.nodeId &&
      e.source.portId === edge.source.portId &&
      e.target.nodeId === edge.target.nodeId &&
      e.target.portId === edge.target.portId,
  );
  if (duplicate) return { ok: false, reason: 'Questo collegamento esiste già.' };
  return { ok: true, edge };
}
