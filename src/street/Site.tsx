import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  DoubleSide,
  Matrix4,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type InstancedMesh,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { barMatrix, type Vec3 } from '../scene/kit';
import { GROUND as G, LOT } from '../scene/layout';
import { fx } from '../scene/materials';

type Strut = [Matrix4, string];
const YELLOW = '#e0a01c';
const STEEL = '#6f757a';

/** Tower crane, scaffolding and fence posts, all as copies of one box. */
function buildStruts() {
  const struts: Strut[] = [];
  const bar = (color: string, from: Vec3, to: Vec3, t: number) => struts.push([barMatrix(from, to, t), color]);
  const box = (color: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    struts.push([new Matrix4().compose(new Vector3(x, y, z), new Quaternion(), new Vector3(w, h, d)), color]);

  // Mast.
  const [mx, mz] = [2.6, -7.5];
  const half = 0.36;
  const top = 9.6;
  box('#8d867b', mx, 0.35, mz, 1.8, 0.5, 1.8);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar(YELLOW, [mx + sx * half, 0.4, mz + sz * half], [mx + sx * half, top, mz + sz * half], 0.085);
  const bays = 13;
  const step = (top - 0.5) / bays;
  for (let i = 0; i <= bays; i += 1) {
    const y = 0.5 + i * step;
    const flip = i % 2 ? 1 : -1;
    for (const s of [-1, 1]) {
      bar(YELLOW, [mx - half, y, mz + s * half], [mx + half, y, mz + s * half], 0.045);
      bar(YELLOW, [mx + s * half, y, mz - half], [mx + s * half, y, mz + half], 0.045);
      if (i === bays) continue;
      bar(YELLOW, [mx - flip * half, y, mz + s * half], [mx + flip * half, y + step, mz + s * half], 0.04);
      bar(YELLOW, [mx + s * half, y, mz - flip * half], [mx + s * half, y + step, mz + flip * half], 0.04);
    }
  }
  // Slewing ring, cab and tower head.
  box('#c58a14', mx, top + 0.12, mz, 1.0, 0.24, 1.0);
  box('#e9e2d2', mx + 0.62, top - 0.35, mz + 0.45, 0.6, 0.75, 0.6);
  box('#2a3238', mx + 0.68, top - 0.28, mz + 0.77, 0.46, 0.44, 0.04);
  const peak: Vec3 = [mx - 0.1, top + 1.75, mz];
  for (const s of [-1, 1]) {
    bar(YELLOW, [mx + 0.36, top + 0.24, mz + s * 0.3], peak, 0.07);
    bar(YELLOW, [mx - 0.45, top + 0.24, mz + s * 0.3], peak, 0.07);
  }
  // Jib to the right, rising slightly, triangular in section.
  const rise = 0.13;
  const reach = 8.6;
  const at = (d: number, up: number, side: number): Vec3 => [mx + 0.3 + d * Math.cos(rise), top + 0.35 + d * Math.sin(rise) + up, mz + side];
  bar(YELLOW, at(0, 0, -0.27), at(reach, 0, -0.27), 0.07);
  bar(YELLOW, at(0, 0, 0.27), at(reach, 0, 0.27), 0.07);
  bar(YELLOW, at(0.3, 0.55, 0), at(reach - 0.4, 0.34, 0), 0.07);
  const panels = 14;
  for (let i = 0; i < panels; i += 1) {
    const d = (i * reach) / panels;
    const mid = d + reach / panels / 2;
    const h = 0.55 - (0.21 * mid) / reach;
    for (const s of [-0.27, 0.27]) {
      bar(YELLOW, at(d, 0, s), at(mid, h, 0), 0.035);
      bar(YELLOW, at(mid, h, 0), at(d + reach / panels, 0, s), 0.035);
    }
    bar(YELLOW, at(d, 0, -0.27), at(d + reach / panels, 0, 0.27), 0.03);
  }
  bar('#4c4a46', peak, at(reach * 0.68, 0.4, 0), 0.028);
  bar('#4c4a46', peak, at(reach * 0.32, 0.5, 0), 0.028);
  // Counter-jib and ballast.
  for (const s of [-0.27, 0.27]) bar(YELLOW, [mx, top + 0.35, mz + s], [mx - 2.9, top + 0.3, mz + s], 0.08);
  for (let i = 1; i < 7; i += 1) bar(YELLOW, [mx - i * 0.45, top + 0.34, mz - 0.27], [mx - i * 0.45, top + 0.34, mz + 0.27], 0.04);
  bar('#4c4a46', peak, [mx - 2.6, top + 0.35, mz], 0.028);
  for (const dx of [2.3, 2.7]) box('#9c958a', mx - dx, top - 0.12, mz, 0.34, 0.85, 0.6);
  // Hook block on its falls.
  const trolley = at(reach * 0.45, -0.1, 0);
  box('#3a3936', ...trolley, 0.4, 0.12, 0.5);
  for (const s of [-0.07, 0.07]) bar('#3a3936', [trolley[0] + s, trolley[1], mz], [trolley[0] + s, trolley[1] - 2.1, mz], 0.018);
  box('#c0392b', trolley[0], trolley[1] - 2.2, mz, 0.24, 0.26, 0.16);

  // Scaffolding hugs the party walls and never crosses either facade.
  for (const [x0, x1] of [[LOT.x0 + 0.14, LOT.x0 + 0.68], [LOT.x1 - 0.68, LOT.x1 - 0.14]]) {
    const depths = [-2.75, -4.05, -5.4];
    for (const x of [x0, x1]) for (const z of depths) bar(STEEL, [x, G, z], [x, 5.35, z], 0.05);
    for (let level = 0; level < 3; level += 1) {
      const y = 1.75 + level * 1.65;
      box('#8d6b43', (x0 + x1) / 2, y, -4.07, x1 - x0, 0.045, 2.65);
      for (const x of [x0, x1]) for (const rail of [0, 0.5]) bar(STEEL, [x, y + rail, depths[0]], [x, y + rail, depths[2]], 0.035);
      for (const z of depths) bar(STEEL, [x0, y, z], [x1, y, z], 0.035);
      bar(STEEL, [x1, y - 1.6, level % 2 ? depths[0] : depths[2]], [x1, y, level % 2 ? depths[2] : depths[0]], 0.03);
    }
  }

  // Fence posts and rails.
  const posts = 5;
  for (let i = 0; i < posts; i += 1) {
    const x = LOT.x0 + 0.05 + (i * (LOT.x1 - LOT.x0 - 0.1)) / (posts - 1);
    bar('#8f979b', [x, G, -1.8], [x, 1.72, -1.8], 0.05);
  }
  for (const y of [0.24, 1.66]) bar('#8f979b', [LOT.x0, y, -1.8], [LOT.x1, y, -1.8], 0.035);
  return struts;
}

export function Struts() {
  const mesh = useRef<InstancedMesh>(null);
  const struts = useMemo(buildStruts, []);
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const tint = new Color();
    for (const [i, [matrix, color]] of struts.entries()) {
      mesh.current.setMatrixAt(i, matrix);
      mesh.current.setColorAt(i, tint.set(color));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [struts]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, struts.length]} receiveShadow>
      <boxGeometry />
      <meshStandardMaterial roughness={0.55} metalness={0.15} />
    </instancedMesh>
  );
}

/** Stepped tower plan. Edges, floors and scanlines are drawn in the shader. */
function buildHologram() {
  const blocks: [number, number, number, number, number, number][] = [
    [3.4, 1.6, 2.1, 4, G + 0.8, -3.8],
    [2.25, 1.6, 1.7, 4.15, G + 2.4, -3.8],
    [1.9, 1.6, 1.45, 4.2, G + 4, -3.8],
  ];
  const boxes = blocks.map(([w, h, d, x, y, z]) => {
    const box = new BoxGeometry(w, h, d);
    const count = box.getAttribute('position').count;
    const size = new Float32Array(count * 2);
    const normal = box.getAttribute('normal');
    for (let i = 0; i < count; i += 1) {
      const nx = Math.abs(normal.getX(i));
      const ny = Math.abs(normal.getY(i));
      size.set([nx > 0.5 ? d : w, ny > 0.5 ? d : h], i * 2);
    }
    box.setAttribute('size', new BufferAttribute(size, 2));
    box.translate(x, y, z);
    return box;
  });
  const merged = mergeGeometries(boxes, false);
  for (const box of boxes) box.dispose();
  if (!merged) throw new Error('Could not merge the hologram');
  return merged;
}

export function Hologram() {
  const { geometry, material } = useMemo(
    () => ({
      geometry: buildHologram(),
      material: new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        // Adds light but also covers a little, so cyan stays cyan against a bright sky.
        premultipliedAlpha: true,
        uniforms: { uTime: fx.time, uNight: fx.night, uColor: { value: new Color('#38d9ff') } },
        vertexShader: /* glsl */ `
          attribute vec2 size;
          varying vec2 vAt;
          varying vec2 vSize;
          varying float vY;
          void main() {
            vAt = uv * size;
            vSize = size;
            vY = position.y;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime, uNight;
          uniform vec3 uColor;
          varying vec2 vAt;
          varying vec2 vSize;
          varying float vY;
          float line(float d, float w) {
            float aa = fwidth(d);
            return 1.0 - smoothstep(w, w + aa * 1.5, d);
          }
          void main() {
            vec2 rim = min(vAt, vSize - vAt);
            float edge = max(line(rim.x, 0.022), line(rim.y, 0.022));
            float floors = line(abs(mod(vAt.y + 0.4, 0.8) - 0.4), 0.008);
            float bays = line(abs(mod(vAt.x + 0.28, 0.56) - 0.28), 0.005);
            float scan = 0.5 + 0.5 * sin(vY * 95.0 - uTime * 2.4);
            float sweep = smoothstep(0.5, 0.0, abs(vY - mod(uTime * 0.7, 6.5)));
            float flicker = 0.96 + 0.04 * sin(uTime * 11.0);
            float a = edge * 0.95 + floors * 0.4 + bays * 0.2 + 0.075 + scan * 0.045 + sweep * 0.1;
            gl_FragColor = vec4(uColor * a * flicker * mix(1.0, 0.75, uNight), min(0.5, a * 0.55));
          }
        `,
      }),
    }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} renderOrder={3} />;
}
