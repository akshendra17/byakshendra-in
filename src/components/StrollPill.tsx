import { useEffect, useRef } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { stroll } from '../diorama/stroll';

/** Metres one tap moves. Holding keeps walking. */
const TAP = 1.8;

function Arrow({ direction, label }: { direction: -1 | 1; label: string }) {
  const timer = useRef(0);
  const stop = () => {
    window.clearTimeout(timer.current);
    stroll.hold('button', 0);
  };
  useEffect(() => stop, []);

  return (
    <button
      type="button"
      aria-label={label}
      className="pointer-events-auto grid size-10 touch-none place-items-center rounded-full text-[#f4efe4] transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#313131] active:scale-[0.94]"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        stroll.by(direction * TAP);
        timer.current = window.setTimeout(() => stroll.hold('button', direction), 220);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(event) => event.preventDefault()}
      // Enter and Space arrive as a click with no pointer behind it.
      onClick={(event) => {
        if (event.detail === 0) stroll.by(direction * TAP);
      }}
    >
      {direction < 0 ? <CaretLeft size={16} weight="bold" /> : <CaretRight size={16} weight="bold" />}
    </button>
  );
}

export function StrollPill() {
  return (
    <div className="pointer-events-none absolute bottom-36 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#181818]/84 p-1 whitespace-nowrap shadow-[0_12px_28px_rgba(0,0,0,0.3)] select-none sm:bottom-6">
      <Arrow direction={-1} label="Walk left" />
      <p className="caption-5 text-[#d7d0c4]">Drag or use ← → to explore</p>
      <Arrow direction={1} label="Walk right" />
    </div>
  );
}
