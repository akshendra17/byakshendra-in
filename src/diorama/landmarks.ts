export type LandmarkId = 'library' | 'txnnova' | 'lot' | 'future' | 'email' | 'github';
export type NavId = 'home' | 'projects' | 'about' | 'contact';

export interface Landmark {
  label: string;
  /** Point to look at, and the half extents that must stay in frame. */
  look: [number, number, number];
  frame: [halfWidth: number, halfHeight: number];
  /** Invisible click volume: centre and size. */
  hit: { at: [number, number, number]; size: [number, number, number] };
  /** Door marker. The lot has its own "In Progress" pill instead. */
  beacon?: [number, number, number];
}

export const LANDMARKS: Record<LandmarkId, Landmark> = {
  library: {
    label: 'Library',
    look: [-8.9, 3.7, -2.2],
    frame: [3.5, 4.1],
    hit: { at: [-8.9, 3.8, -4], size: [5.9, 7.6, 4] },
    beacon: [-8.9, 1.95, -1.9],
  },
  txnnova: {
    label: 'TxnNova',
    look: [-2.1, 4, -1.8],
    frame: [3.9, 4.6],
    hit: { at: [-2.1, 4, -3.6], size: [6.7, 8, 4.6] },
    beacon: [-1.12, 1.45, -1.4],
  },
  lot: {
    label: 'Currently building',
    look: [4, 3.6, -3.8],
    frame: [3.4, 4],
    hit: { at: [4, 3, -4], size: [4.6, 6, 4.4] },
  },
  future: {
    label: 'Future product',
    look: [9.7, 3.2, -2.2],
    frame: [3.5, 3.8],
    hit: { at: [9.7, 3.3, -4], size: [5.8, 6.6, 3.9] },
    beacon: [8.62, 1.75, -1.95],
  },
  email: {
    label: 'Email',
    look: [-5.6, 1.1, 0.74],
    frame: [1.6, 1.6],
    hit: { at: [-5.6, 0.8, 0.74], size: [0.9, 1.4, 0.8] },
  },
  github: {
    label: 'GitHub',
    look: [12.1, 1.4, -1.6],
    frame: [1.7, 1.7],
    hit: { at: [12.1, 1.25, -1.6], size: [0.9, 2.3, 0.6] },
  },
};

export const LANDMARK_IDS = Object.keys(LANDMARKS) as LandmarkId[];
