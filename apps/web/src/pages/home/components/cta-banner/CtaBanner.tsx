import { Button } from '@/components/button';
import styles from './CtaBanner.module.css';

export interface CtaBannerProps {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

export function CtaBanner({ title, description, actionLabel, onAction }: CtaBannerProps) {
  return (
    <section className={styles.banner}>
      <div className={styles.inner}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>
        <Button onClick={onAction} className={styles.button}>
          {actionLabel}
        </Button>
      </div>
    </section>
  );
}
