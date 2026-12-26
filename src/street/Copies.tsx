import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Box3, Matrix4, Vector3, type InstancedMesh, type MeshStandardMaterial } from 'three';
import { AC_PLACES, ATM_PLACES, BENCH_PLACES, CONE_PLACES, type Place } from './places';
import { MODELS } from '../scene/assets';
import { meshesOf, useStreetGltf } from '../scene/gltf';

/** Imported prop drawn at several places with one draw call per material. */
function Copies({ src, places, shadow = true }: { src: string; places: Place[]; shadow?: boolean }) {
  const { scene } = useStreetGltf(src);
  const refs = useRef<(InstancedMesh | null)[]>([]);

  const parts = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new Box3().setFromObject(scene);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    const matrices = places.map(({ at, height, width, turn = 0 }) => {
      const sy = height / size.y;
      const sx = width ? width / Math.max(size.x, size.z) : sy;
      return new Matrix4()
        .makeTranslation(...at)
        .multiply(new Matrix4().makeRotationY(turn))
        .multiply(new Matrix4().makeScale(sx, sy, sx))
        .multiply(new Matrix4().makeTranslation(-centre.x, -box.min.y, -centre.z));
    });
    return meshesOf(scene).map((mesh) => {
      const material = (mesh.material as MeshStandardMaterial).clone();
      return { mesh, material, matrices: matrices.map((m) => m.clone().multiply(mesh.matrixWorld)) };
    });
  }, [scene, places]);

  useLayoutEffect(() => {
    parts.forEach((part, p) => {
      const target = refs.current[p];
      if (!target) return;
      part.matrices.forEach((matrix, i) => target.setMatrixAt(i, matrix));
      target.instanceMatrix.needsUpdate = true;
      target.computeBoundingSphere();
    });
  }, [parts]);

  useEffect(
    () => () => {
      for (const part of parts) part.material.dispose();
    },
    [parts],
  );

  return parts.map(({ mesh, material }, p) => (
    <instancedMesh
      key={mesh.uuid}
      ref={(node) => {
        refs.current[p] = node;
      }}
      args={[mesh.geometry, material, places.length]}
      castShadow={shadow}
      receiveShadow
    />
  ));
}

export function ImportedProps() {
  return (
    <>
      <Copies src={MODELS.bench} places={BENCH_PLACES} />
      <Copies src={MODELS.atm} places={ATM_PLACES} shadow={false} />
      <Copies src={MODELS.ac} places={AC_PLACES} shadow={false} />
      <Copies src={MODELS.cone} places={CONE_PLACES} shadow={false} />
    </>
  );
}
