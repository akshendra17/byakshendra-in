import { site } from '../data/projects';
import { Link } from '../router/Link';
import styles from './Resume.module.css';

export function Resume() {
  return (
    <main id="content" className={styles.main}>
      <h1 className="heading-2">Resume</h1>
      {site.resumeReady ? (
        <p className={`body-3 ${styles.lead}`}>The resume file is ready to open.</p>
      ) : (
        <p className={`body-3 ${styles.lead}`}>
          The resume PDF is not posted yet. This library stays open so the stop is real, not a dead door.
        </p>
      )}
      <div className={styles.actions}>
        <a className={styles.primary} href={`mailto:${site.contactEmail}`}>
          Email for the resume
        </a>
        <Link className={styles.secondary} href="/">
          Back to the island
        </Link>
      </div>
    </main>
  );
}
