import styles from './Footer.module.css';

export interface FooterProps {
  copyright: string;
}

export function Footer({ copyright }: FooterProps) {
  return (
    <footer className={styles.footer}>
      <p>{copyright}</p>
    </footer>
  );
}
