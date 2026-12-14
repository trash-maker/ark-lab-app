import type { Diagram } from '@ark-lab/architecture-model';
import { createSimState, fireTrigger, step, type SimState } from '@ark-lab/sim-engine';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createWorkerExecutor, type WorkerExecutor } from '../sim/workerExecutor';

/** Durata reale di un passo a velocità 1x, in ms. */
const STEP_INTERVAL_MS = 700;

/** Stato e comandi della simulazione del diagramma. */
export function useSimulation(diagram: Diagram) {
  const [state, setState] = useState<SimState>(createSimState);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);

  const stateRef = useRef(state);
  const diagramRef = useRef(diagram);
  const executorRef = useRef<WorkerExecutor | null>(null);
  const busyRef = useRef(false);
  const pendingFires = useRef<string[]>([]);
  /** Incrementata dal reset: i passi iniziati prima vengono scartati. */
  const generation = useRef(0);

  diagramRef.current = diagram;

  useEffect(() => {
    const executor = createWorkerExecutor();
    executorRef.current = executor;
    return () => executor.dispose();
  }, []);

  const commit = useCallback((next: SimState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const applyFire = useCallback(
    (triggerId: string) => commit(fireTrigger(diagramRef.current, stateRef.current, triggerId)),
    [commit],
  );

  const doStep = useCallback(async () => {
    const executor = executorRef.current;
    if (busyRef.current || !executor) return;
    busyRef.current = true;
    const startedIn = generation.current;
    try {
      const next = await step(diagramRef.current, stateRef.current, executor);
      if (startedIn === generation.current) commit(next);
    } finally {
      busyRef.current = false;
      // Trigger manuali premuti mentre il passo era in corso.
      for (const id of pendingFires.current.splice(0)) applyFire(id);
    }
  }, [applyFire, commit]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => void doStep(), STEP_INTERVAL_MS / speed);
    return () => clearInterval(timer);
  }, [running, speed, doStep]);

  const fire = useCallback(
    (triggerId: string) => {
      if (busyRef.current) pendingFires.current.push(triggerId);
      else applyFire(triggerId);
    },
    [applyFire],
  );

  const reset = useCallback(() => {
    setRunning(false);
    generation.current++;
    pendingFires.current = [];
    commit(createSimState());
  }, [commit]);

  return {
    state,
    running,
    speed,
    setSpeed,
    toggleRunning: () => setRunning((r) => !r),
    step: () => void doStep(),
    fire,
    reset,
  };
}
