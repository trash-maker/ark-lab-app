import { FormField } from '@/components/form-field';
import styles from './EdgeDetails.module.css';

export interface EdgeDetailsProps {
  kind: 'message' | 'database' | 'rest';
  from: string;
  to: string;
  messages: string[];
  locked: boolean;
  onDelete: () => void;
}

const TITLES: Record<EdgeDetailsProps['kind'], string> = {
  message: 'Collegamento messaggi',
  database: 'Accesso al database',
  rest: 'Chiamate REST',
};

export function EdgeDetails(props: EdgeDetailsProps) {
  return (
    <div className={styles.form}>
      <strong>{TITLES[props.kind]}</strong>
      <p className={styles.text}>
        Da <strong>{props.from}</strong>
        <br />A <strong>{props.to}</strong>
      </p>
      {props.kind === 'rest' && (
        <p className={styles.text}>
          Il codice di <strong>{props.from}</strong> chiama le API di <strong>{props.to}</strong> con{' '}
          <code>await http.post('{props.to}', '/percorso', body)</code> (anche <code>get</code>, <code>put</code>, <code>patch</code>,{' '}
          <code>delete</code>) e riceve <code>{'{ status, body }'}</code>.
        </p>
      )}
      {props.kind !== 'database' ? (
        <FormField label={props.kind === 'rest' ? 'Ultime chiamate' : 'Ultimi messaggi passati'}>
          <pre className={styles.pre}>
            {props.messages.length ? props.messages.join('\n') : props.kind === 'rest' ? 'Nessuna chiamata ancora.' : 'Nessun messaggio ancora.'}
          </pre>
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
