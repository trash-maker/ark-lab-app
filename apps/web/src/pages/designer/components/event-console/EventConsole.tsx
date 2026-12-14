import styles from './EventConsole.module.css';

export type ConsoleTab = 'events' | 'topics' | 'databases';
export type EventTone = 'trigger' | 'message' | 'rest' | 'ignored' | 'database' | 'log' | 'error' | 'info';

export interface ConsoleEvent {
  id: number;
  time: string;
  text: string;
  tone: EventTone;
}

export interface ConsoleSection {
  id: string;
  name: string;
  content: string;
}

export interface EventConsoleProps {
  activeTab: ConsoleTab;
  events: ConsoleEvent[];
  topics: ConsoleSection[];
  databases: ConsoleSection[];
  onTabChange: (tab: ConsoleTab) => void;
}

const TABS: { id: ConsoleTab; label: string }[] = [
  { id: 'events', label: 'Eventi' },
  { id: 'topics', label: 'Messaggi' },
  { id: 'databases', label: 'Database' },
];

export function EventConsole({ activeTab, events, topics, databases, onTabChange }: EventConsoleProps) {
  const sections = activeTab === 'topics' ? topics : databases;
  return (
    <section className={styles.console} aria-label="Console">
      <div role="tablist" className={styles.tabs}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            id={`console-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={tab.id === activeTab}
            aria-controls="console-panel"
            className={`${styles.tab} ${tab.id === activeTab ? styles.active : ''}`}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div id="console-panel" role="tabpanel" aria-labelledby={`console-tab-${activeTab}`} className={styles.body}>
        {activeTab === 'events' ? (
          events.length === 0 ? (
            <span className={styles.muted}>Nessun evento. Premi Avvia, Step o il ▶ di un trigger manuale.</span>
          ) : (
            <ol className={styles.events}>
              {events.map((e) => (
                <li key={e.id} className={styles.event}>
                  <span className={styles.time}>{e.time}</span>
                  <span className={styles[e.tone]}>{e.text}</span>
                </li>
              ))}
            </ol>
          )
        ) : sections.length === 0 ? (
          <span className={styles.muted}>{activeTab === 'topics' ? 'Nessun topic nel diagramma.' : 'Nessun database nel diagramma.'}</span>
        ) : (
          <div className={styles.sections}>
            {sections.map((s) => (
              <div key={s.id} className={styles.section}>
                <div className={activeTab === 'topics' ? styles.topicName : styles.dbName}>{s.name}</div>
                <pre className={styles.pre}>{s.content}</pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
