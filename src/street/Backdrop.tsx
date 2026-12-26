import { useEffect, useMemo } from 'react';
import { BoxGeometry, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from '../scene/kit';
import { fx } from '../scene/materials';

/** Distant blocks between 22 and 45 metres back, one mesh with drawn-in windows. */
function buildSkyline() {
  const random = seeded(41);
  const boxes: BoxGeometry[] = [];
  const add = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const box = new BoxGeometry(w, h, d);
    box.translate(x, y, z);
    boxes.push(box);
  };
  const block = (x: number, z: number, w: number, h: number) => {
    add(w, h, 5, x, h / 2, z);
    add(w * 0.34, 1.3, 2, x + (random() - 0.5) * w * 0.4, h + 0.65, z);
    if (h > 11) add(w * 0.62, 1.8, 3.4, x, h + 0.9, z);
  };
  for (let x = -46; x < 46; ) {
    const w = 4.5 + random() * 4;
    block(x + w / 2, -24, w, 5 + random() * 2.8);
    x += w + 0.3;
  }
  for (let x = -54; x < 54; ) {
    const w = 5 + random() * 4;
    block(x + w / 2, -33, w, 6.5 + random() * 4.5);
    x += w + 1.5;
  }
  // Towers stay clear of the crane so its silhouette reads against open sky.
  for (const [x, w, h] of [[-34, 6, 15], [-21, 6, 13.5], [-9.5, 6.5, 14.5], [10.5, 6, 13], [17, 5, 11], [29, 7, 16], [41, 6, 13]]) block(x, -42, w, h);
  const merged = mergeGeometries(boxes, false);
  for (const box of boxes) box.dispose();
  if (!merged) throw new Error('Could not merge the skyline');
  return merged;
}

export function Backdrop() {
  const { geometry, material } = useMemo(
    () => ({
      geometry: buildSkyline(),
      material: new ShaderMaterial({
        fog: true,
        uniforms: { ...UniformsUtils.clone(UniformsLib.fog), uLamp: fx.lamp, uNight: fx.night },
        vertexShader: /* glsl */ `
          varying vec3 vAt;
          varying vec3 vFace;
          #include <fog_pars_vertex>
          void main() {
            vAt = position;
            vFace = normal;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uLamp, uNight;
          varying vec3 vAt;
          varying vec3 vFace;
          #include <fog_pars_fragment>
          float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
          void main() {
            float block = hash(floor(vec2(vAt.x / 6.0, vAt.z / 8.0)));
            vec3 wall = mix(vec3(0.26, 0.14, 0.105), vec3(0.34, 0.27, 0.22), block);
            wall *= vFace.x < -0.5 ? 1.35 : (vFace.x > 0.5 ? 0.6 : 1.0);
            wall *= mix(1.0, 0.07, uNight);
            vec2 grid = vec2((vAt.x + vAt.z) / 0.62, vAt.y / 0.86);
            vec2 cell = floor(grid);
            vec2 f = fract(grid);
            float pane = step(0.32, f.x) * step(f.x, 0.68) * step(0.3, f.y) * step(f.y, 0.74) * step(abs(vFace.y), 0.5);
            float on = step(0.8, hash(cell + floor(vAt.z / 8.0)));
            vec3 glass = wall * 0.62 + vec3(1.0, 0.62, 0.28) * on * uLamp * mix(0.35, 0.8, uNight);
            gl_FragColor = vec4(mix(wall, glass, pane), 1.0);
            #include <fog_fragment>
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
  return <mesh geometry={geometry} material={material} renderOrder={10} />;
}
