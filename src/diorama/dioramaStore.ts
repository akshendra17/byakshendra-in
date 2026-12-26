import { createContext } from 'react';
import type { LandmarkId, NavId } from './landmarks';

export interface DioramaState {
  hovered: LandmarkId | null;
  selected: LandmarkId | null;
  nav: NavId;
  flying: boolean;
  homeNonce: number;
  toast: string | null;
  setHovered: (id: LandmarkId | null) => void;
  select: (id: LandmarkId) => void;
  goHome: () => void;
  goNav: (id: NavId) => void;
  closeOverlay: () => void;
  setFlying: (value: boolean) => void;
  showToast: (message: string) => void;
}

export const DioramaContext = createContext<DioramaState | null>(null);
