import { FormField } from '@/components/form-field';
import styles from './TriggerForm.module.css';

/** Endpoint REST collegato al trigger, con l'anteprima della richiesta del prossimo invio. */
export interface TriggerRequestPreview {
  id: string;
  /** Es. «payment-gateway · POST /pagamenti». */
  label: string;
  /** Es. «POST /pagamenti  {"ordine":"P-1"}»; assente se il messaggio non basta. */
  request?: string;
  error?: string;
}

export interface TriggerFormProps {
  variant: 'manual' | 'interval';
  name: string;
  payload: string;
  payloadError?: string;
  intervalMs: number;
  fired: number;
  requests: TriggerRequestPreview[];
  locked: boolean;
  onNameChange: (name: string) => void;
  onPayloadChange: (payload: string) => void;
  onIntervalChange: (ms: number) => void;
  onFire: () => void;
  onDelete: () => void;
}

export function TriggerForm(props: TriggerFormProps) {
  const manual = props.variant === 'manual';
  return (
    <div className={styles.form} style={{ ['--tone-bg' as string]: 'var(--violet-100)', ['--tone-fg' as string]: 'var(--violet-800)' }}>
      <div className={styles.kind}>
        <span className={styles.glyph} aria-hidden="true">
          {manual ? '▶' : '↻'}
        </span>
        {manual ? 'Trigger manuale' : 'Trigger a intervallo'}
      </div>
      <FormField label="Nome" htmlFor="trigger-name">
        <input id="trigger-name" className="input" value={props.name} onChange={(e) => props.onNameChange(e.target.value)} disabled={props.locked} />
      </FormField>
      {!manual && (
        <FormField label="Intervallo (ms)" htmlFor="trigger-interval" hint="Minimo 500 ms, la durata di un passo di simulazione.">
          <input
            id="trigger-interval"
            type="number"
            min={500}
            step={500}
            className="input"
            value={props.intervalMs}
            onChange={(e) => props.onIntervalChange(Math.max(500, Number(e.target.value) || 500))}
            disabled={props.locked}
          />
        </FormField>
      )}
      <FormField label="Messaggio da inviare (JSON)" htmlFor="trigger-payload" error={props.payloadError} hint="$n viene sostituito con il numero dell’invio.">
        <textarea
          id="trigger-payload"
          className={`input ${styles.code}`}
          rows={5}
          spellCheck={false}
          value={props.payload}
          onChange={(e) => props.onPayloadChange(e.target.value)}
        />
      </FormField>
      {props.requests.length > 0 && (
        <FormField label="Endpoint REST collegati">
          <ul className={styles.requests}>
            {props.requests.map((r) => (
              <li key={r.id}>
                <strong>{r.label}</strong>
                {r.request && <pre className={styles.pre}>{r.request}</pre>}
                {r.error && (
                  <p className={styles.error} role="alert">
                    {r.error}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <p className={styles.hint}>
            Anteprima del prossimo invio: i parametri <code>:nome</code> del percorso vengono dai campi omonimi del messaggio; POST, PUT e
            PATCH mandano il messaggio come corpo, GET e DELETE mettono gli altri campi in query.
          </p>
        </FormField>
      )}
      <p className={styles.text}>Invii effettuati: {props.fired}</p>
      {manual && (
        <button type="button" className={styles.primary} onClick={props.onFire}>
          Invia ora
        </button>
      )}
      <button type="button" className={styles.delete} onClick={props.onDelete} disabled={props.locked}>
        Elimina componente
      </button>
    </div>
  );
}
