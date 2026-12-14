/** Valore JSON generico. */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };

export interface Position {
  x: number;
  y: number;
}

/** Input o output di un microservizio: l'id è stabile, il nome è modificabile. */
export interface Port {
  id: string;
  name: string;
}

export type NodeType = 'microservice' | 'topic' | 'database' | 'manualTrigger' | 'intervalTrigger';

interface BaseNode<T extends NodeType> {
  id: string;
  type: T;
  name: string;
  position: Position;
}

export interface MicroserviceNode extends BaseNode<'microservice'> {
  inputs: Port[];
  outputs: Port[];
  /** Funzione per input, indicizzata per id dell'input. Input senza funzione: messaggi ignorati. */
  handlers: Record<string, string>;
  /** Codice comune eseguito prima di ogni funzione (costanti, funzioni di appoggio). */
  sharedCode: string;
}

export interface TopicNode extends BaseNode<'topic'> {
  /** Quanti messaggi conservare per la consultazione. */
  retention: number;
}

export interface DatabaseNode extends BaseNode<'database'> {
  /** Contenuto iniziale come testo JSON (deve rappresentare un oggetto). */
  initialData: string;
}

export interface ManualTriggerNode extends BaseNode<'manualTrigger'> {
  /** Messaggio JSON da inviare; `$n` è sostituito con il numero dell'invio. */
  payload: string;
}

export interface IntervalTriggerNode extends BaseNode<'intervalTrigger'> {
  payload: string;
  intervalMs: number;
}

export type ArchitectureNode =
  | MicroserviceNode
  | TopicNode
  | DatabaseNode
  | ManualTriggerNode
  | IntervalTriggerNode;

export type TriggerNode = ManualTriggerNode | IntervalTriggerNode;

export type EdgeKind = 'message' | 'database';

export interface PortRef {
  nodeId: string;
  portId: string;
}

export interface ArchitectureEdge {
  id: string;
  kind: EdgeKind;
  source: PortRef;
  target: PortRef;
}

export const DIAGRAM_VERSION = 1;

export interface Diagram {
  version: typeof DIAGRAM_VERSION;
  name: string;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
}
