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
          Per le <strong>chiamate REST</strong>, aggiungi gli endpoint di un microservizio nelle sue proprietà: compaiono come rombi a
          sinistra. Collega il rombo «chiamate REST» (a destra) di un altro microservizio a ogni endpoint che deve chiamare. Nel codice:{' '}
          <code>await http.get('servizio', '/percorso')</code>; le proprietà del chiamante suggeriscono la riga da copiare.
        </li>
        <li>
          Anche l’uscita di un <strong>trigger</strong> si collega a un endpoint: a ogni invio il messaggio diventa la richiesta (parametri{' '}
          <code>:nome</code> dai campi omonimi, corpo per POST, PUT e PATCH).
        </li>
        <li>I pallini senza collegamenti compaiono passando sopra un componente, selezionandolo o mentre tracci un collegamento.</li>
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
