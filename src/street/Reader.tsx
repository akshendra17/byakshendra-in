import { useEffect, useMemo } from 'react';
import { AnimationMixer, Box3, BoxGeometry, BufferAttribute, Color, Matrix4, Vector3, type BufferGeometry, type MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MODELS } from '../scene/assets';
import { aimBone, freezePose, mergeCharacter, useStreetGltf, type Look } from '../scene/gltf';
import { GROUND as G, SPOT } from '../scene/layout';
import { createBakedMaterial } from '../scene/materials';

const HEIGHT = 1.74;
const clothLook = (material: MeshStandardMaterial): Look => ({ color: material.color.clone(), roughness: 0.85, metalness: 0 });

function box(w: number, h: number, d: number, color: string, matrix: Matrix4) {
  const geometry = new BoxGeometry(w, h, d);
  geometry.deleteAttribute('uv');
  geometry.applyMatrix4(matrix);
  const count = geometry.getAttribute('position').count;
  const rgb = new Float32Array(count * 3);
  const surface = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    new Color(color).toArray(rgb, i * 3);
    surface.set([0.8, 0, 0], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(rgb, 3));
  geometry.setAttribute('surface', new BufferAttribute(surface, 3));
  return geometry;
}

/** Seated on the bench, facing the street, reading an open book. Baked once. */
export function Reader() {
  const { scene, animations } = useStreetGltf(MODELS.reader);
  const { geometry, material } = useMemo(() => {
    const root = cloneRig(scene);
    const surface = createBakedMaterial();
    const mesh = mergeCharacter(root, surface, clothLook);
    const idle = animations.find((item) => item.name === 'Idle_Neutral');
    if (idle) {
      const mixer = new AnimationMixer(root);
      mixer.clipAction(idle).play();
      mixer.update(0);
    }
    root.updateMatrixWorld(true);
    const standing = new Box3().setFromObject(mesh, true);
    root.scale.setScalar(HEIGHT / (standing.max.y - standing.min.y));
    for (const [side, sign] of [['L', 1], ['R', -1]] as const) {
      aimBone(root, `UpperLeg${side}`, `LowerLeg${side}`, new Vector3(sign * 0.12, -0.06, 1));
      aimBone(root, `LowerLeg${side}`, `LowerLeg${side}_end`, new Vector3(0, -1, 0.1));
      aimBone(root, `UpperArm${side}`, `LowerArm${side}`, new Vector3(sign * 0.24, -1, 0.34));
      aimBone(root, `LowerArm${side}`, `Wrist${side}`, new Vector3(-sign * 0.3, 0.16, 1));
    }
    aimBone(root, 'Neck', 'Head', new Vector3(0, 1, 0.42));
    const point = (name: string) => root.getObjectByName(name)?.getWorldPosition(new Vector3()) ?? new Vector3();
    const hips = point('Hips');
    const hands = point('WristL').add(point('WristR')).multiplyScalar(0.5);
    const parts: BufferGeometry[] = [freezePose(mesh)];
    const book = new Matrix4().makeTranslation(hands.x, hands.y + 0.07, hands.z + 0.1).multiply(new Matrix4().makeRotationX(0.75));
    for (const side of [-1, 1]) {
      const leaf = book.clone().multiply(new Matrix4().makeRotationZ(side * 0.22)).multiply(new Matrix4().makeTranslation(side * 0.085, 0, 0));
      parts.push(box(0.17, 0.016, 0.23, '#efe6d2', leaf));
      parts.push(box(0.18, 0.012, 0.245, '#6e2a22', leaf.clone().multiply(new Matrix4().makeTranslation(0, -0.014, 0))));
    }
    const merged = mergeGeometries(parts, false);
    for (const part of parts) part.dispose();
    mesh.geometry.dispose();
    if (!merged) throw new Error('Could not merge the reader');
    // Rest the hips on the seat, 46cm above the pavement.
    merged.translate(-hips.x, 0.55 - hips.y, -hips.z);
    return { geometry: merged, material: surface };
  }, [scene, animations]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} position={[SPOT.bench[0] - 0.3, G, SPOT.bench[1] - 0.05]} castShadow />;
}
