import { Link } from '../router/Link';
import styles from './Nav.module.css';

interface NavProps {
  backHref: string;
  backLabel?: string;
}

export function Nav({ backHref, backLabel = 'Back' }: NavProps) {
  return (
    <header className={styles.nav}>
      <div className={styles.inner}>
        <Link href={backHref} className={styles.back}>
          ← {backLabel}
        </Link>
      </div>
    </header>
  );
}
