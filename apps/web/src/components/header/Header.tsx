import styles from './Header.module.css';

export interface NavLink {
  label: string;
  href: string;
}

export interface HeaderProps {
  brand: string;
  links: NavLink[];
}

export function Header({ brand, links }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <a href="/" className={styles.brand}>
          {brand}
        </a>
        <nav aria-label="Navigazione principale">
          <ul className={styles.links}>
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
