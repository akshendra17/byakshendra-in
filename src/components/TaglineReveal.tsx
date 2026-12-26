import { useEffect, useRef, useState } from 'react';
import styles from './TaglineReveal.module.css';

const LINES = [
  'The bank is open for anyone who wants to see the work.',
  'The library holds the resume. The empty lots are waiting.',
];

const WORDS = LINES.flatMap((line) => line.split(' '));

export function TaglineReveal() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setActive(WORDS.length);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset.index);
          setActive((current) => Math.max(current, index + 1));
        }
      },
      { rootMargin: '-62% 0px -32% 0px', threshold: 0 },
    );

    for (const node of refs.current) {
      if (node) observer.observe(node);
    }

    return () => observer.disconnect();
  }, []);

  let cursor = 0;

  return (
    <section className={styles.section} aria-label="Street note">
      <p className={`heading-3 ${styles.copy}`}>
        {LINES.map((line) => (
          <span key={line} className={styles.line}>
            {line.split(' ').map((word) => {
              const index = cursor;
              cursor += 1;
              return (
                <span
                  key={`${word}-${index}`}
                  ref={(node) => {
                    refs.current[index] = node;
                  }}
                  data-index={index}
                  className={index < active ? styles.on : styles.off}
                >
                  {word}{' '}
                </span>
              );
            })}
          </span>
        ))}
      </p>
    </section>
  );
}
