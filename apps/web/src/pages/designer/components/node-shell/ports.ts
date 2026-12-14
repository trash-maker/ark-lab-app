/**
 * Classe globale delle porte senza collegamenti: il canvas le nasconde finché il componente
 * non è sotto il puntatore, selezionato o non si sta tracciando un collegamento.
 */
export const PORT_IDLE_CLASS = 'port-idle';

/** `port-idle` se la porta non ha collegamenti, altrimenti stringa vuota. */
export function idleClass(connected: readonly string[], portId: string): string {
  return connected.includes(portId) ? '' : PORT_IDLE_CLASS;
}
