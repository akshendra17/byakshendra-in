import { Color } from 'three';

/*
 * ACES darkens and desaturates whatever passes through it. The sky and fog have
 * to land on exact hex values, so their colours are run backwards through the
 * same curve first. Matrices match three's ACESFilmicToneMapping.
 */
const IN = [0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777];
const OUT = [1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602];
const mul = (m: number[], v: number[]) => [0, 3, 6].map((r) => m[r] * v[0] + m[r + 1] * v[1] + m[r + 2] * v[2]);

function aces(rgb: number[]) {
  const fitted = mul(IN, rgb.map((c) => c / 0.6)).map(
    (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081),
  );
  return mul(OUT, fitted);
}

function beforeAces(hex: string) {
  const target = new Color(hex).toArray().map((c) => Math.min(0.93, Math.max(0.0015, c)));
  let guess = [...target];
  for (let i = 0; i < 60; i += 1) {
    const got = aces(guess);
    guess = guess.map((c, k) => Math.min(8, c * Math.min(2, Math.max(0.5, target[k] / Math.max(1e-4, got[k])))));
  }
  return new Color().fromArray(guess);
}

interface Key {
  h: number;
  zenith: string;
  mid: string;
  horizon: string;
  cloud: string;
  cloudShade: string;
  clouds: number;
  glowColor: string;
  glowPower: number;
  lightColor: string;
  lightPower: number;
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  fog: string;
  near: number;
  far: number;
  env: number;
  night: number;
}

const NIGHT: Omit<Key, 'h'> = {
  zenith: '#060b17', mid: '#0c1426', horizon: '#13213d',
  cloud: '#1d2a47', cloudShade: '#0c1428', clouds: 0.35,
  glowColor: '#5f7fb8', glowPower: 0.05,
  lightColor: '#7ea2db', lightPower: 0.75,
  hemiSky: '#3a5488', hemiGround: '#1a1512', hemi: 0.5,
  fog: '#0d1629', near: 26, far: 85, env: 0.15, night: 1,
};

const KEYS: Key[] = [
  { h: 0, ...NIGHT },
  { h: 5.1, ...NIGHT },
  {
    h: 6, zenith: '#3b5284', mid: '#a5839a', horizon: '#f5a97f',
    cloud: '#ffc9a3', cloudShade: '#8a7396', clouds: 0.7,
  glowColor: '#ffb27a', glowPower: 0.5,
  lightColor: '#ffb88c', lightPower: 1.6,
    hemiSky: '#8a9cc8', hemiGround: '#5a4034', hemi: 0.48,
    fog: '#d89d83', near: 28, far: 95, env: 0.4, night: 0.12,
  },
  {
    h: 8, zenith: '#3d72b8', mid: '#86aedb', horizon: '#dfdcd4',
    cloud: '#fffaf0', cloudShade: '#a9b8cc', clouds: 0.7,
  glowColor: '#fff0d0', glowPower: 0.25,
  lightColor: '#ffe9cc', lightPower: 2.5,
    hemiSky: '#a9c4e8', hemiGround: '#6b5847', hemi: 0.48,
    fog: '#c8d2dc', near: 32, far: 110, env: 0.5, night: 0,
  },
  {
    h: 12.5, zenith: '#2f6fc4', mid: '#76a9e2', horizon: '#b7d8f5',
    cloud: '#ffffff', cloudShade: '#b4c4d8', clouds: 0.75,
  glowColor: '#fff6e8', glowPower: 0.1,
  lightColor: '#fff6e8', lightPower: 2.6,
    hemiSky: '#b4d0f2', hemiGround: '#75634f', hemi: 0.5,
    fog: '#b8d0e8', near: 34, far: 120, env: 0.5, night: 0,
  },
  {
    h: 16.6, zenith: '#3a6cb2', mid: '#8fb0d6', horizon: '#ecd8b8',
    cloud: '#fff3dc', cloudShade: '#a9b0c4', clouds: 0.75,
  glowColor: '#ffe2b0', glowPower: 0.25,
  lightColor: '#ffdfb0', lightPower: 2.7,
    hemiSky: '#a4bede', hemiGround: '#6b5442', hemi: 0.48,
    fog: '#d8cdb8', near: 32, far: 110, env: 0.48, night: 0,
  },
  {
    h: 18.583, zenith: '#3a4e73', mid: '#8d7482', horizon: '#f4a15d',
    cloud: '#f7b183', cloudShade: '#7d6678', clouds: 0.9,
  glowColor: '#ffab5c', glowPower: 0.5,
  lightColor: '#ff9d52', lightPower: 2.8,
    hemiSky: '#7f9cc9', hemiGround: '#523828', hemi: 0.52,
    fog: '#c98e6a', near: 28, far: 95, env: 0.62, night: 0,
  },
  {
    h: 19.08, zenith: '#25345c', mid: '#74607e', horizon: '#dd7f58',
    cloud: '#d67f70', cloudShade: '#4d4766', clouds: 0.85,
  glowColor: '#ff7f4a', glowPower: 0.35,
  lightColor: '#ff7f4a', lightPower: 2.2,
    hemiSky: '#6c80b4', hemiGround: '#3a2a26', hemi: 0.55,
    fog: '#8a6266', near: 28, far: 92, env: 0.46, night: 0.25,
  },
  {
    h: 19.5, zenith: '#132042', mid: '#33355a', horizon: '#594668',
    cloud: '#5a4a6c', cloudShade: '#232a4a', clouds: 0.6,
  glowColor: '#8a5a70', glowPower: 0.2,
  lightColor: '#6c8bc7', lightPower: 0.8,
    hemiSky: '#4b639c', hemiGround: '#241d20', hemi: 0.55,
    fog: '#232a47', near: 27, far: 90, env: 0.24, night: 0.6,
  },
  { h: 20.7, ...NIGHT },
  { h: 24, ...NIGHT },
];

const prepared = KEYS.map((key) => ({
  ...key,
  zenith: beforeAces(key.zenith),
  mid: beforeAces(key.mid),
  horizon: beforeAces(key.horizon),
  cloud: beforeAces(key.cloud),
  cloudShade: beforeAces(key.cloudShade),
  fog: beforeAces(key.fog),
  glowColor: new Color(key.glowColor),
  lightColor: new Color(key.lightColor),
  hemiSky: new Color(key.hemiSky),
  hemiGround: new Color(key.hemiGround),
}));

export type Atmosphere = (typeof prepared)[number];
const COLORS = ['zenith', 'mid', 'horizon', 'cloud', 'cloudShade', 'fog', 'glowColor', 'lightColor', 'hemiSky', 'hemiGround'] as const;
const NUMBERS = ['clouds', 'glowPower', 'lightPower', 'hemi', 'near', 'far', 'env', 'night'] as const;

export function createAtmosphere(): Atmosphere {
  const first = prepared[0];
  const copy = { ...first };
  for (const name of COLORS) copy[name] = first[name].clone();
  return copy;
}

/** Writes the look for `hours` into `out`. Allocates nothing. */
export function sampleAtmosphere(hours: number, out: Atmosphere) {
  let i = 0;
  while (i < prepared.length - 2 && prepared[i + 1].h <= hours) i += 1;
  const a = prepared[i];
  const b = prepared[i + 1];
  const t = Math.min(1, Math.max(0, (hours - a.h) / (b.h - a.h)));
  for (const name of COLORS) out[name].lerpColors(a[name], b[name], t);
  for (const name of NUMBERS) out[name] = a[name] + (b[name] - a[name]) * t;
  return out;
}

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Street and window lighting: 45% through golden hour, full by 19:40, off at 06:10. */
export function lampLevel(hours: number) {
  if (hours < 12) return 1 - smooth(6.05, 6.25, hours);
  return 0.45 * smooth(17.7, 18.3, hours) + 0.55 * smooth(18.83, 19.67, hours);
}

export const headlights = (hours: number) => (hours < 12 ? 1 - smooth(6.15, 6.35, hours) : smooth(18.15, 18.35, hours));
