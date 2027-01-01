import * as THREE from 'three';
import { rocketAt } from './feast';

const MANY = 1200;
const POWDER = 0xe9e6df;
const dummy = new THREE.Object3D();
const colour = new THREE.Color();

const NOISE = /* glsl */ `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float cloudy(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }`;
/** Pictures that always face the viewer; the edges are soft and move. */
function painted(fragment: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec2 aLook; // seed and strength
      varying vec2 vUv, vLook; varying vec3 vTint;
      void main() {
        vUv = uv; vLook = aLook; vTint = instanceColor;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv, vLook; varying vec3 vTint; ${NOISE}
      void main() {
        float alpha; float cover;
        ${fragment}
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha * cover);
      }`,
  });
}
/** Tongues that tear off at the top: white hot at the bottom, then yellow, orange and dark red. */
const FLAME = `
  float up = vUv.y;
  float rise = uTime * 1.5;
  float sway = (cloudy(vec2(up * 1.7 - rise, vLook.x)) - 0.5) * up * 1.1;
  float x = (vUv.x - 0.5) * 2.0 + sway;
  float width = 0.62 * pow(1.0 - up, 0.55) * smoothstep(-0.01, 0.24, up);
  float body = 1.0 - abs(x) / max(width, 0.001);
  float torn = cloudy(vec2(x * 2.2 + vLook.x * 3.0, up * 2.6 - rise * 1.7));
  float heat = body * 1.1 + (torn - 0.5) * (0.7 + up * 1.7) - up * 0.42;
  alpha = smoothstep(0.02, 0.3, heat) * smoothstep(0.0, 0.16, up - 0.05 * sin(vUv.x * 19.0 + vLook.x)) * vLook.y;
  cover = 0.55;
  vec3 colour = mix(vec3(0.55, 0.05, 0.01), vec3(1.0, 0.27, 0.02), smoothstep(0.02, 0.32, heat));
  colour = mix(colour, vec3(1.0, 0.66, 0.12), smoothstep(0.3, 0.62, heat));
  colour = mix(colour, vec3(1.0, 0.93, 0.6), smoothstep(0.62, 1.0, heat));
  gl_FragColor = vec4(colour, 1.0);`;
/** Lit from above, thin at the edges. */
const SMOKE = `
  vec2 p = (vUv - 0.5) * 2.0;
  float lumps = cloudy(p * 1.7 + vLook.x * 9.0 + vec2(0.0, -uTime * 0.12));
  float round = 1.0 - length(p) + (lumps - 0.5) * 0.9;
  alpha = smoothstep(0.05, 0.75, round) * 0.62 * vLook.y;
  cover = 1.0;
  gl_FragColor = vec4(vTint * (0.68 + 0.4 * lumps + 0.18 * p.y), 1.0);`;
/** A mesh for them, `anchor`: height of the middle. */
function pictures(material: THREE.ShaderMaterial, anchor: number, order: number): THREE.InstancedMesh {
  const mesh = instances(new THREE.PlaneGeometry(1, 1).translate(0, anchor, 0), material, order);
  mesh.geometry.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2).setUsage(THREE.DynamicDrawUsage));
  return mesh;
}

function instances(geometry: THREE.BufferGeometry, material: THREE.Material, order = 0): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, MANY);
  mesh.setColorAt(0, colour.set(0xffffff)); // creates the colour buffer
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.count = 0;
  return mesh;
}

/** Flames that stand still, for a picture taken from where portraits are. */
export function stillFlames(places: [x: number, z: number][]): THREE.InstancedMesh {
  const mesh = pictures(painted(FLAME), 0.5, 3);
  const look = mesh.geometry.getAttribute('aLook') as THREE.InstancedBufferAttribute;
  for (const [i, [x, z]] of places.entries()) for (const [k, across, wide, high] of [[0, -0.1, 0.5, 0.5], [1, 0.08, 0.46, 0.72]] as const) {
    dummy.rotation.set(0, Math.PI / 4, 0);
    dummy.position.set(across, 0, 0).applyQuaternion(dummy.quaternion).add({ x, y: 0, z });
    dummy.scale.set(wide, high * (i % 2 ? 1 : 0.8), 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count, dummy.matrix);
    mesh.setColorAt(mesh.count, colour.set(0xffffff));
    look.setXY(mesh.count++, i * 1.7 + k * 5.3, 1);
  }
  return mesh;
}

const axis = new THREE.Vector3();
/** Charred straw with glowing cracks, one shade per small triangle. */
function embersOn(ball: THREE.BufferGeometry): THREE.BufferGeometry {
  const places = ball.getAttribute('position');
  const shades: number[] = [];
  for (let i = 0; i < places.count; i += 3) {
    const glow = Math.max(0, Math.sin(places.getX(i) * 23) * Math.sin(places.getY(i) * 19 + 1) + Math.sin(places.getZ(i) * 27 + i)) ** 1.5;
    colour.setRGB(0.035 + glow * 0.75, 0.02 + glow * 0.2, 0.012 + glow * 0.02);
    for (let k = 0; k < 3; k++) shades.push(colour.r, colour.g, colour.b);
  }
  return ball.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
}
interface Cloud { x: number; y: number; z: number; dx: number; dz: number; size: number; age: number; life: number; tint: number }

/** Everything short-lived in a fight: arrows, health bars, flames, smoke and dust. Filled anew for every picture. */
/** How many seconds a signal can be seen. */
export const FLARE = 9;

export class Effects {
  private readonly arrows = instances(new THREE.BoxGeometry(0.014, 0.014, 0.3), new THREE.MeshLambertMaterial({ color: 0x4a3420 }));
  private readonly flames = pictures(painted(FLAME), 0.5, 3);
  private readonly puffs = pictures(painted(SMOKE), 0, 2);
  private readonly bars = instances(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true }), 10);
  private readonly balls = instances(new THREE.IcosahedronGeometry(0.05, 1), new THREE.MeshLambertMaterial({ color: 0x9b9a94 }));
  private readonly flashes = instances(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), 3);
  private readonly straw = instances(embersOn(new THREE.IcosahedronGeometry(0.34, 3)), new THREE.MeshBasicMaterial({ vertexColors: true }));
  /** Powder smoke that stays for a moment. */
  private readonly clouds: Cloud[] = [];
  private readonly blasts: { x: number; y: number; z: number; size: number; age: number }[] = [];
  private readonly all = [this.balls, this.straw, this.flashes, this.arrows, this.flames, this.puffs, this.bars];

  constructor(scene: THREE.Scene, private readonly camera: THREE.Camera) {
    scene.add(...this.all);
  }

  begin(dt = 0): void {
    for (const mesh of this.all) mesh.count = 0;
    this.blow(dt);
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const cloud = this.clouds[i]!;
      cloud.age += dt;
      const part = cloud.age / cloud.life;
      if (part >= 1) {
        this.clouds.splice(i, 1);
        continue;
      }
      if (part < 0) continue;
      const out = 1 - (1 - part) ** 3;
      this.puff(cloud.x + cloud.dx * out, cloud.y + part * part * 0.5, cloud.z + cloud.dz * out, cloud.size * (0.5 + out), cloud.tint, (1 - part) ** 1.3);
      if (cloud.age < 0.09 && cloud.tint === POWDER) {
        dummy.position.set(cloud.x, cloud.y, cloud.z);
        dummy.scale.setScalar(cloud.size * 0.9);
        this.put(this.flashes, 0xffd75e);
      }
    }
  }

  end(): void {
    for (const mesh of this.all) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
      const look = mesh.geometry.getAttribute('aLook');
      if (look) look.needsUpdate = true;
    }
  }

  /** `part` of the way from a to b, on a flat arc. */
  arrow(a: THREE.Vector3, b: THREE.Vector3, part: number): void {
    const height = a.distanceTo(b) * 0.13;
    const point = (t: number, out: THREE.Vector3) => {
      out.lerpVectors(a, b, t);
      out.y += height * 4 * t * (1 - t);
      return out;
    };
    point(part, dummy.position);
    dummy.lookAt(point(part + 0.02, new THREE.Vector3()));
    dummy.scale.setScalar(1);
    this.put(this.arrows, 0xffffff);
  }

  /** Straight down from a to b. */
  falling(a: THREE.Vector3, b: THREE.Vector3, part: number): void {
    dummy.position.lerpVectors(a, b, part);
    dummy.lookAt(axis.copy(b).sub(a).add(dummy.position));
    dummy.scale.setScalar(1);
    this.put(this.arrows, 0xffffff);
  }

  ball(a: THREE.Vector3, b: THREE.Vector3, part: number, size = 1, arc = 0.2): void {
    dummy.position.lerpVectors(a, b, part);
    dummy.position.y += a.distanceTo(b) * arc * part * (1 - part);
    dummy.scale.setScalar(size);
    this.put(this.balls, size > 1 ? 0xffffff : 0x3f3c38);
  }

  /** A ball of burning straw, `turned` radians along its way. */
  burningBall(x: number, y: number, z: number, dx: number, dz: number, turned: number, seconds: number, seed: number): void {
    dummy.position.set(x, y + 0.34, z);
    dummy.quaternion.setFromAxisAngle(axis.set(dz, 0, -dx).normalize(), turned);
    dummy.scale.setScalar(1);
    this.put(this.straw, 0xffffff);
    // in front of the ball, seen from the camera
    this.camera.getWorldDirection(axis);
    for (const [i, side] of [-0.2, 0.18, 0].entries()) this.fire(x - axis.x * 0.45 - dx * 0.1 + dz * side, y + 0.1 + i * 0.08 - axis.y * 0.45, z - axis.z * 0.45 - dz * 0.1 - dx * side, 0.95 + i * 0.2, seconds, seed + 20 + i * 4, 0);
    for (let i = 0; i < 4; i++) {
      // the others stay a little behind
      const back = 0.05 + i * 0.17;
      this.fire(x - dx * back, y + 0.12 + (i ? 0 : 0.12), z - dz * back, 1.25 - i * 0.2, seconds, seed + i * 3, i === 3 ? 6 : 0);
    }
  }

  /** The smoke of a tall chimney, drawn away by the wind. */
  steam(x: number, y: number, z: number, seconds: number, seed: number): void {
    (this.puffs.material as THREE.ShaderMaterial).uniforms.uTime!.value = seconds % 1000;
    for (let i = 0; i < 9; i++) {
      const age = (seconds * 0.13 + i / 9 + seed * 0.31) % 1;
      this.puff(x + age * age * 1.7 + Math.sin(age * 7 + seed) * 0.05, y + age * 1.15, z - age * age * 0.8, 0.5 + age * 2.2, 0x6a6661, Math.min(1, age * 9) * (1 - age) ** 1.3 * 0.75, seed + i);
    }
  }

  /** Steam and coal smoke of an engine; `dx`, `dz`: how fast the smoke falls behind. */
  locomotive(x: number, y: number, z: number, dx: number, dz: number, seconds: number, seed: number): void {
    (this.puffs.material as THREE.ShaderMaterial).uniforms.uTime!.value = seconds % 1000;
    const quick = dx || dz ? 0.62 : 0.24;
    for (let i = 0; i < 11; i++) {
      const age = (seconds * quick + i / 11 + seed * 0.31) % 1;
      const past = age / quick;
      this.puff(x + dx * past * 0.92 + age * age * 0.5, y + age * 0.75, z + dz * past * 0.92 - age * age * 0.25, 0.35 + age * 1.5, i % 3 ? 0xe2ded6 : 0x8d8881, Math.min(1, age * 9) * (1 - age) ** 1.4 * 0.7, seed + i);
    }
  }

  /** Thin smoke of a hearth. */
  chimney(x: number, y: number, z: number, seconds: number, seed: number, strength = 1): void {
    for (let i = 0; i < 7; i++) {
      const age = (seconds * 0.11 + i / 7 + seed * 0.31) % 1;
      this.puff(x + age * age * 0.7 + Math.sin(age * 6 + seed) * 0.03, y + age * 1.25, z - age * 0.25, 0.36 + age * 1.15, 0xc4bfb6, Math.min(1, age * 7) * (1 - age) * 1.7 * strength, seed + i);
    }
  }

  /** A thin thread of smoke and a spark now and then. */
  smoulder(x: number, y: number, z: number, seconds: number, seed: number): void {
    for (const mesh of [this.flames, this.puffs]) (mesh.material as THREE.ShaderMaterial).uniforms.uTime!.value = seconds % 1000;
    for (let i = 0; i < 6; i++) {
      const age = (seconds * 0.2 + i / 6 + seed * 0.31) % 1;
      this.puff(x + age * 0.35 + Math.sin(seconds * 0.8 + age * 5 + seed) * 0.06, y + age * 1.3, z - age * 0.2, 0.45 + age * 1.3, 0x4a4642, Math.min(1, age * 6) * (1 - age) * 0.95, seed + i);
    }
    for (let i = 0; i < 2; i++) {
      const age = (seconds * 0.5 + i * 0.5 + seed * 0.7) % 1;
      dummy.position.set(x + Math.sin(i * 4 + seed + Math.floor(seconds * 0.5 + i * 0.5 + seed * 0.7) * 2.4) * 0.22, y - 0.05 + age * 0.55, z + 0.1);
      dummy.scale.setScalar(0.13 * (1 - age));
      this.put(this.flashes, 0xff8a2a);
    }
  }

  /** It breaks apart: flames and sparks all around. `part` 0 to 1. */
  embers(x: number, y: number, z: number, part: number, seconds: number): void {
    for (let i = 0; i < 6; i++) {
      const out = 0.15 + 0.6 * Math.sqrt(part);
      this.fire(x + Math.cos(i * 1.05) * out, y, z + Math.sin(i * 1.05) * out, 0.9 * (1 - part), seconds, i * 2.3, i % 3 ? 0 : 3);
    }
  }

  /** Flash and smoke at the mouth of a gun that points along `heading`. */
  shoot(x: number, y: number, z: number, heading: number, size: number): void {
    const [sx, sz] = [Math.sin(heading), Math.cos(heading)];
    for (let i = 0; i < 5; i++) {
      const way = size * (0.25 + i * 0.22);
      const side = ((i * 7) % 5 - 2) * 0.09 * size;
      this.clouds.push({ x, y, z, dx: sx * way + sz * side, dz: sz * way - sx * side, size: size * (1.15 - i * 0.12), age: -0.01 * i, life: 0.9 + size * 0.5 + i * 0.12, tint: POWDER });
    }
  }

  /** Gunpowder goes off: flash, a ball of fire, sparks, and smoke that rises and stays. */
  blast(x: number, y: number, z: number, size: number): void {
    this.blasts.push({ x, y, z, size, age: 0 });
    for (let i = 0; i < 16; i++) {
      const [angle, out] = [i * 2.4, size * (0.25 + 0.75 * ((i * 7) % 16) / 16)];
      const low = i % 3 === 0;
      this.clouds.push({ x, y: y + (low ? 0.1 : 0.35 + (i % 5) * 0.22 * size), z, dx: Math.cos(angle) * out * (low ? 1.5 : 0.7), dz: Math.sin(angle) * out * (low ? 1.5 : 0.7),
        size: size * (low ? 1.5 : 2.3), age: -0.05 - 0.015 * i, life: (low ? 1.4 : 2.6) + (i % 4) * 0.35, tint: low ? 0xa8957a : i % 2 ? 0x4a453f : 0x8b867d });
    }
  }

  private blow(dt: number): void {
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i]!;
      b.age += dt;
      if (b.age > 1.1) {
        this.blasts.splice(i, 1);
        continue;
      }
      (this.flames.material as THREE.ShaderMaterial).uniforms.uTime!.value = (b.x * 7 + b.age * 1.6) % 1000;
      // soft at the edges, unlike the small flash of a gun
      const glare = 1 - b.age / 0.16;
      if (glare > 0) for (const [wide, tint] of [[9, 0xffb347], [6, 0xffe9a8], [4, 0xffffff]] as const) this.puff(b.x, b.y + 0.4, b.z, b.size * wide * (0.7 + b.age * 3), tint, glare * 1.6);
      const part = b.age / 0.55;
      for (let k = 0; part < 1 && k < 9; k++) {
        const out = b.size * 0.75 * (1 - (1 - part) ** 3) * (k ? 1 : 0);
        dummy.quaternion.copy(this.camera.quaternion);
        dummy.position.set(b.x + Math.cos(k * 2.4) * out, b.y + (0.1 + (k % 3) * 0.3 * part) * b.size, b.z + Math.sin(k * 2.4) * out);
        const wide = b.size * (0.7 + 1.1 * part) * (k ? 1 : 1.5);
        dummy.scale.set(wide, wide * 1.15, 1);
        this.look(this.flames, k * 3.1 + b.x, Math.min(1, (1 - part) * 1.8));
        this.put(this.flames, 0xffffff);
      }
      for (let k = 0; k < 26; k++) {
        const speed = b.size * (1.6 + ((k * 11) % 7) * 0.35);
        const high = b.y + 0.3 + b.age * (1.5 + ((k * 5) % 9) * 0.4) * b.size - 3.5 * b.age * b.age;
        if (high < b.y) continue;
        dummy.quaternion.identity();
        dummy.position.set(b.x + Math.cos(k * 2.4) * speed * b.age, high, b.z + Math.sin(k * 2.4) * speed * b.age);
        dummy.scale.setScalar(0.32 * (1 - b.age / 1.1));
        this.put(this.flashes, k % 2 ? 0xffb03a : 0xffe08a);
      }
    }
  }

  /** A burning arrow that rises and sinks slowly, with coloured smoke. `age` in seconds, FLARE of them in all. */
  flare(x: number, y: number, z: number, age: number, tint: number): void {
    const height = (at: number) => (at < 1.1 ? 4.4 * (1 - (1 - at / 1.1) ** 2) : 4.4 - (at - 1.1) * 0.3);
    const fades = Math.min(1, (FLARE - age) / 1.5);
    (this.puffs.material as THREE.ShaderMaterial).uniforms.uTime!.value = age;
    // the smoke stays behind, wider the older it is
    for (let i = 0; i < 34; i++) {
      const born = i * 0.2;
      const old = age - born;
      if (old < 0) break;
      const wide = 0.35 + Math.min(1.6, old * 0.42);
      this.puff(x + 0.12 * Math.sin(i * 2.4) + old * 0.1, y + 0.3 + height(born) + old * 0.05, z - old * 0.06, wide, tint, fades * Math.max(0, 1 - old / 5) * 0.85, i * 3.7);
    }
    const top = y + 0.3 + height(age);
    const flicker = 0.85 + 0.15 * Math.sin(age * 31) * Math.sin(age * 17);
    for (const [wide, colour] of [[3.4, tint], [1.7, 0xffd27a], [0.7, 0xffffff]] as const) this.puff(x, top, z, wide * flicker, colour, fades * 1.2);
    for (let i = 0; i < 12 && age > 0.9; i++) {
      const fall = (age * 0.7 + i / 12) % 1;
      dummy.quaternion.identity();
      dummy.position.set(x + Math.cos(i * 2.4) * 0.5 * fall, top - fall * fall * 1.6, z + Math.sin(i * 2.4) * 0.5 * fall);
      dummy.scale.setScalar(0.26 * (1 - fall) * fades);
      this.put(this.flashes, i % 2 ? 0xffc65a : 0xfff0b8);
    }
  }

  /** Golden, as they all were in those days: other colours only came in the 19th century. */
  rocket(x: number, y: number, z: number, age: number): void {
    const { height, sparks, drop, light } = rocketAt(age);
    const spark = (sx: number, sy: number, sz: number, size: number, tint: number) => {
      dummy.quaternion.identity();
      dummy.position.set(sx, sy, sz);
      dummy.scale.setScalar(size);
      this.put(this.flashes, tint);
    };
    if (!sparks) {
      for (let i = 0; i < 7; i++) {
        const back = age - i * 0.05;
        if (back > 0) spark(x + 0.05 * Math.sin(i * 2.4 + age * 9), y + rocketAt(back).height, z, 0.7 - i * 0.08, i ? 0xffa53a : 0xfff0b8);
      }
      this.puff(x, y + height, z, 1.2, 0xffd27a, 0.7);
      return;
    }
    const middle = y + height;
    if (sparks < 0.9) this.puff(x, middle, z, 3.2, 0xfff3cf, 1.3 * (1 - sparks / 0.9));
    this.puff(x + 0.1, middle, z, 1.5 + sparks, 0x8f8a82, 0.22 * light);
    for (let i = 0; i < 44; i++) {
      // evenly spread over a ball
      const [up, turn] = [1 - (2 * (i + 0.5)) / 44, i * 2.39996];
      const flat = Math.sqrt(1 - up * up);
      const twinkle = 0.7 + 0.3 * Math.sin(age * 40 + i * 5);
      for (const [behind, size] of [[1, 0.72], [0.9, 0.5], [0.8, 0.32], [0.7, 0.2]] as const) {
        spark(x + Math.cos(turn) * flat * sparks * behind, middle + up * sparks * behind - drop * behind, z + Math.sin(turn) * flat * sparks * behind, size * light * twinkle, i % 3 ? 0xffc65a : 0xfff0b8);
      }
    }
  }

  /** Dust where a cannon ball strikes. */
  strike(x: number, y: number, z: number): void {
    for (let i = 0; i < 6; i++) {
      this.clouds.push({ x, y, z, dx: Math.cos(i * 1.05) * 0.45, dz: Math.sin(i * 1.05) * 0.45, size: 1.1, age: 0, life: 0.8 + i * 0.06, tint: 0xa8957a });
    }
  }

  bar(x: number, y: number, z: number, width: number, part: number): void {
    const left = Math.max(0, Math.min(1, part));
    const draw = (w: number, h: number, shift: number, tint: number) => {
      dummy.quaternion.copy(this.camera.quaternion);
      dummy.position.set(shift, 0, 0).applyQuaternion(dummy.quaternion).add({ x, y, z });
      dummy.scale.set(w, h, 1);
      this.put(this.bars, tint);
    };
    draw(width + 0.03, 0.085, 0, 0x14110c);
    if (left > 0) draw(width * left, 0.055, (-width * (1 - left)) / 2, left > 0.6 ? 0x62c944 : left > 0.3 ? 0xe8b32e : 0xdb3a26);
  }

  /** A gold square for everybody inside a tower. */
  crew(x: number, y: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      for (const [size, tint] of [[0.13, 0x14110c], [0.09, 0xf2c14e]] as const) {
        dummy.quaternion.copy(this.camera.quaternion);
        dummy.position.set((i - (count - 1) / 2) * 0.17, 0, 0).applyQuaternion(dummy.quaternion).add({ x, y, z });
        dummy.scale.set(size, size, 1);
        this.put(this.bars, tint);
      }
    }
  }

  /** Flames, sparks and smoke at a place; `seed` keeps neighbours out of step. */
  fire(x: number, y: number, z: number, size: number, seconds: number, seed: number, smoke = 7): void {
    for (const mesh of [this.flames, this.puffs]) (mesh.material as THREE.ShaderMaterial).uniforms.uTime!.value = seconds % 1000;
    for (let i = 0; i < smoke; i++) {
      const age = (seconds * 0.22 + i / smoke + seed * 0.37) % 1;
      const drift = Math.sin(seed + i * 2.4) * 0.1;
      const grey = 0.13 + age * 0.3;
      this.puff(x + age * 0.6 + drift, y + 0.35 + age * 1.9, z - age * 0.35 + drift, size * (0.9 + age * 2.6), colour.setRGB(grey, grey * 0.96, grey * 0.92).getHex(), Math.min(1, age * 6) * (1 - age) ** 1.2 * 0.9, seed + i);
    }
    // a wide low one and two higher ones in front of each other
    for (const [i, across, wide, high] of [[0, -0.09, 0.42, 0.62], [1, 0.1, 0.38, 0.52], [2, 0, 0.5, 0.85]] as const) {
      dummy.quaternion.copy(this.camera.quaternion);
      dummy.position.set(across * size, -0.06, 0).applyQuaternion(dummy.quaternion).add({ x, y, z });
      const pulse = 1 + 0.12 * Math.sin(seconds * (5 + i) + seed * 3 + i * 2);
      dummy.scale.set(wide * size, high * size * pulse, 1);
      this.look(this.flames, seed * 1.7 + i * 5.3, 1);
      this.put(this.flames, 0xffffff);
    }
    for (let i = 0; i < 4; i++) {
      const age = (seconds * (0.7 + i * 0.13) + i * 0.29 + seed * 0.61) % 1;
      dummy.position.set(x + Math.sin(seconds * 3 + i * 2 + seed) * 0.12 * age + (i - 1.5) * 0.06, y + 0.2 + age * 0.9 * size, z + Math.cos(i * 3 + seed) * 0.12 * age);
      dummy.scale.setScalar(0.1 * (1 - age));
      this.put(this.flashes, 0xffa636);
    }
  }

  /** A bank of fog close to the ground. `age` and `left` in seconds: it comes and goes slowly. */
  mist(x: number, y: (x: number, z: number) => number, z: number, r: number, age: number, left: number, seed: number): void {
    const strength = Math.min(1, age / 1.5, Math.max(0, left) / 2.5) * 0.55;
    const towards = new THREE.Vector3(0, 0, 1).applyQuaternion(this.camera.quaternion).multiplyScalar(1.6);
    for (let i = 0; i < 34; i++) {
      const turn = i * 2.4 + age * 0.05 * (i % 2 ? 1 : -1);
      const out = Math.sqrt((i + 0.5) / 34) * r * 0.95;
      const [px, pz] = [x + Math.cos(turn) * out + Math.sin(age * 0.4 + i) * 0.12, z + Math.sin(turn) * out];
      // a little towards the camera: nothing may cut into the ground, one would see a hard edge
      this.puff(px + towards.x, y(px, pz) + 0.18 + (i % 4) * 0.09 + towards.y, pz + towards.z, 2.5 + (i % 3) * 0.5, 0xe6ebee, strength, seed + i * 1.7);
    }
  }

  /** Small golden lights rising around somebody who gets well. */
  heal(x: number, y: number, z: number, seconds: number, seed: number): void {
    for (let i = 0; i < 4; i++) {
      const age = (seconds * 0.45 + i / 4 + seed * 0.37) % 1;
      const turn = i * 1.9 + seed + age * 2;
      dummy.position.set(x + Math.cos(turn) * 0.2, y + 0.08 + age * 0.75, z + Math.sin(turn) * 0.2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.26 * Math.sin(age * Math.PI));
      this.put(this.flashes, 0xffe27a);
    }
  }

  /** Words that go over to somebody: small lights in an arc, and a ring around his feet that closes as he comes round. */
  sermon(x: number, y: number, z: number, tx: number, ty: number, tz: number, part: number, seconds: number): void {
    dummy.rotation.set(0, 0, 0);
    for (let i = 0; i < 5; i++) {
      const age = (seconds * 0.5 + i / 5) % 1;
      dummy.position.set(x + (tx - x) * age, y + 0.55 + (ty - y) * age + Math.sin(age * Math.PI) * 0.35, z + (tz - z) * age);
      dummy.scale.setScalar(0.2 * Math.sin(age * Math.PI));
      this.put(this.flashes, 0xffe9b0);
    }
    const lights = 14;
    for (let i = 0; i < lights * Math.min(1, part); i++) {
      const turn = (i / lights) * 2 * Math.PI;
      dummy.position.set(tx + Math.cos(turn) * 0.3, ty + 0.06, tz + Math.sin(turn) * 0.3);
      dummy.scale.setScalar(0.12);
      this.put(this.flashes, 0xffd45c);
    }
  }

  /** A burning stick, held up. */
  torch(x: number, y: number, z: number, seconds: number, seed: number): void {
    (this.flames.material as THREE.ShaderMaterial).uniforms.uTime!.value = seconds % 1000;
    dummy.position.set(x, y - 0.1, z);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.set(1.5, 1.5, 0.75);
    this.put(this.arrows, 0xffffff);
    dummy.quaternion.copy(this.camera.quaternion);
    dummy.position.set(x, y - 0.03, z);
    dummy.scale.set(0.15, 0.24 * (1 + 0.12 * Math.sin(seconds * 7 + seed)), 1);
    this.look(this.flames, seed * 1.7, 1);
    this.put(this.flames, 0xffffff);
  }

  /** `strength` 0 to 1, how thick it is. */
  puff(x: number, y: number, z: number, size: number, tint: number, strength = 1, seed = x * 3 + z * 5): void {
    dummy.quaternion.copy(this.camera.quaternion);
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(Math.max(0.001, size * 0.44));
    this.look(this.puffs, seed % 50, strength);
    this.put(this.puffs, tint);
  }

  private look(mesh: THREE.InstancedMesh, seed: number, strength: number): void {
    if (mesh.count < MANY) (mesh.geometry.getAttribute('aLook') as THREE.InstancedBufferAttribute).setXY(mesh.count, seed, strength);
  }

  private put(mesh: THREE.InstancedMesh, tint: number): void {
    if (mesh.count >= MANY) return;
    dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count, dummy.matrix);
    mesh.setColorAt(mesh.count, colour.set(tint));
    mesh.count++;
  }
}
