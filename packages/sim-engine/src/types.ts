import type { Json, JsonObject } from '@ark-lab/architecture-model';

export interface QueuedMessage {
  id: number;
  targetNodeId: string;
  targetPortId: string;
  edgeId: string;
  message: Json;
}

export type SimEventKind = 'trigger' | 'message' | 'ignored' | 'database' | 'log' | 'error' | 'info';

export interface SimEvent {
  id: number;
  time: number;
  kind: SimEventKind;
  text: string;
  nodeId?: string;
}

export interface TimedMessage {
  time: number;
  message: Json;
}

export interface SimState {
  /** Tempo simulato in ms. */
  time: number;
  /** Contatore per gli id di messaggi ed eventi. */
  seq: number;
  /** Messaggi in attesa di essere consegnati, in ordine FIFO. */
  queue: QueuedMessage[];
  /** Contenuto attuale dei database, per id del componente. */
  databases: Record<string, JsonObject>;
  /** Ultimi messaggi passati da ogni topic (più recente per primo). */
  topicMessages: Record<string, TimedMessage[]>;
  /** Ultimi messaggi passati su ogni collegamento (più recente per primo). */
  edgeMessages: Record<string, TimedMessage[]>;
  /** Ultimo istante in cui un collegamento è stato attraversato. */
  edgeActivity: Record<string, number>;
  /** Numero di invii di ogni trigger. */
  triggerCounts: Record<string, number>;
  /** Prossimo istante di scatto dei trigger a intervallo. */
  nextFire: Record<string, number>;
  /** Ultimo errore di ogni componente. */
  nodeErrors: Record<string, string>;
  /** Registro eventi (più recente per primo). */
  events: SimEvent[];
}

export interface DatabaseOperation {
  database: string;
  op: 'set' | 'write';
  key?: string;
}

export interface HandlerRequest {
  code: string;
  sharedCode: string;
  message: Json;
  /** Database collegati, per nome. */
  databases: Record<string, JsonObject>;
  /** Nomi degli output validi per `emit`. */
  outputs: string[];
}

export interface HandlerResult {
  emits: { output: string; message: Json }[];
  logs: string[];
  /** Contenuto dei database dopo l'esecuzione, per nome. */
  databases: Record<string, JsonObject>;
  operations: DatabaseOperation[];
  error?: string;
}

/** Esegue la funzione di un input. Nel browser gira in un Web Worker, nei test direttamente. */
export interface HandlerExecutor {
  run(request: HandlerRequest): Promise<HandlerResult>;
}
