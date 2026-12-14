import styles from './InspectorHelp.module.css';

export function InspectorHelp() {
  return (
    <div className={styles.help}>
      <p>Seleziona un componente o un collegamento per configurarlo.</p>
      <ol>
        <li>
          Aggiungi componenti dalla <strong>libreria</strong>: clic o trascinamento sul canvas.
        </li>
        <li>
          Per collegare, trascina da un pallino di <strong>uscita</strong> (a destra) a uno di <strong>ingresso</strong> (a sinistra). Il
          pallino verde in basso di un microservizio si collega a un database.
        </li>
        <li>
          Per le <strong>chiamate REST</strong>, collega il pallino azzurro in basso a destra di un microservizio (client) a quello in alto
          di un altro (API), poi aggiungi i suoi endpoint nelle proprietà. Nel codice: <code>await http.get('servizio', '/percorso')</code>.
        </li>
        <li>Un ingresso tratteggiato non ha una funzione: i suoi messaggi vengono ignorati. Un endpoint senza funzione risponde 501.</li>
        <li>
          Premi <strong>Avvia</strong> o <strong>Step</strong> per simulare; il ▶ viola su un trigger manuale invia un messaggio.
        </li>
        <li>
          <kbd>Canc</kbd> elimina l’elemento selezionato. Il diagramma si salva da solo nel browser.
        </li>
      </ol>
    </div>
  );
}
