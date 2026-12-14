import type { ReactNode } from 'react';
import styles from './BrowserFrame.module.css';

export interface BrowserFrameProps {
  /** Indirizzo mostrato nella barra, solo decorativo. Senza indirizzo la cornice non ha barra. */
  url?: string;
  children: ReactNode;
}

/** Cornice stilizzata (finestra del browser, o semplice scheda) attorno a uno screenshot o a un video. */
export function BrowserFrame({ url, children }: BrowserFrameProps) {
  return (
    <div className={styles.frame}>
      {url !== undefined && (
        <div className={styles.bar} aria-hidden="true">
          <span className={styles.dots}>
            <span />
            <span />
            <span />
          </span>
          <span className={styles.url}>{url}</span>
        </div>
      )}
      <div className={styles.content}>{children}</div>
    </div>
  );
}
