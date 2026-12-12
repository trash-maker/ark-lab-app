import { Button } from '@/components/button';
import styles from './NotFoundMessage.module.css';

export interface NotFoundMessageProps {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

export function NotFoundMessage({ title, description, actionLabel, onAction }: NotFoundMessageProps) {
  return (
    <main className={styles.container}>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.description}>{description}</p>
      <Button onClick={onAction}>{actionLabel}</Button>
    </main>
  );
}
