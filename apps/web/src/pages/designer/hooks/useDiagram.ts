import { createExampleDiagram, parseDiagram, serializeDiagram, type Diagram } from '@ark-lab/architecture-model';
import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'ark-lab:designer:diagram';

function loadDiagram(): Diagram {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return parseDiagram(saved);
  } catch {
    // Contenuto salvato illeggibile: si riparte dall'esempio.
  }
  return createExampleDiagram();
}

/** Stato del diagramma, salvato automaticamente nel browser. */
export function useDiagram() {
  const [diagram, setDiagram] = useState<Diagram>(loadDiagram);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, serializeDiagram(diagram));
      } catch {
        // Spazio esaurito o storage non disponibile: il diagramma resta in memoria.
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [diagram]);

  const update = useCallback((fn: (d: Diagram) => Diagram) => setDiagram(fn), []);

  return { diagram, update, replace: setDiagram };
}
