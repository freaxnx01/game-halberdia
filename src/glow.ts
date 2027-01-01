import * as THREE from 'three';
import { layDown } from './ground';

export interface Lamp { /** Electric: bluish white. */ cold?: true; x: number; z: number; /** Reach in map units. */ r: number; strength: number; seed: number; /** Flickers, and is redder. */ fire: boolean; /** Light from a window: how long it is and which way it falls. */ falls?: { long: number; turn: number; warm: number } }
const MOST = 1500;
const WARM = new THREE.Color(0xffb400);
const ARC = new THREE.Color(0xc4d6ff);
const CANDLES = new THREE.Color(0xffc766);
const HEARTH = new THREE.Color(0xff8a2a);
const UP = new THREE.Vector3(0, 1, 0);
const FIRE = new THREE.Color(0xff9636);

/** Pools of light on the ground. Cheaper than real lights, of which there would be far too many. */
export class Glow {
  private readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly dummy = new THREE.Object3D();
  private readonly colour = new THREE.Color();
  private readonly turned = new THREE.Quaternion();

  constructor(scene: THREE.Scene, private strength: number) {
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, // many lights together do not get glaring
      polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -200,
      vertexShader: `
        varying vec2 vAt; varying vec3 vColour; varying vec2 vPlace;
        void main() {
          vAt = uv * 2.0 - 1.0;
          vPlace = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xz;
          vColour = instanceColor;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        varying vec2 vAt; varying vec3 vColour; varying vec2 vPlace;
        void main() {
          // no perfect circles: grass and stones catch it differently
          vec2 p = vPlace * 3.1;
          float rough = sin(p.x + sin(p.y * 1.7) * 1.3) * sin(p.y * 1.3 + sin(p.x * 2.1)) * 0.5 + sin(p.x * 3.7 + p.y * 2.9) * sin(p.y * 4.3 - p.x * 1.9) * 0.25;
          float near = max(0.0, 1.0 - length(vAt) * (1.0 + rough * 0.22)) * (1.0 + rough * 0.12);
          gl_FragColor = vec4(vColour * near * near, 1.0);
        }`,
    });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), material, MOST);
    this.mesh.setColorAt(0, this.colour);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3; // after ground and houses, which hide what is behind them
    scene.add(this.mesh);
  }

  /** The darker it is, the brighter the lamps look. */
  set(strength: number): void {
    this.strength = strength;
    this.mesh.visible = strength > 0.02;
  }

  update(lamps: Iterable<Lamp>, seconds: number): void {
    let count = 0;
    for (const { x, z, r, strength, seed, fire, falls, cold } of lamps) {
      if (count >= MOST) break;
      const flicker = fire ? 0.85 + 0.1 * Math.sin(seconds * 9 + seed) + 0.07 * Math.sin(seconds * 23 + seed * 3) : falls ? 0.93 + 0.05 * Math.sin(seconds * 1.7 + seed) + 0.03 * Math.sin(seconds * 6.1 + seed * 2.3) : 1;
      layDown(this.dummy, x, z);
      this.dummy.position.y += 0.06;
      if (falls) this.dummy.quaternion.multiply(this.turned.setFromAxisAngle(UP, falls.turn));
      this.dummy.scale.set(r, 1, falls?.long ?? r);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(count, this.dummy.matrix);
      this.mesh.setColorAt(count++, (falls ? this.colour.lerpColors(HEARTH, CANDLES, falls.warm) : this.colour.copy(cold ? ARC : fire ? FIRE : WARM)).multiplyScalar(strength * flicker * this.strength));
    }
    this.mesh.count = count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}
