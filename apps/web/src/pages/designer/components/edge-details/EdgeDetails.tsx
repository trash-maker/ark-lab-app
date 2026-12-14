import { FormField } from '@/components/form-field';
import { CodeSnippet } from '../code-snippet';
import styles from './EdgeDetails.module.css';

export interface EdgeDetailsProps {
  kind: 'message' | 'database' | 'rest';
  from: string;
  to: string;
  messages: string[];
  /** Solo per le chiamate REST: il codice che chiama l'endpoint. */
  snippet?: string;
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
        <>
          <p className={styles.text}>
            Il codice di <strong>{props.from}</strong> può chiamare questo endpoint e riceve <code>{'{ status, body }'}</code>. Gli altri
            endpoint vanno collegati uno per uno.
          </p>
          {props.snippet && <CodeSnippet code={props.snippet} copyLabel={`Copia la chiamata a ${props.to}`} />}
        </>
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
