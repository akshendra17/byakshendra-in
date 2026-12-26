import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Path,
  PlaneGeometry,
  Quaternion,
  Shape,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Solid buckets. Everything in one bucket becomes one draw call. */
export type Solid = 'brick' | 'ashlar' | 'plain' | 'paint' | 'iron' | 'glass' | 'bulb';
/** Textured-card buckets with explicit atlas UVs. */
export type Layer = 'sign' | 'interior' | 'contact' | 'pool' | 'marking';
export type Cell = readonly [u0: number, v0: number, u1: number, v1: number];
export type Vec3 = [number, number, number];

export interface Opening {
  /** Centre x, base y, width, total height. */
  x: number;
  y: number;
  w: number;
  h: number;
  arch?: boolean;
}

/** Metres covered by one texture tile. */
const TILE: Partial<Record<Solid, number>> = { brick: 1.9, ashlar: 3, plain: 2.7 };
/** Linear mean of the neutralised diffuse maps; see scripts/build_textures.py. */
const NEUTRAL = 0.477;
export const FULL: Cell = [0, 0, 1, 1];

const up = new Vector3(0, 1, 0);

/** Outline of an opening, grown outward by `g`. */
function trace<T extends Path>(path: T, o: Opening, g = 0, floor = g): T {
  const left = o.x - o.w / 2 - g;
  const right = o.x + o.w / 2 + g;
  const base = o.y - floor;
  if (o.arch) {
    const spring = o.y + o.h - o.w / 2;
    path.moveTo(left, base);
    path.lineTo(right, base);
    path.lineTo(right, spring);
    path.absarc(o.x, spring, o.w / 2 + g, 0, Math.PI, false);
    path.lineTo(left, base);
  } else {
    const top = o.y + o.h + g;
    path.moveTo(left, base);
    path.lineTo(right, base);
    path.lineTo(right, top);
    path.lineTo(left, top);
    path.lineTo(left, base);
  }
  return path;
}

export class Kit {
  private solids = new Map<Solid, BufferGeometry[]>();
  private cards = new Map<Layer, BufferGeometry[]>();

  add(bucket: Solid, source: BufferGeometry, color: string, matrix?: Matrix4) {
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    source.dispose();
    if (matrix) geometry.applyMatrix4(matrix);
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const tile = TILE[bucket];
    const tint = new Color(color);
    if (tile) tint.multiplyScalar(1 / NEUTRAL);
    const uv = new Float32Array(position.count * 2);
    const rgb = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i += 1) {
      const nx = Math.abs(normal.getX(i));
      const ny = Math.abs(normal.getY(i));
      const nz = Math.abs(normal.getZ(i));
      const x = position.getX(i);
      const y = position.getY(i);
      const z = position.getZ(i);
      const scale = 1 / (tile ?? 1);
      if (ny > nx && ny > nz) {
        uv[i * 2] = x * scale;
        uv[i * 2 + 1] = z * scale;
      } else if (nx > nz) {
        uv[i * 2] = z * scale;
        uv[i * 2 + 1] = y * scale;
      } else {
        uv[i * 2] = x * scale;
        uv[i * 2 + 1] = y * scale;
      }
      tint.toArray(rgb, i * 3);
    }
    for (const name of Object.keys(geometry.attributes)) {
      if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
    }
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    geometry.setAttribute('color', new BufferAttribute(rgb, 3));
    const list = this.solids.get(bucket) ?? [];
    list.push(geometry);
    this.solids.set(bucket, list);
  }

  /** Box from min and max corners. */
  span(b: Solid, color: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    this.box(b, color, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }

  box(b: Solid, color: string, w: number, h: number, d: number, x: number, y: number, z: number, rot: Vec3 = [0, 0, 0]) {
    const matrix = new Matrix4().makeTranslation(x, y, z);
    if (rot[1]) matrix.multiply(new Matrix4().makeRotationY(rot[1]));
    if (rot[0]) matrix.multiply(new Matrix4().makeRotationX(rot[0]));
    if (rot[2]) matrix.multiply(new Matrix4().makeRotationZ(rot[2]));
    this.add(b, new BoxGeometry(w, h, d), color, matrix);
  }

  cyl(b: Solid, color: string, rTop: number, rBottom: number, h: number, x: number, y: number, z: number, seg = 12, axis: 'x' | 'y' | 'z' = 'y') {
    const matrix = new Matrix4().makeTranslation(x, y, z);
    if (axis === 'x') matrix.multiply(new Matrix4().makeRotationZ(Math.PI / 2));
    if (axis === 'z') matrix.multiply(new Matrix4().makeRotationX(Math.PI / 2));
    this.add(b, new CylinderGeometry(rTop, rBottom, h, seg), color, matrix);
  }

  /** Square bar between two points. */
  bar(b: Solid, color: string, from: Vec3, to: Vec3, thickness: number) {
    this.add(b, new BoxGeometry(1, 1, 1), color, barMatrix(from, to, thickness));
  }

  /** Wall slab with real holes, so every opening has reveals. Front face at `z`. */
  facade(b: Solid, color: string, x0: number, x1: number, y0: number, y1: number, z: number, openings: Opening[], depth = 0.35) {
    const shape = new Shape();
    shape.moveTo(x0, y0);
    shape.lineTo(x1, y0);
    shape.lineTo(x1, y1);
    shape.lineTo(x0, y1);
    shape.lineTo(x0, y0);
    for (const o of openings) shape.holes.push(trace(new Path(), o, 0));
    this.add(
      b,
      new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 }),
      color,
      new Matrix4().makeTranslation(0, 0, z - depth),
    );
  }

  /** Flat ring following an opening: `out` metres outside and `inside` metres inside. */
  ring(b: Solid, color: string, o: Opening, out: number, inside: number, z: number, depth: number, closed = true) {
    const shape = trace(new Shape(), o, out, closed ? out : 0);
    shape.holes.push(trace(new Path(), o, -inside, closed ? -inside : -0.002));
    this.add(
      b,
      new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 }),
      color,
      new Matrix4().makeTranslation(0, 0, z),
    );
  }

  /** Frame, bars, glass and lit interior card for an opening cut by `facade`. */
  glaze(o: Opening, z: number, options: { cell: Cell; frame?: string; cols?: number; rows?: number; level?: number; phase?: number; depth?: number }) {
    const { cell, frame = '#241d18', cols = 2, rows = 2, level = 1, phase = 0, depth = 0.35 } = options;
    const back = z - depth;
    this.card('interior', cell, o.w, o.h, o.x, o.y + o.h / 2, back + 0.02, { level, phase });
    this.ring('iron', frame, o, 0, 0.055, back + 0.12, 0.06);
    const straight = o.arch ? o.h - o.w / 2 : o.h;
    for (let i = 1; i < cols; i += 1) {
      const x = o.x - o.w / 2 + (o.w * i) / cols;
      const h = o.arch ? straight + Math.sqrt(Math.max(0, (o.w / 2) ** 2 - (x - o.x) ** 2)) : o.h;
      this.box('iron', frame, 0.035, h, 0.04, x, o.y + h / 2, back + 0.15);
    }
    for (let i = 1; i < rows + (o.arch ? 1 : 0); i += 1) {
      this.box('iron', frame, o.w, 0.035, 0.04, o.x, o.y + (straight * i) / rows, back + 0.15);
    }
    this.add('glass', new PlaneGeometry(o.w, o.h), '#ffffff', new Matrix4().makeTranslation(o.x, o.y + o.h / 2, back + 0.13));
  }

  sill(b: Solid, color: string, o: Opening, z: number, lintel = false) {
    this.box(b, color, o.w + 0.26, 0.1, 0.2, o.x, o.y - 0.05, z + 0.05);
    if (lintel) this.box(b, color, o.w + 0.34, 0.2, 0.1, o.x, o.y + o.h + 0.1, z + 0.02);
  }

  card(layer: Layer, cell: Cell, w: number, h: number, x: number, y: number, z: number, options: { level?: number; phase?: number; flat?: boolean; tint?: string; ry?: number } = {}) {
    const { level = 1, phase = 0, flat = false, tint = '#ffffff', ry = 0 } = options;
    const geometry = new PlaneGeometry(w, h).toNonIndexed();
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, cell[0] + uv.getX(i) * (cell[2] - cell[0]), cell[1] + uv.getY(i) * (cell[3] - cell[1]));
    }
    const matrix = new Matrix4().makeTranslation(x, y, z);
    if (ry) matrix.multiply(new Matrix4().makeRotationY(ry));
    if (flat) matrix.multiply(new Matrix4().makeRotationX(-Math.PI / 2));
    geometry.applyMatrix4(matrix);
    const color = new Color(tint).multiplyScalar(level);
    const rgb = new Float32Array(uv.count * 3);
    const phases = new Float32Array(uv.count).fill(phase);
    for (let i = 0; i < uv.count; i += 1) color.toArray(rgb, i * 3);
    geometry.setAttribute('color', new BufferAttribute(rgb, 3));
    geometry.setAttribute('phase', new BufferAttribute(phases, 1));
    const list = this.cards.get(layer) ?? [];
    list.push(geometry);
    this.cards.set(layer, list);
  }

  build(): Record<Solid | Layer, BufferGeometry> {
    const out = {} as Record<Solid | Layer, BufferGeometry>;
    for (const [name, list] of [...this.solids, ...this.cards]) {
      const merged = mergeGeometries(list, false);
      if (!merged) throw new Error(`Could not merge street bucket "${name}"`);
      merged.computeBoundingSphere();
      for (const geometry of list) geometry.dispose();
      out[name] = merged;
    }
    this.solids.clear();
    this.cards.clear();
    return out;
  }
}

/** Matrix that stretches a unit box between two points. */
export function barMatrix(from: Vec3, to: Vec3, thickness: number, target = new Matrix4()) {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const direction = b.clone().sub(a);
  const length = direction.length();
  const rotation = new Quaternion().setFromUnitVectors(up, direction.normalize());
  return target.compose(a.add(b).multiplyScalar(0.5), rotation, new Vector3(thickness, length, thickness));
}

/** Deterministic random numbers, so the street is identical on every load. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
