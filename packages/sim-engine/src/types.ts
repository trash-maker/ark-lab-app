import type { Endpoint, HttpMethod, Json, JsonObject } from '@ark-lab/architecture-model';

export interface QueuedMessage {
  id: number;
  targetNodeId: string;
  targetPortId: string;
  edgeId: string;
  message: Json;
  /** Solo per i trigger collegati a un endpoint: la richiesta REST costruita dal messaggio. */
  request?: { method: HttpMethod; path: string; body: Json };
}

export type SimEventKind = 'trigger' | 'message' | 'rest' | 'ignored' | 'database' | 'log' | 'error' | 'info';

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

/** Microservizio coinvolto in un'esecuzione: il destinatario del messaggio o un servizio chiamato via REST. */
export interface ServiceContext {
  id: string;
  name: string;
  sharedCode: string;
  /** Funzioni per id di input o di endpoint. */
  handlers: Record<string, string>;
  endpoints: Endpoint[];
  /** Nomi degli output validi per `emit`. */
  outputs: string[];
  /** Database collegati: nome → id del componente. */
  databases: Record<string, string>;
  /** Microservizi chiamabili via REST: nome → id e endpoint collegati a «chiamate REST». */
  calls: Record<string, { id: string; endpoints: string[] }>;
}

/** Consegna di un messaggio all'input di un microservizio, con tutto ciò che le sue chiamate REST possono raggiungere. */
/** Messaggio consegnato all'input di un microservizio. */
export interface MessageEntry {
  kind?: 'message';
  serviceId: string;
  inputId: string;
  inputName: string;
  message: Json;
}

/** Richiesta REST di un trigger (`callerId`) a un endpoint di un microservizio. */
export interface RequestEntry {
  kind: 'request';
  serviceId: string;
  callerId: string;
  method: HttpMethod;
  path: string;
  body: Json;
}

export interface ExecutionRequest {
  entry: MessageEntry | RequestEntry;
  services: Record<string, ServiceContext>;
  /** Contenuto attuale dei database coinvolti, per id. */
  databases: Record<string, JsonObject>;
}

/** Passi di un'esecuzione, in ordine cronologico. */
export type TraceEntry =
  | { type: 'log'; serviceId: string; text: string }
  /** `endpointId` manca se nessun endpoint corrisponde (risposta 404 o 405). */
  | { type: 'request'; callId: number; from: string; to: string; endpointId?: string; method: HttpMethod; path: string; body: Json }
  | {
      type: 'response';
      callId: number;
      from: string;
      to: string;
      endpointId?: string;
      method: HttpMethod;
      path: string;
      requestBody: Json;
      status: number;
      body: Json;
    }
  /** Scrittura confermata: la funzione che l'ha fatta è terminata senza errori. */
  | { type: 'database'; serviceId: string; databaseId: string; database: string; op: 'set' | 'write'; key?: string }
  /** Messaggio emesso da una funzione terminata senza errori. */
  | { type: 'emit'; serviceId: string; output: string; message: Json }
  /** Fine di una funzione; `label` è es. `order-service.ordini` o `payment-gateway POST /pagamenti`. */
  | { type: 'done'; serviceId: string; label: string; error?: string };

export interface ExecutionResult {
  trace: TraceEntry[];
  /** Contenuto finale dei soli database modificati, per id. */
  databases: Record<string, JsonObject>;
  /** Errore che ha interrotto tutta l'esecuzione (es. tempo massimo superato). */
  error?: string;
}

/** Esegue il codice dei microservizi. Nel browser gira in un Web Worker, nei test direttamente. */
export interface HandlerExecutor {
  run(request: ExecutionRequest): Promise<ExecutionResult>;
}
