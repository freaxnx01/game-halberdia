import * as THREE from 'three';
import type { Point } from './movement';

export interface Cart extends Point { y: number; heading: number }
/** From the middle of a wagon to its ends, and how high the chain hangs there. */
const [END, HOOK] = [0.33, 0.24];
const LINK = 0.055;
const MOST = 1600;

/** The chains between the wagons of a ring. */
export class Chains {
  private readonly mesh: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.TorusGeometry(0.032, 0.009, 4, 8).scale(1, 0.62, 1), new THREE.MeshLambertMaterial({ color: 0x8b929c }), MOST);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  update(pairs: [Cart, Cart][]): void {
    let count = 0;
    const ends = (c: Cart) => [END, -END].map((d) => new THREE.Vector3(c.x + Math.sin(c.heading) * d, c.y + HOOK, c.z + Math.cos(c.heading) * d));
    const [at, next] = [new THREE.Vector3(), new THREE.Vector3()];
    for (const [a, b] of pairs) {
      const [from, to] = ends(a).flatMap((p) => ends(b).map((q) => [p, q] as const)).sort((p, q) => p[0].distanceTo(p[1]) - q[0].distanceTo(q[1]))[0]!;
      const links = Math.max(3, Math.round(from.distanceTo(to) / LINK));
      const hang = (t: number, into: THREE.Vector3) => { into.lerpVectors(from, to, t).y -= 0.5 * t * (1 - t); };
      for (let n = 0; n < links && count < MOST; n++) {
        hang(n / links, at);
        hang((n + 1) / links, next);
        this.dummy.position.copy(at);
        this.dummy.lookAt(next);
        this.dummy.rotateY(Math.PI / 2);
        this.dummy.rotateX(n % 2 ? Math.PI / 2 : 0); // every second link lies flat
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(count++, this.dummy.matrix);
      }
    }
    this.mesh.count = count;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
