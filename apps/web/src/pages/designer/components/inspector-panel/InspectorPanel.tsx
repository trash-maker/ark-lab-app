import type { ReactNode } from 'react';
import styles from './InspectorPanel.module.css';

export interface InspectorPanelProps {
  children: ReactNode;
}

export function InspectorPanel({ children }: InspectorPanelProps) {
  return (
    <aside className={styles.panel} aria-label="Proprietà">
      <h2 className={styles.title}>Proprietà</h2>
      {children}
    </aside>
  );
}
