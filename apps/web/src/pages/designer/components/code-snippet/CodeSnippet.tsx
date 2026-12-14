import { useEffect, useState } from 'react';
import styles from './CodeSnippet.module.css';

export interface CodeSnippetProps {
  code: string;
  /** Testo accessibile del pulsante, es. «Copia la chiamata a POST /pagamenti». */
  copyLabel: string;
}

/** Riga di codice da incollare nella funzione, con pulsante per copiarla. */
export function CodeSnippet({ code, copyLabel }: CodeSnippetProps) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = () => {
    void navigator.clipboard?.writeText(code).then(() => setCopied(true), () => setCopied(false));
  };

  return (
    <div className={styles.snippet}>
      <code className={styles.code}>{code}</code>
      <button type="button" className={styles.copy} onClick={copy} aria-label={copyLabel} title={copyLabel}>
        {copied ? 'Copiato' : 'Copia'}
      </button>
    </div>
  );
}
