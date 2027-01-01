import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const MOST = 200;

/** An iron ball with horns, and the ring by which it hangs on its rope. */
function shape(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [new THREE.IcosahedronGeometry(0.17, 2), new THREE.CylinderGeometry(0.172, 0.172, 0.025, 20).toNonIndexed()];
  const up = new THREE.Vector3(0, 1, 0);
  for (const [tilt, count] of [[0, 1], [0.95, 5], [1.85, 4]] as const) for (let i = 0; i < count; i++) {
    const way = up.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).applyAxisAngle(up, (i / count) * 2 * Math.PI + tilt);
    parts.push(new THREE.CylinderGeometry(0.016, 0.024, 0.075, 7).toNonIndexed().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, way)).translate(...way.multiplyScalar(0.195).toArray()));
  }
  return mergeGeometries(parts)!.scale(0.76, 0.76, 0.76);
}

/** The mines one knows of. They bob in the water, half below; real ones hang deeper, but then nobody would see them. */
export class SeaMines {
  private readonly mesh: THREE.InstancedMesh;
  private readonly dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    this.mesh = new THREE.InstancedMesh(shape(), new THREE.MeshStandardMaterial({ color: 0x3b4146, metalness: 0.35, roughness: 0.6 }), MOST);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  update(mines: { id: number; x: number; z: number }[], level: number, seconds: number): void {
    this.mesh.count = Math.min(MOST, mines.length);
    mines.slice(0, MOST).forEach(({ id, x, z }, i) => {
      this.dummy.position.set(x, level + 0.02 + 0.025 * Math.sin(seconds * 1.7 + id), z);
      this.dummy.rotation.set(0.09 * Math.sin(seconds * 1.3 + id * 2), id, 0.09 * Math.cos(seconds * 1.1 + id));
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
