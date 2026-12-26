import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Matrix4, PlaneGeometry, type InstancedMesh, type Material } from 'three';
import { worldClock } from '../city/worldClock';
import { LANDMARKS, LANDMARK_IDS } from '../diorama/landmarks';
import { stroll } from '../diorama/stroll';
import { useDiorama } from '../diorama/useDiorama';
import { SIGN } from '../scene/atlas';
import { Kit } from '../scene/kit';
import { fx } from '../scene/materials';

const MARKED = LANDMARK_IDS.filter((id) => LANDMARKS[id].beacon);
const matrix = new Matrix4();

/** Click volumes that draw nothing, plus the ring-dot markers at the doors. */
export function Landmarks({ sign }: { sign: Material }) {
  const { hovered, setHovered, select } = useDiorama();
  const beacons = useRef<InstancedMesh>(null);
  const scales = useRef(MARKED.map(() => 1));

  const { marker, pill } = useMemo(() => {
    const plane = new PlaneGeometry(0.36, 0.36);
    const uv = plane.getAttribute('uv');
    const [u0, v0, u1, v1] = SIGN.beacon;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    plane.setAttribute('color', plane.getAttribute('normal').clone());
    plane.getAttribute('color').array.fill(1);
    const kit = new Kit();
    kit.card('sign', SIGN.progress, 1.85, 0.58, 4, 2.45, -2.3, { level: 1.2 });
    return { marker: plane, pill: kit.build().sign };
  }, []);

  useEffect(
    () => () => {
      marker.dispose();
      pill.dispose();
      document.body.style.cursor = '';
    },
    [marker, pill],
  );

  useFrame((_, delta) => {
    if (!beacons.current) return;
    const ease = 1 - Math.exp(-delta * 12);
    MARKED.forEach((id, i) => {
      const at = LANDMARKS[id].beacon;
      if (!at || !beacons.current) return;
      const breathe = worldClock.reduceMotion() ? 1 : 1 + Math.sin(fx.time.value * 2 + i * 1.4) * 0.05;
      scales.current[i] += ((hovered === id ? 1.45 : 1) - scales.current[i]) * ease;
      const s = scales.current[i] * breathe;
      beacons.current.setMatrixAt(i, matrix.makeScale(s, s, s).setPosition(...at));
    });
    beacons.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={beacons} args={[marker, sign, MARKED.length]} renderOrder={7} frustumCulled={false} raycast={() => null} />
      <mesh geometry={pill} material={sign} renderOrder={6} />
      {LANDMARK_IDS.map((id) => {
        const { at, size } = LANDMARKS[id].hit;
        return (
          <mesh
            key={id}
            visible={false}
            position={at}
            onPointerOver={(event) => {
              event.stopPropagation();
              setHovered(id);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHovered(null);
              document.body.style.cursor = '';
            }}
            onClick={(event) => {
              if (stroll.dragged) return;
              event.stopPropagation();
              select(id);
            }}
          >
            <boxGeometry args={size} />
          </mesh>
        );
      })}
    </>
  );
}
