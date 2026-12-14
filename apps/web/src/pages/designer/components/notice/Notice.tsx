import styles from './Notice.module.css';

export interface NoticeProps {
  message: string;
  tone: 'info' | 'success' | 'error';
}

export function Notice({ message, tone }: NoticeProps) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`${styles.notice} ${styles[tone]}`}>
      {message}
    </div>
  );
}
