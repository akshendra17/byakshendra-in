import {
  CanvasTexture,
  Color,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from 'three';
import { seeded } from './kit';
import { fx } from './materials';

const CELL = 512;
/** Lower-left corner of each picture in the leaf sheet. */
export const LEAF = { twig: [0, 0.5], spray: [0.5, 0.5], sprig: [0, 0], tuft: [0.5, 0] } as const;

type Ctx = CanvasRenderingContext2D;

function canvas(width: number, height: number) {
  const node = document.createElement('canvas');
  node.width = width;
  node.height = height;
  const ctx = node.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D is unavailable');
  return { node, ctx };
}

const grey = (value: number) => `rgb(${value},${value},${value})`;

/** One pointed leaf growing from (x, y), with a pale midrib and a shaded half. */
function leaf(ctx: Ctx, x: number, y: number, angle: number, length: number, width: number, tone: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const half = (side: number, shade: number) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * width * 0.75, -length * 0.16, side * width * 0.62, -length * 0.62, 0, -length);
    ctx.closePath();
    ctx.fillStyle = grey(shade);
    ctx.fill();
  };
  half(-1, tone);
  half(1, tone * 0.84);
  ctx.strokeStyle = grey(Math.min(255, tone * 1.14));
  ctx.lineWidth = Math.max(1.2, width * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -length * 0.92);
  for (const t of [0.3, 0.48, 0.66]) {
    for (const side of [-1, 1]) {
      ctx.moveTo(0, -length * t);
      ctx.lineTo(side * width * 0.36, -length * (t + 0.15));
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** A curved shoot with alternating leaves that shrink toward its tip. */
function shoot(ctx: Ctx, random: () => number, x: number, y: number, angle: number, length: number, size: number, bend: number) {
  const steps = Math.max(4, Math.round(length / (size * 0.42)));
  const path: [number, number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    path.push([x, y, angle]);
    x += (Math.sin(angle) * length) / steps;
    y -= (Math.cos(angle) * length) / steps;
    angle += bend / steps;
  }
  ctx.strokeStyle = grey(96);
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.07;
  ctx.beginPath();
  path.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  path.forEach(([px, py, heading], i) => {
    if (!i) return;
    const grow = size * (1.08 - (0.45 * i) / steps) * (0.85 + random() * 0.3);
    const side = i % 2 ? 1 : -1;
    const tone = 176 + random() * 62;
    leaf(ctx, px, py, heading + (i === steps ? 0 : side * (0.7 + random() * 0.45)), grow, grow * 0.6, tone);
  });
}

/**
 * Twigs drawn once on a canvas. Brightness lives here and hue on each instance,
 * so one small sheet serves every tree and shrub on the street.
 */
export function createLeafSheet(sharpness: number) {
  const size = CELL * 2;
  const { ctx } = canvas(size, size);
  const random = seeded(77);
  const cell = (column: number, row: number, draw: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(column * CELL + 5, row * CELL + 5, CELL - 10, CELL - 10);
    ctx.clip();
    ctx.translate(column * CELL + CELL / 2, row * CELL + CELL - 8);
    draw();
    ctx.restore();
  };

  cell(0, 0, () => {
    shoot(ctx, random, 0, -70, -0.75, 200, 100, -0.35);
    shoot(ctx, random, 0, -110, 0.8, 190, 98, 0.3);
    shoot(ctx, random, 0, -210, -0.5, 160, 88, 0.2);
    shoot(ctx, random, 0, 0, 0, 400, 104, 0.14);
  });
  cell(1, 0, () => {
    shoot(ctx, random, 0, -40, 0.95, 230, 92, -0.4);
    shoot(ctx, random, 0, -150, -0.85, 200, 96, 0.5);
    shoot(ctx, random, 0, 0, -0.12, 380, 100, 0.5);
  });
  // Boxwood: short crowded shoots with small round leaves.
  cell(0, 1, () => {
    for (let i = 0; i < 11; i += 1) shoot(ctx, random, (random() - 0.5) * 60, -10 - random() * 60, (i / 10 - 0.5) * 2.1, 270 + random() * 130, 58, (random() - 0.5) * 0.5);
  });
  cell(1, 1, () => {
    for (let i = 0; i < 9; i += 1) shoot(ctx, random, (random() - 0.5) * 80, -10 - random() * 70, (i / 8 - 0.5) * 2.4, 250 + random() * 130, 70, (random() - 0.5) * 0.6);
  });

  // Copied to raw data so clear pixels keep a leaf tone. Left black, they
  // would bleed a dark outline into every smaller mip level.
  const source = ctx.getImageData(0, 0, size, size).data;
  const data = new Uint8Array(source.length);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const from = ((size - 1 - y) * size + x) * 4;
      const to = (y * size + x) * 4;
      const alpha = source[from + 3];
      for (let k = 0; k < 3; k += 1) data[to + k] = alpha > 40 ? source[from + k] : 190;
      data[to + 3] = alpha;
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = sharpness;
  texture.needsUpdate = true;
  return texture;
}

/** Vertical furrows and plates, neutral grey so the material's colour sets the hue. */
export function createBark(sharpness: number) {
  const { node, ctx } = canvas(256, 512);
  const random = seeded(19);
  ctx.fillStyle = grey(178);
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 420; i += 1) {
    const x = random() * 256;
    const y = random() * 512;
    const length = 30 + random() * 120;
    ctx.strokeStyle = grey(i % 3 ? 70 + random() * 60 : 205 + random() * 45);
    ctx.globalAlpha = 0.35 + random() * 0.4;
    ctx.lineWidth = 1 + random() * 4;
    for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 512], [0, -512]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.quadraticCurveTo(x + dx + (random() - 0.5) * 12, y + dy + length / 2, x + dx + (random() - 0.5) * 8, y + dy + length);
      ctx.stroke();
    }
  }
  const texture = new CanvasTexture(node);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = sharpness;
  return texture;
}

/** Sunlight through and around thin leaves. `gOut` is the crown's own surface direction. */
const GLOW = /* glsl */ `
  vec3 gEye = normalize(cameraPosition - gAt);
  float gSun = dot(gOut, uSunDir);
  float gRim = pow(1.0 - abs(dot(gOut, gEye)), 2.0) * smoothstep(-0.35, 0.6, gSun);
  float gThrough = pow(max(0.0, dot(-gEye, uSunDir)), 2.0) * 0.25;
  vGlow = uSunLight * (gRim * 0.3 + gThrough + max(0.0, gSun) * 0.05);
`;

function withGlow(material: MeshStandardMaterial, declare: string, normal: string, place: string, uv = '') {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: fx.time, uSunDir: fx.sunDir, uSunLight: fx.sunLight });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;\nuniform vec3 uSunDir, uSunLight;\nvarying vec3 vGlow;\n${declare}`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n${uv}`)
      .replace('#include <defaultnormal_vertex>', `vec3 gOut = ${normal};\nvec3 transformedNormal = normalMatrix * gOut;`)
      .replace('#include <project_vertex>', `${place}\n${GLOW}\nvec4 mvPosition = viewMatrix * vec4(gAt, 1.0);\ngl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(gAt, 1.0);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
      // Both faces of a card shade as one soft crown, not as flat paper.
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow;');
  };
  return material;
}

/** Leaf cards. Everything that differs between plants travels on the instance. */
export function createLeafMaterial(sheet: DataTexture) {
  return withGlow(
    new MeshStandardMaterial({ map: sheet, alphaTest: 0.45, alphaToCoverage: true, side: DoubleSide, roughness: 0.72, metalness: 0 }),
    'attribute vec3 aOut;\nattribute vec4 aLeaf;',
    'aOut',
    /* glsl */ `
      vec3 gAt = (instanceMatrix * vec4(transformed, 1.0)).xyz;
      // Slow lean of the whole cluster, with a quicker flutter toward the card's tip.
      float gust = sin(uTime * 0.85 + aLeaf.z) + 0.45 * sin(uTime * 2.1 + aLeaf.z * 2.3);
      float flutter = sin(uTime * 3.4 + aLeaf.z * 5.1 + position.x * 3.0) * position.y;
      gAt += (vec3(0.032, 0.0, 0.014) * gust + vec3(0.012, 0.012, 0.01) * flutter) * aLeaf.w;
    `,
    'vMapUv = vMapUv * 0.5 + aLeaf.xy;',
  );
}

/** Grass, stems and buds: plain vertex colour, bending more the higher `sway` is. */
export function createBladeMaterial() {
  return withGlow(
    new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.78, metalness: 0, color: new Color('#ffffff') }),
    'attribute float sway;',
    'normal',
    /* glsl */ `
      vec3 gAt = transformed;
      float gust = sin(uTime * 1.1 + position.x * 1.9) + 0.4 * sin(uTime * 2.7 + position.x * 5.0 + position.z * 9.0);
      gAt.xz += vec2(0.034, 0.012) * gust * sway * sway;
    `,
  );
}
