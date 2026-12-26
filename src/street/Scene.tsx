import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { createStreetMaterials, disposeStreetMaterials, STREET_TEXTURES } from '../scene/materials';
import { Backdrop } from './Backdrop';
import { Bicycle } from './Bicycle';
import { ImportedProps } from './Copies';
import { Greenery } from './Greenery';
import { Landmarks } from './Landmarks';
import { Pacing } from './Pacing';
import { People } from './People';
import { Post } from './Post';
import { Reader } from './Reader';
import { Hologram, Struts } from './Site';
import { Sky } from './Sky';
import { StreetCamera } from './StreetCamera';
import { Town } from './Town';
import { Traffic } from './Traffic';

export function Scene({ onRatio }: { onRatio: (ratio: number) => void }) {
  const gl = useThree((state) => state.gl);
  const maps = useTexture(STREET_TEXTURES);
  const street = useMemo(() => createStreetMaterials(maps, Math.min(8, gl.capabilities.getMaxAnisotropy())), [maps, gl]);
  useEffect(() => () => disposeStreetMaterials(street), [street]);

  return (
    <>
      <Pacing onRatio={onRatio} />
      <StreetCamera />
      <Sky street={street} />
      <Backdrop />
      <Town street={street} />
      <Struts />
      <Hologram />
      <ImportedProps />
      <Greenery />
      <Traffic falloff={street.textures.falloff} />
      <Bicycle />
      <People falloff={street.textures.falloff} />
      <Reader />
      <Landmarks sign={street.materials.sign} />
      <Post />
    </>
  );
}
