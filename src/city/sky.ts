export type CityPhase = 'night' | 'sunrise' | 'day' | 'sunset';
export type WorldPhase = 'Dawn' | 'Day' | 'Golden Hour' | 'Blue Hour' | 'Night';

export interface CityLook {
  hours: number;
  phase: CityPhase;
  sky: string;
  skyFar: string;
  ink: string;
  inkMuted: string;
  plaster: string;
  plasterDeep: string;
  road: string;
  walk: string;
  window: string;
  lamp: number;
  star: number;
}

const STOPS: { h: number; look: Omit<CityLook, 'hours' | 'phase'> }[] = [
  {
    h: 0,
    look: {
      sky: '#10182a',
      skyFar: '#1a2740',
      ink: '#f3ead8',
      inkMuted: '#c9bba3',
      plaster: '#3a342c',
      plasterDeep: '#2a261f',
      road: '#1a1c1e',
      walk: '#2c2a26',
      window: '#f0c56a',
      lamp: 1,
      star: 1,
    },
  },
  {
    h: 5.2,
    look: {
      sky: '#1c2740',
      skyFar: '#3a3350',
      ink: '#f3ead8',
      inkMuted: '#c9bba3',
      plaster: '#4a433a',
      plasterDeep: '#353028',
      road: '#222428',
      walk: '#34312c',
      window: '#f0c56a',
      lamp: 0.7,
      star: 0.45,
    },
  },
  {
    h: 6.4,
    look: {
      sky: '#e39a62',
      skyFar: '#f0c48a',
      ink: '#241c14',
      inkMuted: '#5a4636',
      plaster: '#e4d3b4',
      plasterDeep: '#cbb892',
      road: '#4a4742',
      walk: '#b7a78c',
      window: '#fff4d2',
      lamp: 0.15,
      star: 0,
    },
  },
  {
    h: 8,
    look: {
      sky: '#8eb7d4',
      skyFar: '#c5dced',
      ink: '#1c1814',
      inkMuted: '#4d453c',
      plaster: '#efe4cf',
      plasterDeep: '#d7c6a6',
      road: '#5a5854',
      walk: '#cfc3ae',
      window: '#d7e7f2',
      lamp: 0,
      star: 0,
    },
  },
  {
    h: 16.5,
    look: {
      sky: '#7eafd0',
      skyFar: '#d5e6f2',
      ink: '#1c1814',
      inkMuted: '#4d453c',
      plaster: '#efe4cf',
      plasterDeep: '#d7c6a6',
      road: '#5a5854',
      walk: '#cfc3ae',
      window: '#d7e7f2',
      lamp: 0,
      star: 0,
    },
  },
  {
    h: 18.2,
    look: {
      sky: '#d56a3c',
      skyFar: '#efb06a',
      ink: '#24180f',
      inkMuted: '#5a3d2c',
      plaster: '#e6c9a0',
      plasterDeep: '#c9a57a',
      road: '#3f3a36',
      walk: '#a88868',
      window: '#ffe2a0',
      lamp: 0.35,
      star: 0,
    },
  },
  {
    h: 19.4,
    look: {
      sky: '#24304c',
      skyFar: '#3d3558',
      ink: '#f3ead8',
      inkMuted: '#c9bba3',
      plaster: '#3f3932',
      plasterDeep: '#2c2822',
      road: '#1c1e22',
      walk: '#2e2c28',
      window: '#f0c56a',
      lamp: 0.85,
      star: 0.55,
    },
  },
  {
    h: 24,
    look: {
      sky: '#10182a',
      skyFar: '#1a2740',
      ink: '#f3ead8',
      inkMuted: '#c9bba3',
      plaster: '#3a342c',
      plasterDeep: '#2a261f',
      road: '#1a1c1e',
      walk: '#2c2a26',
      window: '#f0c56a',
      lamp: 1,
      star: 1,
    },
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const n = hex.replace('#', '');
  return [
    Number.parseInt(n.slice(0, 2), 16),
    Number.parseInt(n.slice(2, 4), 16),
    Number.parseInt(n.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.round(v).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

function mixNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function phaseForHour(hours: number): CityPhase {
  if (hours < 5.2 || hours >= 19.4) return 'night';
  if (hours < 8) return 'sunrise';
  if (hours < 16.5) return 'day';
  return 'sunset';
}

export function phaseLabelForHour(hours: number): WorldPhase {
  const wrapped = ((hours % 24) + 24) % 24;
  if (wrapped < 5.4 || wrapped >= 20.1) return 'Night';
  if (wrapped < 7.4) return 'Dawn';
  if (wrapped < 16.6) return 'Day';
  if (wrapped < 19.15) return 'Golden Hour';
  if (wrapped < 20.1) return 'Blue Hour';
  return 'Night';
}

export function sunPositionForHour(hours: number): [number, number, number] {
  const wrapped = ((hours % 24) + 24) % 24;
  const start = 6;
  const zenith = 12.5;
  const end = 19.15;
  let t = 0;
  if (wrapped <= start || wrapped >= end) {
    t = wrapped <= start ? 0 : 1;
  } else if (wrapped <= zenith) {
    t = ((wrapped - start) / (zenith - start)) * 0.5;
  } else {
    t = 0.5 + ((wrapped - zenith) / (end - zenith)) * 0.5;
  }
  const angle = t * Math.PI;
  const x = Math.cos(angle) * 42;
  const y = Math.sin(angle) * 30;
  const z = -16;
  return [x, Math.max(-4, y), z];
}

export function moonPositionForHour(hours: number): [number, number, number] {
  const [x, y, z] = sunPositionForHour(hours + 12);
  return [-x * 0.35, Math.max(6, Math.abs(y) * 0.55 + 6), z];
}

export function nightAmount(hours: number): number {
  const wrapped = ((hours % 24) + 24) % 24;
  if (wrapped >= 19.25 || wrapped < 5.5) return 1;
  if (wrapped >= 19.15 && wrapped < 19.25) return (wrapped - 19.15) / 0.1;
  if (wrapped >= 5.5 && wrapped < 6) return 1 - (wrapped - 5.5) / 0.5;
  return 0;
}

export function headlightsOn(hours: number): boolean {
  const wrapped = ((hours % 24) + 24) % 24;
  return wrapped >= 18.333 || wrapped < 6.25;
}

export function lightsOnAmount(hours: number, stagger = 0): number {
  const wrapped = ((hours % 24) + 24) % 24;
  const onStart = 18.25 + stagger * 1;
  const onEnd = 19.25;
  const offStart = 6.05;
  const offEnd = 6.17 + stagger * 0.12;
  if (wrapped >= onEnd || wrapped < offStart) return 1;
  if (wrapped >= onStart && wrapped < onEnd) {
    return Math.min(1, (wrapped - onStart) / Math.max(0.08, onEnd - onStart));
  }
  if (wrapped >= offStart && wrapped < offEnd) {
    return 1 - (wrapped - offStart) / Math.max(0.08, offEnd - offStart);
  }
  return 0;
}

export function pedestrianDensity(hours: number): number {
  const wrapped = ((hours % 24) + 24) % 24;
  if (wrapped >= 23 || wrapped < 5.5) return 0.28;
  if (wrapped >= 5.5 && wrapped < 6) return 0.55;
  return 1;
}

export function lookForHour(hours: number): CityLook {
  const wrapped = ((hours % 24) + 24) % 24;
  let i = 0;
  while (i < STOPS.length - 1 && STOPS[i + 1].h < wrapped) i += 1;
  const a = STOPS[i];
  const b = STOPS[Math.min(i + 1, STOPS.length - 1)];
  const span = b.h - a.h || 1;
  const t = Math.min(1, Math.max(0, (wrapped - a.h) / span));

  return {
    hours: wrapped,
    phase: phaseForHour(wrapped),
    sky: mix(a.look.sky, b.look.sky, t),
    skyFar: mix(a.look.skyFar, b.look.skyFar, t),
    ink: mix(a.look.ink, b.look.ink, t),
    inkMuted: mix(a.look.inkMuted, b.look.inkMuted, t),
    plaster: mix(a.look.plaster, b.look.plaster, t),
    plasterDeep: mix(a.look.plasterDeep, b.look.plasterDeep, t),
    road: mix(a.look.road, b.look.road, t),
    walk: mix(a.look.walk, b.look.walk, t),
    window: mix(a.look.window, b.look.window, t),
    lamp: mixNum(a.look.lamp, b.look.lamp, t),
    star: mixNum(a.look.star, b.look.star, t),
  };
}

export function formatCityClock(hours: number): string {
  const wrapped = ((hours % 24) + 24) % 24;
  const h24 = Math.floor(wrapped);
  const m = Math.floor((wrapped - h24) * 60);
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${suffix}`;
}

export function localHoursNow(date = new Date()): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}
