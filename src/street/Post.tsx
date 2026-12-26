import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from 'postprocessing';
import { HalfFloatType, NoToneMapping, RGBFormat, UnsignedInt101111Type, type WebGLRenderTarget } from 'three';

/**
 * Packed HDR colour: four bytes a pixel where half floats take eight. The scene
 * needs no alpha, and nothing reads its depth afterwards. This halves the price
 * of multisampling, which buys resolution instead.
 */
function pack(target: WebGLRenderTarget) {
  target.texture.format = RGBFormat;
  target.texture.type = UnsignedInt101111Type;
  target.resolveDepthBuffer = false;
}

/**
 * Four samples per pixel, then bloom and ACES straight to the screen. Nothing
 * after the render filters the picture, so edges and lettering stay sharp.
 */
export function Post() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const composer = useRef<EffectComposer | null>(null);

  // Built inside the effect, because disposing a composer also empties its passes.
  useEffect(() => {
    const next = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: 4 });
    pack(next.inputBuffer);
    next.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({ intensity: 0.22, levels: 4, radius: 0.4, luminanceThreshold: 1.35, mipmapBlur: true });
    // Only the glow itself is built at half size. The picture is never resampled.
    const fullSize = bloom.setSize.bind(bloom);
    bloom.setSize = (width, height) => fullSize(Math.ceil(width / 2), Math.ceil(height / 2));
    next.addPass(new EffectPass(camera, bloom, new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })));
    composer.current = next;
    const before = gl.toneMapping;
    gl.toneMapping = NoToneMapping;
    return () => {
      gl.toneMapping = before;
      composer.current = null;
      next.dispose();
    };
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.current?.setSize(size.width, size.height);
  }, [gl, scene, camera, size, dpr]);

  useFrame((_, delta) => composer.current?.render(delta), 1);
  return null;
}
