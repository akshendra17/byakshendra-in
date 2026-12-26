import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

const FLOOR = 1;
const CEILING = 2;
const WINDOW = 40;
/** Longest average frame that still counts as 60 FPS, and the frame to aim for when missing it. */
const SLOW = 17.6;
const AIM = 13.8;
/** One-off stalls to ignore in each window: a shader compiling, another app waking up. */
const STALLS = 4;
/** Steady windows, about ten seconds, before trying more pixels. Every resize costs a small hitch. */
const PATIENCE = 15;
const CLIMB = 1.1;

/**
 * Opens at the display's own resolution and gives up only as many pixels as
 * 60 FPS needs. Cost follows pixel count, so one measurement usually finds the
 * answer. If a busy moment cost sharpness, it climbs back in small steps. The
 * first step that fails is undone and becomes the limit, so it cannot
 * oscillate. The shadow map refreshes every other frame.
 */
export function Pacing({ onRatio }: { onRatio: (ratio: number) => void }) {
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const ratio = useRef(CEILING);
  const sample = useRef({ skip: 45, times: [] as number[] });
  const climb = useRef({ steady: 0, from: 0, failed: 0, limit: CEILING });
  const odd = useRef(false);

  useEffect(() => {
    ratio.current = Math.max(FLOOR, Math.min(CEILING, window.devicePixelRatio));
    climb.current = { steady: 0, from: 0, failed: 0, limit: ratio.current };
    sample.current.skip = 45;
    sample.current.times.length = 0;
    onRatio(ratio.current);
  }, [width, height, onRatio]);

  useFrame(({ gl }, delta) => {
    odd.current = !odd.current;
    gl.shadowMap.autoUpdate = false;
    if (odd.current) gl.shadowMap.needsUpdate = true;

    const ms = delta * 1000;
    const { times } = sample.current;
    // Gaps this long mean a hidden tab, not a slow GPU.
    if (ms > 200) {
      sample.current.skip = 10;
      times.length = 0;
      return;
    }
    if (sample.current.skip > 0) {
      sample.current.skip -= 1;
      return;
    }
    times.push(ms);
    if (times.length < WINDOW) return;
    times.sort((a, b) => a - b);
    let total = 0;
    for (let i = 0; i < WINDOW - STALLS; i += 1) total += times[i];
    const mean = total / (WINDOW - STALLS);
    times.length = 0;

    const state = climb.current;
    const set = (next: number) => {
      ratio.current = next;
      state.steady = 0;
      sample.current.skip = 20;
      onRatio(next);
    };
    if (mean > SLOW && ratio.current > FLOOR) {
      if (state.from) {
        state.limit = state.from;
        set(state.from);
      } else {
        // Failing twice near the same size is the GPU, not a passing stall.
        if (state.failed && ratio.current > state.failed * 0.9) state.limit = ratio.current * 0.92;
        state.failed = ratio.current;
        set(Math.max(FLOOR, ratio.current * Math.min(0.92, Math.max(0.65, Math.sqrt(AIM / mean)))));
      }
      state.from = 0;
      return;
    }
    state.steady += 1;
    if (state.steady < PATIENCE) return;
    // It held, so this step is safe. Try the next one.
    state.from = 0;
    state.steady = 0;
    if (ratio.current < state.limit - 0.02) {
      state.from = ratio.current;
      set(Math.min(state.limit, ratio.current * CLIMB));
    }
  });
  return null;
}
