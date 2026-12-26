import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from 'three';
import { seeded, type Cell } from './kit';

const SIZE = 2048;
type Rect = readonly [x: number, y: number, w: number, h: number];

const RECT = {
  library: [0, 0, 1024, 256],
  txnnova: [1024, 0, 1024, 256],
  future: [0, 256, 1024, 256],
  email: [1024, 256, 512, 256],
  progress: [1536, 256, 512, 160],
  github: [0, 512, 512, 1024],
  dashboard: [512, 512, 1024, 1024],
  monitor: [1536, 512, 512, 320],
  beacon: [1536, 832, 256, 256],
  clock: [0, 1536, 512, 512],
} satisfies Record<string, Rect>;

const toCell = ([x, y, w, h]: Rect, size: number): Cell => [
  x / size,
  1 - (y + h) / size,
  (x + w) / size,
  1 - y / size,
];

export const SIGN = Object.fromEntries(
  Object.entries(RECT).map(([key, rect]) => [key, toCell(rect, SIZE)]),
) as Record<keyof typeof RECT, Cell>;

const GITHUB_MARK =
  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12';

function context(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable');
  return { canvas, ctx };
}

function letters(ctx: CanvasRenderingContext2D, [x, y, w, h]: Rect, text: string, size: number, color: string, glow: string) {
  ctx.save();
  ctx.font = `600 ${size}px Geist, "Avenir Next", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = glow;
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.fillText(text, x + w / 2, y + h / 2 + size * 0.04);
  ctx.shadowBlur = 0;
  ctx.fillText(text, x + w / 2, y + h / 2 + size * 0.04);
  ctx.restore();
}

/** Figures come from the TxnNova dashboard screenshot in /public. */
function dashboard(ctx: CanvasRenderingContext2D, [x, y, w, h]: Rect) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#0b1219';
  ctx.fillRect(0, 0, w, h);
  const text = (value: string, tx: number, ty: number, size: number, color: string, weight = 600) => {
    ctx.font = `${weight} ${size}px Geist, "Avenir Next", sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(value, tx, ty);
  };
  const panel = (px: number, py: number, pw: number, ph: number) => {
    ctx.fillStyle = '#152230';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 18);
    ctx.fill();
  };
  text('TxnNova', 48, 92, 54, '#eaf4f0');
  text('June 2026', 780, 88, 38, '#8fa6b8', 500);
  panel(40, 130, 580, 210);
  text('Total spend', 76, 192, 36, '#8fa6b8', 500);
  text('₹87,420', 74, 296, 96, '#ffffff');
  panel(644, 130, 340, 210);
  const slices: [number, string][] = [[0.368, '#34d399'], [0.284, '#f4719f'], [0.209, '#5aa9f5'], [0.139, '#f7c04a']];
  let angle = -Math.PI / 2;
  for (const [share, color] of slices) {
    ctx.beginPath();
    ctx.lineWidth = 34;
    ctx.strokeStyle = color;
    ctx.arc(814, 235, 66, angle, angle + share * Math.PI * 2 - 0.05);
    ctx.stroke();
    angle += share * Math.PI * 2;
  }
  panel(40, 366, 944, 420);
  ctx.strokeStyle = '#24384a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(76, 440 + i * 95);
    ctx.lineTo(948, 440 + i * 95);
    ctx.stroke();
  }
  const line = (points: number[], color: string, fill = false) => {
    ctx.beginPath();
    points.forEach((p, i) => {
      const px = 80 + (i * 864) / (points.length - 1);
      const py = 745 - p * 320;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    });
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.stroke();
    if (fill) {
      ctx.lineTo(944, 750);
      ctx.lineTo(80, 750);
      const gradient = ctx.createLinearGradient(0, 420, 0, 750);
      gradient.addColorStop(0, 'rgba(52,211,153,0.4)');
      gradient.addColorStop(1, 'rgba(52,211,153,0)');
      ctx.fillStyle = gradient;
      ctx.fill();
    }
  };
  line([0.15, 0.24, 0.36, 0.5, 0.56, 0.64, 0.75, 0.82, 0.96], '#34d399', true);
  line([0.1, 0.17, 0.24, 0.31, 0.36, 0.41, 0.5, 0.58, 0.68], '#f4719f');
  line([0.05, 0.08, 0.12, 0.17, 0.2, 0.24, 0.28, 0.31, 0.35], '#5aa9f5');
  const cards: [string, string, string][] = [
    ['Food', '₹32,150', '#34d399'],
    ['Rent', '₹24,800', '#f4719f'],
    ['Travel', '₹18,270', '#5aa9f5'],
    ['Utilities', '₹12,200', '#f7c04a'],
  ];
  cards.forEach(([label, value, color], i) => {
    const px = 40 + i * 240;
    panel(px, 812, 224, 172);
    ctx.fillStyle = color;
    ctx.fillRect(px + 24, 838, 44, 8);
    text(label, px + 24, 892, 32, '#8fa6b8', 500);
    text(value, px + 22, 948, 42, '#ffffff');
  });
  ctx.restore();
}

function drawSigns(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  letters(ctx, RECT.library, 'Library', 196, '#fff3d6', 'rgba(255,190,107,0.9)');
  letters(ctx, RECT.txnnova, 'TxnNova', 196, '#fff6e2', 'rgba(255,214,150,0.8)');
  ctx.fillStyle = '#1b1613';
  ctx.fillRect(...RECT.future);
  letters(ctx, RECT.future, 'Future Product', 128, '#ffefcf', 'rgba(255,190,107,0.8)');
  letters(ctx, RECT.email, 'Email', 170, '#ffffff', 'rgba(0,0,0,0)');

  const [px, py, pw, ph] = RECT.progress;
  ctx.fillStyle = 'rgba(8,44,56,0.86)';
  ctx.beginPath();
  ctx.roundRect(px + 8, py + 8, pw - 16, ph - 16, 72);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(140,236,255,0.9)';
  ctx.stroke();
  letters(ctx, RECT.progress, 'In Progress', 76, '#d9f8ff', 'rgba(56,217,255,0.5)');

  const [gx, gy, gw, gh] = RECT.github;
  ctx.fillStyle = '#14171b';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.save();
  ctx.translate(gx + 96, gy + 90);
  ctx.scale(320 / 24, 320 / 24);
  ctx.fillStyle = '#f5f7fa';
  ctx.fill(new Path2D(GITHUB_MARK));
  ctx.restore();
  letters(ctx, [gx, gy + 430, gw, 150], 'GitHub', 118, '#f5f7fa', 'rgba(0,0,0,0)');

  dashboard(ctx, RECT.dashboard);

  const [mx, my, mw, mh] = RECT.monitor;
  ctx.fillStyle = '#0d1420';
  ctx.fillRect(mx, my, mw, mh);
  const random = seeded(11);
  const syntax = ['#7dd3fc', '#f9a8d4', '#a7f3d0', '#fcd34d', '#cbd5e1'];
  for (let row = 0; row < 13; row += 1) {
    let cx = mx + 26 + (row % 4) * 24;
    for (let i = 0; i < 4 && cx < mx + mw - 90; i += 1) {
      const width = 24 + random() * 76;
      ctx.fillStyle = syntax[Math.floor(random() * syntax.length)];
      ctx.fillRect(cx, my + 18 + row * 23, width, 10);
      cx += width + 14;
    }
  }

  const [bx, by] = RECT.beacon;
  ctx.fillStyle = 'rgba(20,18,16,0.38)';
  ctx.beginPath();
  ctx.arc(bx + 128, by + 128, 112, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255,250,240,0.95)';
  ctx.stroke();
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.arc(bx + 128, by + 128, 44, 0, Math.PI * 2);
  ctx.fill();

  const [cx, cy] = RECT.clock;
  ctx.save();
  ctx.translate(cx + 256, cy + 256);
  ctx.fillStyle = '#2c2620';
  ctx.beginPath();
  ctx.arc(0, 0, 254, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f6efdf';
  ctx.beginPath();
  ctx.arc(0, 0, 226, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1916';
  for (let i = 0; i < 60; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 30);
    if (i % 5 === 0) ctx.fillRect(-9, -212, 18, 52);
    else ctx.fillRect(-3, -212, 6, 18);
    ctx.restore();
  }
  ctx.restore();
}

export function createSignAtlas() {
  const { canvas, ctx } = context(SIZE, SIZE);
  drawSigns(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  // Geist may arrive after the first paint, so letter the signs again once it has.
  void document.fonts.load('600 100px Geist').then(() => {
    drawSigns(ctx);
    texture.needsUpdate = true;
  });
  return texture;
}

/* Interiors: what you see through the windows. */
const ROOM = 1024;
const ROOM_RECT = {
  books: [0, 0, 512, 512],
  lobby: [512, 0, 512, 512],
  curtain: [0, 512, 256, 512],
  blinds: [256, 512, 256, 512],
  loft: [512, 512, 512, 512],
} satisfies Record<string, Rect>;

export const INTERIOR = Object.fromEntries(
  Object.entries(ROOM_RECT).map(([key, rect]) => [key, toCell(rect, ROOM)]),
) as Record<keyof typeof ROOM_RECT, Cell>;

export function createInteriorAtlas() {
  const { canvas, ctx } = context(ROOM, ROOM);
  const random = seeded(7);
  const wash = ([x, y, w, h]: Rect, top: string, bottom: string) => {
    const gradient = ctx.createLinearGradient(0, y, 0, y + h);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);
  };
  const lamp = (x: number, y: number, r: number) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, 'rgba(255,240,205,1)');
    gradient.addColorStop(0.2, 'rgba(255,214,150,0.6)');
    gradient.addColorStop(1, 'rgba(255,190,107,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  wash(ROOM_RECT.books, '#e0a45c', '#8a5227');
  const spines = ['#7a2f25', '#31513f', '#2e4560', '#b0813c', '#5b3a2a', '#c9b48a', '#6d2d3b', '#40352c'];
  for (let shelf = 0; shelf < 5; shelf += 1) {
    const floor = 98 + shelf * 100;
    ctx.fillStyle = 'rgba(60,30,14,0.55)';
    ctx.fillRect(0, floor - 88, 512, 88);
    let x = 6;
    while (x < 500) {
      const width = 9 + random() * 15;
      const height = 52 + random() * 28;
      if (random() > 0.07) {
        ctx.fillStyle = spines[Math.floor(random() * spines.length)];
        ctx.fillRect(x, floor - height, width, height);
        ctx.fillStyle = 'rgba(255,214,150,0.28)';
        ctx.fillRect(x, floor - height, 2, height);
      }
      x += width + 1.5;
    }
    ctx.fillStyle = '#8c5a30';
    ctx.fillRect(0, floor, 512, 12);
  }
  for (const x of [0, 168, 336, 500]) {
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(x, 0, 12, 512);
  }

  wash(ROOM_RECT.lobby, '#f3cf95', '#8f6237');
  ctx.fillStyle = '#d9ae72';
  ctx.fillRect(512, 150, 512, 200);
  ctx.fillStyle = '#6b4526';
  ctx.fillRect(560, 300, 416, 96);
  ctx.fillStyle = '#a87440';
  ctx.fillRect(552, 288, 432, 16);
  for (const x of [600, 700, 800, 900]) {
    ctx.fillStyle = 'rgba(255,240,214,0.6)';
    ctx.fillRect(x, 200, 64, 84);
  }
  for (const x of [620, 768, 916]) lamp(x, 66, 96);

  wash(ROOM_RECT.curtain, '#f0c27c', '#a9713a');
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i % 2 ? 'rgba(246,226,190,0.75)' : 'rgba(214,184,138,0.75)';
    ctx.fillRect(i * 9, 512, 9, 512);
    ctx.fillRect(256 - (i + 1) * 9, 512, 9, 512);
  }
  lamp(140, 760, 110);

  wash(ROOM_RECT.blinds, '#d8b07a', '#8a6038');
  for (let y = 512; y < 800; y += 14) {
    ctx.fillStyle = 'rgba(238,224,198,0.85)';
    ctx.fillRect(256, y, 256, 9);
  }

  wash(ROOM_RECT.loft, '#7a6a58', '#3d332a');
  ctx.fillStyle = '#2b241e';
  for (const y of [560, 610]) ctx.fillRect(512, y, 512, 10);
  for (const x of [600, 770, 930]) {
    ctx.fillRect(x - 2, 512, 4, 120);
    lamp(x, 650, 84);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Soft round falloff, used for contact shadows and light pools. */
export function createFalloff() {
  const { canvas, ctx } = context(128, 128);
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

export function createChainLink() {
  const { canvas, ctx } = context(128, 128);
  ctx.strokeStyle = '#c3c8cb';
  ctx.lineWidth = 7;
  for (const [a, b, c, d] of [[-8, 56, 72, 136], [56, -8, 136, 72], [-8, 72, 72, -8], [56, 136, 136, 56]]) {
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(46, 16);
  texture.anisotropy = 8;
  return texture;
}

/** Tileable fractal noise, built once. Clouds and worn road paint both sample it. */
export function createNoise(size = 256) {
  const random = seeded(29);
  const field = new Float32Array(size * size);
  let amplitude = 0.5;
  for (let cells = 4; cells <= 128; cells *= 2) {
    const lattice = Float32Array.from({ length: cells * cells }, random);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const fx = (x / size) * cells;
        const fy = (y / size) * cells;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const tx = (fx - x0) ** 2 * (3 - 2 * (fx - x0));
        const ty = (fy - y0) ** 2 * (3 - 2 * (fy - y0));
        const x1 = (x0 + 1) % cells;
        const y1 = (y0 + 1) % cells;
        const top = lattice[y0 * cells + x0] * (1 - tx) + lattice[y0 * cells + x1] * tx;
        const bottom = lattice[y1 * cells + x0] * (1 - tx) + lattice[y1 * cells + x1] * tx;
        field[y * size + x] += (top * (1 - ty) + bottom * ty) * amplitude;
      }
    }
    amplitude *= 0.5;
  }
  const data = new Uint8Array(size * size * 4);
  field.forEach((value, i) => {
    const byte = Math.max(0, Math.min(255, Math.round(value * 255)));
    data.set([byte, byte, byte, 255], i * 4);
  });
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createMoon() {
  const { canvas, ctx } = context(512, 256);
  const random = seeded(53);
  ctx.fillStyle = '#d9dbe0';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 16; i += 1) {
    ctx.fillStyle = `rgba(128,134,148,${0.16 + random() * 0.2})`;
    ctx.beginPath();
    ctx.ellipse(random() * 512, 60 + random() * 136, 14 + random() * 38, 10 + random() * 24, random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 130; i += 1) {
    const r = 1.5 + random() ** 3 * 11;
    const x = random() * 512;
    const y = 16 + random() * 224;
    ctx.fillStyle = 'rgba(108,114,128,0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248,249,252,0.6)';
    ctx.lineWidth = Math.max(0.7, r * 0.18);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
