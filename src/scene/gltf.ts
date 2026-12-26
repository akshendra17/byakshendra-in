import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Vector3,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { KTX2Loader } from 'three-stdlib';

let ktx2: KTX2Loader | null = null;

function textureLoader(gl: WebGLRenderer) {
  ktx2 ??= new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl);
  return ktx2;
}

export function useStreetGltf(path: string) {
  const gl = useThree((state) => state.gl);
  return useGLTF(path, true, true, (loader) => {
    loader.setKTX2Loader(textureLoader(gl));
  });
}

export interface Look {
  color: Color;
  roughness: number;
  metalness: number;
  /** Emission multiplier once headlights are on. */
  glow?: number;
}

export function meshesOf(root: Object3D, keep: (mesh: Mesh) => boolean = () => true) {
  const found: Mesh[] = [];
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (mesh.isMesh && keep(mesh)) found.push(mesh);
  });
  return found;
}

/**
 * Merges meshes into one geometry in the space of `frame`. Material values are
 * written to vertex attributes, so the result needs a single material.
 */
export function bakeMeshes(meshes: Mesh[], frame: Matrix4, look: (material: MeshStandardMaterial, mesh: Mesh) => Look, skinned = false) {
  const vertices = meshes.reduce((sum, mesh) => sum + mesh.geometry.getAttribute('position').count, 0);
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const color = new Float32Array(vertices * 3);
  const surface = new Float32Array(vertices * 3);
  const skinIndex = skinned ? new Uint16Array(vertices * 4) : null;
  const skinWeight = skinned ? new Float32Array(vertices * 4) : null;
  const index: number[] = [];
  const inverse = frame.clone().invert();
  const matrix = new Matrix4();
  const point = new Vector3();
  let base = 0;
  for (const mesh of meshes) {
    const { geometry } = mesh;
    const p = geometry.getAttribute('position');
    const n = geometry.getAttribute('normal');
    const style = look(mesh.material as MeshStandardMaterial, mesh);
    if (skinned) matrix.identity();
    else matrix.multiplyMatrices(inverse, mesh.matrixWorld);
    const flipped = matrix.determinant() < 0;
    for (let i = 0; i < p.count; i += 1) {
      const at = (base + i) * 3;
      point.fromBufferAttribute(p, i).applyMatrix4(matrix).toArray(position, at);
      point.fromBufferAttribute(n, i).transformDirection(matrix).toArray(normal, at);
      style.color.toArray(color, at);
      surface.set([style.roughness, style.metalness, style.glow ?? 0], at);
      if (skinIndex && skinWeight) {
        const si = geometry.getAttribute('skinIndex');
        const sw = geometry.getAttribute('skinWeight');
        for (let k = 0; k < 4; k += 1) {
          skinIndex[(base + i) * 4 + k] = si.getComponent(i, k);
          skinWeight[(base + i) * 4 + k] = sw.getComponent(i, k);
        }
      }
    }
    const count = geometry.index?.count ?? p.count;
    const vertex = (i: number) => base + (geometry.index ? geometry.index.getX(i) : i);
    for (let i = 0; i < count; i += 3) {
      if (flipped) index.push(vertex(i), vertex(i + 2), vertex(i + 1));
      else index.push(vertex(i), vertex(i + 1), vertex(i + 2));
    }
    base += p.count;
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(position, 3));
  out.setAttribute('normal', new BufferAttribute(normal, 3));
  out.setAttribute('color', new BufferAttribute(color, 3));
  out.setAttribute('surface', new BufferAttribute(surface, 3));
  if (skinIndex && skinWeight) {
    out.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4));
    out.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4));
  }
  out.setIndex(index);
  return out;
}

/** Replaces a character's separate skinned parts with one skinned mesh on the same rig. */
export function mergeCharacter(root: Object3D, material: Material, look: (material: MeshStandardMaterial, mesh: Mesh) => Look) {
  const parts = meshesOf(root) as SkinnedMesh[];
  const { skeleton } = parts[0];
  const mesh = new SkinnedMesh(bakeMeshes(parts, new Matrix4(), look, true), material);
  for (const part of parts) part.removeFromParent();
  root.add(mesh);
  mesh.bind(new Skeleton(skeleton.bones, skeleton.boneInverses), new Matrix4());
  mesh.frustumCulled = false;
  return mesh;
}

/** Turns `bone` so the segment from it to `child` points along `direction` in world space. */
export function aimBone(root: Object3D, bone: string, child: string, direction: Vector3) {
  const from = root.getObjectByName(bone);
  const to = root.getObjectByName(child);
  if (!from?.parent || !to) throw new Error(`Rig is missing ${bone} or ${child}`);
  root.updateMatrixWorld(true);
  const start = from.getWorldPosition(new Vector3());
  const current = to.getWorldPosition(new Vector3()).sub(start).normalize();
  const turn = new Quaternion().setFromUnitVectors(current, direction.clone().normalize());
  const world = turn.multiply(from.getWorldQuaternion(new Quaternion()));
  from.quaternion.copy(from.parent.getWorldQuaternion(new Quaternion()).invert().multiply(world));
  root.updateMatrixWorld(true);
}

/** Freezes a posed skinned mesh into plain geometry. */
export function freezePose(mesh: SkinnedMesh) {
  const source = mesh.geometry;
  const out = new BufferGeometry();
  const count = source.getAttribute('position').count;
  const position = new Float32Array(count * 3);
  const point = new Vector3();
  mesh.updateMatrixWorld(true);
  for (let i = 0; i < count; i += 1) {
    mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).toArray(position, i * 3);
  }
  out.setAttribute('position', new BufferAttribute(position, 3));
  out.setAttribute('color', source.getAttribute('color').clone());
  out.setAttribute('surface', source.getAttribute('surface').clone());
  out.setIndex(source.index?.clone() ?? null);
  out.computeVertexNormals();
  return out;
}
