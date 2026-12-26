import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { CAMERA } from '../scene/layout';
import { Scene } from '../street/Scene';

export function DioramaCanvas() {
  // Pacing picks a ratio in [1, 2]. Held here because Canvas re-applies its dpr prop on every render.
  const [ratio, setRatio] = useState(1);
  return (
    <Canvas
      shadows="percentage"
      dpr={ratio}
      camera={{ fov: CAMERA.fov, position: [...CAMERA.base], near: 0.5, far: 140 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      resize={{ debounce: 0, scroll: false }}
      style={{ width: '100%', height: '100%', touchAction: 'none' }}
    >
      <Suspense fallback={null}>
        <Scene onRatio={setRatio} />
      </Suspense>
    </Canvas>
  );
}
