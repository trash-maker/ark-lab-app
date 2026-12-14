import type { KeyboardEvent } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './DesignerToolbar.module.css';

export type ExportFormat = 'json' | 'drawio';

const OPTIONS: { format: ExportFormat; label: string; hint: string }[] = [
  { format: 'json', label: 'Diagramma Ark Lab', hint: '.json · reimportabile' },
  { format: 'drawio', label: 'draw.io', hint: '.drawio · diagrams.net' },
];

export interface ExportMenuProps {
  onExport: (format: ExportFormat) => void;
}

/** Pulsante «Esporta» con menu dei formati (pattern ARIA menu button). */
export function ExportMenu({ onExport }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  // Voce da mettere a fuoco all'apertura del menu.
  const [initialFocus, setInitialFocus] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  const focusItem = (index: number) => {
    const count = OPTIONS.length;
    itemRefs.current[((index % count) + count) % count]?.focus();
  };

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (open) focusItem(initialFocus);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const openAt = (index: number) => {
    setInitialFocus(index);
    setOpen(true);
  };

  const onButtonKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close(true);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openAt(event.key === 'ArrowDown' ? 0 : OPTIONS.length - 1);
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const current = itemRefs.current.indexOf(document.activeElement as HTMLButtonElement);
    const moves: Record<string, number> = {
      ArrowDown: current + 1,
      ArrowUp: current - 1,
      Home: 0,
      End: OPTIONS.length - 1,
    };
    if (event.key in moves) {
      event.preventDefault();
      focusItem(moves[event.key] ?? 0);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  const choose = (format: ExportFormat) => {
    close(true);
    onExport(format);
  };

  return (
    <div ref={rootRef} className={styles.menuRoot}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? setOpen(false) : openAt(0))}
        onKeyDown={onButtonKeyDown}
      >
        Esporta
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label="Formato di esportazione" className={styles.menu} onKeyDown={onMenuKeyDown}>
          {OPTIONS.map((option, index) => (
            <button
              key={option.format}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={styles.menuItem}
              onClick={() => choose(option.format)}
            >
              <span className={styles.menuLabel}>{option.label}</span>
              <span className={styles.menuHint}>{option.hint}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
