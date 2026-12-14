import { useCallback, useEffect, useState } from 'react';

export type PanelId = 'library' | 'inspector' | 'console';

/** Larghezza (libreria, dettaglio) o altezza (stato) in px scelta dall'utente; assente = misura predefinita. */
export type PanelSizes = Partial<Record<PanelId, number>>;

const STORAGE_KEY = 'ark-lab:designer:panels';
const PANELS: PanelId[] = ['library', 'inspector', 'console'];

function loadSizes(): PanelSizes {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>;
    const sizes: PanelSizes = {};
    for (const id of PANELS) {
      const value = saved[id];
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) sizes[id] = Math.round(value);
    }
    return sizes;
  } catch {
    return {};
  }
}

/** Misure dei pannelli del designer, salvate nel browser. */
export function usePanelSizes() {
  const [sizes, setSizes] = useState<PanelSizes>(loadSizes);

  useEffect(() => {
    try {
      if (Object.keys(sizes).length === 0) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(sizes));
    } catch {
      // Storage non disponibile: le misure valgono solo per questa visita.
    }
  }, [sizes]);

  /** Imposta la misura di un pannello; `undefined` torna a quella predefinita. */
  const setSize = useCallback((id: PanelId, size: number | undefined) => {
    setSizes((current) => {
      const next = { ...current };
      if (size === undefined) delete next[id];
      else next[id] = Math.round(size);
      return next;
    });
  }, []);

  return { sizes, setSize };
}
