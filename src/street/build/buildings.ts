import { INTERIOR, SIGN } from '../../scene/atlas';
import { seeded, type Kit, type Opening } from '../../scene/kit';
import { BANK, FACADE_Z as Z, GARAGE, GROUND as G, LIBRARY, LOFT } from '../../scene/layout';
import { column, cornice, crevice, fireEscape, IRON, pediment, quoins, sconce, WARM } from './parts';

// ACES deepens dark reds. These land on screen near #964836 and #8b4636.
const BRICK = '#a5695a';
const SANDSTONE = '#ded3be';
const LIMESTONE = '#ded5c3';
const COLUMN = '#e3dac7';
const EMERALD = '#1f4e43';
const LOFT_BRICK = '#986356';
const CONCRETE = '#8f8a82';
const BACK = -8;

export function library(kit: Kit) {
  const { x0, x1 } = LIBRARY;
  const c = (x0 + x1) / 2;
  const top = 5.9;
  const floor = 0.9;
  const door: Opening = { x: c, y: floor, w: 1.35, h: 2.5, arch: true };
  const lower = [-1.98, 1.98].map((dx): Opening => ({ x: c + dx, y: 1.4, w: 1.12, h: 1.95, arch: true }));
  const upper = [-1.8, 0, 1.8].map((dx): Opening => ({ x: c + dx, y: 4.5, w: 0.98, h: 1.18, arch: true }));

  kit.span('brick', BRICK, x0, x1, G, top + 0.3, BACK, Z - 0.36);
  kit.facade('brick', BRICK, x0, x1, G, top, Z, [door, ...lower, ...upper]);

  for (const [a, b] of [[x0, c - 0.95], [c + 0.95, x1]]) {
    kit.span('ashlar', SANDSTONE, a - (a === x0 ? 0.05 : 0), b + (b === x1 ? 0.05 : 0), G, 0.95, Z - 0.3, Z + 0.09);
    kit.span('plain', SANDSTONE, a - (a === x0 ? 0.07 : 0), b + (b === x1 ? 0.07 : 0), 0.95, 1.06, Z - 0.3, Z + 0.14);
  }
  quoins(kit, 'plain', SANDSTONE, x0 - 0.02, -1, 1.06, 3.72, Z);
  quoins(kit, 'plain', SANDSTONE, x1 + 0.02, 1, 1.06, 3.72, Z);
  quoins(kit, 'plain', SANDSTONE, x0 - 0.02, -1, 4.4, 5.9, Z);
  quoins(kit, 'plain', SANDSTONE, x1 + 0.02, 1, 4.4, 5.9, Z);

  // Belt course and sign frieze between the floors.
  kit.span('plain', SANDSTONE, x0 - 0.06, x1 + 0.06, 3.72, 4.32, Z - 0.2, Z + 0.1);
  kit.span('plain', SANDSTONE, x0 - 0.1, x1 + 0.1, 3.66, 3.74, Z - 0.2, Z + 0.16);
  kit.span('plain', SANDSTONE, x0 - 0.1, x1 + 0.1, 4.32, 4.42, Z - 0.2, Z + 0.18);
  // Darker stone panel, so the lit letters read at any hour.
  kit.span('plain', '#5a4a3b', c - 1.55, c + 1.55, 3.79, 4.26, Z, Z + 0.112);
  kit.card('pool', [0, 0, 1, 1], 3.4, 0.9, c, 4.02, Z + 0.118, { tint: '#ffab5c', level: 0.3 });
  kit.card('sign', SIGN.library, 2.1, 0.525, c, 4.03, Z + 0.13, { level: 1.35 });

  for (const o of lower) {
    kit.glaze(o, Z, { cell: INTERIOR.books, frame: '#1d1511', cols: 3, rows: 3, level: 1.5, phase: o.x > c ? 0.08 : 0 });
    kit.ring('plain', SANDSTONE, o, 0.16, 0, Z - 0.02, 0.08, false);
    kit.box('plain', SANDSTONE, 0.2, 0.32, 0.14, o.x, o.y + o.h + 0.1, Z + 0.04);
    kit.sill('plain', SANDSTONE, o, Z);
  }
  upper.forEach((o, i) => {
    kit.glaze(o, Z, { cell: INTERIOR.books, frame: '#1d1511', cols: 2, rows: 2, level: 1.3, phase: [-0.1, 0.12, 0.02][i] });
    kit.ring('plain', SANDSTONE, o, 0.13, 0, Z - 0.02, 0.08, false);
    kit.sill('plain', SANDSTONE, o, Z);
  });

  // Oak double doors under a lit fanlight.
  kit.ring('plain', SANDSTONE, door, 0.24, 0, Z - 0.02, 0.14, false);
  kit.box('plain', SANDSTONE, 0.26, 0.42, 0.24, c, door.y + door.h + 0.14, Z + 0.06);
  kit.card('interior', INTERIOR.lobby, door.w, door.h, c, door.y + door.h / 2, Z - 0.33, { level: 1.3 });
  kit.box('paint', '#3c2517', door.w, 0.09, 0.12, c, door.y + 1.84, Z - 0.24);
  for (const side of [-1, 1]) {
    const x = c + side * 0.335;
    kit.box('paint', '#5a3823', 0.64, 1.8, 0.06, x, door.y + 0.9, Z - 0.26);
    for (const [y, h] of [[0.42, 0.56], [1.22, 0.82]]) {
      kit.box('paint', '#432818', 0.42, h, 0.03, x, door.y + y, Z - 0.22);
      kit.box('paint', '#6a452c', 0.34, h - 0.08, 0.03, x, door.y + y, Z - 0.21);
    }
    kit.box('iron', '#a07a3a', 0.03, 0.2, 0.05, c + side * 0.07, door.y + 0.95, Z - 0.2);
  }
  kit.box('iron', '#2b2019', 0.035, 0.66, 0.04, c, door.y + 2.18, Z - 0.22);
  sconce(kit, c - 1.12, 2.62, Z);
  sconce(kit, c + 1.12, 2.62, Z);

  // Five stone steps up to the door, with cheek walls and wrought-iron rails.
  for (let i = 0; i < 5; i += 1) {
    kit.span('plain', '#cfc3ae', c - 1.02, c + 1.02, G + i * 0.15, G + (i + 1) * 0.15, Z - 0.05, -0.72 - i * 0.26);
  }
  for (const side of [-1, 1]) {
    const x = c + side * 1.13;
    kit.span('plain', SANDSTONE, x - 0.11, x + 0.11, G, 0.98, Z - 0.05, -1.62);
    kit.span('plain', SANDSTONE, x - 0.11, x + 0.11, G, 0.62, -1.62, -1.1);
    kit.span('plain', SANDSTONE, x - 0.13, x + 0.13, G, 0.42, -1.1, -0.66);
    kit.bar('iron', IRON, [x, 1.2, -0.72], [x, 1.86, -1.75], 0.05);
    kit.bar('iron', IRON, [x, 1.86, -1.75], [x, 1.86, Z + 0.05], 0.05);
    kit.bar('iron', IRON, [x, 0.55, -0.72], [x, 1.12, -1.75], 0.03);
    for (let k = 0; k <= 8; k += 1) {
      const t = k / 8;
      kit.box('iron', IRON, k ? 0.022 : 0.06, 0.8, k ? 0.022 : 0.06, x, 0.82 + t * 0.66, -0.72 - t * 1.03);
    }
  }

  cornice(kit, 'plain', SANDSTONE, x0, x1, top, 0.42, Z, 0.34);
  pediment(kit, 'plain', SANDSTONE, c, top + 0.42, x1 - x0 + 0.24, 1.28, Z + 0.34, 0.6, ['brick', BRICK]);
  crevice(kit, c, top, Z + 0.02, 7.4, 1.1);
  crevice(kit, c, 3.68, Z + 0.02, 7.4, 0.8);
  kit.ring('plain', '#c9bca5', { x: c, y: top + 0.62, w: 0.62, h: 0.62, arch: true }, 0.08, 0, Z + 0.14, 0.08);
}

export function bank(kit: Kit) {
  const { x0, x1 } = BANK;
  const c = (x0 + x1) / 2;
  const base = 0.38;
  const top = 5.3;
  const door: Opening = { x: c, y: base, w: 1.75, h: 2.95 };
  const atm: Opening = { x: c - 2.06, y: 0.85, w: 1.0, h: 1.85 };
  const display: Opening = { x: c + 2.06, y: 1.0, w: 1.56, h: 1.72 };
  const upper = [-2.06, -0.5, 0.5, 2.06].map((dx): Opening => ({ x: c + dx, y: 3.95, w: Math.abs(dx) < 1 ? 0.74 : 0.92, h: 1.02 }));

  kit.span('ashlar', LIMESTONE, x0, x1, G, 6.3, BACK, Z - 0.36);
  kit.facade('ashlar', LIMESTONE, x0, x1, G, top, Z, [door, atm, display, ...upper]);
  kit.span('plain', LIMESTONE, x0 - 0.04, c - 1, G, 0.85, Z - 0.2, Z + 0.1);
  kit.span('plain', LIMESTONE, c + 1, x1 + 0.04, G, 0.85, Z - 0.2, Z + 0.1);
  kit.span('plain', LIMESTONE, x0 - 0.02, x1 + 0.02, 3.52, 3.68, Z - 0.2, Z + 0.09);

  // Stylobate and front step carry the columns.
  kit.span('plain', '#cdc2ad', x0 - 0.05, x1 + 0.05, G, base, Z - 0.2, -1.32);
  kit.span('plain', '#cdc2ad', c - 1.7, c + 1.7, G, G + 0.115, -1.32, -0.98);
  for (const dx of [-3, -1.18, 1.18, 3]) {
    column(kit, COLUMN, c + dx, -1.7, base, top, 0.235);
    crevice(kit, c + dx, 2.9, Z + 0.02, 0.85, 6);
    crevice(kit, c + dx, top - 0.36, -1.44, 0.5, 0.5);
    kit.card('contact', [0, 0, 1, 1], 1.1, 1, c + dx, base + 0.008, -1.7, { flat: true });
  }
  crevice(kit, c, top, Z + 0.025, 8, 1.7);
  crevice(kit, c, 3.5, Z + 0.022, 8, 0.5);
  crevice(kit, c, G + 0.02, -1.31, 8, 0.4);

  for (const [i, o] of upper.entries()) {
    kit.glaze(o, Z, { cell: i % 2 ? INTERIOR.blinds : INTERIOR.curtain, frame: '#3a3128', level: 0.8, phase: [0.1, -0.25, 0.05, -0.1][i] });
    kit.sill('plain', LIMESTONE, o, Z, true);
  }

  // Bronze double doors with the lit banking hall behind them.
  const bronze = '#4d3622';
  kit.card('interior', INTERIOR.lobby, door.w, door.h, c, door.y + door.h / 2, Z - 0.34, { level: 1.5 });
  kit.ring('plain', LIMESTONE, door, 0.2, 0, Z - 0.02, 0.12, false);
  kit.ring('iron', bronze, door, 0, 0.09, Z - 0.26, 0.14);
  kit.box('iron', bronze, door.w, 0.1, 0.13, c, door.y + 2.28, Z - 0.19);
  for (const side of [-1, 1]) {
    const x = c + side * 0.4;
    kit.ring('iron', bronze, { x, y: door.y + 0.06, w: 0.76, h: 2.14 }, 0, 0.085, Z - 0.23, 0.07);
    kit.box('iron', bronze, 0.62, 0.22, 0.06, x, door.y + 0.24, Z - 0.2);
    kit.box('iron', '#c49a52', 0.035, 0.72, 0.05, c + side * 0.13, door.y + 1.08, Z - 0.12);
  }
  kit.span('glass', '#ffffff', c - 0.8, c + 0.8, door.y + 0.08, door.y + 2.88, Z - 0.21, Z - 0.205);
  kit.card('pool', [0, 0, 1, 1], 3, 1.5, c, base + 0.012, -1.62, { flat: true, tint: '#ffb060', level: 0.3 });

  kit.ring('plain', LIMESTONE, atm, 0.12, 0, Z - 0.02, 0.09);
  kit.span('iron', '#8d9296', atm.x - 0.5, atm.x + 0.5, atm.y, atm.y + atm.h, Z - 0.35, Z - 0.3);
  kit.card('pool', [0, 0, 1, 1], 1.3, 1.1, atm.x, atm.y + 1.3, Z - 0.29, { tint: '#9cc4e8', level: 0.18 });

  kit.ring('iron', bronze, display, 0.05, 0.05, Z - 0.1, 0.16);
  kit.span('paint', '#0a0e13', display.x - 0.78, display.x + 0.78, display.y, display.y + display.h, Z - 0.34, Z - 0.3);
  kit.card('sign', SIGN.dashboard, 1.46, 1.6, display.x, display.y + display.h / 2, Z - 0.27, { level: 1.15 });
  kit.sill('plain', LIMESTONE, display, Z);

  // Entablature, emerald frieze, cornice and pediment over the columns.
  const front = -1.42;
  kit.span('plain', LIMESTONE, x0 - 0.06, x1 + 0.06, top, 6.2, Z - 0.4, front - 0.05);
  kit.span('plain', LIMESTONE, x0 - 0.1, x1 + 0.1, top, top + 0.2, Z - 0.4, front + 0.02);
  kit.span('paint', EMERALD, x0 - 0.08, x1 + 0.08, top + 0.22, top + 0.86, Z - 0.4, front);
  kit.card('sign', SIGN.txnnova, 2.7, 0.675, c, top + 0.545, front + 0.012, { level: 1.35 });
  crevice(kit, c, top + 0.88, front + 0.008, 8, 0.36);
  cornice(kit, 'plain', LIMESTONE, x0 - 0.06, x1 + 0.06, top + 0.86, 0.42, front - 0.02, 0.4);
  pediment(kit, 'plain', LIMESTONE, c, top + 1.28, x1 - x0 + 0.42, 1.55, front + 0.34, 0.8);
  kit.cyl('plain', '#cbbfa9', 0.52, 0.52, 0.12, c, 7.14, front + 0.16, 40, 'z');
  kit.card('sign', SIGN.clock, 0.94, 0.94, c, 7.14, front + 0.23, { level: 1.05 });
}

export function loft(kit: Kit) {
  const { x0, x1 } = LOFT;
  const top = 6.1;
  const garage: Opening = { x: GARAGE.x, y: G, w: GARAGE.w, h: GARAGE.h };
  const side: Opening = { x: 7.62, y: G, w: 0.95, h: 2.15 };
  const upper = [8.1, 9.9, 11.55].map((x): Opening => ({ x, y: 4.15, w: 1.36, h: 1.42 }));
  const left = garage.x - garage.w / 2;
  const right = garage.x + garage.w / 2;
  const lintel = garage.y + garage.h;
  const deep = -5.6;

  // The body leaves a real room behind the shutter.
  kit.span('brick', LOFT_BRICK, x0, left, G, top, BACK, Z - 0.36);
  kit.span('brick', LOFT_BRICK, right, x1, G, top, BACK, Z - 0.36);
  kit.span('brick', LOFT_BRICK, left, right, lintel, top, BACK, Z - 0.36);
  kit.span('plain', '#8f7a63', left, right, G, lintel, BACK, deep);
  kit.facade('brick', LOFT_BRICK, x0, x1, G, top, Z, [garage, side, ...upper]);
  kit.span('brick', LOFT_BRICK, x0 - 0.06, x0 + 0.002, G, top - 0.1, BACK, Z + 0.02);
  crevice(kit, (x0 + x1) / 2, top - 0.12, Z + 0.1, 7, 0.7);
  crevice(kit, (x0 + x1) / 2, 2.84, Z + 0.02, 7, 0.6);

  for (const [a, b] of [[x0, x0 + 0.32], [x1 - 0.32, x1]]) kit.span('plain', CONCRETE, a - 0.02, b + 0.02, G, top, Z - 0.2, Z + 0.09);
  kit.span('plain', CONCRETE, x0, x1, 2.84, 3.02, Z - 0.2, Z + 0.08);
  kit.span('plain', CONCRETE, x0, x1, 3.84, 4.02, Z - 0.2, Z + 0.1);
  kit.span('plain', CONCRETE, x0 - 0.05, x1 + 0.05, top - 0.12, top + 0.4, BACK, Z + 0.1);
  kit.span('plain', CONCRETE, x0 - 0.1, x1 + 0.1, top + 0.4, top + 0.52, BACK, Z + 0.17);

  upper.forEach((o, i) => {
    kit.glaze(o, Z, { cell: INTERIOR.loft, frame: '#1d2023', cols: 4, rows: 3, level: 0.85, phase: [-0.3, 0.1, -0.15][i] });
    kit.sill('plain', CONCRETE, o, Z, true);
  });

  kit.box('paint', '#3a4148', side.w, side.h, 0.06, side.x, side.y + side.h / 2, Z - 0.24);
  kit.ring('iron', '#23272b', side, 0.05, 0.05, Z - 0.2, 0.14, false);
  kit.box('iron', '#a7adb2', 0.04, 0.16, 0.06, side.x + 0.32, side.y + 1.02, Z - 0.18);

  // Sign box above the bay.
  kit.box('iron', IRON, 2.94, 0.74, 0.12, garage.x, 3.43, Z + 0.12);
  kit.card('sign', SIGN.future, 2.8, 0.62, garage.x, 3.43, Z + 0.19, { level: 1.3 });
  kit.card('pool', [0, 0, 1, 1], 4.2, 1.6, garage.x, 3.43, Z + 0.105, { tint: '#ff9c46', level: 0.22 });

  // Ribbed shutter, 45% open.
  const lip = garage.y + garage.h * GARAGE.open;
  const slats = 15;
  const pitch = (lintel - lip) / slats;
  for (let i = 0; i < slats; i += 1) {
    kit.box('iron', i % 2 ? '#8f9497' : '#a2a7aa', garage.w, pitch * 0.96, i % 2 ? 0.05 : 0.085, garage.x, lip + pitch * (i + 0.5), Z - 0.16);
  }
  kit.box('iron', '#5b5f62', garage.w, 0.09, 0.12, garage.x, lip, Z - 0.16);
  for (const x of [left + 0.05, right - 0.05]) kit.box('iron', '#4a4e51', 0.1, garage.h, 0.16, x, garage.y + garage.h / 2, Z - 0.14);

  workshop(kit, left, right, lintel, deep);
}

function workshop(kit: Kit, left: number, right: number, ceiling: number, deep: number) {
  const x = GARAGE.x + 0.25;
  const wood = '#8a5a34';
  const back = deep + 0.02;
  kit.span('plain', '#7c6c5c', left, right, G - 0.05, G + 0.01, deep, Z - 0.3);
  kit.span('paint', '#b98a5a', left + 0.3, right - 0.3, 1.02, 1.95, back, back + 0.04);
  const tools = ['#c0392b', '#d9d4c8', '#2d6f8e', '#e0a030', '#3b3f44'];
  for (let i = 0; i < 12; i += 1) {
    kit.box('paint', tools[i % 5], 0.05 + (i % 3) * 0.03, 0.18 + (i % 4) * 0.05, 0.03, left + 0.5 + i * 0.19, 1.6 - (i % 2) * 0.1, back + 0.06);
  }
  const z = -4.1;
  kit.box('paint', wood, 2, 0.06, 0.78, x, G + 0.76, z);
  for (const dx of [-0.92, 0.92]) for (const dz of [-0.32, 0.32]) kit.box('paint', '#5d3b21', 0.07, 0.74, 0.07, x + dx, G + 0.37, z + dz);
  kit.box('paint', '#6d4527', 0.5, 0.5, 0.6, x + 0.6, G + 0.46, z);
  // Two code monitors.
  for (const [dx, ry] of [[-0.42, 0.18], [0.24, -0.12]]) {
    kit.box('iron', '#15171a', 0.6, 0.38, 0.035, x + dx, G + 1.06, z - 0.12, [0, ry, 0]);
    kit.box('iron', '#15171a', 0.05, 0.12, 0.05, x + dx, G + 0.84, z - 0.14);
    kit.card('sign', SIGN.monitor, 0.56, 0.34, x + dx + Math.sin(ry) * 0.022, G + 1.06, z - 0.12 + Math.cos(ry) * 0.022, { level: 1.5, ry });
  }
  kit.box('paint', '#d9d4c8', 0.46, 0.02, 0.15, x - 0.1, G + 0.8, z + 0.18);
  // Chair, turned slightly from the desk.
  kit.box('paint', '#7a4a2a', 0.46, 0.05, 0.44, x - 0.15, G + 0.46, z + 0.78);
  kit.box('paint', '#7a4a2a', 0.44, 0.42, 0.04, x - 0.15, G + 0.76, z + 1);
  for (const dx of [-0.2, 0.2]) for (const dz of [-0.18, 0.2]) kit.box('paint', '#5d3b21', 0.04, 0.46, 0.04, x - 0.15 + dx, G + 0.23, z + 0.78 + dz);
  // Desk lamp. Its bulb bucket and point light stay on through the night.
  kit.cyl('iron', IRON, 0.09, 0.1, 0.03, x + 0.78, G + 0.8, z);
  kit.bar('iron', IRON, [x + 0.78, G + 0.8, z], [x + 0.9, G + 1.05, z], 0.025);
  kit.bar('iron', IRON, [x + 0.9, G + 1.05, z], [x + 0.66, G + 1.18, z + 0.05], 0.025);
  kit.cyl('iron', '#2e5b4c', 0.03, 0.1, 0.12, x + 0.62, G + 1.12, z + 0.05);
  kit.cyl('bulb', WARM, 0.045, 0.045, 0.04, x + 0.62, G + 1.05, z + 0.05);
  // Shelving and boxes along the left wall.
  for (const y of [0.35, 0.8, 1.2]) {
    kit.box('paint', wood, 0.4, 0.04, 1.5, left + 0.24, G + y, z - 0.2);
    for (let i = 0; i < 4; i += 1) kit.box('paint', ['#a9794a', '#c9b48a', '#5a6a72', '#8c4a38'][i], 0.26, 0.2, 0.26, left + 0.24, G + y + 0.12, z - 0.75 + i * 0.36);
  }
  kit.card('pool', [0, 0, 1, 1], right - left, 2.4, GARAGE.x, G + 0.016, z + 0.9, { flat: true, tint: '#ffb060', level: 0.45 });
  kit.card('pool', [0, 0, 1, 1], right - left + 1, 2.8, GARAGE.x, G + 0.02, -1.35, { flat: true, tint: '#ffa552', level: 0.62 });
  kit.span('plain', '#6b5a4a', left, right, ceiling - 0.02, ceiling + 0.02, deep, Z - 0.3);
}

interface Brownstone {
  x0: number;
  x1: number;
  h: number;
  color: string;
  columns: number[];
  escape?: number;
  seed: number;
}

function brownstone(kit: Kit, { x0, x1, h, color, columns, escape, seed }: Brownstone) {
  const random = seeded(seed);
  const floors = Math.floor((h - 0.9) / 2.35);
  const openings: Opening[] = [];
  for (let floor = 0; floor < floors; floor += 1) {
    for (const x of columns) openings.push({ x, y: 1.05 + floor * 2.35, w: 0.88, h: 1.5 });
  }
  const stone = '#a98f78';
  kit.span('brick', color, x0, x1, G, h, BACK, Z - 0.36);
  kit.facade('brick', color, x0, x1, G, h, Z, openings);
  kit.span('plain', stone, x0 - 0.03, x1 + 0.03, G, 0.8, Z - 0.2, Z + 0.07);
  for (const o of openings) {
    const lit = random() > 0.42;
    kit.glaze(o, Z, {
      cell: random() > 0.5 ? INTERIOR.curtain : INTERIOR.blinds, frame: '#1e1b1a', cols: 1, rows: 2, level: lit ? 0.75 + random() * 0.4 : 0.03, phase: (random() - 0.5) * 0.9,
    });
    kit.sill('plain', stone, o, Z, true);
  }
  cornice(kit, 'paint', '#3a2f2a', x0, x1, h - 0.1, 0.55, Z, 0.42);
  // Roof parapet on the party walls and the back, level with the cornice.
  for (const [a, b] of [[x0, x0 + 0.24], [x1 - 0.24, x1]]) {
    kit.span('brick', color, a, b, h - 0.05, h + 0.36, BACK, Z - 0.2);
    kit.span('plain', stone, a - 0.04, b + 0.04, h + 0.36, h + 0.42, BACK, Z - 0.2);
  }
  kit.span('brick', color, x0, x1, h - 0.05, h + 0.36, BACK, BACK + 0.24);
  // Chimneys start inside the roof slab, so no gap can open under them.
  for (const [dx, tall] of [[0.9, 1.5], [1.7, 1.1]]) {
    const top = h + tall;
    kit.span('brick', color, x0 + dx - 0.3, x0 + dx + 0.3, h - 0.3, top, -5.55, -4.85);
    kit.span('plain', stone, x0 + dx - 0.34, x0 + dx + 0.34, h - 0.05, h + 0.1, -5.59, -4.81);
    kit.span('plain', stone, x0 + dx - 0.34, x0 + dx + 0.34, top - 0.18, top - 0.12, -5.59, -4.81);
    kit.span('plain', stone, x0 + dx - 0.38, x0 + dx + 0.38, top, top + 0.08, -5.63, -4.77);
    for (const side of [-0.14, 0.14]) kit.cyl('paint', '#8a5038', 0.075, 0.09, 0.24, x0 + dx + side, top + 0.19, -5.2, 10);
  }
  if (escape !== undefined) {
    const levels = Array.from({ length: floors - 1 }, (_, i) => 3.2 + i * 2.35);
    fireEscape(kit, escape, Z, levels);
  }
  const ac = openings[Math.floor(random() * openings.length)];
  kit.box('paint', '#c9c3b6', 0.6, 0.38, 0.4, ac.x, ac.y + 0.2, Z + 0.08);
}

export function neighbours(kit: Kit) {
  brownstone(kit, { x0: -16.5, x1: -12.2, h: 8.6, color: '#8b5e52', columns: [-15.6, -14.35, -13.1], escape: -14.9, seed: 5 });
  brownstone(kit, { x0: 13, x1: 17.5, h: 8.9, color: '#875a4e', columns: [13.95, 15.25, 16.55], escape: 15.1, seed: 9 });
  // Plainer blocks past the frame, so panning never finds an edge.
  brownstone(kit, { x0: -23.5, x1: -16.6, h: 7.6, color: '#74493d', columns: [-22.4, -20.8, -19.2, -17.6], seed: 17 });
  brownstone(kit, { x0: 17.6, x1: 24.5, h: 7.9, color: '#795040', columns: [18.7, 20.3, 21.9, 23.5], seed: 23 });
  brownstone(kit, { x0: -31, x1: -23.6, h: 9.2, color: '#8b5443', columns: [-29.8, -28, -26.2, -24.6], seed: 31 });
  brownstone(kit, { x0: 24.6, x1: 32, h: 8.4, color: '#7b4538', columns: [25.8, 27.6, 29.4, 31], seed: 37 });
  for (const [a, b] of [[-12.2, -11.8], [-6, -5.4], [12.6, 13]]) kit.span('brick', '#5c3329', a, b, G, 5.2, BACK, -3.4);
}
