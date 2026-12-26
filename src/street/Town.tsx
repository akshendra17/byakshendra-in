import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PlaneGeometry, type Group } from 'three';
import { worldClock } from '../city/worldClock';
import { Kit, type Layer, type Solid } from '../scene/kit';
import { BANK, LOT, ROAD } from '../scene/layout';
import type { StreetMaterials } from '../scene/materials';
import { bank, library, loft, neighbours } from './build/buildings';
import { furniture, ground } from './build/ground';

const CASTS = new Set<Solid | Layer>(['brick', 'ashlar', 'plain', 'paint', 'iron']);
const ORDER: Partial<Record<Solid | Layer, number>> = { contact: 1, marking: 2, pool: 3, glass: 4, sign: 5 };

function buildTown() {
  const kit = new Kit();
  ground(kit);
  library(kit);
  bank(kit);
  loft(kit);
  neighbours(kit);
  furniture(kit);
  const road = new PlaneGeometry(90, ROAD.near - ROAD.far);
  road.rotateX(-Math.PI / 2);
  road.translate(0, 0, (ROAD.near + ROAD.far) / 2);
  const at = road.getAttribute('position');
  const uv = road.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, at.getX(i) / 4.2, at.getZ(i) / 4.2);
  const fence = new PlaneGeometry(LOT.x1 - LOT.x0, 1.45);
  fence.translate((LOT.x0 + LOT.x1) / 2, 0.92, -1.8);
  return { parts: kit.build(), road, fence };
}

/** Everything that never moves: one draw call per material. */
export function Town({ street }: { street: StreetMaterials }) {
  const town = useMemo(buildTown, []);
  const { materials } = street;

  useEffect(
    () => () => {
      for (const geometry of [...Object.values(town.parts), town.road, town.fence]) geometry.dispose();
    },
    [town],
  );

  return (
    <>
      {(Object.keys(town.parts) as (Solid | Layer)[]).map((name) => (
        <mesh
          key={name}
          geometry={town.parts[name]}
          material={materials[name]}
          castShadow={CASTS.has(name)}
          receiveShadow={CASTS.has(name)}
          renderOrder={ORDER[name] ?? 0}
        />
      ))}
      <mesh geometry={town.road} material={materials.asphalt} receiveShadow />
      <mesh geometry={town.fence} material={materials.fence} renderOrder={4} />
      <ClockHands />
    </>
  );
}

function ClockHands() {
  const hour = useRef<Group>(null);
  const minute = useRef<Group>(null);
  useFrame(() => {
    const now = worldClock.now();
    if (hour.current) hour.current.rotation.z = -((now % 12) / 12) * Math.PI * 2;
    if (minute.current) minute.current.rotation.z = -(now % 1) * Math.PI * 2;
  });
  return (
    <group position={[(BANK.x0 + BANK.x1) / 2, 7.14, -1.17]}>
      {([[hour, 0.036, 0.22], [minute, 0.024, 0.33]] as const).map(([ref, w, h]) => (
        <group key={h} ref={ref}>
          <mesh position={[0, h / 2 - 0.03, 0]}>
            <boxGeometry args={[w, h, 0.012]} />
            <meshBasicMaterial color="#17130f" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
