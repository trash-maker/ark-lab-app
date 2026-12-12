import { Button } from '@/components/button';
import styles from './Hero.module.css';

export interface HeroProps {
  title: string;
  subtitle: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  onPrimaryCta: () => void;
  onSecondaryCta: () => void;
}

export function Hero({
  title,
  subtitle,
  primaryCtaLabel,
  secondaryCtaLabel,
  onPrimaryCta,
  onSecondaryCta,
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
    </section>
  );
}
