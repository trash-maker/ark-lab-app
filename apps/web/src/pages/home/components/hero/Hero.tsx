import type { ReactNode } from 'react';
import { Button } from '@/components/button';
import styles from './Hero.module.css';

export interface HeroProps {
  title: string;
  subtitle: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  onPrimaryCta: () => void;
  onSecondaryCta: () => void;
  /** Anteprima del prodotto sotto le azioni (screenshot o video). */
  media?: ReactNode;
}

export function Hero({
  title,
  subtitle,
  primaryCtaLabel,
  secondaryCtaLabel,
  onPrimaryCta,
  onSecondaryCta,
  media,
}: HeroProps) {
  return (
    <section className={styles.hero}>
      <div className={styles.inner}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{subtitle}</p>
        <div className={styles.actions}>
          <Button onClick={onPrimaryCta}>{primaryCtaLabel}</Button>
          <Button variant="secondary" onClick={onSecondaryCta}>
            {secondaryCtaLabel}
          </Button>
        </div>
      </div>
      {media && <div className={styles.media}>{media}</div>}
    </section>
  );
}
