import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { navigate, normalizePath } from './navigate';

interface LinkProps {
  href: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
}

export function Link({ href, children, className, style, ...rest }: LinkProps) {
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return;

    event.preventDefault();

    if (
      normalizePath(url.pathname) === normalizePath(window.location.pathname) &&
      url.hash
    ) {
      window.history.pushState({}, '', `${url.pathname}${url.hash}`);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.querySelector(url.hash)?.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
      });
      return;
    }

    navigate(`${url.pathname}${url.search}${url.hash}`);
  };

  return (
    <a href={href} className={className} style={style} onClick={onClick} {...rest}>
      {children}
    </a>
  );
}
