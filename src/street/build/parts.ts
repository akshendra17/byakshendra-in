import { CylinderGeometry, ExtrudeGeometry, Matrix4, Shape } from 'three';
import { FULL, type Kit, type Solid } from '../../scene/kit';

export const IRON = '#17181b';
export const WARM = '#ffbc66';

/** Stepped cornice across a facade, with dentils beneath the overhang. */
export function cornice(kit: Kit, bucket: Solid, color: string, x0: number, x1: number, y: number, h: number, z: number, reach: number, dentils = true) {
  const steps = [[0, 0.3, 0.35], [0.3, 0.62, 0.68], [0.62, 1, 1]];
  for (const [from, to, out] of steps) {
    const grow = reach * out;
    kit.span(bucket, color, x0 - grow * 0.4, x1 + grow * 0.4, y + h * from, y + h * to, z - 0.5, z + grow);
  }
  if (!dentils) return;
  const count = Math.floor((x1 - x0) / 0.24);
  for (let i = 0; i < count; i += 1) {
    const x = x0 + 0.12 + (i * (x1 - x0 - 0.24)) / (count - 1);
    kit.box(bucket, color, 0.11, h * 0.26, reach * 0.3, x, y + h * 0.44, z + reach * 0.5);
  }
}

/** Full triangular pediment: recessed face, raking mouldings and a base ledge. */
export function pediment(kit: Kit, bucket: Solid, color: string, x: number, y: number, w: number, h: number, z: number, depth: number, gable: [Solid, string] = [bucket, color]) {
  const face = new Shape();
  face.moveTo(-w / 2, 0);
  face.lineTo(w / 2, 0);
  face.lineTo(0, h);
  face.closePath();
  kit.add(gable[0], new ExtrudeGeometry(face, { depth, bevelEnabled: false }), gable[1], new Matrix4().makeTranslation(x, y, z - depth - 0.16));
  const angle = Math.atan2(h, w / 2);
  const run = Math.hypot(w / 2, h) + 0.16;
  for (const side of [-1, 1]) {
    for (const [lift, thick, out] of [[0.02, 0.16, 0.02], [0.17, 0.12, 0.16]]) {
      kit.box(
        bucket, color, run, thick, depth + 0.2 + out,
        x + side * (w / 4 + Math.sin(angle) * lift), y + h / 2 + Math.cos(angle) * lift, z - (depth + 0.2) / 2 + out / 2,
        [0, 0, -side * angle],
      );
    }
  }
}

/** Alternating corner blocks. */
export function quoins(kit: Kit, bucket: Solid, color: string, x: number, side: 1 | -1, y0: number, y1: number, z: number) {
  const step = 0.34;
  const count = Math.floor((y1 - y0) / step);
  for (let i = 0; i < count; i += 1) {
    const w = i % 2 ? 0.34 : 0.54;
    kit.box(bucket, color, w, step - 0.025, 0.12, x - (side * w) / 2, y0 + step * (i + 0.5), z + 0.0);
  }
}

/** Fluted classical column with plinth, moulded base and scrolled capital. */
export function column(kit: Kit, color: string, x: number, z: number, y0: number, y1: number, r: number) {
  const plinth = 0.2;
  const base = 0.18;
  const cap = 0.34;
  kit.box('plain', color, r * 2.9, plinth, r * 2.9, x, y0 + plinth / 2, z);
  kit.cyl('plain', color, r * 1.28, r * 1.36, base * 0.5, x, y0 + plinth + base * 0.25, z, 24);
  kit.cyl('plain', color, r * 1.08, r * 1.22, base * 0.5, x, y0 + plinth + base * 0.75, z, 24);
  const bottom = y0 + plinth + base;
  const height = y1 - cap - bottom;
  const flutes = 18;
  const shaft = new CylinderGeometry(r * 0.86, r, height, flutes * 4, 5, true);
  const position = shaft.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const px = position.getX(i);
    const pz = position.getZ(i);
    const groove = 1 - 0.085 * Math.pow(Math.abs(Math.sin((Math.atan2(pz, px) * flutes) / 2)), 0.7);
    position.setX(i, px * groove);
    position.setZ(i, pz * groove);
  }
  shaft.computeVertexNormals();
  kit.add('plain', shaft, color, new Matrix4().makeTranslation(x, bottom + height / 2, z));
  kit.cyl('plain', color, r * 1.12, r * 0.88, cap * 0.32, x, y1 - cap * 0.84, z, 24);
  for (const side of [-1, 1]) kit.cyl('plain', color, r * 0.44, r * 0.44, r * 2.1, x + side * r * 0.98, y1 - cap * 0.56, z, 16, 'z');
  kit.box('plain', color, r * 2.2, cap * 0.3, r * 2.05, x, y1 - cap * 0.48, z);
  kit.box('plain', color, r * 2.8, cap * 0.32, r * 2.6, x, y1 - cap * 0.16, z);
}

/** Black iron platforms, rails and flights climbing a brownstone. */
export function fireEscape(kit: Kit, x: number, z: number, floors: number[]) {
  const w = 2;
  const d = 0.85;
  floors.forEach((y, i) => {
    kit.box('iron', IRON, w, 0.05, d, x, y, z + d / 2);
    for (const h of [0.5, 0.95]) {
      kit.box('iron', IRON, w, 0.035, 0.035, x, y + h, z + d);
      for (const side of [-1, 1]) kit.box('iron', IRON, 0.035, 0.035, d, x + (side * w) / 2, y + h, z + d / 2);
    }
    for (let k = 0; k <= 10; k += 1) kit.box('iron', IRON, 0.022, 0.95, 0.022, x - w / 2 + (k * w) / 10, y + 0.475, z + d);
    const next = floors[i + 1];
    if (next === undefined) return;
    const dir = i % 2 ? -1 : 1;
    for (const depth of [0.36, 0.72]) kit.bar('iron', IRON, [x - dir * 0.75, y, z + depth], [x + dir * 0.75, next, z + depth], 0.045);
    for (let k = 1; k < 9; k += 1) kit.box('iron', IRON, 0.16, 0.025, 0.36, x - dir * 0.75 + (dir * 1.5 * k) / 9, y + ((next - y) * k) / 9, z + 0.54);
  });
}

/** Wall lamp with a warm halo on the masonry behind it. */
export function sconce(kit: Kit, x: number, y: number, z: number) {
  kit.box('iron', IRON, 0.08, 0.2, 0.05, x, y, z + 0.02);
  kit.box('iron', IRON, 0.04, 0.04, 0.14, x, y + 0.02, z + 0.09);
  kit.add('bulb', new CylinderGeometry(0.075, 0.055, 0.2, 10), WARM, new Matrix4().makeTranslation(x, y + 0.08, z + 0.17));
  kit.cyl('iron', IRON, 0.02, 0.095, 0.07, x, y + 0.21, z + 0.17, 10);
  kit.card('pool', [0, 0, 1, 1], 1.5, 1.7, x, y + 0.05, z + 0.03, { tint: '#ff9c46', level: 0.34 });
}

/** Painted occlusion on a wall: soft, darkest at the centre, so tuck the centre under the overhang. */
export function crevice(kit: Kit, x: number, y: number, z: number, w: number, h: number) {
  kit.card('contact', FULL, w, h, x, y, z);
}
