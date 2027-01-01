import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { sampleTimes, type Clip } from './animation';
import { loadModel, type UnitEntry } from './assets';
import { loadOwnFigure } from './own/loadFigure';

/** One material of a unit with every animation frame: RGBA per vertex, frame after frame. */
export interface FramePart {
  positions: Float32Array<ArrayBuffer>;
  normals: Int8Array<ArrayBuffer>;
  uv: THREE.BufferAttribute;
  colour?: THREE.BufferAttribute;
  /** Tools and loads of which each unit shows only its own, see PIECES. */
  piece?: THREE.BufferAttribute;
  /** Index buffers, finest first. */
  lods: THREE.BufferAttribute[];
  material: THREE.Material;
}

export interface UnitFrames { parts: FramePart[]; clips: Record<string, Clip>; base: THREE.Matrix4 }

const BAKE_STEP_MS = 66;

export async function loadFrames(entry: UnitEntry): Promise<UnitFrames> {
  if (entry.file.startsWith('own:')) return loadOwnFigure(entry.file.slice(4));
  const gltf = await loadModel(entry.file);
  gltf.scene.updateMatrixWorld(true);
  return entry.animations ? bakeSkeleton(gltf, entry) : readFrames(gltf, entry);
}

function meshes(gltf: GLTF): THREE.Mesh[] {
  const found: THREE.Mesh[] = [];
  gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) found.push(o as THREE.Mesh); });
  return found;
}

/** Models from tools/cem2gltf.py carry their frames as extra accessors. */
async function readFrames(gltf: GLTF, entry: UnitEntry): Promise<UnitFrames> {
  const sources = meshes(gltf);
  const parts = await Promise.all(sources.map(async (source): Promise<FramePart> => {
    const extras = source.geometry.userData as { framePositions: number; frameNormals: number; lodIndices: number[] };
    const [xyz, normals, ...lods] = await Promise.all(
      [extras.framePositions, extras.frameNormals, ...extras.lodIndices]
        .map((i) => gltf.parser.getDependency('accessor', i) as Promise<THREE.BufferAttribute>),
    );
    const positions = new Float32Array(xyz!.count * 4);
    for (let i = 0; i < xyz!.count; i++) positions.set([xyz!.getX(i), xyz!.getY(i), xyz!.getZ(i), 1], i * 4);
    return {
      positions, lods, normals: new Int8Array(normals!.array),
      uv: source.geometry.getAttribute('uv') as THREE.BufferAttribute, material: source.material as THREE.Material,
    };
  }));
  // these models look along -z, a heading of 0 means +z
  const base = new THREE.Matrix4().makeRotationY(Math.PI).multiply(sources[0]!.matrixWorld);
  return { parts, clips: entry.clips!, base };
}

/** Play every needed animation once and store the posed vertices as frames. */
function bakeSkeleton(gltf: GLTF, entry: UnitEntry): UnitFrames {
  const shown = meshes(gltf).filter((m) => entry.parts!.includes(m.name));
  const isTeam = (m: THREE.Mesh) => entry.teamParts?.includes(m.name) ?? false;
  const clips: Record<string, Clip> = {};
  const poses: { clip: THREE.AnimationClip; time: number }[] = [];
  for (const [action, name] of Object.entries(entry.animations!)) {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (!clip) throw new Error(`${entry.file}: Animation ${name} fehlt`);
    const times = sampleTimes(clip.duration, BAKE_STEP_MS, action === 'idle' || action === 'walk');
    clips[action] = { start: poses.length, end: poses.length + times.length - 1, frameMs: BAKE_STEP_MS };
    poses.push(...times.map((time) => ({ clip, time })));
  }

  const groups = [shown.filter((m) => !isTeam(m)), shown.filter(isTeam)].filter((g) => g.length > 0);
  const parts = groups.map((group) => emptyPart(group, poses.length, isTeam(group[0]!)));
  const mixer = new THREE.AnimationMixer(gltf.scene);
  poses.forEach(({ clip, time }, frame) => {
    mixer.stopAllAction();
    mixer.clipAction(clip).setLoop(THREE.LoopOnce, 1).play().clampWhenFinished = true;
    mixer.setTime(time);
    gltf.scene.updateMatrixWorld(true);
    groups.forEach((group, i) => writePose(group, parts[i]!, frame));
  });
  mixer.stopAllAction();
  return { parts, clips, base: new THREE.Matrix4() };
}

function emptyPart(group: THREE.Mesh[], frameCount: number, team: boolean): FramePart {
  const uv: number[] = [];
  const index: number[] = [];
  let first = 0;
  for (const mesh of group) {
    const { geometry } = mesh;
    const source = geometry.getAttribute('uv');
    for (let i = 0; i < source.count; i++) uv.push(source.getX(i), source.getY(i));
    for (let i = 0; i < geometry.index!.count; i++) index.push(first + geometry.index!.getX(i));
    first += source.count;
  }
  const material = (group[0]!.material as THREE.Material).clone();
  if (team) material.userData.playerColour = 'solid';
  return {
    positions: new Float32Array(first * frameCount * 4), normals: new Int8Array(first * frameCount * 4),
    uv: new THREE.Float32BufferAttribute(uv, 2), lods: [new THREE.Uint32BufferAttribute(index, 1)], material,
  };
}

const NORMAL_STEP = 0.01;

function writePose(group: THREE.Mesh[], part: FramePart, frame: number): void {
  const point = new THREE.Vector3();
  const tip = new THREE.Vector3();
  let offset = frame * part.uv.count * 4;
  for (const mesh of group) {
    const position = mesh.geometry.getAttribute('position');
    const normal = mesh.geometry.getAttribute('normal');
    const skinned = mesh as THREE.SkinnedMesh;
    for (let i = 0; i < position.count; i++, offset += 4) {
      point.fromBufferAttribute(position, i);
      // move the tip of the normal along with the vertex, their difference is the new normal
      tip.fromBufferAttribute(normal, i).multiplyScalar(NORMAL_STEP).add(point);
      if (skinned.isSkinnedMesh) {
        skinned.applyBoneTransform(i, point);
        skinned.applyBoneTransform(i, tip);
      }
      point.applyMatrix4(mesh.matrixWorld);
      tip.applyMatrix4(mesh.matrixWorld).sub(point).normalize().multiplyScalar(127);
      part.positions.set([point.x, point.y, point.z, 1], offset);
      part.normals.set([tip.x, tip.y, tip.z, 0], offset);
    }
  }
}
