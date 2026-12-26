import { CylinderGeometry, Matrix4, Shape, ExtrudeGeometry, Path } from 'three';
import { SIGN } from '../../scene/atlas';
import { FULL, seeded, type Kit } from '../../scene/kit';
import { FACADE_Z, GROUND as G, LOT, PLANTER, ROAD, SPOT } from '../../scene/layout';
import { IRON, WARM } from './parts';

const EDGE = 40;

export function ground(kit: Kit) {
  const random = seeded(3);

  // Far sidewalk: brick pavers, a concrete strip by the walls, and a stone curb.
  kit.span('brick', '#96665a', -EDGE, EDGE, G - 0.1, G, -1.7, ROAD.far - 0.32);
  kit.span('plain', '#a3988a', -EDGE, EDGE, G - 0.1, G, -9, -1.7);
  for (const [z0, z1] of [[ROAD.far - 0.32, ROAD.far], [ROAD.near, ROAD.near + 0.34]]) {
    for (let x = -EDGE; x < EDGE; x += 2) {
      kit.span('plain', random() > 0.5 ? '#b3a899' : '#a89d8e', x + 0.008, x + 1.992, 0, G + 0.012, z0, z1);
    }
  }

  // Near sidewalk: separate slabs, so the joints are real gaps.
  kit.span('plain', '#4a443d', -EDGE, EDGE, 0, G - 0.012, ROAD.near + 0.34, 36);
  const slab = 2.3;
  for (let z = ROAD.near + 0.36; z < 34; z += slab) {
    for (let x = -26; x < 26; x += slab) {
      const tone = ['#968d81', '#93897d', '#998f83', '#908679'][Math.floor(random() * 4)];
      kit.span('plain', tone, x + 0.012, x + slab - 0.012, G - 0.012, G, z + 0.012, z + slab - 0.012);
    }
  }

  // Fallen leaves: loose on the near walk, gathered in both gutters.
  const rust = ['#a5622a', '#8a4a22', '#c0863a', '#7b5a2c'];
  for (let i = 0; i < 130; i += 1) {
    const gutter = i < 60;
    const x = (random() - 0.5) * 34;
    const z = gutter ? (i % 2 ? ROAD.near - 0.08 - random() * 0.4 : ROAD.far + 0.08 + random() * 0.35) : ROAD.near + 0.6 + random() * 9;
    const size = 0.035 + random() * 0.035;
    kit.box('paint', rust[i % 4], size * 1.5, 0.006, size, x, (gutter ? 0 : G) + 0.008, z, [(random() - 0.5) * 0.3, random() * 6, 0]);
  }

  // Lane divider runs along the street. The crosswalk interrupts it.
  const white = '#e6e0d2';
  for (let x = -38; x < 38; x += 4.4) {
    if (Math.abs(x + 1.1 - ROAD.zebraX) < 3.1) continue;
    kit.card('marking', FULL, 2.2, 0.13, x + 1.1, 0.006, ROAD.divider, { flat: true, tint: white });
  }
  for (let i = 0; i < 9; i += 1) kit.card('marking', FULL, 3.6, 0.5, ROAD.zebraX, 0.006, 1.65 + i * 0.9375, { flat: true, tint: '#efe9dc' });

  for (const [x, z] of [[-9.2, 4.4], [7.4, 4.3], [2.6, 6.3]]) {
    kit.cyl('iron', '#4a4540', 0.4, 0.4, 0.012, x, 0.006, z, 28);
    kit.cyl('iron', '#322e2b', 0.31, 0.31, 0.014, x, 0.008, z, 28);
  }

  // Painted contact shadows along the walls and curbs, in place of SSAO.
  kit.card('contact', FULL, 74, 2.1, 0, G + 0.004, FACADE_Z + 0.05, { flat: true });
  kit.card('contact', FULL, 80, 0.9, 0, 0.004, ROAD.far + 0.04, { flat: true });
  kit.card('contact', FULL, 80, 0.8, 0, 0.004, ROAD.near - 0.02, { flat: true });
  const spots: [number, number, number, number, number][] = [
    [SPOT.bench[0], SPOT.bench[1], 2.1, 1, G],
    [SPOT.mailbox[0], SPOT.mailbox[1], 1, 0.9, G],
    [SPOT.kiosk[0], SPOT.kiosk[1], 1.1, 0.7, G],
    [SPOT.bicycle[0], SPOT.bicycle[1], 1.9, 0.5, G],
    ...SPOT.lamps.map(([x, z]): [number, number, number, number, number] => [x, z, 0.8, 0.8, G]),
    ...SPOT.trees.map(([x, z]): [number, number, number, number, number] => [x, z, 2.3, 0.88, G]),
  ];
  for (const [x, z, w, d, y] of spots) kit.card('contact', FULL, w, d, x, y + 0.006, z, { flat: true });
}

function streetlamp(kit: Kit, x: number, z: number) {
  const y = G;
  kit.cyl('iron', IRON, 0.17, 0.2, 0.12, x, y + 0.06, z, 8);
  kit.cyl('iron', IRON, 0.09, 0.15, 0.5, x, y + 0.37, z, 12);
  kit.cyl('iron', IRON, 0.115, 0.115, 0.06, x, y + 0.65, z, 12);
  kit.cyl('iron', IRON, 0.043, 0.06, 2.55, x, y + 1.95, z, 12);
  for (const h of [1.2, 2.9, 3.2]) kit.cyl('iron', IRON, 0.075, 0.075, 0.05, x, y + h, z, 12);
  kit.box('iron', IRON, 0.62, 0.03, 0.03, x, y + 3.0, z);
  kit.cyl('iron', IRON, 0.12, 0.05, 0.16, x, y + 3.33, z, 8);
  // Four-sided lantern with corner bars.
  const glass = new CylinderGeometry(0.175, 0.105, 0.44, 4);
  kit.add('bulb', glass, WARM, new Matrix4().makeTranslation(x, y + 3.63, z).multiply(new Matrix4().makeRotationY(Math.PI / 4)));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    kit.bar('iron', IRON, [x + sx * 0.08, y + 3.41, z + sz * 0.08], [x + sx * 0.132, y + 3.86, z + sz * 0.132], 0.022);
  }
  const cap = new CylinderGeometry(0.05, 0.235, 0.2, 4);
  kit.add('iron', cap, IRON, new Matrix4().makeTranslation(x, y + 3.95, z).multiply(new Matrix4().makeRotationY(Math.PI / 4)));
  kit.cyl('iron', IRON, 0.015, 0.035, 0.16, x, y + 4.12, z, 8);
  kit.card('pool', FULL, 6.5, 4.4, x, G + 0.02, z - 0.6, { flat: true, tint: '#ff9f4a', level: 0.3 });
  kit.card('pool', FULL, 1.7, 1.7, x, y + 3.64, z + 0.02, { tint: '#ffa85a', level: 0.4 });
}

function mailbox(kit: Kit, x: number, z: number) {
  const red = '#b3231f';
  const profile = new Shape();
  profile.moveTo(-0.27, 0);
  profile.lineTo(0.27, 0);
  profile.lineTo(0.27, 0.58);
  profile.absarc(0, 0.58, 0.27, 0, Math.PI, false);
  profile.lineTo(-0.27, 0);
  kit.add('paint', new ExtrudeGeometry(profile, { depth: 0.46, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 14 }), red, new Matrix4().makeTranslation(x, G + 0.29, z - 0.23));
  for (const sx of [-0.21, 0.21]) for (const sz of [-0.17, 0.17]) kit.box('paint', '#7d1815', 0.08, 0.3, 0.08, x + sx, G + 0.15, z + sz);
  kit.box('iron', '#4a100e', 0.4, 0.035, 0.02, x, G + 0.93, z + 0.25);
  kit.box('paint', '#8f1b18', 0.42, 0.19, 0.03, x, G + 0.83, z + 0.25);
  kit.box('paint', '#9c1e1b', 0.44, 0.03, 0.02, x, G + 0.38, z + 0.25);
  kit.card('sign', SIGN.email, 0.46, 0.23, x, G + 0.58, z + 0.262, { level: 1.1 });
}

function barricade(kit: Kit, x: number, z: number) {
  for (const side of [-0.56, 0.56]) {
    for (const lean of [-1, 1]) kit.bar('paint', '#c9bfae', [x + side, G, z + lean * 0.24], [x + side, G + 0.95, z], 0.05);
  }
  for (const y of [0.52, 0.82]) {
    for (let i = 0; i < 8; i += 1) kit.box('paint', i % 2 ? '#f1ece0' : '#e2641e', 0.165, 0.17, 0.035, x - 0.578 + i * 0.165, G + y, z + 0.1);
  }
}

/** Square cast-iron grate with an open middle, over a bed of dark soil. */
function treeGrate(kit: Kit, x: number, z: number) {
  const half = 0.42;
  const hole = 0.19;
  const iron = '#262524';
  const top = G + 0.03;
  kit.span('paint', '#1d1510', x - half, x + half, G - 0.02, G + 0.014, z - half, z + half);
  for (const side of [-1, 1]) {
    kit.box('iron', iron, half * 2 + 0.05, 0.034, 0.05, x, top - 0.012, z + side * half);
    kit.box('iron', iron, 0.05, 0.034, half * 2 + 0.05, x + side * half, top - 0.012, z);
    kit.box('iron', iron, hole * 2 + 0.03, 0.03, 0.03, x, top - 0.012, z + side * hole);
    kit.box('iron', iron, 0.03, 0.03, hole * 2 + 0.03, x + side * hole, top - 0.012, z);
  }
  for (let i = 1; i < 12; i += 1) {
    const at = -half + (i * half) / 6;
    if (Math.abs(at) > hole) kit.box('iron', iron, 0.026, 0.024, half * 2, x + at, top - 0.014, z);
    else for (const side of [-1, 1]) kit.box('iron', iron, 0.026, 0.024, half - hole, x + at, top - 0.014, z + (side * (half + hole)) / 2);
  }
}

/** Low concrete planter: a shadow-gap plinth, a plain body and a bevelled rim around the mulch. */
function planterBox(kit: Kit, x: number) {
  const { w, d, h, z } = PLANTER;
  const stone = '#8b867e';
  kit.box('iron', '#1c1b1a', w - 0.14, 0.06, d - 0.14, x, G + 0.03, z);
  kit.span('plain', stone, x - w / 2 + 0.025, x + w / 2 - 0.025, G + 0.05, G + h - 0.12, z - d / 2 + 0.025, z + d / 2 - 0.025);
  const rim = new Shape();
  const [a, b] = [w / 2 - 0.012, d / 2 - 0.012];
  rim.moveTo(-a, -b).lineTo(a, -b).lineTo(a, b).lineTo(-a, b).lineTo(-a, -b);
  const bed = new Path();
  const [c, e] = [w / 2 - 0.075, d / 2 - 0.075];
  bed.moveTo(-c, -e).lineTo(-c, e).lineTo(c, e).lineTo(c, -e).lineTo(-c, -e);
  rim.holes.push(bed);
  kit.add(
    'plain',
    new ExtrudeGeometry(rim, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }),
    '#98938a',
    new Matrix4().makeTranslation(x, G + h - 0.112, z).multiply(new Matrix4().makeRotationX(-Math.PI / 2)),
  );
  kit.span('paint', '#1f1610', x - c - 0.02, x + c + 0.02, G + h - 0.16, G + PLANTER.bed, z - e - 0.02, z + e + 0.02);
  kit.card('contact', FULL, w + 0.7, d + 0.6, x, G + 0.006, z + 0.03, { flat: true });
}

export function furniture(kit: Kit) {
  for (const [x, z] of SPOT.lamps) streetlamp(kit, x, z);
  for (const [x, z] of SPOT.trees) treeGrate(kit, x, z);
  for (const x of SPOT.planters) planterBox(kit, x);
  mailbox(kit, SPOT.mailbox[0], SPOT.mailbox[1]);
  barricade(kit, 2.75, -1.25);
  barricade(kit, 5.35, -1.25);

  // GitHub totem, against the pier right of the workshop.
  const [kx, kz] = SPOT.kiosk;
  kit.box('iron', '#0f1113', 0.78, 0.08, 0.36, kx, G + 0.04, kz);
  kit.box('iron', '#24282d', 0.66, 2.02, 0.17, kx, G + 1.09, kz);
  kit.card('sign', SIGN.github, 0.58, 1.16, kx, G + 1.48, kz + 0.09, { level: 1.05 });

  // Terracotta planter by the loft's side door.
  kit.cyl('paint', '#a5583a', 0.2, 0.14, 0.34, 8.32, G + 0.17, -1.8, 14);
  // Construction pad.
  kit.span('plain', '#7f7567', LOT.x0 - 0.35, LOT.x1 + 0.35, G - 0.02, G + 0.03, -8.4, -1.9);
}
