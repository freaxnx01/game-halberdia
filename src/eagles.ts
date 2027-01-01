import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { limb, oval, trunk } from './animals';
import { groundHeight } from './ground';

const [BROWN, GOLD, BILL, PALE] = [0x4b3423, 0x9a7040, 0xe2b13c, 0x7d6248];
/** So far above the top of its mountain, in map units. */
const ABOVE = 0.6;
/** Seconds for one round, and out of these it beats its wings for so many. */
const ROUND = 17;
const BEATS = 2.2;

const body = () => mergeGeometries([
  trunk(BROWN, [[-0.17, 0, 0, 0], [-0.15, 0, 0.022, 0.02], [-0.05, 0, 0.05, 0.045], [0.06, 0.004, 0.052, 0.048], [0.13, 0.012, 0.03, 0.03], [0.15, 0.014, 0, 0]]),
  trunk(GOLD, [[0.1, 0.014, 0, 0], [0.11, 0.014, 0.03, 0.03], [0.16, 0.022, 0.026, 0.026], [0.195, 0.02, 0.015, 0.016], [0.2, 0.02, 0, 0]]),
  limb(BILL, [0, 0.02, 0.19], [0, 0.006, 0.226], 0.011, 0.002),
  // the tail opens like a fan
  ...[-0.3, -0.1, 0.1, 0.3].map((turn) => limb(turn % 0.2 ? BROWN : PALE, [0, 0, -0.12], [Math.sin(turn) * 0.2, 0, -0.12 - Math.cos(turn) * 0.2], 0.02, 0.03).scale(1, 0.25, 1)),
]);
/** To +x, from the shoulder; `side` -1 for the other one. */
const wing = (side: number) => mergeGeometries([
  oval(BROWN, [side * 0.15, 0, 0.02], [0.16, 0.012, 0.075]), oval(BROWN, [side * 0.33, 0.012, 0.02], [0.14, 0.01, 0.068]),
  oval(PALE, [side * 0.17, 0.006, -0.03], [0.13, 0.009, 0.045]),
  // spread like fingers at the end
  ...[0.075, 0.045, 0.012, -0.022, -0.055].map((z, i) => limb(BROWN, [side * 0.38, 0.016, z * 0.6 + 0.015], [side * (0.58 - Math.abs(i - 1.5) * 0.024), 0.05, z * 1.5], 0.016, 0.006).scale(1, 0.6, 1)),
]);

/** With its wings spread, for a picture. */
export function eagleFigure(): THREE.Object3D {
  return new THREE.Mesh(mergeGeometries([body(), wing(1).rotateZ(0.12).translate(0.03, 0.02, 0.03), wing(-1).rotateZ(-0.12).translate(-0.03, 0.02, 0.03)]).rotateX(-0.2).rotateZ(0.25), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

interface Eagle { x: number; z: number; r: number; high: number; start: number; group: THREE.Group; wings: THREE.Mesh[] }

/** One over each of two large mountains, circling. It is only there to be looked at. */
export class EagleViews {
  private readonly eagles: Eagle[];
  private time = 0;

  constructor(scene: THREE.Scene, rocks: { x: number; z: number; r: number }[]) {
    const peaks: typeof rocks = [];
    // large ones, but where one looks more often than into the corners
    const worth = (c: typeof rocks[number]) => c.r - Math.hypot(c.x, c.z) * 0.12;
    for (const c of [...rocks].sort((a, b) => worth(b) - worth(a))) if (peaks.length < 2 && peaks.every((p) => Math.hypot(p.x - c.x, p.z - c.z) > 14)) peaks.push(c);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.eagles = peaks.map(({ x, z, r }, i) => {
      const group = new THREE.Group();
      const wings = [1, -1].map((side) => new THREE.Mesh(wing(side), material));
      wings.forEach((w, k) => w.position.set(k ? -0.03 : 0.03, 0.02, 0.03));
      group.add(new THREE.Mesh(body(), material), ...wings);
      for (const part of group.children) part.castShadow = true;
      group.scale.setScalar(1.35);
      scene.add(group);
      return { x, z, r: Math.min(3.4, Math.max(1.8, r)), high: Math.max(0, groundHeight(x, z)) + ABOVE, start: i * 2.3, group, wings };
    });
  }

  get places(): { x: number; y: number; z: number }[] {
    return this.eagles.map(({ group: { position: { x, y, z } } }) => ({ x, y, z }));
  }

  update(dt: number, sees: (x: number, z: number) => boolean): void {
    this.time += dt;
    for (const { x, z, r, high, start, group, wings } of this.eagles) {
      const turn = ((this.time + start * 5) / ROUND) * 2 * Math.PI;
      const [px, pz] = [x + Math.cos(turn) * r, z + Math.sin(turn) * r];
      group.visible = sees(px, pz);
      if (!group.visible) continue;
      group.position.set(px, high + 0.18 * Math.sin(this.time * 0.4 + start), pz);
      // leaning into the curve
      group.rotation.set(0, -turn, 0.28, 'YXZ');
      const beats = (this.time + start * 3) % 9 < BEATS;
      const lift = beats ? 0.42 * Math.sin(this.time * 9) : 0.1 + 0.03 * Math.sin(this.time * 1.7);
      wings.forEach((w, k) => { w.rotation.z += ((k ? -lift : lift) - w.rotation.z) * Math.min(1, dt * 14); });
    }
  }
}
