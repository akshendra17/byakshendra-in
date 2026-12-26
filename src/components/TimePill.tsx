import { Moon, Pause, Play, Sun } from '@phosphor-icons/react';
import { useWorldClock } from '../city/useWorldClock';

export function TimePill() {
  const { hours, clockLabel, phaseLabel, playing, setHours, togglePlaying } = useWorldClock();
  const night = hours < 6.2 || hours >= 19.2;

  return (
    <div className="pointer-events-auto absolute top-4 left-4 z-20 w-[min(280px,calc(100%-32px))] rounded-2xl bg-[#181818]/84 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.35)] sm:top-6 sm:left-6">
      <div className="flex items-center justify-between gap-3">
        <p className="caption-1 flex items-center gap-2 text-[#f4efe4]">
          {night ? <Moon size={16} weight="fill" /> : <Sun size={16} weight="fill" />}
          <span>
            {clockLabel} · {phaseLabel}
          </span>
        </p>
        <button
          type="button"
          className="button-sm rounded-full px-2 py-1 text-[#f4efe4] shadow-[inset_0_0_0_1px_#6d675c]"
          onClick={togglePlaying}
          aria-label={playing ? 'Pause world clock' : 'Play world clock'}
        >
          {playing ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />}
        </button>
      </div>
      <label className="mt-2 block">
        <span className="sr-only">Scrub world time</span>
        <input
          className="w-full accent-[#e2b56a]"
          type="range"
          min={0}
          max={24}
          step={0.05}
          value={hours}
          onChange={(event) => setHours(Number(event.target.value))}
          // Hands the arrow keys back to walking once the mouse lets go.
          onPointerUp={(event) => event.currentTarget.blur()}
        />
      </label>
    </div>
  );
}
