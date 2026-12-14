import { FormField } from '@/components/form-field';
import styles from './DatabaseForm.module.css';

export interface DatabaseFormProps {
  name: string;
  nameHint?: string;
  initialData: string;
  initialDataError?: string;
  currentContent: string;
  locked: boolean;
  onNameChange: (name: string) => void;
  onInitialDataChange: (text: string) => void;
  onDelete: () => void;
}

export function DatabaseForm(props: DatabaseFormProps) {
  return (
    <div className={styles.form} style={{ ['--tone-bg' as string]: 'var(--teal-100)', ['--tone-fg' as string]: 'var(--teal-800)' }}>
      <div className={styles.kind}>
        <span className={styles.glyph} aria-hidden="true">
          DB
        </span>
        Database
      </div>
      <FormField label="Nome" htmlFor="db-name" hint={props.nameHint}>
        <input id="db-name" className="input" value={props.name} onChange={(e) => props.onNameChange(e.target.value)} disabled={props.locked} />
      </FormField>
      <FormField label="Contenuto iniziale (JSON)" htmlFor="db-initial" error={props.initialDataError} hint="Usato all’avvio e dopo ogni Reset.">
        <textarea
          id="db-initial"
          className={`input ${styles.code}`}
          rows={5}
          spellCheck={false}
          value={props.initialData}
          onChange={(e) => props.onInitialDataChange(e.target.value)}
          disabled={props.locked}
        />
      </FormField>
      <FormField label="Contenuto attuale">
        <pre className={styles.pre}>{props.currentContent}</pre>
      </FormField>
      <p className={styles.text}>Nella logica dei microservizi collegati: get(chiave), set(chiave, valore), read(), write(oggetto).</p>
      <button type="button" className={styles.delete} onClick={props.onDelete} disabled={props.locked}>
        Elimina componente
      </button>
    </div>
  );
}
