/** Street coordinates in metres. +x is right, +z is toward the viewer. */
export const GROUND = 0.15;
export const FACADE_Z = -2.2;

export const ROAD = { near: 9.8, far: 1, divider: 5.4, nearLane: 7.2, farLane: 3.2, zebraX: -4.2 };

export const LIBRARY = { x0: -11.8, x1: -6 };
export const BANK = { x0: -5.4, x1: 1.2 };
export const LOT = { x0: 1.6, x1: 6.4 };
export const LOFT = { x0: 6.8, x1: 12.6 };

/** The shutter's bottom edge: 45% of the 2.65m garage door is open. */
export const GARAGE = { x: 10, w: 3.1, h: 2.65, open: 0.45 };

/** Street furniture lines the curb, which leaves z -0.8 to 0.5 clear for walkers. */
export const SPOT = {
  bench: [-6.86, -1.35],
  mailbox: [-5.6, 0.74],
  bicycle: [2.45, 0.74],
  kiosk: [12.1, -1.6],
  trees: [[-11.1, 0.56], [5.75, 0.56]],
  /** Low planters on the viewer's curb, clear of the crosswalk and the centre view. */
  planters: [-12.4, -7.8, 2.8, 9.4],
  lamps: [[-5.05, 0.74], [1.4, 0.74], [-15.2, 0.74], [15.4, 0.74]],
} as const;

/** Planter size in metres. `bed` is the mulch level above the sidewalk. */
export const PLANTER = { w: 1.5, d: 0.55, h: 0.46, bed: 0.4, z: 10.05 };

export const WALK = { farRight: -0.5, farLeft: 0.25, nearRight: 11.4, nearLeft: 11.9 };

export const CAMERA = {
  fov: 44,
  base: [0, 1.9, 16.8] as const,
  look: [0, 3.6, -2.2] as const,
  parallax: [0.5, 0.12] as const,
  pan: 6.5,
  /** Half the street width to keep in frame when the window is narrower than 16:10. */
  halfStreet: 12.3,
  /** The same for phones, which pan to see the rest. */
  halfPhone: 4.6,
};
