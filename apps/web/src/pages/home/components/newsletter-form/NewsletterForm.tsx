import type { FormEvent } from 'react';
import { Button } from '@/components/button';
import styles from './NewsletterForm.module.css';

export type NewsletterStatus = 'idle' | 'invalid' | 'submitting' | 'success';

export interface NewsletterFormProps {
  id?: string;
  email: string;
  status: NewsletterStatus;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
}

const MESSAGES: Partial<Record<NewsletterStatus, string>> = {
  invalid: 'Inserisci un indirizzo email valido.',
  success: 'Grazie! Ti terremo aggiornato.',
};

export function NewsletterForm({ id, email, status, onEmailChange, onSubmit }: NewsletterFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const message = MESSAGES[status];
  const isSubmitting = status === 'submitting';

  return (
    <section id={id} className={styles.section}>
      <div className={styles.inner}>
        <h2 className={styles.title}>Resta aggiornato</h2>
        <p className={styles.subtitle}>Iscriviti per ricevere novità e accesso anticipato.</p>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label htmlFor="newsletter-email" className={styles.srOnly}>
            Email
          </label>
          <input
            id="newsletter-email"
            type="email"
            placeholder="nome@esempio.it"
            className={styles.input}
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            aria-invalid={status === 'invalid'}
            aria-describedby={message ? 'newsletter-message' : undefined}
            disabled={isSubmitting}
          />
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Invio…' : 'Iscriviti'}
          </Button>
        </form>
        {message && (
          <p
            id="newsletter-message"
            role="status"
            className={status === 'success' ? styles.success : styles.error}
          >
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
