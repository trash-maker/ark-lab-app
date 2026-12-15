import type { ChangeEvent } from 'react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle, type ThemeOption } from '@/components/theme-toggle';
import { ExportMenu, type ExportFormat } from './ExportMenu';
import styles from './DesignerToolbar.module.css';

export interface DesignerToolbarProps {
  homeTo: string;
  name: string;
  locked: boolean;
  running: boolean;
  timeLabel: string;
  speed: number;
  speeds: number[];
  onNameChange: (name: string) => void;
  onImportFile: (file: File) => void;
  onExport: (format: ExportFormat) => void;
  onNew: () => void;
  onLoadExample: () => void;
  onToggleRunning: () => void;
  onStep: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  theme: ThemeOption;
  onThemeChange: (theme: ThemeOption) => void;
}

export function DesignerToolbar(props: DesignerToolbarProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) props.onImportFile(file);
    event.target.value = '';
  };

  return (
    <header className={styles.toolbar}>
      <div className={styles.group}>
        <Link to={props.homeTo} className={styles.brand} aria-label="Ark Lab, torna alla home">
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#4f46e5" />
            <path d="M16 7 25 25h-4l-5-10-5 10H7z" fill="#fff" />
          </svg>
          Ark Lab
        </Link>
        <span className={styles.separator} aria-hidden="true">
          /
        </span>
        <label htmlFor="diagram-name" className="srOnly">
          Nome del diagramma
        </label>
        <input
          id="diagram-name"
          className={`input ${styles.name}`}
          value={props.name}
          onChange={(e) => props.onNameChange(e.target.value)}
          disabled={props.locked}
        />
      </div>

      <div className={styles.group}>
        <button type="button" className={styles.button} onClick={props.onNew} disabled={props.locked} title="Inizia un diagramma vuoto">
          Nuovo
        </button>
        <button type="button" className={styles.button} onClick={() => fileRef.current?.click()} disabled={props.locked}>
          Importa
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="srOnly" tabIndex={-1} onChange={handleFile} aria-hidden="true" />
        <ExportMenu onExport={props.onExport} />
        <button type="button" className={styles.button} onClick={props.onLoadExample} disabled={props.locked} title="Carica il diagramma d’esempio">
          Esempio
        </button>
      </div>

      <div className={styles.spacer} />

      <div className={styles.group}>
        <span className={styles.time} aria-live="off">
          t = {props.timeLabel}
        </span>
        <button
          type="button"
          className={`${styles.button} ${props.running ? styles.pause : styles.primary}`}
          onClick={props.onToggleRunning}
        >
          {props.running ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
              <path d="M8 5v14M16 5v14" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4l13 8-13 8z" />
            </svg>
          )}
          {props.running ? 'Pausa' : 'Avvia'}
        </button>
        <button type="button" className={styles.button} onClick={props.onStep} disabled={props.running}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M5 5l9 7-9 7zM18 5v14" />
          </svg>
          Step
        </button>
        <button type="button" className={styles.button} onClick={props.onReset}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5" />
          </svg>
          Reset
        </button>
        <label htmlFor="sim-speed" className={styles.speedLabel}>
          Velocità
        </label>
        <select id="sim-speed" className={`input ${styles.speed}`} value={props.speed} onChange={(e) => props.onSpeedChange(Number(e.target.value))}>
          {props.speeds.map((s) => (
            <option key={s} value={s}>
              {s}x
            </option>
          ))}
        </select>
        <ThemeToggle value={props.theme} onChange={props.onThemeChange} />
      </div>
    </header>
  );
}
