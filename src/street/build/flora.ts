import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LEAF } from '../../scene/foliage';
import { seeded, type Vec3 } from '../../scene/kit';
import { GROUND as G, PLANTER, SPOT } from '../../scene/layout';
import { SHADE_POSTS, SHADE_TREES, TREE_PLACES } from '../places';

type Random = () => number;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Round limb along a curve, tapering from `r0` to `r1` with a slightly lumpy girth. */
function limb(points: Vector3[], r0: number, r1: number, rings: number, sides: number, flare = 0) {
  const curve = new CatmullRomCurve3(points);
  const length = curve.getLength();
  const geometry = new TubeGeometry(curve, rings, 1, sides, false);
  const at = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const centre = new Vector3();
  const point = new Vector3();
  for (let ring = 0; ring <= rings; ring += 1) {
    const t = ring / rings;
    curve.getPointAt(t, centre);
    const radius = r0 + (r1 - r0) * t + flare * Math.exp(-t * 14);
    for (let side = 0; side <= sides; side += 1) {
      const i = ring * (sides + 1) + side;
      const lump = 1 + 0.09 * Math.sin((side % sides) * 2.4 + ring * 0.9);
      point.fromBufferAttribute(at, i).sub(centre).multiplyScalar(radius * lump).add(centre);
      at.setXYZ(i, point.x, point.y, point.z);
      uv.setXY(i, side / sides, t * length * 0.8);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

interface Tip {
  at: Vector3;
  size: number;
}

/** A curved trunk that forks into four limbs, each splitting again into the crown. */
function growTree(seed: number) {
  const random = seeded(seed);
  const jitter = (amount: number) => (random() - 0.5) * 2 * amount;
  const lean = v(jitter(0.1), 0, jitter(0.05));
  const fork = v(lean.x * 1.4, 1.92 + jitter(0.08), lean.z);
  const wood: BufferGeometry[] = [
    limb([v(0, -0.06, 0), v(lean.x * 0.2 + 0.035, 0.6, 0.01), v(lean.x - 0.03, 1.3, lean.z), fork], 0.098, 0.066, 12, 9, 0.055),
  ];
  const tips: Tip[] = [];
  const spin = random() * 6;
  for (let i = 0; i < 4; i += 1) {
    const turn = spin + (i * Math.PI) / 2 + jitter(0.35);
    const leader = i === 0;
    const reach = leader ? 0.22 : 0.68 + random() * 0.3;
    const rise = leader ? 1.72 : 0.78 + random() * 0.62;
    // Depth is squeezed a little so the crown stays over the curb, not the walking lane.
    const out = v(Math.cos(turn), 0, Math.sin(turn) * 0.72);
    const start = fork.clone().add(v(0, -0.16 + i * 0.05, 0));
    const end = start.clone().addScaledVector(out, reach).add(v(0, rise, 0));
    const elbow = start.clone().lerp(end, 0.45).addScaledVector(out, 0.14).add(v(0, -0.06, 0));
    wood.push(limb([start, elbow, end], 0.05, 0.017, 8, 6));
    tips.push({ at: end, size: leader ? 0.4 : 0.42 + random() * 0.1 });
    for (const [along, side] of [[0.5, 1], [0.74, -1]]) {
      const from = new CatmullRomCurve3([start, elbow, end]).getPoint(along);
      const veer = turn + side * (0.75 + random() * 0.4);
      const to = from.clone().add(v(Math.cos(veer) * (0.42 + random() * 0.2), 0.26 + random() * 0.4, Math.sin(veer) * 0.36));
      wood.push(limb([from, from.clone().lerp(to, 0.5).add(v(0, -0.03, 0)), to], 0.022, 0.008, 5, 5));
      tips.push({ at: to, size: 0.32 + random() * 0.14 });
    }
  }
  return { wood, tips, random };
}

interface Card {
  at: Vector3;
  grow: Vector3;
  out: Vector3;
  size: number;
  cell: readonly [number, number];
  color: Color;
  phase: number;
  sway: number;
}

const SUNLIT = new Color('#6c873f');
const SAGE = new Color('#4c6b34');
const FOREST = new Color('#2f4723');
/** The sheet averages about 0.6 in linear light, and ACES darkens greens again. */
const LIFT = 2.1;

function shade(level: number, random: Random) {
  const color = level > 0.5 ? SAGE.clone().lerp(SUNLIT, (level - 0.5) * 2) : FOREST.clone().lerp(SAGE, level * 2);
  color.offsetHSL((random() - 0.5) * 0.025, (random() - 0.5) * 0.08, (random() - 0.5) * 0.03);
  // Blue skylight already cools the shaded side, so the leaf itself stays warm.
  color.b *= 0.72;
  return color.multiplyScalar(LIFT);
}

const between = (random: Random, a: number, b: number) => a + random() * (b - a);

function onSphere(random: Random) {
  const y = random() * 2 - 1;
  const turn = random() * Math.PI * 2;
  const r = Math.sqrt(1 - y * y);
  return v(Math.cos(turn) * r, y, Math.sin(turn) * r);
}

function crown(tips: Tip[], random: Random, origin: Vector3): Card[] {
  const middle = tips.reduce((sum, tip) => sum.add(tip.at), v(0, 0, 0)).divideScalar(tips.length);
  const cards: Card[] = [];
  for (const { at, size } of tips) {
    const phase = random() * 6;
    const count = Math.round(19 * (size / 0.4) ** 1.5);
    for (let i = 0; i < count; i += 1) {
      const from = onSphere(random);
      const spot = at.clone().addScaledVector(from, size * between(random, 0.15, 0.62));
      const out = spot.clone().sub(middle);
      const reach = Math.min(1, out.length() / 1.25);
      out.normalize();
      // Twigs head outward, then sag a little under their own weight.
      const grow = from.clone().multiplyScalar(0.8).addScaledVector(out, 0.7).add(v(0, 0.12, 0)).normalize();
      const level = Math.min(1, Math.max(0, reach * 0.62 + out.y * 0.34 - out.x * 0.12 + (random() - 0.5) * 0.3));
      const soft = out.clone().multiplyScalar(0.75).addScaledVector(from, 0.4).add(v(0, 0.15, 0.1)).normalize();
      cards.push({
        at: spot.add(origin), grow, out: soft, size: between(random, 0.42, 0.63), cell: random() > 0.5 ? LEAF.twig : LEAF.spray,
        color: shade(level, random), phase: phase + random() * 0.8, sway: 0.6 + reach * 0.7,
      });
    }
  }
  return cards;
}

function boxwood(cards: Card[], blades: Blades, random: Random, x: number, z: number, radius: number, height: number) {
  const base = G + PLANTER.bed;
  // Dark core, so the mound is never see-through.
  const core = new SphereGeometry(1, 10, 7);
  core.scale(radius * 0.68, height * 0.7, radius * 0.6);
  core.translate(x, base, z);
  blades.solid(core, '#25371b');
  for (let i = 0; i < 105; i += 1) {
    const from = onSphere(random);
    from.y = Math.abs(from.y);
    const at = v(x + from.x * radius * 0.74, base + from.y * height * 0.74, z + from.z * radius * 0.66);
    cards.push({
      at, grow: from.clone().add(v(0, 0.25, 0)).normalize(), out: from.clone().add(v(0, 0.3, 0)).normalize(), size: between(random, 0.12, 0.17),
      cell: random() > 0.5 ? LEAF.sprig : LEAF.tuft, color: shade(0.15 + from.y * 0.62 + random() * 0.15, random), phase: random() * 6, sway: 0.08,
    });
  }
}

/** Collects grass, stems and buds into one vertex-coloured mesh. */
class Blades {
  private position: number[] = [];
  private normal: number[] = [];
  private color: number[] = [];
  private sway: number[] = [];

  private vertex(at: Vector3, normal: Vector3, color: Color, sway: number) {
    this.position.push(at.x, at.y, at.z);
    this.normal.push(normal.x, normal.y, normal.z);
    this.color.push(color.r, color.g, color.b);
    this.sway.push(sway);
  }

  solid(source: BufferGeometry, hex: string, sway = 0) {
    const geometry = source.index ? source.toNonIndexed() : source;
    const color = new Color(hex);
    const at = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < at.count; i += 1) this.vertex(new Vector3().fromBufferAttribute(at, i), new Vector3().fromBufferAttribute(normal, i), color, sway);
    source.dispose();
    geometry.dispose();
  }

  /** Thin ribbon that rises and then arches over in `turn`'s direction. Returns its tip. */
  blade(root: Vector3, turn: number, height: number, reach: number, width: number, from: Color, to: Color) {
    const steps = 5;
    const lean = v(Math.cos(turn), 0, Math.sin(turn));
    const wide = v(-lean.z, 0, lean.x);
    const normal = lean.clone().multiplyScalar(0.45).add(v(0, 0.8, 0.35)).normalize();
    const rows = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const spine = root.clone().addScaledVector(lean, reach * t ** 1.9).add(v(0, height * (1.62 * t - 0.72 * t * t), 0));
      const half = (width / 2) * (1 - t ** 2.4);
      return { t, a: spine.clone().addScaledVector(wide, half), b: spine.clone().addScaledVector(wide, -half), color: from.clone().lerp(to, t), spine };
    });
    for (let i = 0; i < steps; i += 1) {
      const [low, high] = [rows[i], rows[i + 1]];
      for (const [row, key] of [[low, 'a'], [low, 'b'], [high, 'a'], [high, 'a'], [low, 'b'], [high, 'b']] as const) this.vertex(row[key], normal, row.color, row.t);
    }
    return rows[steps].spine;
  }

  build() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.color), 3));
    geometry.setAttribute('sway', new BufferAttribute(new Float32Array(this.sway), 1));
    geometry.computeBoundingSphere();
    return geometry;
  }
}

const STRAW = new Color('#a89a5c').multiplyScalar(1.3);
const REED = new Color('#6f8443').multiplyScalar(1.3);
const ROOT = new Color('#2c3c1c');
const STEM = new Color('#4f6a34').multiplyScalar(1.2);
const LAVENDER = ['#8f7fb0', '#a292c2', '#7d6da0'];
const CLAY = ['#96604c', '#a5745d', '#855343'];

function grass(blades: Blades, random: Random, x: number, z: number, count: number) {
  for (let i = 0; i < count; i += 1) {
    const turn = random() * Math.PI * 2;
    const root = v(x + Math.cos(turn) * random() * 0.07, G + PLANTER.bed, z + Math.sin(turn) * random() * 0.06);
    // At most 0.44m over the bed, which keeps every plant under 0.95m.
    blades.blade(root, turn, between(random, 0.3, 0.47), between(random, 0.1, 0.34), between(random, 0.009, 0.015), ROOT, REED.clone().lerp(STRAW, random() * 0.8));
  }
}

function flowers(blades: Blades, random: Random, x: number, z: number, count: number, spread: number, clay: boolean) {
  for (let i = 0; i < count; i += 1) {
    const root = v(x + (random() - 0.5) * spread, G + PLANTER.bed, z + (random() - 0.5) * 0.24);
    const tip = blades.blade(root, random() * 6.3, between(random, 0.17, 0.32), between(random, 0.02, 0.07), 0.008, ROOT, STEM);
    const tones = clay ? CLAY : LAVENDER;
    for (let k = 0; k < (clay ? 2 : 5); k += 1) {
      const bud = new IcosahedronGeometry(clay ? 0.02 - k * 0.006 : 0.0135 - k * 0.0014, 0);
      bud.translate(tip.x + (random() - 0.5) * 0.008, tip.y + (clay ? k * 0.012 : 0.012 - k * 0.019), tip.z + (random() - 0.5) * 0.008);
      blades.solid(bud, tones[(i + k) % 3], 0.95);
    }
  }
}

/** Four plantings, each arranged differently so no two boxes repeat. */
function plant(cards: Card[], blades: Blades) {
  SPOT.planters.forEach((x, i) => {
    const random = seeded(101 + i * 13);
    const { z } = PLANTER;
    const flip = i % 2 ? -1 : 1;
    boxwood(cards, blades, random, x - flip * 0.45, z, 0.23, 0.31);
    if (i % 3 === 0) boxwood(cards, blades, random, x + flip * 0.47, z, 0.2, 0.25);
    else grass(blades, random, x + flip * 0.46, z, 70);
    grass(blades, random, x + flip * 0.02, z - 0.03, i % 3 === 0 ? 95 : 60);
    flowers(blades, random, x - flip * 0.14, z + 0.08, 9, 0.24, i % 2 === 0);
    flowers(blades, random, x + flip * 0.24, z + 0.08, 8, 0.26, i % 2 === 1);
  });
}

function cardMatrix({ at, grow, size }: Card, random: Random) {
  const turn = new Quaternion().setFromUnitVectors(v(0, 1, 0), grow);
  turn.multiply(new Quaternion().setFromAxisAngle(v(0, 1, 0), random() * Math.PI * 2));
  return new Matrix4().compose(at, turn, v(size, size, size));
}

export function buildFlora() {
  const wood: BufferGeometry[] = [];
  const shadeOnly: BufferGeometry[] = [];
  const cards: Card[] = [];
  const place = (list: BufferGeometry[], parts: BufferGeometry[], [x, y, z]: Vec3) => {
    for (const part of parts) list.push(part.translate(x, y, z));
  };
  TREE_PLACES.forEach((at, i) => {
    const tree = growTree([23, 58][i % 2]);
    place(wood, tree.wood, at);
    cards.push(...crown(tree.tips, tree.random, v(...at)));
  });
  SHADE_TREES.forEach((at, i) => place(shadeOnly, growTree(91 + i * 7).wood, at));
  for (const [x, y, z] of SHADE_POSTS) shadeOnly.push(new CylinderGeometry(0.07, 0.11, 4, 8).translate(x, y + 2, z));

  const blades = new Blades();
  plant(cards, blades);

  // A card hinged at its base, cupped across and drooping at the tip.
  const leaf = new PlaneGeometry(1, 1, 2, 3).translate(0, 0.5, 0);
  const at = leaf.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) at.setZ(i, at.getX(i) ** 2 * 0.5 - at.getY(i) ** 2 * 0.16);
  const out = new Float32Array(cards.length * 3);
  const extra = new Float32Array(cards.length * 4);
  const random = seeded(7);
  const matrices = cards.map((card, i) => {
    card.out.toArray(out, i * 3);
    extra.set([card.cell[0], card.cell[1], card.phase, card.sway], i * 4);
    return cardMatrix(card, random);
  });
  leaf.setAttribute('aOut', new InstancedBufferAttribute(out, 3));
  leaf.setAttribute('aLeaf', new InstancedBufferAttribute(extra, 4));

  const merge = (list: BufferGeometry[]) => {
    const merged = mergeGeometries(list, false);
    for (const item of list) item.dispose();
    if (!merged) throw new Error('Could not merge tree parts');
    return merged;
  };
  return { wood: merge(wood), shadeOnly: merge(shadeOnly), blades: blades.build(), leaf, matrices, colors: cards.map((card) => card.color) };
}
