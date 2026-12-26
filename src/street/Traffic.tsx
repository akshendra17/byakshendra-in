import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  Box3,
  Color,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
  type InstancedMesh,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three';
import { worldClock } from '../city/worldClock';
import { MODELS } from '../scene/assets';
import { bakeMeshes, meshesOf, useStreetGltf, type Look } from '../scene/gltf';
import { ROAD } from '../scene/layout';
import { createBakedMaterial, fx } from '../scene/materials';

const WHEEL = /^wheel_(FL|FR|RL|RR)$/;
const FLEET = [
  { src: MODELS.sedan, paint: '#cfd4da', length: 4.45 },
  { src: MODELS.hatchback, paint: '#2d3b4e', length: 4.1 },
  { src: MODELS.suv, paint: '#283b36', length: 4.45 },
  { src: MODELS.coupe, paint: '#a85d46', length: 4.25 },
];
/** Cars enter and leave this far from the centre, past the widest view and pan. */
const EDGE = 25;
const HEADWAY = 10;

const wheelOf = (mesh: Object3D) => {
  for (let node: Object3D | null = mesh; node; node = node.parent) if (WHEEL.test(node.name)) return node;
  return null;
};

function carLook(paint: string) {
  return (material: MeshStandardMaterial): Look => {
    const { name } = material;
    if (/^paint/.test(name)) return { color: new Color(paint), roughness: 0.32, metalness: 0.25 };
    if (/^glass|^lens$/.test(name)) return { color: new Color('#0d1216'), roughness: 0.08, metalness: 0.2 };
    const glow = /light_front|projector/.test(name) ? 3.2 : /light_rear|lamp_red|lens_red/.test(name) ? 2.6 : 0;
    // Mirror-bright metals flicker without a live reflection, so hold them back.
    return { color: material.color.clone(), roughness: Math.max(0.2, material.roughness), metalness: Math.min(0.75, material.metalness), glow };
  };
}

/** Bakes one model to a body and a wheel, in metres, nose toward +z. */
function bakeCar(scene: Object3D, paint: string, length: number) {
  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(scene);
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  const scale = length / size.z;
  const shrink = new Matrix4().makeScale(1 / scale, 1 / scale, 1 / scale);
  const frame = new Matrix4().makeTranslation(centre.x, box.min.y, centre.z).multiply(shrink);
  const toCar = frame.clone().invert();
  const look = carLook(paint);
  const hubs: Object3D[] = [];
  scene.traverse((node) => {
    if (WHEEL.test(node.name)) hubs.push(node);
  });
  const boxes = hubs.map((hub) => new Box3().setFromObject(hub));
  const centres = boxes.map((item) => item.getCenter(new Vector3()));
  const rear = hubs.findIndex((hub) => hub.name === 'wheel_RL');
  const wheelFrame = new Matrix4().makeTranslation(centres[rear]).multiply(shrink);
  const side = Math.sign(centres[rear].x - centre.x);
  return {
    body: bakeMeshes(meshesOf(scene, (mesh) => !wheelOf(mesh)), frame, look),
    wheel: bakeMeshes(meshesOf(hubs[rear]), wheelFrame, look),
    radius: ((boxes[rear].max.y - boxes[rear].min.y) / 2) * scale,
    length,
    wheels: centres.map((at) => ({ mirrored: Math.sign(at.x - centre.x) !== side, at: at.clone().applyMatrix4(toCar) })),
  };
}

interface Trip {
  model: number;
  live: boolean;
  x: number;
  speed: number;
  cruise: number;
  rolled: number;
}

const trip = (model: number, x = 0, cruise = 0): Trip => ({ model, live: cruise > 0, x, speed: cruise, cruise, rolled: 0 });

/** One pooled car of each model per lane. The street opens with one coming each way. */
const createLanes = () => [
  { z: ROAD.nearLane, dir: 1, slow: 6.5, fast: 8.5, wait: 9, last: 0, cars: [trip(0, -5.8, 6.6), trip(1), trip(2), trip(3)] },
  { z: ROAD.farLane, dir: -1, slow: 6, fast: 8, wait: 7, last: 3, cars: [trip(0), trip(1), trip(2), trip(3, 14, 6.2)] },
];

const car = new Matrix4();
const part = new Matrix4();
const turn = new Matrix4();

export function Traffic({ falloff }: { falloff: Texture }) {
  const scenes = [
    useStreetGltf(FLEET[0].src).scene,
    useStreetGltf(FLEET[1].src).scene,
    useStreetGltf(FLEET[2].src).scene,
    useStreetGltf(FLEET[3].src).scene,
  ];
  const [sedan, hatchback, suv, coupe] = scenes;
  const bodies = useRef<(InstancedMesh | null)[]>([]);
  const wheels = useRef<(InstancedMesh | null)[]>([]);
  const shades = useRef<InstancedMesh>(null);
  const beams = useRef<InstancedMesh>(null);
  const lanes = useRef(createLanes());

  const { fleet, material, quad, shade, beam } = useMemo(() => {
    const flat = new PlaneGeometry(1, 1);
    flat.rotateX(-Math.PI / 2);
    return {
      fleet: [sedan, hatchback, suv, coupe].map((scene, i) => bakeCar(scene, FLEET[i].paint, FLEET[i].length)),
      material: createBakedMaterial(),
      quad: flat,
      shade: new MeshBasicMaterial({ map: falloff, color: '#07080a', transparent: true, opacity: 0.85, depthWrite: false }),
      beam: new MeshBasicMaterial({ map: falloff, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }),
    };
  }, [sedan, hatchback, suv, coupe, falloff]);

  useEffect(
    () => () => {
      for (const { body, wheel } of fleet) {
        body.dispose();
        wheel.dispose();
      }
      for (const item of [material, quad, shade, beam]) item.dispose();
    },
    [fleet, material, quad, shade, beam],
  );

  // Even quads light the road ahead, odd ones glow red behind.
  useEffect(() => {
    if (!beams.current) return;
    const warm = new Color('#ffdca6');
    const red = new Color('#7a1410');
    for (let i = 0; i < beams.current.count; i += 1) beams.current.setColorAt(i, i % 2 ? red : warm);
    if (beams.current.instanceColor) beams.current.instanceColor.needsUpdate = true;
  }, [beam]);

  useFrame((_, delta) => {
    if (!shades.current || !beams.current) return;
    const dt = worldClock.reduceMotion() ? 0 : Math.min(delta, 0.05);
    let shown = 0;
    for (const mesh of bodies.current) if (mesh) mesh.count = 0;

    for (const lane of lanes.current) {
      lane.wait -= dt;
      if (lane.wait <= 0) {
        // Any idle model except the one this lane sent last.
        const start = Math.floor(Math.random() * lane.cars.length);
        for (let i = 0; i < lane.cars.length; i += 1) {
          const pick = lane.cars[(start + i) % lane.cars.length];
          if (pick.live || pick.model === lane.last) continue;
          pick.live = true;
          pick.x = -lane.dir * EDGE;
          pick.cruise = lane.slow + Math.random() * (lane.fast - lane.slow);
          pick.speed = pick.cruise;
          lane.last = pick.model;
          break;
        }
        lane.wait = 8 + Math.random() * 8;
      }

      for (const item of lane.cars) {
        if (!item.live) continue;
        let goal = item.cruise;
        for (const other of lane.cars) {
          const gap = (other.x - item.x) * lane.dir;
          if (other !== item && other.live && gap > 0 && gap < HEADWAY) goal = Math.min(goal, other.speed * 0.95);
        }
        item.speed += (goal - item.speed) * Math.min(1, dt * 2.5);
        item.x += lane.dir * item.speed * dt;
        item.rolled += item.speed * dt;
        if (item.x * lane.dir > EDGE) {
          item.live = false;
          continue;
        }

        const model = fleet[item.model];
        const body = bodies.current[item.model];
        const rims = wheels.current[item.model];
        if (!body || !rims) continue;
        car.makeRotationY((lane.dir * Math.PI) / 2).setPosition(item.x, 0, lane.z);
        const slot = body.count;
        body.setMatrixAt(slot, car);
        const angle = item.rolled / model.radius;
        model.wheels.forEach(({ at, mirrored }, i) => {
          part.makeTranslation(at).premultiply(car).multiply(turn.makeRotationX(angle));
          if (mirrored) part.multiply(turn.makeRotationY(Math.PI));
          rims.setMatrixAt(slot * 4 + i, part);
        });
        body.count = slot + 1;

        shades.current.setMatrixAt(shown, part.makeScale(model.length + 1, 1, 2.6).setPosition(item.x, 0.012, lane.z));
        const nose = model.length / 2;
        beams.current.setMatrixAt(shown * 2, part.makeScale(6, 1, 2.6).setPosition(item.x + lane.dir * (nose + 2.5), 0.02, lane.z));
        beams.current.setMatrixAt(shown * 2 + 1, part.makeScale(2.6, 1, 2.2).setPosition(item.x - lane.dir * (nose + 0.7), 0.02, lane.z));
        shown += 1;
      }
    }

    bodies.current.forEach((body, i) => {
      const rims = wheels.current[i];
      if (!body || !rims) return;
      rims.count = body.count * 4;
      body.visible = body.count > 0;
      rims.visible = body.visible;
      body.instanceMatrix.needsUpdate = true;
      rims.instanceMatrix.needsUpdate = true;
    });
    shades.current.count = shown;
    shades.current.instanceMatrix.needsUpdate = true;
    beams.current.count = shown * 2;
    beams.current.instanceMatrix.needsUpdate = true;
    beam.opacity = fx.head.value * (0.16 + 0.14 * fx.night.value);
    beams.current.visible = beam.opacity > 0.01;
  });

  return (
    <>
      {fleet.map((model, i) => (
        <group key={FLEET[i].src}>
          <instancedMesh
            ref={(mesh) => {
              bodies.current[i] = mesh;
            }}
            args={[model.body, material, 2]}
            frustumCulled={false}
            castShadow
            receiveShadow
          />
          <instancedMesh
            ref={(mesh) => {
              wheels.current[i] = mesh;
            }}
            args={[model.wheel, material, 8]}
            frustumCulled={false}
          />
        </group>
      ))}
      <instancedMesh ref={shades} args={[quad, shade, 8]} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={beams} args={[quad, beam, 16]} frustumCulled={false} renderOrder={3} />
    </>
  );
}
