import { Link } from 'react-router-dom';
import { ThemeToggle, type ThemeOption } from '@/components/theme-toggle';
import styles from './Header.module.css';

/** Link a un'ancora della pagina (`href`) o a una route dell'app (`to`). */
export type NavLink = { label: string; href: string; to?: never } | { label: string; to: string; href?: never };

export interface HeaderProps {
  brand: string;
  brandHref: string;
  links: NavLink[];
  theme: ThemeOption;
  onThemeChange: (theme: ThemeOption) => void;
}

export function Header({ brand, brandHref, links, theme, onThemeChange }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a href={brandHref} className={styles.brand}>
          {brand}
        </a>
        <nav aria-label="Navigazione principale">
          <ul className={styles.links}>
            {links.map((link) => (
              <li key={link.label} className={link.to === undefined ? styles.anchor : undefined}>
                {link.to !== undefined ? (
                  <Link to={link.to} className={styles.cta}>
                    {link.label}
                  </Link>
                ) : (
                  <a href={link.href}>{link.label}</a>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <ThemeToggle value={theme} onChange={onThemeChange} />
      </div>
    </header>
  );
}
