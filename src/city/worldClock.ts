/**
 * Transient world clock. One real minute is one simulated hour.
 *
 * Time is derived from an anchor, so nothing ticks and nothing re-renders.
 * The 3D scene reads `worldClock.now()` inside `useFrame`. React only hears
 * about discrete changes (scrub, play, pause) through `subscribe`.
 */
const START_HOURS = 18 + 35 / 60;
const MS_PER_HOUR = 60_000;

const wrap = (hours: number) => ((hours % 24) + 24) % 24;

let anchorAt = performance.now();
let anchorHours = START_HOURS;
let playing = true;
let reduceMotion = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function now() {
  if (!playing || reduceMotion) return anchorHours;
  return wrap(anchorHours + (performance.now() - anchorAt) / MS_PER_HOUR);
}

function rebase(hours: number) {
  anchorHours = wrap(hours);
  anchorAt = performance.now();
}

export const worldClock = {
  now,
  isPlaying: () => playing && !reduceMotion,
  reduceMotion: () => reduceMotion,
  setHours(hours: number) {
    rebase(hours);
    emit();
  },
  togglePlaying() {
    rebase(now());
    playing = !playing;
    emit();
  },
  setReduceMotion(value: boolean) {
    if (value === reduceMotion) return;
    rebase(now());
    reduceMotion = value;
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
