import { caseStudies, projectUrl, projects, site } from '../data/projects';
import { Link } from '../router/Link';
import styles from './TxnNovaCaseStudy.module.css';

const study = caseStudies.txnnova;
const txnnova = projects.find((project) => project.slug === 'txnnova');

export function TxnNovaCaseStudy() {
  if (!study || !txnnova) return null;

  const liveUrl = projectUrl(txnnova);

  return (
    <main id="content" className={styles.main}>
      <p className={styles.back}>
        <Link href="/">Back to the island</Link>
      </p>
      <header>
        <h1 className="heading-2">{study.title}</h1>
        <p className={`body-3 ${styles.subtitle}`}>{study.subtitle}</p>
        <p className={`body-6 ${styles.role}`}>{study.role}</p>
        <p className={`caption-2 ${styles.stack}`}>{study.stack.join(' · ')}</p>
        <a className={styles.action} href={liveUrl}>
          Open TxnNova
        </a>
      </header>

      <section aria-labelledby="problem-heading">
        <h2 id="problem-heading" className="heading-4">
          The problem
        </h2>
        <p className={`body-3 ${styles.lead}`}>{study.challenge}</p>
        <figure className={styles.figure}>
          <img
            src={study.image.src}
            alt={study.image.alt}
            width={study.image.width}
            height={study.image.height}
            loading="lazy"
          />
          <figcaption className="caption-2">Dashboard after a bank export is imported.</figcaption>
        </figure>
      </section>

      <section className={styles.built} aria-labelledby="built-heading">
        <h2 id="built-heading" className="heading-4">
          What I built
        </h2>
        <p className="body-3">{study.solution}</p>
      </section>

      <section className={styles.records} aria-labelledby="records-heading">
        <h2 id="records-heading" className="heading-4">
          From file to month
        </h2>
        <dl className={styles.recordList}>
          {study.records.map((record) => (
            <div key={record.label} className={styles.record}>
              <dt className="title-2">{record.label}</dt>
              <dd className="body-3">{record.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.specWrap} aria-labelledby="spec-heading">
        <h2 id="spec-heading" className="heading-4">
          What it does
        </h2>
        <dl className={styles.spec}>
          {study.features.map((feature) => (
            <div key={feature.title} className={styles.row}>
              <dt className="title-2">{feature.title}</dt>
              <dd className="body-3">{feature.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav className={styles.trail} aria-label="Related">
        <Link href="/">Island</Link>
        <a href={site.githubUrl} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        <a href={`mailto:${site.contactEmail}`}>Contact</a>
      </nav>
    </main>
  );
}
