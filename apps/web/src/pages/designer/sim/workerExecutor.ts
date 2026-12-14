import type { ExecutionResult, HandlerExecutor } from '@ark-lab/sim-engine';

export interface WorkerExecutor extends HandlerExecutor {
  dispose(): void;
}

interface Pending {
  resolve: (result: ExecutionResult) => void;
  timer: ReturnType<typeof setTimeout>;
}

/** Esecuzione interrotta: nessun effetto viene applicato. */
const failure = (error: string): ExecutionResult => ({ trace: [], databases: {}, error });

/**
 * Esegue le funzioni dei microservizi (con le chiamate REST che fanno) in un Web Worker, così il codice dell'utente
 * non blocca la pagina. Se una funzione supera il tempo massimo il worker viene
 * terminato e ricreato.
 */
export function createWorkerExecutor(timeoutMs = 1000): WorkerExecutor {
  let seq = 0;
  const pending = new Map<number, Pending>();
  let worker = spawn();

  function spawn(): Worker {
    const w = new Worker(new URL('./handler.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (event: MessageEvent<{ id: number; result: ExecutionResult }>) => {
      const entry = pending.get(event.data.id);
      if (!entry) return;
      clearTimeout(entry.timer);
      pending.delete(event.data.id);
      entry.resolve(event.data.result);
    };
    w.onerror = (event) => {
      event.preventDefault();
      restart(`Errore nell'esecuzione: ${event.message || 'sconosciuto'}`);
    };
    return w;
  }

  function restart(error: string) {
    worker.terminate();
    for (const entry of pending.values()) {
      clearTimeout(entry.timer);
      entry.resolve(failure(error));
    }
    pending.clear();
    worker = spawn();
  }

  return {
    run(request) {
      return new Promise((resolve) => {
        const id = ++seq;
        const timer = setTimeout(
          () => restart(`Tempo massimo superato (${timeoutMs} ms): c'è un ciclo infinito?`),
          timeoutMs,
        );
        pending.set(id, { resolve, timer });
        worker.postMessage({ id, request });
      });
    },
    dispose() {
      for (const entry of pending.values()) clearTimeout(entry.timer);
      pending.clear();
      worker.terminate();
    },
  };
}
