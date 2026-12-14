import { FormField } from '@/components/form-field';
import styles from './TriggerForm.module.css';

export interface TriggerFormProps {
  variant: 'manual' | 'interval';
  name: string;
  payload: string;
  payloadError?: string;
  intervalMs: number;
  fired: number;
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
