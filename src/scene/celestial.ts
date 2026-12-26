import { MathUtils, Vector3 } from 'three';

const HALF = Math.PI / 2;
const SUNRISE = 6;
const NOON = 12;
const SUNSET = 19;
const NIGHT = 24 - SUNSET + SUNRISE;

/**
 * 0 at sunrise, a quarter turn at noon, half a turn at sunset. A plain
 * (t - 6) / 24 circle sets at 18:00, which would put golden hour after dark, so
 * the afternoon is stretched to end at 19:00 and the night takes up the slack.
 */
export function sunAngle(hours: number) {
  const t = hours < SUNRISE ? hours + 24 : hours;
  if (t <= NOON) return ((t - SUNRISE) / (NOON - SUNRISE)) * HALF;
  if (t <= SUNSET) return HALF + ((t - NOON) / (SUNSET - NOON)) * HALF;
  return Math.PI + ((t - SUNSET) / NIGHT) * Math.PI;
}

/** East is right of frame, west is left. Elevation starts at the rooflines, which are this street's horizon. */
function place(angle: number, spread: number, climb: number, out: Vector3) {
  const azimuth = Math.cos(angle) * MathUtils.degToRad(spread);
  const elevation = MathUtils.degToRad(14 + climb * Math.sin(angle));
  return out.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation));
}

export function createCelestial() {
  return {
    angle: 0,
    sunDir: new Vector3(),
    moonDir: new Vector3(),
    /** Where the one shadow light stands. */
    light: new Vector3(),
    byDay: true,
    /** Reaches zero at the instant the light changes hands between sun and moon. */
    fade: 1,
    disc: 1,
  };
}
export type Celestial = ReturnType<typeof createCelestial>;

export function sampleCelestial(hours: number, out: Celestial) {
  const angle = sunAngle(hours);
  const height = Math.sin(angle);
  out.angle = angle;
  out.byDay = height > 0;
  // The sun passes overhead, above the frame. The moon keeps low enough to stay in it all night.
  place(angle, 28, 48, out.sunDir);
  place(angle + Math.PI, 33, 9, out.moonDir);
  out.disc = MathUtils.smoothstep(height, -0.12, -0.02);
  out.fade = out.byDay ? MathUtils.smoothstep(height, 0, 0.07) : MathUtils.smoothstep(-height, 0, 0.25);
  // Same side and height as the body in the sky, but from the viewer's side of
  // the street. Lit from behind, every facade would be black.
  const lit = out.byDay ? angle : angle + Math.PI;
  const lift = Math.abs(height);
  out.light.set(26 * Math.cos(lit), 7.6 + 15.4 * lift, 14 - 3 * lift);
  return out;
}
