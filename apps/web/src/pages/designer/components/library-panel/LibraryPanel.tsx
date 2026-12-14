import type { NodeType } from '@ark-lab/architecture-model';
import type { DragEvent } from 'react';
import { LIBRARY_DRAG_TYPE } from '../designer-canvas';
import styles from './LibraryPanel.module.css';

export interface LibraryItem {
  type: NodeType;
  title: string;
  description: string;
  glyph: string;
  tone: 'microservice' | 'topic' | 'database' | 'trigger';
}

export interface LibraryPanelProps {
  items: LibraryItem[];
  id?: string;
  disabled: boolean;
  onAdd: (type: NodeType) => void;
}

export function LibraryPanel({ id, items, disabled, onAdd }: LibraryPanelProps) {
  const handleDragStart = (type: NodeType) => (event: DragEvent) => {
    event.dataTransfer.setData(LIBRARY_DRAG_TYPE, type);
    event.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside id={id} className={styles.panel} aria-label="Libreria componenti">
      <h2 className={styles.title}>Libreria</h2>
      <p className={styles.help}>Clicca o trascina sul canvas</p>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.type}>
            <button
              type="button"
              className={styles.item}
              onClick={() => onAdd(item.type)}
              draggable={!disabled}
              onDragStart={handleDragStart(item.type)}
              disabled={disabled}
            >
              <span className={`${styles.glyph} ${styles[item.tone]}`} aria-hidden="true">
                {item.glyph}
              </span>
              <span className={styles.text}>
                <span className={styles.itemTitle}>{item.title}</span>
                <span className={styles.description}>{item.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.legend}>
        <strong>Collegamenti</strong>
        <span>
          <svg width="34" height="8" aria-hidden="true">
            <path d="M0 4h34" style={{ stroke: 'var(--slate-500)' }} strokeWidth="2" />
          </svg>
          messaggi
        </span>
        <span>
          <svg width="34" height="8" aria-hidden="true">
            <path d="M0 4h34" style={{ stroke: 'var(--teal-700)' }} strokeWidth="2" strokeDasharray="5 4" />
          </svg>
          accesso al database
        </span>
        <span>
          <svg width="34" height="8" aria-hidden="true">
            <path d="M0 4h28" style={{ stroke: 'var(--sky-600)' }} strokeWidth="2" />
            <path d="M27 0.5 34 4l-7 3.5z" style={{ fill: 'var(--sky-600)' }} />
          </svg>
          chiamata REST
        </span>
        <span>
          <svg width="14" height="14" aria-hidden="true">
            <path d="M7 1.5 12.5 7 7 12.5 1.5 7z" style={{ fill: 'var(--color-elevated)', stroke: 'var(--sky-600)' }} strokeWidth="2.5" />
          </svg>
          endpoint / chiamate REST
        </span>
        <span>
          <svg width="14" height="14" aria-hidden="true">
            <circle cx="7" cy="7" r="5" style={{ fill: 'var(--color-elevated)', stroke: 'var(--slate-500)' }} strokeWidth="2.5" strokeDasharray="2.5 2" />
          </svg>
          ingresso senza funzione
        </span>
      </div>
    </aside>
  );
}
