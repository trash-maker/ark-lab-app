import type { Endpoint, HttpMethod, Json } from './types';

/** Metodi che inviano un corpo: per gli altri i campi del messaggio diventano parametri di query. */
export const BODY_METHODS: ReadonlySet<HttpMethod> = new Set(['POST', 'PUT', 'PATCH']);

export type TriggerRequest =
  | { ok: true; method: HttpMethod; path: string; body: Json; usedFields: string[] }
  | { ok: false; error: string };

const isObject = (v: Json): v is { [key: string]: Json } => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Richiesta che un trigger invia a un endpoint con il suo messaggio:
 * - i parametri `:nome` del percorso prendono il valore del campo `nome` del messaggio;
 * - POST, PUT e PATCH inviano il messaggio come corpo;
 * - GET e DELETE non hanno corpo: i campi semplici non usati nel percorso diventano query string.
 */
export function buildTriggerRequest(endpoint: Pick<Endpoint, 'method' | 'path'>, message: Json): TriggerRequest {
  const usedFields: string[] = [];
  let missing: string | undefined;
  const path = endpoint.path.replace(/:([A-Za-z_]\w*)/g, (_, name: string) => {
    const value = isObject(message) ? message[name] : undefined;
    if (value === undefined || value === null || typeof value === 'object') {
      missing ??= name;
      return `:${name}`;
    }
    usedFields.push(name);
    return encodeURIComponent(String(value));
  });
  if (missing) {
    return {
      ok: false,
      error: `${endpoint.method} ${endpoint.path}: il messaggio non ha il campo «${missing}» (testo o numero) da usare come parametro :${missing}.`,
    };
  }
  if (BODY_METHODS.has(endpoint.method)) return { ok: true, method: endpoint.method, path, body: message, usedFields };

  const query = new URLSearchParams();
  if (isObject(message)) {
    for (const [key, value] of Object.entries(message)) {
      if (usedFields.includes(key) || value === null || typeof value === 'object') continue;
      query.append(key, String(value));
    }
  }
  const qs = query.toString();
  return { ok: true, method: endpoint.method, path: qs ? `${path}?${qs}` : path, body: null, usedFields };
}
