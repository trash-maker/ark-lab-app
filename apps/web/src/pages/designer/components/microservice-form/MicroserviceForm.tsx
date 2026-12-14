import { HTTP_METHODS, type HttpMethod } from '@ark-lab/architecture-model';
import { FormField } from '@/components/form-field';
import { CodeEditor } from '../code-editor';
import styles from './MicroserviceForm.module.css';
import { CodeSnippet } from '../code-snippet';

export interface PortItem {
  id: string;
  name: string;
}

export interface InputItem extends PortItem {
  hasHandler: boolean;
  confirmingRemoval: boolean;
}

export interface EndpointItem {
  id: string;
  method: HttpMethod;
  path: string;
  hasHandler: boolean;
  confirmingRemoval: boolean;
  /** Percorso non valido o endpoint duplicato. */
  error?: string;
}

export interface CodeTab {
  id: string;
  label: string;
  kind: 'input' | 'endpoint' | 'shared';
  state: 'code' | 'missing' | 'shared';
}

export interface RestCallItem {
  id: string;
  /** Es. `payment-gateway · POST /pagamenti`. */
  label: string;
  snippet: string;
}

export interface MicroserviceFormProps {
  nodeId: string;
  name: string;
  inputs: InputItem[];
  outputs: PortItem[];
  endpoints: EndpointItem[];
  databases: string[];
  /** Endpoint collegati a «chiamate REST», con il codice per chiamarli. */
  calls: RestCallItem[];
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
  onChangeEndpoint: (id: string, patch: { method?: HttpMethod; path?: string }) => void;
  onRemoveEndpoint: (id: string) => void;
  onConfirmRemoveEndpoint: (id: string) => void;
  onAddEndpoint: () => void;
  onSelectTab: (id: string) => void;
  onCodeChange: (code: string) => void;
  onCreateHandler: () => void;
  onRemoveHandler: () => void;
  onDelete: () => void;
}

const CONTEXT_HELP =
  'Disponibili: emit(output, messaggio), db.<nome>.get/set/read/write, await http.get/post/put/patch/delete(servizio, percorso, body) → { status, body }, log().';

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
                <span>L’input «{port.name}» ha una funzione: eliminandolo elimini anche il suo codice e le chiamate REST collegate.</span>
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

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Endpoint REST</legend>
        {props.endpoints.length === 0 && <span className={styles.hint}>Nessuno: aggiungine uno per ricevere chiamate dagli altri microservizi.</span>}
        {props.endpoints.map((endpoint) => (
          <div key={endpoint.id} className={styles.portBlock}>
            <div className={styles.portRow}>
              <select
                className={`input ${styles.method}`}
                aria-label={`Metodo di ${endpoint.method} ${endpoint.path}`}
                value={endpoint.method}
                onChange={(e) => props.onChangeEndpoint(endpoint.id, { method: e.target.value as HttpMethod })}
                disabled={locked}
              >
                {HTTP_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                className={`input ${styles.path}`}
                aria-label={`Percorso di ${endpoint.method} ${endpoint.path}`}
                aria-invalid={endpoint.error ? true : undefined}
                value={endpoint.path}
                spellCheck={false}
                onChange={(e) => props.onChangeEndpoint(endpoint.id, { path: e.target.value })}
                disabled={locked}
              />
              <button
                type="button"
                className={styles.iconButton}
                onClick={() => props.onRemoveEndpoint(endpoint.id)}
                disabled={locked}
                aria-label={`Rimuovi l'endpoint ${endpoint.method} ${endpoint.path}`}
              >
                ×
              </button>
            </div>
            {endpoint.error && (
              <span className={styles.fieldError} role="status">
                {endpoint.error}
              </span>
            )}
            {endpoint.confirmingRemoval && (
              <div className={styles.confirm} role="alert">
                <span>
                  L’endpoint {endpoint.method} {endpoint.path} ha una funzione: eliminandolo elimini anche il suo codice e le chiamate REST collegate.
                </span>
                <div className={styles.confirmActions}>
                  <button type="button" className={styles.danger} onClick={() => props.onConfirmRemoveEndpoint(endpoint.id)}>
                    Elimina endpoint e funzione
                  </button>
                  <button type="button" className={styles.secondary} onClick={props.onCancelRemoveInput}>
                    Annulla
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        <button type="button" className={styles.add} onClick={props.onAddEndpoint} disabled={locked}>
          + Aggiungi endpoint
        </button>
      </fieldset>

      <FormField label="Database collegati">
        <span className={styles.databases}>
          {props.databases.length ? props.databases.join(', ') : 'Nessuno: collega il pallino verde in basso a un database'}
        </span>
      </FormField>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Chiamate REST verso</legend>
        {props.calls.length ? (
          props.calls.map((call) => (
            <div key={call.id} className={styles.callBlock}>
              <span className={styles.calls}>{call.label}</span>
              <CodeSnippet code={call.snippet} copyLabel={`Copia la chiamata a ${call.label}`} />
            </div>
          ))
        ) : (
          <span className={styles.callsEmpty}>Nessun endpoint: collega il rombo azzurro «chiamate REST» a un endpoint di un altro microservizio.</span>
        )}
      </fieldset>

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
                    ? `Funzione per ${tab.kind === 'endpoint' ? "l'endpoint" : "l'input"} ${tab.label}`
                    : tab.kind === 'endpoint'
                      ? 'Nessuna funzione: risponde 501'
                      : 'Nessuna funzione: i messaggi vengono ignorati'
              }
            >
              <span className={`${styles.dot} ${styles[tab.state]}`} aria-hidden="true" />
              <span className={tab.kind === 'endpoint' ? styles.tabEndpoint : undefined}>{tab.label}</span>
            </button>
          ))}
        </div>

        {props.activeCode === null ? (
          <div className={styles.empty}>
            <span>
              {activeTab.kind === 'endpoint'
                ? `Nessuna funzione: ${activeTab.label} risponde 501 Not Implemented.`
                : `Nessuna funzione: i messaggi su «${activeTab.label}» vengono ignorati.`}
            </span>
            <button type="button" className={styles.primary} onClick={props.onCreateHandler} disabled={locked}>
              + Crea funzione
            </button>
          </div>
        ) : (
          <>
            <span className={styles.hint}>
              {isShared
                ? 'Costanti e funzioni di appoggio, visibili in tutte le funzioni di input ed endpoint.'
                : activeTab.kind === 'endpoint'
                  ? `Eseguita per ogni richiesta ${activeTab.label}: request = { method, path, params, query, body }; restituisci { status, body }. ${CONTEXT_HELP}`
                  : `Eseguita per ogni messaggio su «${activeTab.label}». ${CONTEXT_HELP}`}
            </span>
            <CodeEditor
              key={`${props.nodeId}:${activeTab.id}`}
              value={props.activeCode}
              onChange={props.onCodeChange}
              readOnly={locked}
              ariaLabel={isShared ? 'Codice comune' : `Funzione per ${activeTab.kind === 'endpoint' ? "l'endpoint" : "l'input"} ${activeTab.label}`}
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
