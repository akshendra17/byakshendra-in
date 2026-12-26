import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { CityClockContext } from './cityClockContext';
import { formatCityClock, lookForHour, phaseLabelForHour } from './sky';
import { worldClock } from './worldClock';

/** Publishes the clock to DOM UI once a second. The 3D scene must not use this. */
export function CityClockProvider({ children }: { children: ReactNode }) {
  const [hours, setHours] = useState(worldClock.now);
  const [playing, setPlaying] = useState(worldClock.isPlaying);
  const [reduceMotion, setReduceMotion] = useState(worldClock.reduceMotion);

  useEffect(() => {
    const sync = () => {
      setHours(worldClock.now());
      setPlaying(worldClock.isPlaying());
      setReduceMotion(worldClock.reduceMotion());
    };
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMedia = () => worldClock.setReduceMotion(media.matches);
    const unsubscribe = worldClock.subscribe(sync);
    const id = window.setInterval(() => setHours(worldClock.now()), 1000);
    media.addEventListener('change', onMedia);
    onMedia();
    return () => {
      unsubscribe();
      window.clearInterval(id);
      media.removeEventListener('change', onMedia);
    };
  }, []);

  const value = useMemo(
    () => ({
      ...lookForHour(hours),
      clockLabel: formatCityClock(hours),
      phaseLabel: phaseLabelForHour(hours),
      reduceMotion,
      playing,
      setHours: worldClock.setHours,
      togglePlaying: worldClock.togglePlaying,
    }),
    [hours, playing, reduceMotion],
  );

  const style = {
    '--city-sky': value.sky,
    '--city-sky-far': value.skyFar,
    '--city-ink': value.ink,
    '--city-ink-muted': value.inkMuted,
    '--city-plaster': value.plaster,
    '--city-plaster-deep': value.plasterDeep,
    '--city-road': value.road,
    '--city-walk': value.walk,
    '--city-window': value.window,
    '--city-lamp': String(value.lamp),
    '--city-star': String(value.star),
  } as CSSProperties;

  return (
    <CityClockContext.Provider value={value}>
      <div className="city-root" data-phase={value.phase} style={style}>
        {children}
      </div>
    </CityClockContext.Provider>
  );
}
