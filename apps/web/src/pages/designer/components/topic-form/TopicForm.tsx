import { FormField } from '@/components/form-field';
import styles from './TopicForm.module.css';

export interface TopicFormProps {
  name: string;
  retention: number;
  listeners: string[];
  recentMessages: string[];
  locked: boolean;
  onNameChange: (name: string) => void;
  onRetentionChange: (retention: number) => void;
  onDelete: () => void;
}

export function TopicForm(props: TopicFormProps) {
  return (
    <div className={styles.form} style={{ ['--tone-bg' as string]: 'var(--orange-100)', ['--tone-fg' as string]: 'var(--orange-800)' }}>
      <div className={styles.kind}>
        <span className={styles.glyph} aria-hidden="true">
          K
        </span>
        Topic Kafka
      </div>
      <FormField label="Nome" htmlFor="topic-name">
        <input id="topic-name" className="input" value={props.name} onChange={(e) => props.onNameChange(e.target.value)} disabled={props.locked} />
      </FormField>
      <FormField label="Messaggi da conservare" htmlFor="topic-retention" hint="Gli ultimi messaggi restano consultabili nella console.">
        <input
          id="topic-retention"
          type="number"
          min={1}
          max={1000}
          className="input"
          value={props.retention}
          onChange={(e) => props.onRetentionChange(Math.max(1, Number(e.target.value) || 1))}
          disabled={props.locked}
        />
      </FormField>
      <FormField label="Ascoltatori">
        <span className={styles.text}>{props.listeners.length ? props.listeners.join(', ') : 'Nessuno'}</span>
      </FormField>
      <FormField label="Ultimi messaggi">
        <pre className={styles.pre}>{props.recentMessages.length ? props.recentMessages.join('\n') : 'Nessun messaggio.'}</pre>
      </FormField>
      <button type="button" className={styles.delete} onClick={props.onDelete} disabled={props.locked}>
        Elimina componente
      </button>
    </div>
  );
}
