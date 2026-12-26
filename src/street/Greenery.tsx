import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { MeshBasicMaterial, MeshStandardMaterial, type InstancedMesh } from 'three';
import { createBark, createBladeMaterial, createLeafMaterial, createLeafSheet } from '../scene/foliage';
import { buildFlora } from './build/flora';

/** Street trees and planters. Every leaf on the street is one instanced draw. */
export function Greenery() {
  const gl = useThree((state) => state.gl);
  const leaves = useRef<InstancedMesh>(null);

  const { flora, sheet, bark, materials } = useMemo(() => {
    const sharpness = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const leafSheet = createLeafSheet(sharpness);
    const barkMap = createBark(sharpness);
    return {
      flora: buildFlora(),
      sheet: leafSheet,
      bark: barkMap,
      materials: {
        leaf: createLeafMaterial(leafSheet),
        blade: createBladeMaterial(),
        wood: new MeshStandardMaterial({ color: '#4a3b31', map: barkMap, bumpMap: barkMap, bumpScale: 1.6, roughness: 0.92, metalness: 0 }),
        unseen: new MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
      },
    };
  }, [gl]);

  useLayoutEffect(() => {
    const target = leaves.current;
    if (!target) return;
    flora.matrices.forEach((matrix, i) => {
      target.setMatrixAt(i, matrix);
      target.setColorAt(i, flora.colors[i]);
    });
    target.instanceMatrix.needsUpdate = true;
    if (target.instanceColor) target.instanceColor.needsUpdate = true;
    target.computeBoundingSphere();
  }, [flora]);

  useEffect(
    () => () => {
      for (const geometry of [flora.wood, flora.shadeOnly, flora.blades, flora.leaf]) geometry.dispose();
      for (const material of Object.values(materials)) material.dispose();
      sheet.dispose();
      bark.dispose();
    },
    [flora, materials, sheet, bark],
  );

  return (
    <>
      <mesh geometry={flora.wood} material={materials.wood} castShadow receiveShadow />
      <mesh geometry={flora.shadeOnly} material={materials.unseen} castShadow />
      <instancedMesh ref={leaves} args={[flora.leaf, materials.leaf, flora.matrices.length]} receiveShadow />
      <mesh geometry={flora.blades} material={materials.blade} receiveShadow />
    </>
  );
}
