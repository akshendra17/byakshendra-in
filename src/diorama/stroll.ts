import { MathUtils } from 'three';

/**
 * Where the viewer wants to stand along the sidewalk, in metres. Drag, keys,
 * wheel and the HUD arrows all write here. The camera reads it each frame, so
 * none of them cause a render.
 */
const PACE = 5.2;
const held = { keys: 0, button: 0 };
let goal = 0;
let speed = 0;
let limit = 6.5;

const clamp = (x: number) => MathUtils.clamp(x, -limit, limit);

export const stroll = {
  /** The current press has moved far enough to be a pan, so it must not click a building. */
  dragged: false,
  dragging: false,
  goal: () => goal,
  moving: () => held.keys !== 0 || held.button !== 0,
  setLimit(value: number) {
    limit = value;
    goal = clamp(goal);
  },
  jump(x: number) {
    goal = clamp(x);
    speed = 0;
  },
  by(metres: number) {
    goal = clamp(goal + metres);
  },
  hold(source: keyof typeof held, direction: number) {
    held[source] = direction;
  },
  release() {
    held.keys = 0;
    held.button = 0;
  },
  /** Eases held movement in and out. */
  step(dt: number) {
    const want = MathUtils.clamp(held.keys + held.button, -1, 1) * PACE;
    speed += (want - speed) * (1 - Math.exp(-dt * 7));
    if (Math.abs(speed) > 0.001) goal = clamp(goal + speed * dt);
  },
};
