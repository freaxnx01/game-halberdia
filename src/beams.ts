import * as THREE from 'three';

export interface Beam { x: number; y: number; z: number; /** Where it points. */ turn: number; long: number }
const MOST = 24;
/** Half the width of the light where it leaves the lamp and where it ends, in map units. */
const [NARROW, WIDE] = [0.1, 1.15];

/** The light of searchlights in the misty air of the night. */
export class Beams {
  private readonly mesh: THREE.InstancedMesh<THREE.CylinderGeometry, THREE.ShaderMaterial>;
  private readonly dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    const cone = new THREE.CylinderGeometry(WIDE, NARROW, 1, 28, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `
        varying float vFar; varying vec3 vNormal2; varying vec3 vEye;
        void main() {
          vFar = position.z;
          vec4 at = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vNormal2 = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(normal.xy, 0.0));
          vEye = vec3(0.0, 0.0, 1.0);
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: `
        varying float vFar; varying vec3 vNormal2; varying vec3 vEye;
        void main() {
          // soft at the rim, brightest at the lamp
          float body = pow(abs(dot(normalize(vNormal2), vEye)), 1.6);
          gl_FragColor = vec4(vec3(0.78, 0.87, 1.0) * body * 0.2 * pow(1.0 - vFar, 1.4), 1.0);
        }`,
    });
    this.mesh = new THREE.InstancedMesh(cone, material, MOST);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  update(beams: readonly Beam[]): void {
    this.mesh.count = Math.min(MOST, beams.length);
    beams.slice(0, MOST).forEach(({ x, y, z, turn, long }, i) => {
      this.dummy.position.set(x, y, z);
      this.dummy.rotation.set(0, turn, 0);
      this.dummy.scale.set(1, 1, long);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
