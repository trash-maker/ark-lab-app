import type { ReactNode } from 'react';
import styles from './InspectorPanel.module.css';

export interface InspectorPanelProps {
  id?: string;
  children: ReactNode;
}

export function InspectorPanel({ id, children }: InspectorPanelProps) {
  return (
    <aside id={id} className={styles.panel} aria-label="Proprietà">
      <h2 className={styles.title}>Proprietà</h2>
      {children}
    </aside>
  );
}
