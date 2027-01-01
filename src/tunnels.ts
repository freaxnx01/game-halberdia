import * as THREE from 'three';
import { groundHeight } from './ground';
import { SCALE } from './sim/rules';
import type { SimBuilding } from './sim/sim';

const MOST = 1600;
/** Between two handfuls of loose earth. */
const STEP = 0.07;

/** Along a tunnel the ground rises a little; only those who dig it know where it is. */
export class TunnelViews {
  private readonly heaps = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.085, 0).scale(1, 0.55, 1), new THREE.MeshStandardMaterial({ color: 0x6b4c2e, roughness: 1, flatShading: true }), MOST);
  private known = '';

  constructor(scene: THREE.Scene) {
    this.heaps.count = 0;
    this.heaps.frustumCulled = false;
    this.heaps.receiveShadow = this.heaps.castShadow = true;
    scene.add(this.heaps);
  }

  show(saps: SimBuilding[]): void {
    const now = saps.map((b) => (b.dig ? `${b.id}:${b.dig.x}:${b.dig.z}:${Math.floor(b.dig.gone / SCALE / STEP)}` : '')).join();
    if (now === this.known) return;
    this.known = now;
    const [place, turn, up] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0)];
    let n = 0;
    for (const { id, x, z, dig } of saps) {
      if (!dig?.long) continue;
      for (let i = 6; i * STEP * SCALE <= dig.gone && n < MOST; i++) {
        const part = (i * STEP * SCALE) / dig.long;
        // always the same crooked line
        const [odd, other] = [Math.sin(id * 7.1 + i * 12.9898), Math.sin(id * 3.3 + i * 78.233)];
        const [px, pz] = [(x + (dig.x - x) * part) / SCALE + odd * 0.13 + Math.sin(i * 0.11) * 0.08, (z + (dig.z - z) * part) / SCALE + other * 0.13 + Math.cos(i * 0.09) * 0.08];
        // large ones in the middle, crumbs at the edge
        const size = 1.25 - 0.85 * Math.max(Math.abs(odd), Math.abs(other)) + 0.15 * Math.sin(i * 5.3);
        this.heaps.setMatrixAt(n++, place.compose(new THREE.Vector3(px, groundHeight(px, pz), pz), turn.setFromAxisAngle(up, i * 2.1), new THREE.Vector3(size, size, size * 1.25)));
      }
    }
    this.heaps.count = n;
    this.heaps.instanceMatrix.needsUpdate = true;
  }
}
