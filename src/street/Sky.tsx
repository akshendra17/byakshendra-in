import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BackSide,
  Color,
  Fog,
  Mesh,
  PMREMGenerator,
  Scene as ThreeScene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type DirectionalLight,
  type HemisphereLight,
  type PointLight,
} from 'three';
import { worldClock } from '../city/worldClock';
import { createMoon } from '../scene/atlas';
import { createCelestial, sampleCelestial } from '../scene/celestial';
import { createAtmosphere, headlights, lampLevel, sampleAtmosphere } from '../scene/atmosphere';
import { GARAGE, LIBRARY, SPOT } from '../scene/layout';
import { fx, type StreetMaterials } from '../scene/materials';

const DOME_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = p.xyww;
  }
`;

const DOME_FRAGMENT = /* glsl */ `
  uniform vec3 uZenith, uMid, uHorizon, uCloud, uCloudShade, uGlow, uGlowDir, uSunDir, uSun, uMoonDir;
  uniform float uGlowPower, uClouds, uNight, uTime, uTurn, uDisc;
  uniform sampler2D uNoise, uMoon;
  varying vec3 vDir;

  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }

  // The sky turns about a pole just above the frame. No star grid seam ever enters view.
  vec3 turned(vec3 d) {
    const vec3 pole = vec3(0.0, 0.5, -0.866);
    float c = cos(uTurn), s = sin(uTurn);
    return d * c + cross(pole, d) * s + pole * dot(pole, d) * (1.0 - c);
  }

  float cover(vec2 p) {
    vec2 drift = vec2(uTime * 0.0042, 0.0);
    float body = texture2D(uNoise, p * vec2(0.34, 0.62) + drift).r;
    float edge = texture2D(uNoise, p * vec2(1.3, 2.3) + drift * 2.2).r;
    return body * 0.72 + edge * 0.28;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float azimuth = atan(dir.x, -dir.z);
    // The frame sees the first 27 degrees, so the whole gradient lives there.
    float h = clamp(dir.y / 0.45, 0.0, 1.0);
    vec3 sky = mix(uHorizon, uMid, smoothstep(0.3, 0.86, h));
    sky = mix(sky, uZenith, smoothstep(0.66, 1.08, h));

    float toGlow = max(0.0, dot(dir, uGlowDir));
    sky += uGlow * uGlowPower * (pow(toGlow, 9.0) * 0.4 + pow(toGlow, 90.0) * 0.5);

    if (uNight > 0.01) {
      vec3 grid = turned(dir) * 105.0;
      vec3 cell = floor(grid);
      float seed = hash(cell);
      vec3 spot = fract(grid) - 0.5 - (vec3(hash(cell + 3.1), hash(cell + 7.7), hash(cell + 5.3)) - 0.5) * 0.6;
      float twinkle = 0.65 + 0.35 * sin(uTime * (1.0 + seed * 3.0) + seed * 60.0);
      float star = step(0.9, seed) * smoothstep(0.17, 0.0, length(spot)) * twinkle;
      sky += vec3(0.75, 0.84, 1.0) * star * uNight * smoothstep(0.1, 0.4, h) * (0.35 + hash(cell + 1.3));
    }

    float nearSun = acos(clamp(dot(dir, uSunDir), -1.0, 1.0));
    sky += uSun * uDisc * (smoothstep(0.0155, 0.0135, nearSun) * 2.6 + exp(-nearSun * 30.0) * 1.7 + exp(-nearSun * 8.0) * 0.3);

    vec2 at = vec2(azimuth * 1.5, dir.y * 3.4);
    float density = cover(at);
    float threshold = mix(0.6, 0.37, uClouds);
    float mask = smoothstep(threshold, threshold + 0.17, density) * smoothstep(0.03, 0.2, h);
    // Light arrives from low on the glow side, so undersides catch the colour.
    float below = cover(at + vec2(sign(uGlowDir.x) * 0.05, -0.09));
    float lit = clamp((density - below) * 5.5 + 0.5, 0.0, 1.0);
    sky = mix(sky, mix(uCloudShade, uCloud, lit), mask * 0.86);

    if (uNight > 0.01) {
      vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir));
      vec3 up = cross(uMoonDir, right);
      vec2 m = vec2(dot(dir, -right), dot(dir, up)) / 0.026;
      float r = length(m);
      if (dot(dir, uMoonDir) > 0.0) {
        sky += vec3(0.32, 0.42, 0.66) * exp(-r * 0.75) * 0.32 * uNight;
        if (r < 1.0) {
          float z = sqrt(1.0 - r * r);
          vec2 ball = vec2(atan(m.x, z) / 6.2832 + 0.5, asin(m.y) / 3.1416 + 0.5);
          vec3 face = texture2D(uMoon, ball).rgb * mix(0.5, 1.15, clamp(z * 0.8 + m.x * 0.35, 0.0, 1.0));
          sky = mix(sky, face * 1.1, smoothstep(1.0, 0.95, r) * smoothstep(0.1, 0.8, uNight));
        }
      }
    }
    gl_FragColor = vec4(sky, 1.0);
  }
`;

const MOONLIGHT = new Color('#7ea2db');

/** Two street lamps, the library door, the workshop. */
const LAMP_POWER = [15, 15, 6, 24];

/** One neutral dusk map, prefiltered once. Only its intensity changes later. */
function bakeEnvironment(gl: ConstructorParameters<typeof PMREMGenerator>[0]) {
  const generator = new PMREMGenerator(gl);
  const scene = new ThreeScene();
  const material = new ShaderMaterial({
    side: BackSide,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 sky = mix(vec3(0.95, 0.78, 0.62), vec3(0.36, 0.45, 0.62), smoothstep(0.0, 0.55, d.y));
        vec3 ground = mix(vec3(0.24, 0.2, 0.17), vec3(0.1, 0.085, 0.075), smoothstep(0.0, -0.6, d.y));
        vec3 color = mix(ground, sky, smoothstep(-0.03, 0.05, d.y));
        color += vec3(3.2, 2.2, 1.2) * pow(max(0.0, dot(d, normalize(vec3(-0.85, 0.3, 0.45)))), 28.0);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const geometry = new SphereGeometry(10, 32, 24);
  scene.add(new Mesh(geometry, material));
  const target = generator.fromScene(scene, 0, 0.1, 100);
  generator.dispose();
  geometry.dispose();
  material.dispose();
  return target;
}

/** Sky, fog and every light. All of it is mutated per frame, with no React state. */
export function Sky({ street }: { street: StreetMaterials }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const lamps = useRef<(PointLight | null)[]>([]);

  const { look, orbit, dome, fog, moon } = useMemo(() => {
    const state = sampleAtmosphere(worldClock.now(), createAtmosphere());
    const moonMap = createMoon();
    const bodies = sampleCelestial(worldClock.now(), createCelestial());
    return {
      look: state,
      orbit: bodies,
      moon: moonMap,
      fog: new Fog(new Color(), 28, 95),
      dome: new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: DOME_VERTEX,
        fragmentShader: DOME_FRAGMENT,
        uniforms: {
          uZenith: { value: state.zenith }, uMid: { value: state.mid }, uHorizon: { value: state.horizon },
          uCloud: { value: state.cloud }, uCloudShade: { value: state.cloudShade },
          uGlow: { value: state.glowColor }, uGlowDir: { value: new Vector3(0, 0, -1) },
          uSunDir: { value: bodies.sunDir }, uSun: { value: state.lightColor }, uTurn: { value: 0 }, uDisc: { value: 1 },
          uGlowPower: { value: 0 }, uClouds: { value: 0 }, uNight: fx.night, uTime: fx.time,
          uNoise: { value: street.textures.noise }, uMoon: { value: moonMap },
          uMoonDir: { value: bodies.moonDir },
        },
      }),
    };
  }, [street]);

  useEffect(() => {
    const target = bakeEnvironment(gl);
    scene.environment = target.texture;
    scene.fog = fog;
    return () => {
      scene.environment = null;
      scene.fog = null;
      target.dispose();
      dome.dispose();
      moon.dispose();
    };
  }, [gl, scene, fog, dome, moon]);

  useFrame((_, delta) => {
    const hours = worldClock.now();
    sampleAtmosphere(hours, look);
    sampleCelestial(hours, orbit);
    const lamp = lampLevel(hours);
    if (!worldClock.reduceMotion()) fx.time.value += Math.min(delta, 0.1);
    fx.hour.value = hours;
    fx.lamp.value = lamp;
    fx.night.value = look.night;
    fx.head.value = headlights(hours);

    dome.uniforms.uGlowPower.value = look.glowPower;
    dome.uniforms.uClouds.value = look.clouds;
    dome.uniforms.uTurn.value = orbit.angle;
    dome.uniforms.uDisc.value = orbit.disc;
    (dome.uniforms.uGlowDir.value as Vector3).set(orbit.sunDir.x, orbit.sunDir.y * 0.45, orbit.sunDir.z).normalize();
    fog.color.copy(look.fog);
    fog.near = look.near;
    fog.far = look.far;
    scene.environmentIntensity = look.env;

    if (sun.current) {
      sun.current.position.copy(orbit.light);
      sun.current.color.copy(orbit.byDay ? look.lightColor : MOONLIGHT);
      sun.current.intensity = (orbit.byDay ? look.lightPower : 0.78) * orbit.fade;
      fx.sunDir.value.copy(orbit.light).normalize();
      fx.sunLight.value.copy(sun.current.color).multiplyScalar(sun.current.intensity);
    }
    if (sky.current) {
      sky.current.color.copy(look.hemiSky);
      sky.current.groundColor.copy(look.hemiGround);
      sky.current.intensity = look.hemi;
    }
    LAMP_POWER.forEach((power, i) => {
      const light = lamps.current[i];
      // The last one is the workshop's desk lamp, which someone leaves on.
      if (light) light.intensity = power * (i === 3 ? 0.4 + 0.6 * lamp : lamp);
    });

    const { materials } = street;
    materials.pool.color.setScalar(lamp * (0.65 + 0.35 * look.night));
    materials.bulb.color.setScalar(0.35 + lamp * 2.3);
    materials.sign.color.setScalar(0.72 + lamp * 0.35);
    materials.contact.opacity = 0.62 - look.night * 0.2;
  });

  const library = (LIBRARY.x0 + LIBRARY.x1) / 2;
  const places: [number, number, number, number][] = [
    [SPOT.lamps[0][0], 3.7, SPOT.lamps[0][1] + 0.3, 11],
    [SPOT.lamps[1][0], 3.7, SPOT.lamps[1][1] + 0.3, 11],
    [library, 2.9, -1.5, 5],
    [GARAGE.x + 0.4, 1.85, -3.4, 6],
  ];

  return (
    <>
      <mesh material={dome} frustumCulled={false} renderOrder={20}>
        <sphereGeometry args={[1, 32, 20]} />
      </mesh>
      <hemisphereLight ref={sky} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-21}
        shadow-camera-right={21}
        shadow-camera-top={14}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={55}
      />
      {/* Always mounted: changing the light count would recompile every material. */}
      {places.map(([x, y, z, distance], i) => (
        <pointLight
          key={`${x}`}
          ref={(light) => {
            lamps.current[i] = light;
          }}
          position={[x, y, z]}
          color="#ffb060"
          distance={distance}
          decay={2}
        />
      ))}
    </>
  );
}
