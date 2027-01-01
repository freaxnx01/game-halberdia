import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { limb, oval, trunk } from './animals';
import { WATER_LEVEL } from './ground';
import { AMOUNTS, SCALE } from './sim/rules';
import type { Sim } from './sim/sim';
import { LIGHT } from './season';

const PER_SHOAL = 9;
const LIMIT = 20 * PER_SHOAL;
/** Seconds between two leaps in one shoal. */
const LEAP = 5;
const LEAP_SECONDS = 0.8;

/** A fish of a hand's length, much too big like everything one has to see from far; it looks along +z. */
function fish(): THREE.BufferGeometry {
  const body = new THREE.SphereGeometry(1, 8, 6).scale(0.028, 0.034, 0.095);
  const tail = new THREE.ConeGeometry(0.04, 0.07, 4).scale(0.35, 1, 1).rotateX(Math.PI / 2).translate(0, 0, -0.115);
  const fin = new THREE.ConeGeometry(0.03, 0.04, 4).scale(0.3, 1, 1).translate(0, 0.04, 0);
  return mergeGeometries([body, tail, fin]);
}

/** Two soft waves running outward, never quite round, broken here and there, and gone before they are wide. */
function ripple(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uSky: { value: LIGHT.sky } },
    vertexShader: `
      attribute vec2 aRing; varying vec2 vAt, vRing;
      void main() {
        vAt = uv * 2.0 - 1.0; vRing = aRing;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uSky; varying vec2 vAt, vRing;
      void main() {
        float a = atan(vAt.y, vAt.x), s = vRing.y;
        float far = length(vAt) * (1.0 + 0.07 * sin(a * 2.0 + s) + 0.045 * sin(a * 3.0 - s * 2.3) + 0.025 * sin(a * 7.0 + s * 5.1));
        float wave = exp(-pow((far - 0.8) / 0.075, 2.0)) + 0.55 * exp(-pow((far - 0.5) / 0.06, 2.0));
        float gaps = smoothstep(-0.9, 0.9, sin(a + s * 1.7) + 0.6 * sin(a * 3.0 + s * 3.1));
        float life = smoothstep(0.0, 0.18, vRing.x) * pow(1.0 - vRing.x, 1.4);
        gl_FragColor = vec4(uSky, 0.34 * wave * gaps * life);
        #include <colorspace_fragment>
      }`,
  });
}

/** Fish that circle below the surface, and now and then one that leaps out. Fewer are left the more has been caught. */
export class ShoalViews {
  private readonly fish: THREE.InstancedMesh;
  private readonly rings: THREE.InstancedMesh;
  /** Of every ring: how old it is, from 0 to 1, and a number that makes it different from the others. */
  private readonly ages = new THREE.InstancedBufferAttribute(new Float32Array(LIMIT * 2), 2);
  private time = 0;

  constructor(scene: THREE.Scene) {
    this.fish = new THREE.InstancedMesh(fish(), new THREE.MeshLambertMaterial({ color: 0xb9cbd3, emissive: 0x2c3f47 }), LIMIT);
    this.rings = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), ripple(), LIMIT);
    this.rings.geometry.setAttribute('aRing', this.ages);
    for (const mesh of [this.fish, this.rings]) {
      mesh.frustumCulled = false;
      mesh.renderOrder = 2; // over the water, which hides nothing
      scene.add(mesh);
    }
  }

  update(sim: Sim, dt: number, knows: (x: number, z: number) => boolean): void {
    this.time += dt;
    const dummy = new THREE.Object3D();
    let count = 0;
    let rings = 0;
    for (const d of sim.deposits.values()) {
      if (d.source !== 'fish' || !knows(d.x, d.z)) continue;
      const [x, z] = [d.x / SCALE, d.z / SCALE];
      const left = Math.max(2, Math.ceil((PER_SHOAL * d.left) / AMOUNTS.fish));
      const ring = (rx: number, rz: number, age: number) => {
        dummy.position.set(rx, WATER_LEVEL + 0.012, rz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.08 + age * 0.3);
        dummy.updateMatrix();
        this.ages.setXY(rings, age, rx * 3.1 + rz * 5.7);
        this.rings.setMatrixAt(rings++, dummy.matrix);
      };
      for (let i = 0; i < Math.min(left, PER_SHOAL) && count < LIMIT; i++) {
        const turn = (i % 2 ? 1 : -1) * (this.time * (0.5 + 0.13 * (i % 4))) + i * 2.4 + d.id;
        const out = 0.16 + 0.05 * i;
        const leap = (this.time / LEAP + d.id * 0.37) % 1 * LEAP;
        const leaps = i === Math.floor(this.time / LEAP + d.id * 0.37) % left && leap < LEAP_SECONDS;
        const part = leap / LEAP_SECONDS;
        const [fx, fz] = [x + Math.cos(turn) * out, z + Math.sin(turn) * out];
        dummy.position.set(fx, WATER_LEVEL + (leaps ? Math.sin(part * Math.PI) * 0.3 : 0.004 + 0.01 * Math.sin(this.time * 2 + i)), fz);
        dummy.rotation.set(leaps ? (part - 0.5) * 2 : 0, -turn + (i % 2 ? 0 : Math.PI) + 0.25 * Math.sin(this.time * 7 + i), 0, 'YXZ');
        dummy.scale.set(1, leaps ? 1 : 0.4, 1);
        dummy.updateMatrix();
        this.fish.setMatrixAt(count++, dummy.matrix);
        // now here and now there one of them touches the surface
        if (i === 0) {
          const beat = this.time * 0.35 + d.id * 0.3;
          const place = Math.floor(beat) * 2.4 + d.id;
          ring(x + Math.cos(place) * 0.2, z + Math.sin(place) * 0.2, beat % 1);
        }
        if (leaps) ring(fx, fz, 0.1 + part * 0.6);
      }
    }
    for (const [mesh, n] of [[this.fish, count], [this.rings, rings]] as const) {
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.ages.needsUpdate = true;
  }
}

/** Three trout, for a picture: from so near one sees eyes and fins. */
export function fishFigure(): THREE.Object3D {
  const [BACK, BELLY, FIN, SPOT] = [0x6f7f6a, 0xe3ddc8, 0x9a7f58, 0x3a4038];
  const flat = (shape: THREE.BufferGeometry) => shape.scale(0.22, 1, 1);
  const trout = mergeGeometries([
    trunk(BACK, [[-0.13, 0, 0, 0], [-0.12, 0, 0.007, 0.014], [-0.06, 0, 0.018, 0.028], [0.02, 0, 0.025, 0.038], [0.08, 0, 0.022, 0.031], [0.115, -0.003, 0.013, 0.017], [0.128, -0.004, 0, 0]], { below: BELLY }),
    ...[1, -1].map((s) => flat(limb(FIN, [0, s * 0.004, -0.115], [0, s * 0.036, -0.172], 0.01, 0.014))),
    flat(limb(FIN, [0, 0.03, 0.02], [0, 0.058, -0.012], 0.018, 0.006)), flat(limb(FIN, [0, -0.026, -0.04], [0, -0.045, -0.062], 0.012, 0.005)),
    ...[1, -1].flatMap((s) => [
      limb(FIN, [s * 0.02, -0.014, 0.055], [s * 0.044, -0.03, 0.02], 0.008, 0.004), oval(0xf0d890, [s * 0.0165, 0.006, 0.094], [0.004, 0.0065, 0.0065]), oval(0x16140f, [s * 0.0185, 0.006, 0.095], [0.0035, 0.0042, 0.0042]),
      ...[[-0.06, 0.012], [-0.03, 0.02], [0, 0.012], [0.025, 0.024], [0.05, 0.012]].map(([z, y]) => oval(SPOT, [s * 0.0225 * (1 - Math.abs(z! - 0.02) * 3.4), y!, z!], [0.003, 0.0036, 0.0036])),
    ]),
  ]);
  const group = new THREE.Group();
  for (const [x, y, z, turn] of [[0, 0, 0, -0.5], [0.12, 0.085, -0.02, -0.35], [0.04, -0.09, -0.09, -0.65]] as const) {
    const one = new THREE.Mesh(trout, new THREE.MeshLambertMaterial({ vertexColors: true }));
    one.position.set(x, y, z);
    one.rotation.y = turn;
    group.add(one);
  }
  return group;
}
