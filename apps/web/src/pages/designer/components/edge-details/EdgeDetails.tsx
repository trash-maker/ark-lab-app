import { FormField } from '@/components/form-field';
import styles from './EdgeDetails.module.css';

export interface EdgeDetailsProps {
  kind: 'message' | 'database';
  from: string;
  to: string;
  messages: string[];
  locked: boolean;
  onDelete: () => void;
}

export function EdgeDetails(props: EdgeDetailsProps) {
  return (
    <div className={styles.form}>
      <strong>{props.kind === 'database' ? 'Accesso al database' : 'Collegamento messaggi'}</strong>
      <p className={styles.text}>
        Da <strong>{props.from}</strong>
        <br />A <strong>{props.to}</strong>
      </p>
      {props.kind === 'message' ? (
        <FormField label="Ultimi messaggi passati">
          <pre className={styles.pre}>{props.messages.length ? props.messages.join('\n') : 'Nessun messaggio ancora.'}</pre>
        </FormField>
      ) : (
        <p className={styles.text}>Letture e scritture compaiono nella console, scheda Eventi; il contenuto nella scheda Database.</p>
      )}
      <button type="button" className={styles.delete} onClick={props.onDelete} disabled={props.locked}>
        Elimina collegamento
      </button>
    </div>
  );
}
