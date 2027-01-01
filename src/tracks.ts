import * as THREE from 'three';
import { deckHeight, groundHeight, groundNormal } from './ground';

export type Gait = 'foot' | 'hoof' | 'wheel';
export interface Walker { id: number; x: number; z: number; heading: number; gait: Gait }
/** Lengths in map units: from step to step, half the width of the track, and size of one mark. */
const GAITS: Record<Gait, { step: number; wide: number; size: [number, number] }> = {
  foot: { step: 0.17, wide: 0.05, size: [0.055, 0.115] },
  hoof: { step: 0.2, wide: 0.075, size: [0.085, 0.1] },
  wheel: { step: 0.1, wide: 0.24, size: [0.06, 0.14] },
};
const MOST = 7000;
/** Colour, how strong they are, and seconds until snow or sand has covered them. In the storm it goes `gust` times as fast. */
const GROUNDS = { snow: { colour: 0x4d6180, strong: 0.5, lies: 75, gust: 2.5 }, sand: { colour: 0x6b4a26, strong: 0.42, lies: 45, gust: 6 } };
export type Soft = keyof typeof GROUNDS;
/** So much older gets a footprint in `dt` seconds, with a storm from 0 to 1. */
export const ageing = (ground: Soft, dt: number, storm: number): number => dt * (1 + (GROUNDS[ground].gust - 1) * storm);
interface Last { x: number; z: number; left: boolean; seen: number; /** Steps so far, and how far until the next. */ count: number; next: number }
export interface Mark { x: number; z: number; heading: number; size: [number, number] }

/** From -1 to 1, always the same for the same walker and step: nobody walks like a machine. */
const chance = (id: number, count: number, what: number): number => {
  const v = Math.sin(id * 12.9898 + count * 78.233 + what * 37.719) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};

/** Where somebody has put a foot since the last time. */
export class Steps {
  private readonly last = new Map<number, Last>();
  private round = 0;

  of(walkers: Iterable<Walker>): Mark[] {
    const marks: Mark[] = [];
    this.round++;
    for (const { id, x, z, heading, gait } of walkers) {
      const { step, wide, size } = GAITS[gait];
      const last = this.last.get(id);
      const far = last ? Math.hypot(x - last.x, z - last.z) : Infinity;
      if (last && far < last.next) { last.seen = this.round; continue; }
      const left = !last?.left;
      const count = last ? last.count + 1 : 0;
      const walks = gait !== 'wheel';
      // the first one is anywhere, so that a troop does not walk in step
      const next = !walks ? step : count ? step * (1 + 0.24 * chance(id, count, 1)) : step * (0.55 + 0.45 * chance(id, 0, 1));
      this.last.set(id, { x, z, left, seen: this.round, count, next });
      if (far > step * 6) continue; // just came into sight
      if (!walks) {
        for (const side of [-1, 1]) marks.push({ x: x + Math.cos(heading) * wide * side, z: z - Math.sin(heading) * wide * side, heading, size });
        continue;
      }
      const side = left ? -1 : 1;
      // everybody goes a little beside the way, and every foot a little beside the last one
      const out = wide * (side * (1 + 0.35 * chance(id, count, 2)) + 0.5 * chance(id, 0, 3));
      const on = step * 0.12 * chance(id, count, 4);
      const big = 1 + 0.1 * chance(id, 0, 5) + 0.08 * chance(id, count, 6);
      marks.push({
        x: x + Math.cos(heading) * out + Math.sin(heading) * on, z: z - Math.sin(heading) * out + Math.cos(heading) * on,
        // toes point outwards
        heading: heading + side * 0.14 + 0.2 * chance(id, count, 7), size: [size[0] * big, size[1] * big],
      });
    }
    for (const [id, last] of this.last) if (last.seen !== this.round) this.last.delete(id);
    return marks;
  }
}

/** Footprints, hoofprints and ruts in the snow or in the sand, which fade slowly. Only for the eye. */
export class Tracks {
  private readonly steps = new Steps();
  private readonly born = new THREE.InstancedBufferAttribute(new Float32Array(MOST).fill(-1e6), 1);
  private readonly mesh: THREE.InstancedMesh;
  private readonly time = { value: 0 };
  private next = 0;
  private readonly dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene, private readonly ground: Soft) {
    const { colour, strong, lies } = GROUNDS[ground];
    const shape = new THREE.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2);
    shape.setAttribute('aBorn', this.born);
    const material = new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uNow = this.time;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBorn;\nuniform float uNow;\nvarying float vLeft;\nvarying vec2 vOut;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLeft = 1.0 - (uNow - aBorn) / ${lies.toFixed(1)};\nvOut = position.xz * 2.0;\nif (vLeft <= 0.0) transformed *= 0.0;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLeft;\nvarying vec2 vOut;')
        .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.a = ${strong.toFixed(2)} * smoothstep(0.0, 0.5, vLeft) * smoothstep(1.0, 0.45, length(vOut));`);
    };
    this.mesh = new THREE.InstancedMesh(shape, material, MOST);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  /** `storm`: how hard it blows, from 0 to 1. */
  update(dt: number, walkers: Iterable<Walker>, storm = 0): void {
    this.time.value += ageing(this.ground, dt, storm);
    if (dt <= 0) return;
    const { dummy, mesh, born } = this;
    let changed = false;
    for (const { x, z, heading, size } of this.steps.of(walkers)) {
      const y = groundHeight(x, z);
      if (deckHeight(x, z) !== null || y < -0.02) continue;
      dummy.position.set(x, y + 0.015, z);
      dummy.quaternion.setFromUnitVectors(UP, groundNormal(x, z)).multiply(TURN.setFromAxisAngle(UP, heading));
      dummy.scale.set(size[0], 1, size[1]);
      dummy.updateMatrix();
      const i = this.next++ % MOST;
      mesh.setMatrixAt(i, dummy.matrix);
      born.setX(i, this.time.value);
      mesh.count = Math.min(MOST, this.next);
      changed = true;
    }
    if (changed) mesh.instanceMatrix.needsUpdate = born.needsUpdate = true;
  }
}
const UP = new THREE.Vector3(0, 1, 0);
const TURN = new THREE.Quaternion();
