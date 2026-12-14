import type { ReactNode } from 'react';
import styles from './Showcase.module.css';

export interface ShowcaseItem {
  id: string;
  title: string;
  description: string;
  /** Screenshot o video. */
  media: ReactNode;
}

export interface ShowcaseProps {
  id: string;
  title: string;
  subtitle: string;
  items: ShowcaseItem[];
}

/** Sezione a righe alternate: testo da un lato, screenshot o video dall'altro. */
export function Showcase({ id, title, subtitle, items }: ShowcaseProps) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <h2 id={`${id}-title`} className={styles.title}>
            {title}
          </h2>
          <p className={styles.subtitle}>{subtitle}</p>
        </header>
        <div className={styles.rows}>
          {items.map((item, index) => (
            <article key={item.id} className={styles.row}>
              <div className={styles.text}>
                <span className={styles.index} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className={styles.itemTitle}>{item.title}</h3>
                <p className={styles.description}>{item.description}</p>
              </div>
              <div className={styles.media}>{item.media}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
