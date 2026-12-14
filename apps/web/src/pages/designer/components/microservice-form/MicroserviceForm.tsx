import { FormField } from '@/components/form-field';
import { CodeEditor } from '../code-editor';
import styles from './MicroserviceForm.module.css';

export interface PortItem {
  id: string;
  name: string;
}

export interface InputItem extends PortItem {
  hasHandler: boolean;
  confirmingRemoval: boolean;
}

export interface CodeTab {
  id: string;
  label: string;
  state: 'code' | 'missing' | 'shared';
}

export interface MicroserviceFormProps {
  nodeId: string;
  name: string;
  inputs: InputItem[];
  outputs: PortItem[];
  databases: string[];
  tabs: CodeTab[];
  activeTab: CodeTab;
  /** Codice della scheda attiva; `null` se l'input non ha una funzione. */
  activeCode: string | null;
  locked: boolean;
  onNameChange: (name: string) => void;
  onRenameInput: (id: string, name: string) => void;
  onRemoveInput: (id: string) => void;
  onConfirmRemoveInput: (id: string) => void;
  onCancelRemoveInput: () => void;
  onAddInput: () => void;
  onRenameOutput: (id: string, name: string) => void;
  onRemoveOutput: (id: string) => void;
  onAddOutput: () => void;
  onSelectTab: (id: string) => void;
  onCodeChange: (code: string) => void;
  onCreateHandler: () => void;
  onRemoveHandler: () => void;
  onDelete: () => void;
}

export function MicroserviceForm(props: MicroserviceFormProps) {
  const { activeTab, locked } = props;
  const isShared = activeTab.state === 'shared';

  return (
    <div className={styles.form}>
      <div className={styles.kind}>
        <span className={styles.glyph} aria-hidden="true">
          μS
        </span>
        Microservizio
      </div>

      <FormField label="Nome" htmlFor="ms-name">
        <input id="ms-name" className="input" value={props.name} onChange={(e) => props.onNameChange(e.target.value)} disabled={locked} />
      </FormField>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Input</legend>
        {props.inputs.map((port) => (
          <div key={port.id} className={styles.portBlock}>
            <div className={styles.portRow}>
              <input
                className="input"
                aria-label={`Nome dell'input ${port.name}`}
                value={port.name}
                onChange={(e) => props.onRenameInput(port.id, e.target.value)}
                disabled={locked}
              />
              <button type="button" className={styles.iconButton} onClick={() => props.onRemoveInput(port.id)} disabled={locked} aria-label={`Rimuovi l'input ${port.name}`}>
                ×
              </button>
            </div>
            {port.confirmingRemoval && (
              <div className={styles.confirm} role="alert">
                <span>L’input «{port.name}» ha una funzione: eliminandolo elimini anche il suo codice.</span>
                <div className={styles.confirmActions}>
                  <button type="button" className={styles.danger} onClick={() => props.onConfirmRemoveInput(port.id)}>
                    Elimina input e funzione
                  </button>
                  <button type="button" className={styles.secondary} onClick={props.onCancelRemoveInput}>
                    Annulla
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        <button type="button" className={styles.add} onClick={props.onAddInput} disabled={locked}>
          + Aggiungi input
        </button>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Output</legend>
        {props.outputs.map((port) => (
          <div key={port.id} className={styles.portRow}>
            <input
              className="input"
              aria-label={`Nome dell'output ${port.name}`}
              value={port.name}
              onChange={(e) => props.onRenameOutput(port.id, e.target.value)}
              disabled={locked}
            />
            <button type="button" className={styles.iconButton} onClick={() => props.onRemoveOutput(port.id)} disabled={locked} aria-label={`Rimuovi l'output ${port.name}`}>
              ×
            </button>
          </div>
        ))}
        <button type="button" className={styles.add} onClick={props.onAddOutput} disabled={locked}>
          + Aggiungi output
        </button>
      </fieldset>

      <FormField label="Database collegati">
        <span className={styles.databases}>
          {props.databases.length ? props.databases.join(', ') : 'Nessuno: collega il pallino verde in basso a un database'}
        </span>
      </FormField>

      <div className={styles.logic}>
        <span className={styles.legend}>Logica (JavaScript)</span>
        <div role="tablist" aria-label="Funzioni del microservizio" className={styles.tabs}>
          {props.tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tab.id === activeTab.id}
              className={`${styles.tab} ${tab.id === activeTab.id ? styles.tabActive : ''}`}
              onClick={() => props.onSelectTab(tab.id)}
              title={
                tab.state === 'shared'
                  ? 'Codice comune a tutte le funzioni'
                  : tab.state === 'code'
                    ? `Funzione per l'input ${tab.label}`
                    : 'Nessuna funzione: i messaggi vengono ignorati'
              }
            >
              <span className={`${styles.dot} ${styles[tab.state]}`} aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </div>

        {props.activeCode === null ? (
          <div className={styles.empty}>
            <span>Nessuna funzione: i messaggi su «{activeTab.label}» vengono ignorati.</span>
            <button type="button" className={styles.primary} onClick={props.onCreateHandler} disabled={locked}>
              + Crea funzione
            </button>
          </div>
        ) : (
          <>
            <span className={styles.hint}>
              {isShared
                ? 'Costanti e funzioni di appoggio, visibili in tutte le funzioni degli input.'
                : `Eseguita per ogni messaggio su «${activeTab.label}». Disponibili: emit(output, messaggio), db.<nome>.get/set/read/write, log().`}
            </span>
            <CodeEditor
              key={`${props.nodeId}:${activeTab.id}`}
              value={props.activeCode}
              onChange={props.onCodeChange}
              readOnly={locked}
              ariaLabel={isShared ? 'Codice comune' : `Funzione per l'input ${activeTab.label}`}
            />
            {!isShared && (
              <button type="button" className={styles.removeHandler} onClick={props.onRemoveHandler} disabled={locked}>
                Rimuovi funzione
              </button>
            )}
          </>
        )}
      </div>

      <button type="button" className={styles.delete} onClick={props.onDelete} disabled={locked}>
        Elimina componente
      </button>
    </div>
  );
}
