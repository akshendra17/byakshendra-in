import { Link } from '../router/Link';
import styles from './NotFound.module.css';

export function NotFound() {
  return (
    <main id="content" className={styles.main}>
      <h1 className="heading-2">No building at this address</h1>
      <p className={`body-3 ${styles.body}`}>
        That URL is not on this island. Return to the block and pick a door that exists.
      </p>
      <Link className={styles.back} href="/">
        Back to the island
      </Link>
    </main>
  );
}
