import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  UniformsLib,
  UniformsUtils,
  Vector3,
  type Material,
  type Texture,
} from 'three';
import { ROAD } from './layout';
import { createChainLink, createFalloff, createInteriorAtlas, createNoise, createSignAtlas } from './atlas';

/** Values the atmosphere controller writes once per frame and shaders read. */
export const fx = {
  time: { value: 0 },
  hour: { value: 18.58 },
  lamp: { value: 0.45 },
  night: { value: 0 },
  head: { value: 0 },
  /** Toward the sun or moon, in world space, and its colour times its strength. */
  sunDir: { value: new Vector3(0, 1, 0) },
  sunLight: { value: new Color() },
};

export const STREET_TEXTURES = {
  brick: '/textures/street/brick.webp',
  brickNormal: '/textures/street/brick_nor.webp',
  ashlar: '/textures/street/ashlar.webp',
  ashlarNormal: '/textures/street/ashlar_nor.webp',
  plain: '/textures/street/plain.webp',
  plainNormal: '/textures/street/plain_nor.webp',
  asphalt: '/textures/street/asphalt.webp',
  asphaltNormal: '/textures/street/asphalt_nor.webp',
  asphaltRough: '/textures/street/asphalt_rough.webp',
};
export type StreetTextures = Record<keyof typeof STREET_TEXTURES, Texture>;

/** GLSL twin of `lampLevel`, shifted per window so a block lights up unevenly. */
const LAMP_GLSL = /* glsl */ `
  float lampAt(float h) {
    if (h < 12.0) return 1.0 - smoothstep(6.05, 6.25, h);
    return 0.45 * smoothstep(17.7, 18.3, h) + 0.55 * smoothstep(18.83, 19.67, h);
  }
`;

function createInteriorMaterial(map: Texture) {
  return new ShaderMaterial({
    fog: true,
    uniforms: { ...UniformsUtils.clone(UniformsLib.fog), map: { value: map }, uHour: fx.hour, uNight: fx.night },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      attribute float phase;
      uniform float uHour;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vLamp;
      #include <fog_pars_vertex>
      ${LAMP_GLSL}
      void main() {
        vUv = uv;
        vTint = color;
        vLamp = lampAt(mod(uHour + phase, 24.0));
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float uNight;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vLamp;
      #include <fog_pars_fragment>
      void main() {
        vec3 room = texture2D(map, vUv).rgb;
        vec3 lit = room * vTint * vec3(1.0, 0.72, 0.4) * vLamp * 2.1;
        vec3 unlit = room * mix(0.1, 0.012, uNight);
        gl_FragColor = vec4(lit + unlit, 1.0);
        #include <fog_fragment>
      }
    `,
  });
}

/**
 * One material for a whole imported model. Roughness, metalness and glow travel
 * as a vertex attribute, so a 129-mesh car becomes a single draw call.
 */
export function createBakedMaterial() {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.3 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHead = fx.head;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 surface;\nvarying vec3 vSurface;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurface = surface;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurface;\nuniform float uHead;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurface.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vSurface.z * uHead;');
  };
  return material;
}

export function createStreetMaterials(maps: StreetTextures, sharpness: number) {
  for (const [name, texture] of Object.entries(maps)) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.anisotropy = sharpness;
    if (!/Normal|Rough/.test(name)) texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
  }
  const signs = createSignAtlas();
  const rooms = createInteriorAtlas();
  const falloff = createFalloff();
  const noise = createNoise();
  const link = createChainLink();
  for (const texture of [signs, rooms, link]) texture.anisotropy = sharpness;
  const matte = { vertexColors: true, metalness: 0 };

  const materials = {
    brick: new MeshStandardMaterial({ ...matte, map: maps.brick, normalMap: maps.brickNormal, roughness: 0.88 }),
    ashlar: new MeshStandardMaterial({ ...matte, map: maps.ashlar, normalMap: maps.ashlarNormal, roughness: 0.85 }),
    plain: new MeshStandardMaterial({ ...matte, map: maps.plain, normalMap: maps.plainNormal, roughness: 0.83 }),
    paint: new MeshStandardMaterial({ ...matte, roughness: 0.62 }),
    iron: new MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.5 }),
    glass: new MeshStandardMaterial({
      color: '#9fb2c4', transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.3, envMapIntensity: 1.4, depthWrite: false,
    }),
    bulb: new MeshBasicMaterial({ vertexColors: true }),
    sign: new MeshBasicMaterial({ map: signs, vertexColors: true, transparent: true, depthWrite: false }),
    interior: createInteriorMaterial(rooms),
    contact: new MeshBasicMaterial({ color: '#120c08', alphaMap: null, map: falloff, transparent: true, opacity: 0.62, depthWrite: false }),
    pool: new MeshBasicMaterial({ map: falloff, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }),
    marking: new MeshStandardMaterial({
      vertexColors: true, roughness: 0.75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    }),
    asphalt: new MeshStandardMaterial({
      map: maps.asphalt, normalMap: maps.asphaltNormal, roughnessMap: maps.asphaltRough, color: new Color('#2c3038').multiplyScalar(1 / 0.477), roughness: 0.95, metalness: 0, envMapIntensity: 0.9,
    }),
    fence: new MeshStandardMaterial({ map: link, transparent: true, alphaTest: 0.12, side: DoubleSide, metalness: 0.4, roughness: 0.5 }),
  };

  // Soot and rain streaks, stretched vertically, so masonry never looks freshly modelled.
  for (const material of [materials.brick, materials.ashlar, materials.plain]) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uWear = { value: noise };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vStain;\nvarying float vFoot;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoot = abs(normal.y) > 0.5 ? 1.0 : smoothstep(-0.25, 1.1, position.y);\nvStain = abs(normal.y) > 0.5 ? position.xz * 0.13 : vec2(position.x + position.z, position.y * 0.22) * 0.21;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vStain;\nvarying float vFoot;\nuniform sampler2D uWear;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.66, 1.1, smoothstep(0.3, 0.62, texture2D(uWear, vStain).r)) * mix(0.55, 1.0, vFoot);');
    };
  }

  // Damp patches, tyre-polished wheel tracks and dry aggregate, all on one road mesh.
  materials.asphalt.onBeforeCompile = (shader) => {
    shader.uniforms.uWear = { value: noise };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRoad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec2 vRoad;
         uniform sampler2D uWear;
         float wheels(float lane) {
           float left = (vRoad.y - lane + 0.78) / 0.24;
           float right = (vRoad.y - lane - 0.78) / 0.24;
           return exp(-left * left) + exp(-right * right);
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float pool = texture2D(uWear, vRoad * vec2(0.045, 0.12)).r * 0.66 + texture2D(uWear, vRoad * vec2(0.21, 0.4)).r * 0.34;
         float damp = smoothstep(0.47, 0.57, pool);
         float track = (wheels(${ROAD.nearLane.toFixed(1)}) + wheels(${ROAD.farLane.toFixed(1)})) * smoothstep(0.32, 0.6, texture2D(uWear, vRoad * vec2(0.035, 0.6)).r);
         diffuseColor.rgb *= mix(1.0, 0.6, damp) * mix(1.0, 0.72, track);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(roughnessFactor, 0.7, 0.9) - track * 0.3, 0.18, damp);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, damp * 0.9));');
  };

  // Worn paint: noise in world space eats holes into the road markings.
  materials.marking.onBeforeCompile = (shader) => {
    shader.uniforms.uWear = { value: noise };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRoad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRoad;\nuniform sampler2D uWear;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float wear = texture2D(uWear, vRoad * 0.31).r * 0.55 + texture2D(uWear, vRoad * 1.7).r * 0.45;
         diffuseColor.a *= mix(0.4, 0.92, smoothstep(0.36, 0.5, wear));`,
      );
  };

  return { materials, textures: { signs, rooms, falloff, noise, link } };
}

export type StreetMaterials = ReturnType<typeof createStreetMaterials>;

export function disposeStreetMaterials({ materials, textures }: StreetMaterials) {
  for (const material of Object.values(materials) as Material[]) material.dispose();
  for (const texture of Object.values(textures)) texture.dispose();
}
