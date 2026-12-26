import { createContext } from 'react';
import type { CityLook } from './sky';

export interface CityClockValue extends CityLook {
  clockLabel: string;
  phaseLabel: string;
  reduceMotion: boolean;
  playing: boolean;
  setHours: (hours: number) => void;
  togglePlaying: () => void;
}

export const CityClockContext = createContext<CityClockValue | null>(null);
