import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AnimationMixer,
  Box3,
  Color,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
  type AnimationClip,
  type InstancedMesh,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { worldClock } from '../city/worldClock';
import { MODELS } from '../scene/assets';
import { mergeCharacter, useStreetGltf, type Look } from '../scene/gltf';
import { CAMERA, GROUND as G, WALK } from '../scene/layout';
import { createBakedMaterial } from '../scene/materials';

interface Role {
  who: 'man' | 'woman' | 'reader';
  lane: keyof typeof WALK;
  /** Starting x on the far side. Near walkers wait off screen instead. */
  x: number;
  speed: number;
  height: number;
  top: string;
  legs: string;
  shoes: string;
  hair?: string;
  /** Goes home between 23:00 and 05:30. */
  day?: boolean;
}

const CAST: Role[] = [
  { who: 'woman', lane: 'farRight', x: -9.4, speed: 1.2, height: 1.7, top: '#6b4a36', legs: '#23262e', shoes: '#1c1a19' },
  { who: 'man', lane: 'farRight', x: 3.4, speed: 1.34, height: 1.8, top: '#3f5166', legs: '#4a4238', shoes: '#2a211b', day: true },
  { who: 'reader', lane: 'farLeft', x: -1.5, speed: 1.12, height: 1.75, top: '#7c3a2e', legs: '#2b3444', shoes: '#d2ccc0', hair: '#2a1a12' },
  { who: 'woman', lane: 'farLeft', x: 11.5, speed: 1.28, height: 1.66, top: '#c2a884', legs: '#3a3f4a', shoes: '#4a2f22', hair: '#2c1b12', day: true },
  { who: 'man', lane: 'nearRight', x: 0, speed: 1.3, height: 1.77, top: '#4d5a45', legs: '#262b36', shoes: '#33291f' },
  { who: 'reader', lane: 'nearLeft', x: 0, speed: 1.35, height: 1.72, top: '#39424f', legs: '#5a5146', shoes: '#241d18', hair: '#4a3020' },
];

/** A relaxed stroll. The step rate is derived from ground speed, so it slows by the same factor. */
const STROLL = 0.7;
const FAR_EDGE = 22;
/** Out of frame on the near sidewalk wherever the camera has been panned to. */
const NEAR_EDGE = 13;
const ROOM = 1.3;

function dress(role: Role) {
  return (material: MeshStandardMaterial, mesh: Mesh): Look => {
    const part = `${mesh.name} ${mesh.parent?.name ?? ''}`;
    let color = material.color.clone();
    if (/Hair/.test(material.name)) {
      if (role.hair) color = new Color(role.hair);
    } else if (!/Skin|Eye|White/.test(material.name)) {
      if (/Body/.test(part)) color = new Color(role.top);
      else if (/Legs/.test(part)) color = new Color(role.legs);
      else if (/Feet/.test(part)) color = new Color(role.shoes);
    }
    return { color, roughness: 0.85, metalness: 0 };
  };
}

/**
 * Ground speed the clip was animated for, in metres per second: how fast the
 * planted foot travels backwards. Playing it at `speed / pace` locks feet to
 * the pavement at any walking speed.
 */
function measurePace(root: Object3D, mixer: AnimationMixer, clip: AnimationClip) {
  const feet = ['FootL', 'FootR'].map((name) => root.getObjectByName(name));
  if (!feet[0] || !feet[1]) throw new Error('Rig has no feet');
  const now = [new Vector3(), new Vector3()];
  const before = [new Vector3(), new Vector3()];
  const steps = 60;
  let travel = 0;
  for (let i = 0; i <= steps; i += 1) {
    mixer.setTime((clip.duration * i * 0.999) / steps);
    root.updateMatrixWorld(true);
    feet.forEach((foot, k) => foot?.getWorldPosition(now[k]));
    const planted = now[0].y < now[1].y ? 0 : 1;
    if (i) travel += before[planted].z - now[planted].z;
    now.forEach((at, k) => before[k].copy(at));
  }
  return Math.max(0.3, travel / clip.duration);
}

function createWalker(role: Role, source: { scene: Object3D; animations: AnimationClip[] }, material: Material) {
  // Each walker gets its own skeleton. Sharing one would make them move as one.
  const root = cloneRig(source.scene);
  const mesh = mergeCharacter(root, material, dress(role));
  mesh.castShadow = true;
  const clip = source.animations.find((item) => item.name === 'Walk');
  if (!clip) throw new Error(`No Walk clip for ${role.who}`);
  const mixer = new AnimationMixer(root);
  const action = mixer.clipAction(clip);
  action.play();
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(mesh, true);
  root.scale.setScalar(role.height / (box.max.y - box.min.y));
  const pace = measurePace(root, mixer, clip);
  mesh.computeBoundingSphere();
  if (mesh.boundingSphere) mesh.boundingSphere.radius *= 1.35;
  mesh.frustumCulled = true;

  const dir = /Right/.test(role.lane) ? 1 : -1;
  const near = /near/.test(role.lane);
  root.rotation.y = (dir * Math.PI) / 2;
  root.position.set(near ? -dir * NEAR_EDGE : role.x, G, WALK[role.lane]);
  root.visible = !near;
  return { role, root, mesh, mixer, action, clip, pace, dir, near, speed: role.speed * STROLL, walking: !near };
}

const matrix = new Matrix4();

export function People({ falloff }: { falloff: Texture }) {
  const man = useStreetGltf(MODELS.man);
  const woman = useStreetGltf(MODELS.woman);
  const reader = useStreetGltf(MODELS.reader);
  const blobs = useRef<InstancedMesh>(null);
  /** Seconds until someone passes on the near side, and whose turn it is. */
  const passing = useRef({ wait: 5, turn: 0 });

  const crowd = useMemo(() => {
    const material = createBakedMaterial();
    const sources = { man, woman, reader };
    const blob = new PlaneGeometry(0.95, 0.6);
    blob.rotateX(-Math.PI / 2);
    return {
      material,
      blob,
      shade: new MeshBasicMaterial({ map: falloff, color: '#0c0907', transparent: true, opacity: 0.6, depthWrite: false }),
      walkers: CAST.map((role) => createWalker(role, sources[role.who], material)),
    };
  }, [man, woman, reader, falloff]);

  // Start the walk in the same effect that stops it. StrictMode runs effects
  // twice, so a walk started anywhere else stays stopped and the walker slides.
  useEffect(() => {
    for (const { action, clip, speed, pace } of crowd.walkers) {
      action.reset().setEffectiveTimeScale(speed / pace).setEffectiveWeight(1).play();
      action.time = Math.random() * clip.duration;
    }
    return () => {
      for (const { action, mesh } of crowd.walkers) {
        action.stop();
        mesh.geometry.dispose();
        mesh.skeleton.dispose();
      }
      crowd.material.dispose();
      crowd.blob.dispose();
      crowd.shade.dispose();
    };
  }, [crowd]);

  useFrame(({ camera }, delta) => {
    const still = worldClock.reduceMotion();
    // Real elapsed time. The world clock runs sixty times faster than legs do.
    const dt = still ? 0 : Math.min(delta, 0.05);
    const hours = worldClock.now();
    const quiet = hours >= 23 || hours < 5.5;
    const { walkers } = crowd;

    const next = passing.current;
    next.wait -= dt;
    if (next.wait <= 0) {
      const near = walkers.filter((walker) => walker.near);
      const walker = near[next.turn % near.length];
      // Hold them back while the camera is standing on that sidewalk.
      if (!walker.walking && camera.position.z > CAMERA.base[2] - 1) {
        walker.walking = true;
        walker.root.position.x = -walker.dir * NEAR_EDGE;
        next.turn += 1;
        next.wait = (14 + Math.random() * 8) * (quiet ? 2.5 : 1);
      }
    }

    let shown = 0;
    for (const walker of walkers) {
      const { root, dir, near, role } = walker;
      if (!walker.walking && !near && !(quiet && role.day)) walker.walking = true;
      root.visible = walker.walking;
      if (!walker.walking) continue;

      // Fall in behind anyone slower instead of walking through them.
      let goal = role.speed * STROLL;
      for (const other of walkers) {
        if (other === walker || !other.walking || other.role.lane !== role.lane) continue;
        const gap = (other.root.position.x - root.position.x) * dir;
        if (gap > 0 && gap < ROOM) goal = Math.min(goal, other.speed * 0.96);
      }
      walker.speed += (goal - walker.speed) * Math.min(1, dt * 3);
      walker.action.timeScale = walker.speed / walker.pace;
      root.position.x += dir * walker.speed * dt;
      const edge = near ? NEAR_EDGE : FAR_EDGE;
      if (root.position.x * dir > edge) {
        root.position.x = -dir * edge;
        walker.walking = !near && !(quiet && role.day);
      }
      walker.mixer.update(dt);
      blobs.current?.setMatrixAt(shown, matrix.makeTranslation(root.position.x, G + 0.012, root.position.z));
      shown += 1;
    }
    if (blobs.current) {
      blobs.current.count = shown;
      blobs.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      {crowd.walkers.map(({ root }) => (
        <primitive key={root.uuid} object={root} />
      ))}
      <instancedMesh ref={blobs} args={[crowd.blob, crowd.shade, CAST.length]} frustumCulled={false} renderOrder={2} />
    </>
  );
}
