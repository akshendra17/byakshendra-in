import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import { worldClock } from '../city/worldClock';
import { LANDMARKS } from '../diorama/landmarks';
import { stroll } from '../diorama/stroll';
import { useDiorama } from '../diorama/useDiorama';
import { CAMERA, FACADE_Z } from '../scene/layout';

const TAN = Math.tan(MathUtils.degToRad(CAMERA.fov / 2));
const DEPTH = CAMERA.base[2] - FACADE_Z;
/** Landmarks are viewed from the near sidewalk, clear of both traffic lanes. */
const VISIT_Z = 12.6;
/** Half the street that panning can reach. */
const REACH = 13.6;

/**
 * The visible frame as tangents below and above the view axis. From 16:10 up it
 * is exactly the 44 degree lens. Narrower windows need more width, so the frame
 * grows, mostly into the sky. The camera never moves back, because that is what
 * filled the screen with sidewalk.
 */
function homeFrame(aspect: number) {
  const wide = MathUtils.clamp((aspect - 0.46) / (1.2 - 0.46), 0, 1);
  const half = MathUtils.lerp(CAMERA.halfPhone, CAMERA.halfStreet, wide);
  const reach = Math.max(TAN, half / (DEPTH * aspect));
  const extra = 2 * (reach - TAN);
  const sky = MathUtils.lerp(0.55, 0.85, wide);
  return {
    low: TAN + extra * (1 - sky),
    high: TAN + extra * sky,
    pan: Math.max(CAMERA.pan, REACH - DEPTH * aspect * reach),
  };
}

function applyFrame(camera: PerspectiveCamera, width: number, height: number, low: number, high: number) {
  const full = Math.max(low, high);
  const share = (low + high) / (2 * full);
  camera.fov = MathUtils.radToDeg(2 * Math.atan(full));
  camera.setViewOffset(width, height, ((1 - share) / 2) * width, ((full - high) / (2 * full)) * height, share * width, share * height);
}

const position = new Vector3();
const target = new Vector3();

/** Pointer travel, in pixels, past which a press is a pan and not a click. */
const DRAG = 6;
/** Seconds of travel a released drag keeps. */
const GLIDE = 0.22;

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
const heading = (key: string) => (/^(ArrowLeft|a)$/i.test(key) ? -1 : /^(ArrowRight|d)$/i.test(key) ? 1 : 0);

export function StreetCamera() {
  const gl = useThree((state) => state.gl);
  const { selected, homeNonce, goHome, setFlying } = useDiorama();
  /** Smoothed position along the sidewalk, and the mouse parallax laid over it. */
  const walk = useRef(0);
  const sway = useRef({ x: 0, y: 0 });
  const metresPerPixel = useRef(0.02);
  const look = useRef<Vector3 | null>(null);
  const frame = useRef({ low: TAN, high: TAN });
  const flying = useRef(false);
  /** Where to stand after leaving a close-up on foot. */
  const resume = useRef(0);

  useEffect(() => {
    const node = gl.domElement;
    let press: { start: number; last: number; at: number; speed: number } | null = null;
    // The mailbox and the kiosk open no dialog, so walking is how you leave them.
    const free = () => {
      if (!selected) return true;
      if (selected !== 'email' && selected !== 'github') return false;
      resume.current = LANDMARKS[selected].look[0];
      goHome();
      return false;
    };

    const down = (event: PointerEvent) => {
      stroll.dragged = false;
      if (event.button !== 0) return;
      press = { start: event.clientX, last: event.clientX, at: event.timeStamp, speed: 0 };
    };
    const move = (event: PointerEvent) => {
      if (!press) return;
      if (!stroll.dragged) {
        if (Math.abs(event.clientX - press.start) <= DRAG) return;
        stroll.dragged = true;
        if (!free()) {
          press = null;
          return;
        }
        stroll.dragging = true;
        press.last = event.clientX;
      }
      const metres = -(event.clientX - press.last) * metresPerPixel.current;
      const seconds = Math.max(0.001, (event.timeStamp - press.at) / 1000);
      press.speed += (metres / seconds - press.speed) * 0.4;
      press.last = event.clientX;
      press.at = event.timeStamp;
      stroll.by(metres);
    };
    const up = (event: PointerEvent) => {
      // A pause before letting go means "stop here".
      if (press && stroll.dragging && event.timeStamp - press.at < 60) stroll.by(MathUtils.clamp(press.speed * GLIDE, -3, 3));
      press = null;
      stroll.dragging = false;
    };

    const pressed = new Set<number>();
    const keyDown = (event: KeyboardEvent) => {
      const direction = heading(event.key);
      if (!direction || event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return;
      if (!free()) return;
      event.preventDefault();
      pressed.add(direction);
      stroll.hold('keys', direction);
    };
    const keyUp = (event: KeyboardEvent) => {
      pressed.delete(heading(event.key));
      stroll.hold('keys', [...pressed][0] ?? 0);
    };
    const blur = () => {
      pressed.clear();
      stroll.release();
    };

    const wheel = (event: WheelEvent) => {
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.shiftKey ? event.deltaY : 0;
      if (!sideways || event.ctrlKey) return;
      // Otherwise a swipe also goes back a page.
      event.preventDefault();
      if (selected) return;
      const pixels = event.deltaMode === 1 ? sideways * 18 : sideways;
      stroll.by(MathUtils.clamp(pixels, -90, 90) * metresPerPixel.current * 0.7);
    };

    node.addEventListener('pointerdown', down);
    node.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
    return () => {
      blur();
      stroll.dragging = false;
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
    };
  }, [gl, selected, goHome]);

  // Only Home recentres. Closing a panel leaves you where you were standing.
  useEffect(() => {
    stroll.jump(resume.current);
    resume.current = 0;
  }, [homeNonce]);

  useEffect(() => {
    flying.current = true;
    setFlying(true);
  }, [selected, homeNonce, setFlying]);

  useFrame(({ camera, pointer, size }, delta) => {
    const aspect = size.width / size.height;
    const home = homeFrame(aspect);
    const dt = Math.min(delta, 0.1);
    const still = worldClock.reduceMotion();
    let { low, high } = home;
    stroll.setLimit(home.pan);
    metresPerPixel.current = (DEPTH * (low + high) * aspect) / size.width;
    if (!selected) stroll.step(dt);

    walk.current += (stroll.goal() - walk.current) * (still ? 1 : 1 - Math.exp(-dt * 7));
    // Parallax holds still during a drag. The pointer is busy, and would pull against it.
    if (!stroll.dragging && !still) {
      const drift = 1 - Math.exp(-dt * 2.6);
      sway.current.x += (pointer.x * CAMERA.parallax[0] - sway.current.x) * drift;
      sway.current.y += (pointer.y * CAMERA.parallax[1] - sway.current.y) * drift;
    }

    if (selected) {
      const { look: at, frame: extent } = LANDMARKS[selected];
      target.set(...at);
      position.set(at[0], CAMERA.base[1], VISIT_Z);
      const reach = (Math.max(extent[0] / aspect, extent[1]) / (VISIT_Z - at[2])) * 1.06;
      low = reach;
      high = reach;
    } else {
      position.set(CAMERA.base[0] + walk.current + sway.current.x, CAMERA.base[1] + sway.current.y, CAMERA.base[2]);
      target.set(CAMERA.look[0] + walk.current, CAMERA.look[1], CAMERA.look[2]);
    }

    const lens = frame.current;
    const first = !look.current;
    look.current ??= target.clone();
    if (first) camera.position.copy(position);
    // Once home, the walk is already smoothed. Easing it twice would feel like lag.
    const settled = !selected && !flying.current;
    const ease = first || still || settled ? 1 : 1 - Math.exp(-dt * 4.2);
    camera.position.lerp(position, ease);
    look.current.lerp(target, ease);
    lens.low += (low - lens.low) * ease;
    lens.high += (high - lens.high) * ease;
    applyFrame(camera as PerspectiveCamera, size.width, size.height, lens.low, lens.high);
    camera.lookAt(look.current);

    if (flying.current && camera.position.distanceTo(position) < 0.004) {
      flying.current = false;
      setFlying(false);
    }
  });

  return null;
}
