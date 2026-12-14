import type { ReactNode } from 'react';
import styles from './NodeShell.module.css';

export type NodeTone = 'microservice' | 'topic' | 'database' | 'trigger';

export interface NodeShellProps {
  tone: NodeTone;
  glyph: string;
  name: string;
  subtitle: string;
  selected: boolean;
  error?: string;
  queued: number;
  /** Forma: rettangolo (microservizi, database) o pillola (topic, trigger). */
  shape?: 'box' | 'pill';
  children?: ReactNode;
}

/** Cornice comune dei componenti sul canvas: intestazione, stato e badge dei messaggi in coda. */
export function NodeShell({ tone, glyph, name, subtitle, selected, error, queued, shape = 'box', children }: NodeShellProps) {
  const classes = [styles.shell, styles[tone], styles[shape], selected && styles.selected, error && styles.error]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={classes} title={error}>
      <div className={styles.header}>
        <span className={styles.glyph} aria-hidden="true">
          {glyph}
        </span>
        <span className={styles.titles}>
          <span className={styles.name}>{name}</span>
          <span className={styles.subtitle}>{subtitle}</span>
        </span>
      </div>
      {children}
      {queued > 0 && (
        <span className={styles.badge} aria-label={`${queued} messaggi in coda`}>
          {queued}
        </span>
      )}
    </div>
  );
}
