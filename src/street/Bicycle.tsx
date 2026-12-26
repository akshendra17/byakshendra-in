import { useEffect, useMemo } from 'react';
import { Box3, Color, Matrix4, Vector3 } from 'three';
import { MODELS } from '../scene/assets';
import { bakeMeshes, meshesOf, useStreetGltf } from '../scene/gltf';
import { GROUND as G, SPOT } from '../scene/layout';
import { createBakedMaterial } from '../scene/materials';

export function Bicycle() {
  const { scene } = useStreetGltf(MODELS.bicycle);
  const { geometry, material, scale } = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new Box3().setFromObject(scene);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    const frame = new Matrix4().makeTranslation(centre.x, box.min.y, centre.z);
    if (size.z > size.x) frame.multiply(new Matrix4().makeRotationY(Math.PI / 2));
    return {
      scale: 1.05 / size.y,
      material: createBakedMaterial(),
      geometry: bakeMeshes(meshesOf(scene), frame, (source) => ({
        color: source.map ? new Color('#22382f') : source.color.clone(),
        roughness: source.map ? 0.5 : Math.max(0.28, source.roughness),
        metalness: source.map ? 0.1 : Math.min(0.7, source.metalness),
      })),
    };
  }, [scene]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh
      geometry={geometry}
      material={material}
      scale={scale}
      position={[SPOT.bicycle[0], G, SPOT.bicycle[1]]}
      rotation={[0, 0.08, 0]}
      castShadow
    />
  );
}
