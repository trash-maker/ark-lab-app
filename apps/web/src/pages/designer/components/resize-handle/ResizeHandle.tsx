import type { KeyboardEvent, PointerEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './ResizeHandle.module.css';

export interface ResizeBounds {
  min: number;
  max: number;
}

export interface ResizeHandleProps {
  /** `vertical`: separa due colonne e ridimensiona una larghezza; `horizontal`: separa due righe (altezza). */
  orientation: 'vertical' | 'horizontal';
  /** Id dell'elemento ridimensionato. */
  controls: string;
  label: string;
  /**
   * Verso in cui cresce il pannello rispetto allo spostamento del separatore:
   * 1 se cresce spostandolo a destra/in basso, -1 se cresce spostandolo a sinistra/in alto.
   */
  grow: 1 | -1;
  /** Limiti calcolati al momento, perché dipendono dallo spazio disponibile. */
  bounds: () => ResizeBounds;
  onResize: (size: number) => void;
  /** Doppio clic o Invio: torna alla misura predefinita. */
  onReset: () => void;
}

const STEP = 16;
const BIG_STEP = 64;

const clamp = (value: number, { min, max }: ResizeBounds) => Math.round(Math.min(Math.max(value, min), Math.max(min, max)));

/** Separatore trascinabile e utilizzabile da tastiera (pattern ARIA «window splitter»). */
export function ResizeHandle({ orientation, controls, label, grow, bounds, onResize, onReset }: ResizeHandleProps) {
  const vertical = orientation === 'vertical';
  const drag = useRef<{ start: number; size: number; bounds: ResizeBounds } | null>(null);
  const [state, setState] = useState<{ size: number } & ResizeBounds>({ size: 0, min: 0, max: 0 });
  const [dragging, setDragging] = useState(false);

  const measure = useCallback(() => {
    const target = document.getElementById(controls);
    if (!target) return undefined;
    const rect = target.getBoundingClientRect();
    return Math.round(vertical ? rect.width : rect.height);
  }, [controls, vertical]);

  // Valori ARIA aggiornati quando il pannello cambia misura (trascinamento, finestra, layout).
  useEffect(() => {
    const target = document.getElementById(controls);
    if (!target) return;
    const update = () => setState({ size: measure() ?? 0, ...bounds() });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(target);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [controls, measure, bounds]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { start: vertical ? event.clientX : event.clientY, size: measure() ?? 0, bounds: bounds() };
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    const delta = (vertical ? event.clientX : event.clientY) - current.start;
    onResize(clamp(current.size + grow * delta, current.bounds));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const size = measure();
    if (size === undefined) return;
    const limits = bounds();
    const step = event.shiftKey ? BIG_STEP : STEP;
    // Le frecce spostano il separatore nella direzione indicata.
    const moves: Record<string, number> = vertical ? { ArrowLeft: -step, ArrowRight: step } : { ArrowUp: -step, ArrowDown: step };
    if (event.key in moves) {
      onResize(clamp(size + grow * (moves[event.key] ?? 0), limits));
    } else if (event.key === 'Home') {
      onResize(limits.min);
    } else if (event.key === 'End') {
      onResize(clamp(limits.max, limits));
    } else if (event.key === 'Enter') {
      onReset();
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={orientation}
      aria-controls={controls}
      aria-label={label}
      aria-valuenow={state.size}
      aria-valuemin={state.min}
      aria-valuemax={Math.max(state.min, state.max)}
      title={`${label} · trascina, usa le frecce o fai doppio clic per la misura predefinita`}
      className={`${styles.handle} ${vertical ? styles.vertical : styles.horizontal} ${dragging ? styles.dragging : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      onDoubleClick={onReset}
      onKeyDown={onKeyDown}
    />
  );
}
