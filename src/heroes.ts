import * as THREE from 'three';
import { groundHeight, layDown } from './ground';

export interface Circle { x: number; z: number; r: number; colour: number; opacity: number }

const CORNERS = 56;
const flat = new THREE.Object3D();

/** Circles on the ground around heroes, and golden rings under those whom the banner protects. */
export class HeroMarks {
  private readonly lines: THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>[] = [];
  private readonly shields = new THREE.InstancedMesh(
    new THREE.RingGeometry(0.17, 0.3, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffd45c, transparent: true, opacity: 0.75, depthWrite: false }),
    300,
  );

  constructor(private readonly scene: THREE.Scene) {
    this.shields.frustumCulled = false;
    this.shields.count = 0;
    scene.add(this.shields);
  }

  /** `seconds` lets the golden rings breathe. */
  update(circles: Circle[], shielded: { x: number; z: number }[], seconds: number): void {
    circles.forEach((circle, i) => this.draw(this.lines[i] ?? this.addLine(), circle));
    this.lines.forEach((line, i) => { line.visible = i < circles.length; });
    this.shields.count = Math.min(300, shielded.length);
    this.shields.visible = this.shields.count > 0;
    shielded.slice(0, 300).forEach(({ x, z }, i) => {
      layDown(flat, x, z);
      flat.position.y += 0.03;
      flat.scale.setScalar(1.1 + 0.15 * Math.sin(seconds * 6 + i));
      flat.updateMatrix();
      this.shields.setMatrixAt(i, flat.matrix);
    });
    this.shields.instanceMatrix.needsUpdate = true;
  }

  private addLine() {
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(CORNERS * 3), 3));
    const line = new THREE.LineLoop(geometry, new THREE.LineBasicMaterial({ transparent: true, depthWrite: false }));
    line.frustumCulled = false;
    line.renderOrder = 4;
    this.lines.push(line);
    this.scene.add(line);
    return line;
  }

  private draw(line: (typeof this.lines)[number], { x, z, r, colour, opacity }: Circle): void {
    const places = line.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < CORNERS; i++) {
      const turn = (i / CORNERS) * 2 * Math.PI;
      const [px, pz] = [x + Math.cos(turn) * r, z + Math.sin(turn) * r];
      places.setXYZ(i, px, groundHeight(px, pz) + 0.06, pz);
    }
    places.needsUpdate = true;
    line.material.color.set(colour);
    line.material.opacity = opacity;
  }
}
