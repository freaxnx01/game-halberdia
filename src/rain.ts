import * as THREE from 'three';
import { Falling, PLACE } from './falling';
import { groundHeight } from './ground';

const DROPS = 2600;
const RINGS = 320;
/** Seconds that a drop is seen on the ground. */
const LIFE = 0.45;

/** Slanting drops around the place one looks at, and little rings where they hit the ground. */
export class Rainfall {
  private readonly falling = new Falling(new THREE.Vector3(2.2, -13, 0.6), new THREE.Vector3(0, -4, 0));
  private readonly drops: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly rings: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly hits = Array.from({ length: RINGS }, () => ({ x: 0, y: 0, z: 0, age: Math.random() * LIFE }));
  private readonly dummy = new THREE.Object3D();
  private readonly colour = new THREE.Color();

  constructor(scene: THREE.Scene) {
    const seeds = new Float32Array(DROPS * 6);
    const ends = new Float32Array(DROPS * 2);
    for (let i = 0; i < DROPS; i++) {
      for (let k = 0; k < 3; k++) seeds[i * 6 + k] = seeds[i * 6 + 3 + k] = Math.random();
      ends[i * 2 + 1] = 1;
    }
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(seeds, 3)).setAttribute('aEnd', new THREE.BufferAttribute(ends, 1));
    this.drops = new THREE.LineSegments(geometry, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { ...this.falling.uniforms, uHard: { value: 0 } },
      vertexShader: `
        attribute float aEnd; uniform float uHard; varying float vSeen;
        ${PLACE}
        void main() {
          vec3 speed = vec3(2.2, -13.0 - 4.0 * position.x, 0.6);
          vec3 at = placed(vec3(position.x), vec3(0.0));
          at -= normalize(speed) * aEnd * uSize.y * 0.05;
          // fewer drops while it begins and ends
          vSeen = step(position.z, uHard) * (0.22 + 0.26 * position.x) * (1.0 - 0.8 * aEnd);
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
        }`,
      fragmentShader: 'varying float vSeen; void main() { gl_FragColor = vec4(0.78, 0.85, 0.95, vSeen); }',
    }));
    this.rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.86, 1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), RINGS);
    for (const thing of [this.drops, this.rings]) {
      thing.frustumCulled = false;
      thing.renderOrder = 8;
      thing.visible = false;
      scene.add(thing);
    }
  }

  /** `hard` from 0 to 1. */
  update(hard: number, target: THREE.Vector3, viewHeight: number, dt: number): void {
    this.drops.visible = this.rings.visible = hard > 0;
    if (!hard) return;
    this.falling.update(target, viewHeight, dt);
    this.drops.material.uniforms.uHard!.value = hard;
    const count = Math.round(RINGS * hard);
    this.hits.forEach((hit, i) => {
      if ((hit.age += dt) > LIFE) {
        hit.age %= LIFE;
        hit.x = target.x + (Math.random() - 0.5) * viewHeight * 2.4;
        hit.z = target.z + (Math.random() - 0.5) * viewHeight * 2.4;
        hit.y = groundHeight(hit.x, hit.z) + 0.03;
      }
      this.dummy.position.set(hit.x, hit.y, hit.z);
      this.dummy.scale.setScalar(0.01 + (hit.age / LIFE) * (0.025 + ((i * 7) % 5) * 0.005));
      this.dummy.updateMatrix();
      this.rings.setMatrixAt(i, this.dummy.matrix);
      // fades while it grows, and most of them are hardly there
      this.rings.setColorAt(i, this.colour.setRGB(0.78, 0.85, 0.95).multiplyScalar((1 - hit.age / LIFE) * (0.04 + ((i * 11) % 7) * 0.018)));
    });
    this.rings.count = count;
    this.rings.instanceMatrix.needsUpdate = true;
    this.rings.instanceColor!.needsUpdate = true;
  }
}
