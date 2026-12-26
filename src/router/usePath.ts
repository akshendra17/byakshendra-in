import { useEffect, useState } from 'react';
import { normalizePath } from './navigate';

export function usePath() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPop = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => {
        document.querySelector(hash)?.scrollIntoView({
          behavior: reduce ? 'auto' : 'smooth',
        });
      });
      return;
    }
    window.scrollTo(0, 0);
  }, [path]);

  return path;
}
