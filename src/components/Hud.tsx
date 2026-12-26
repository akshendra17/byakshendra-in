import { ROOT_DOMAIN, site } from '../data/projects';
import { useDiorama } from '../diorama/useDiorama';
import type { NavId } from '../diorama/landmarks';
import { StrollPill } from './StrollPill';
import { TimePill } from './TimePill';

const NAV: { id: NavId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'projects', label: 'Projects' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export function Hud() {
  const { nav, goNav, toast } = useDiorama();

  return (
    <>
      <TimePill />

      <nav
        className="pointer-events-auto absolute top-28 right-4 left-4 z-20 flex justify-center gap-1 rounded-full bg-[#181818]/84 p-1 shadow-[0_12px_32px_rgba(0,0,0,0.35)] sm:top-6 sm:right-6 sm:left-auto sm:justify-start"
        aria-label="Street"
      >
        {NAV.map((item) => {
          const current = nav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`button-sm rounded-full px-3 py-2 transition-[transform,background-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#272727] active:scale-[0.98] ${
                current ? 'bg-[#313131] text-[#f4efe4]' : 'bg-transparent text-[#d7d0c4]'
              }`}
              aria-current={current ? 'page' : undefined}
              onClick={() => goNav(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <aside className="pointer-events-none absolute right-4 bottom-4 left-4 z-20 rounded-2xl bg-[#181818]/84 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.4)] sm:right-auto sm:bottom-6 sm:left-6 sm:w-[min(280px,calc(100%-48px))]">
        <p className="title-2 text-[#f4efe4]">{site.name}</p>
        <p className="body-6 mt-1 text-[#d7d0c4]">{site.role}</p>
        <p className="caption-5 mt-2 text-[#c9c2b6]">{ROOT_DOMAIN}</p>
      </aside>

      <StrollPill />

      {toast ? (
        <p
          className="caption-1 pointer-events-none absolute bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-[#1f1f1f] px-4 py-2 text-[#f4efe4] shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
          role="status"
        >
          {toast}
        </p>
      ) : null}
    </>
  );
}
