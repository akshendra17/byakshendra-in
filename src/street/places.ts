import type { Vec3 } from '../scene/kit';
import { BANK, GROUND as G, SPOT } from '../scene/layout';

export interface Place {
  /** Centre of the base. */
  at: Vec3;
  height: number;
  /** Longest horizontal side. Omit to scale evenly. */
  width?: number;
  turn?: number;
}

export const TREE_PLACES: Vec3[] = SPOT.trees.map(([x, z]) => [x, G, z]);
/** The viewer's own sidewalk. These only cast shadows on the road, so they never block a close-up. */
export const SHADE_TREES: Vec3[] = [[-14.6, G, 11.9], [-9.2, G, 12.1]];
export const SHADE_POSTS: Vec3[] = [[-16.5, G, 10.35], [-10.6, G, 10.35], [10.6, G, 10.35]];
export const BENCH_PLACES: Place[] = [{ at: [SPOT.bench[0], G, SPOT.bench[1]], height: 0.86 }];
export const ATM_PLACES: Place[] = [{ at: [(BANK.x0 + BANK.x1) / 2 - 2.06, 0.95, -2.36], height: 1.4, width: 0.86 }];
export const AC_PLACES: Place[] = [
  { at: [8.5, 6.6, -3.9], height: 0.95 },
  { at: [10.6, 6.6, -4.1], height: 0.95 },
];
export const CONE_PLACES: Place[] = [
  { at: [1.95, G, -1.2], height: 0.55 },
  { at: [4.05, G, -1.15], height: 0.55 },
];
