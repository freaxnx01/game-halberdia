import * as THREE from 'three';
import { bedHeight, shoreDistance, softness, soggy, WATER_LEVEL, type Square } from './ground';
import { ICE_FIELD, MAP_SIZE, offshore, RIVERBED as WATER, SOFT_GROUND } from './layout';
import { seededRandom } from './random';
import { isWinter } from './season';
import { SCALE } from './sim/rules';
import { drawing } from './water';

const FROZEN = isWinter ? ICE_FIELD : [];
/** 1 on the frozen river, 0 on a lake. */
function isFrozen(x: number, z: number): number {
  if (!FROZEN.length) return 0;
  const away = (c: { x: number; z: number; r: number }) => Math.hypot(x - c.x / SCALE, z - c.z / SCALE) - c.r / SCALE;
  const lakes = WATER.filter((c) => !FROZEN.includes(c));
  return Math.min(...FROZEN.map(away)) < Math.min(Infinity, ...lakes.map(away)) ? 1 : 0;
}

/** Small pieces of surface over every place that is deep enough, on the whole map or a part of it. */
function surface(part?: Square): THREE.BufferGeometry {
  const places: number[] = [];
  const depths: number[] = [];
  const frozen: number[] = [];
  const peaty: number[] = [];
  const boggy = new Map<number, boolean>();
  const isSoggy = (x: number, z: number) => { const key = Math.floor(x) * 1000 + Math.floor(z); let is = boggy.get(key); if (is === undefined) boggy.set(key, (is = soggy(Math.floor(x), Math.floor(z)))); return is; };
  const index: number[] = [];
  const known = new Map<string, number>();
  const step = 0.25;
  const corner = (i: number, k: number) => {
    const key = `${i}|${k}`;
    let at = known.get(key);
    if (at === undefined) {
      known.set(key, (at = depths.length));
      const [x, z] = [i * step, k * step];
      places.push(x, WATER_LEVEL, z);
      depths.push(WATER_LEVEL - bedHeight(x, z));
      frozen.push(isFrozen(x, z));
      { const { mire, brook } = softness(x, z); peaty.push(shoreDistance(x, z) < 0.05 || mire ? mire : -brook); }
    }
    return at;
  };
  // the open sea goes on a little, or one would look below it at the edge
  const half = (MAP_SIZE / 2 + (offshore ? 4 : 0)) / step;
  const [x, z, end] = part ? [part.x / step, part.z / step, part.size / step] : [-half, -half, 2 * half];
  for (let i = x; i < x + end; i++) {
    for (let k = z; k < z + end; k++) {
      if (shoreDistance((i + 0.5) * step, (k + 0.5) * step) > step && !(isSoggy((i + 0.5) * step, (k + 0.5) * step) && [[0, 0], [0, 1], [1, 1], [1, 0]].some(([a, b]) => bedHeight((i + a!) * step, (k + b!) * step) < WATER_LEVEL))) continue;
      const [a, b, c, d] = [corner(i, k), corner(i, k + 1), corner(i + 1, k + 1), corner(i + 1, k)];
      index.push(a, b, c, a, c, d);
    }
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(places, 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute(depths.flatMap(() => [0, 1, 0]), 3))
    .setAttribute('aDepth', new THREE.Float32BufferAttribute(depths, 1))
    .setAttribute('aPeat', new THREE.Float32BufferAttribute(peaty, 1))
    .setAttribute('aFrozen', new THREE.Float32BufferAttribute(frozen, 1))
    .setIndex(index);
}

const DEEP = isWinter ? 'vec3(0.05, 0.1, 0.14)' : 'vec3(0.035, 0.12, 0.14)';
const SHALLOW = isWinter ? 'vec3(0.16, 0.24, 0.28)' : 'vec3(0.14, 0.3, 0.27)';
/** Ice along the shore in winter, a line of foam otherwise. */
const EDGE = isWinter
  ? `float ice = smoothstep(0.34, 0.12, vDepth + (waterNoise(vPlace * 1.7) - 0.5) * 0.3 + (waterNoise(vPlace * 6.0) - 0.5) * 0.08);
     diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.7, 0.77) * (0.85 + 0.25 * waterNoise(vPlace * 3.0)), ice * 0.9);
     diffuseColor.a = max(diffuseColor.a, ice * 0.92);`
  : `float foam = smoothstep(0.045, 0.0, abs(vDepth - 0.035 - 0.025 * sin(uTime * 0.9 + waterNoise(vPlace) * 9.0))) * smoothstep(0.35, 0.7, waterNoise(vPlace * 5.0 + uTime * 0.1));
     diffuseColor.rgb += foam * 0.35;
     diffuseColor.a = max(diffuseColor.a, foam * 0.6);`;

const HOLES = 12;
/** Ice that carries people: pale, cloudy, with cracks and drifted snow, and dark water where it is broken. */
const FIELD = FROZEN.length
  ? `if (vFrozen > 0.5) {
       float open = 0.0;
       float rim = 0.0;
       for (int i = 0; i < ${HOLES}; i++) {
         if (uHoles[i].z <= 0.0) continue;
         vec2 from = vPlace - uHoles[i].xy;
         float ragged = uHoles[i].z * (0.82 + 0.4 * waterNoise(vec2(atan(from.y, from.x) * 2.2 + 9.0, float(i) * 5.3)));
         open = max(open, smoothstep(ragged + 0.02, ragged - 0.02, length(from)));
         rim = max(rim * smoothstep(ragged - 0.02, ragged + 0.02, length(from)), smoothstep(0.045, 0.0, abs(length(from) - ragged - 0.03)));
         // cracks run away from it
         float spoke = abs(fract((atan(from.y, from.x) / 6.2832 + waterNoise(vPlace * 2.5) * 0.12) * 7.0) - 0.5);
         open = max(open, 0.55 * smoothstep(0.035, 0.0, spoke) * smoothstep(ragged * 2.1, ragged, length(from)));
       }
       float cloudy = waterNoise(vPlace * 1.3) * 0.6 + waterNoise(vPlace * 4.1) * 0.4;
       vec3 field = mix(vec3(0.3, 0.44, 0.54), vec3(0.5, 0.62, 0.7), cloudy);
       vec2 bent = vPlace + (vec2(waterNoise(vPlace * 1.9), waterNoise(vPlace * 1.9 + 11.0)) - 0.5) * 0.9;
       float lines = min(abs(waterNoise(bent * 0.9) - 0.5), abs(waterNoise(bent * 1.4 + 23.0) - 0.5));
       field = mix(field, vec3(0.82, 0.89, 0.94), 0.75 * smoothstep(0.018, 0.0, lines));
       float snow = smoothstep(0.52, 0.72, waterNoise(vPlace * 0.8 + 31.0) * 0.7 + waterNoise(vPlace * 3.3) * 0.3);
       field = mix(field, vec3(0.8, 0.85, 0.9), snow * 0.85);
       field += pow(max(dot(normalize(uSun + toEye), vec3(0.0, 1.0, 0.0)), 0.0), 60.0) * 0.12 * (1.0 - snow);
       diffuseColor.rgb = mix(field, vec3(0.03, 0.09, 0.13) + diffuseColor.rgb * 0.12, open);
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.94, 0.98), rim * 0.8);
       diffuseColor.a = smoothstep(-0.02, 0.03, vDepth) * mix(1.0, 0.97, open);
     }`
  : '';

/** Size of the pattern before it repeats, in its own units. */
const NOISE = 64;
/** Soft noise worked out beforehand: weak graphics chips are much faster at looking it up. */
function noise(): THREE.DataTexture {
  const random = seededRandom(23);
  const size = NOISE * 4;
  const grid = Float32Array.from({ length: NOISE * NOISE }, random);
  const at = (i: number, k: number) => grid[(k % NOISE) * NOISE + (i % NOISE)]!;
  const soft = (t: number) => t * t * (3 - 2 * t);
  const data = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [i, k] = [x >> 2, y >> 2];
      const [u, v] = [soft((x % 4) / 4), soft((y % 4) / 4)];
      data[y * size + x] = 255 * ((at(i, k) * (1 - u) + at(i + 1, k) * u) * (1 - v) + (at(i, k + 1) * (1 - u) + at(i + 1, k + 1) * u) * v);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** A boat that ploughs through the water. */
export interface Wake { id: number; x: number; z: number; heading: number; length: number; moves: boolean }
const WAKES = 12;

/** The surface of the lakes: waves that run with the wind and glitter in the sun, and what ships leave behind. */
export class Lakes {
  private readonly time = { value: 0 };
  /** Place and direction of the ships that move, and how strong and how long their wake is. */
  private readonly ships = { value: Array.from({ length: WAKES }, () => new THREE.Vector4()) };
  private readonly power = { value: Array.from({ length: WAKES }, () => new THREE.Vector2()) };
  private readonly strength = new Map<number, number>();
  private readonly holes = { value: Array.from({ length: HOLES }, () => new THREE.Vector3()) };

  private readonly sun = { value: new THREE.Vector3() };

  /** The light comes from there now. */
  turn(sun: THREE.Vector3): void {
    this.sun.value.copy(sun).normalize();
  }

  constructor(scene: THREE.Scene, sun: THREE.Vector3) {
    this.turn(sun);
    if (!WATER.length && !SOFT_GROUND.length && !drawing) return;
    const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uTime: this.time, uNoise: { value: noise() }, uShips: this.ships, uPower: this.power, uHoles: this.holes, uSun: this.sun });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aDepth;\nattribute float aFrozen;\nattribute float aPeat;\nvarying float vPeat;\nvarying float vFrozen;\nvarying float vDepth;\nvarying vec2 vPlace;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDepth = aDepth;\nvFrozen = aFrozen;\nvPeat = aPeat;\nvPlace = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying float vDepth; varying float vPeat; varying float vFrozen; varying vec2 vPlace; uniform float uTime; uniform vec3 uHoles[${HOLES}];
          uniform sampler2D uNoise;
          float waterNoise(vec2 p) { return texture2D(uNoise, p / ${NOISE.toFixed(1)}).r; }
          uniform vec4 uShips[${WAKES}]; uniform vec2 uPower[${WAKES}]; uniform vec3 uSun;
          // slope of the surface: long waves with the wind, short ones across, none of them quite regular
          vec2 waterSlope(vec2 p) {
            vec2 q = p + vec2(waterNoise(p * 0.55 + uTime * 0.07), waterNoise(p * 0.55 + 7.3 - uTime * 0.06)) * 1.6;
            vec2 slope = vec2(0.0);
            vec2 d = vec2(0.86, 0.51); slope += d * cos(dot(q, d) * 3.1 + uTime * 1.5) * 0.075;
            d = vec2(0.47, 0.88); slope += d * cos(dot(q, d) * 4.7 + uTime * 1.9) * 0.065;
            d = vec2(0.99, -0.12); slope += d * cos(dot(q, d) * 7.9 + uTime * 2.6) * 0.055;
            d = vec2(-0.3, 0.95); slope += d * cos(dot(q, d) * 12.7 + uTime * 3.3) * 0.045;
            vec2 r = p * 9.0 + vec2(uTime * 0.9, -uTime * 0.7);
            float n = waterNoise(r);
            slope += (vec2(waterNoise(r + vec2(0.35, 0.0)), waterNoise(r + vec2(0.0, 0.35))) - n) * 0.45;
            return slope;
          }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 slope = waterSlope(vPlace);
          float churn = 0.0;
          for (int i = 0; i < ${WAKES}; i++) {
            if (uPower[i].x < 0.02) continue;
            vec2 from = vPlace - uShips[i].xy;
            float behind = -dot(from, uShips[i].zw);
            float beside = from.x * uShips[i].w - from.y * uShips[i].z;
            float size = uPower[i].y;
            float along = behind + size * 0.42;
            if (along < 0.0 || along > size * 2.6 || abs(beside) > size * 1.3) continue;
            float fade = uPower[i].x * (1.0 - along / (size * 2.6));
            float arm = abs(beside) - size * 0.1 - along * 0.3;
            float crest = exp(-arm * arm * 90.0 / size);
            float middle = smoothstep(size * 0.17, 0.0, abs(beside)) * step(size * 0.7, along);
            float patchy = 0.45 + 0.75 * waterNoise(vPlace * 8.0 + uTime * 0.5);
            churn += fade * (crest * 0.8 + middle * 0.55) * patchy;
            slope += normalize(vec2(uShips[i].w, -uShips[i].z)) * sign(beside) * crest * fade * 0.25;
          }
          float deep = smoothstep(0.0, 0.75, vDepth);
          diffuseColor.rgb = mix(${SHALLOW}, ${DEEP}, deep);
          // what comes out of the peat is as brown as tea, and hardly moves
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.04, 0.02), max(vPeat, 0.0) * 0.85);
          slope *= 1.0 - 0.7 * abs(vPeat);
          vec3 up = normalize(vec3(-slope.x, 1.0, -slope.y));
          vec3 toEye = normalize((vec4(0.0, 0.0, 1.0, 0.0) * viewMatrix).xyz);
          float grazing = pow(1.0 - max(dot(up, toEye), 0.0), 3.0);
          vec3 mirrored = reflect(-toEye, up);
          vec3 sky = mix(vec3(0.5, 0.62, 0.72), vec3(0.16, 0.33, 0.5), clamp(mirrored.y, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, sky, clamp(0.1 + grazing * 1.5, 0.0, 0.75));
          // light on the sides that face the sun, and sparks where it is mirrored
          diffuseColor.rgb *= 0.75 + 0.42 * smoothstep(0.62, 0.98, dot(up, uSun));
          float glint = pow(max(dot(normalize(uSun + toEye), up), 0.0), 420.0) * step(0.62, waterNoise(vPlace * 17.0 + uTime * 1.3));
          diffuseColor.rgb += vec3(1.0, 0.94, 0.8) * glint * 0.9 + min(churn, 1.0) * 0.6;
          diffuseColor.a = smoothstep(-0.01, 0.05, vDepth) * mix(0.5, 0.93, deep);
          if (${!isWinter} && vPeat < 0.0) {
            // clear and shallow: one sees the stones, and light runs along on the ripples
            float run = waterNoise(vPlace * vec2(5.0, 3.2) + vec2(0.0, uTime * 1.6)) * 0.6 + waterNoise(vPlace * vec2(11.0, 7.0) + vec2(0.0, uTime * 2.4)) * 0.4;
            diffuseColor.rgb = mix(vec3(0.055, 0.105, 0.095), vec3(0.15, 0.22, 0.215), run) + 0.13 * smoothstep(0.62, 0.8, run);
            diffuseColor.a = smoothstep(-0.005, 0.03, vDepth) * (0.6 + 0.18 * smoothstep(0.55, 0.8, run));
          } else if (${isWinter} || vPeat < 0.3) {
          ${EDGE}
          }
          ${FIELD}`);
    };
    this.lay = (part) => {
      const mesh = new THREE.Mesh(surface(part), material);
      mesh.receiveShadow = true;
      mesh.renderOrder = 1;
      scene.add(mesh);
      return mesh;
    };
    if (!drawing) this.lay();
  }

  private lay: ((part?: Square) => THREE.Mesh) | null = null;
  private readonly pieces = new Map<string, THREE.Mesh>();
  /** The water in this square as it is now, while the map is being drawn. */
  renew(part: Square): void {
    const key = `${part.x}|${part.z}`;
    const old = this.pieces.get(key);
    this.pieces.delete(key);
    old?.geometry.dispose();
    const wet = [...WATER, ...SOFT_GROUND].some((c) => Math.abs(part.x + part.size / 2 - c.x / SCALE) < c.r / SCALE + part.size / 2 + 1 && Math.abs(part.z + part.size / 2 - c.z / SCALE) < c.r / SCALE + part.size / 2 + 1);
    if (wet && old) { old.geometry = surface(part); this.pieces.set(key, old); }
    else if (wet) this.pieces.set(key, this.lay!(part));
    else old?.removeFromParent();
  }

  /** `ships`: those on the screen. A wake builds up slowly and dies away when the ship stops. */
  update(dt: number, ships: Wake[], holes: { x: number; z: number; r: number; left: number }[] = []): void {
    this.time.value += dt;
    // the newest ones; they close from the edge
    const open = holes.slice(-HOLES);
    this.holes.value.forEach((v, i) => v.set(open[i]?.x ?? 0, open[i]?.z ?? 0, (open[i]?.r ?? 0) * Math.min(1, (open[i]?.left ?? 0) / 10)));
    const here = new Set(ships.map((s) => s.id));
    for (const id of this.strength.keys()) if (!here.has(id)) this.strength.delete(id);
    for (const s of ships) {
      const before = this.strength.get(s.id) ?? 0;
      this.strength.set(s.id, Math.max(0, Math.min(1, before + (s.moves ? dt : -dt) * 0.9)));
    }
    const drawn = ships.filter((s) => this.strength.get(s.id)! > 0.02).slice(0, WAKES);
    for (let i = 0; i < WAKES; i++) {
      const ship = drawn[i];
      if (!ship) {
        this.power.value[i]!.set(0, 1);
        continue;
      }
      this.ships.value[i]!.set(ship.x, ship.z, Math.sin(ship.heading), Math.cos(ship.heading));
      this.power.value[i]!.set(this.strength.get(ship.id)!, ship.length);
    }
  }
}

/** Middle and radius of the lakes for the small map. */
export const LAKES = WATER.map((c) => ({ ice: FROZEN.includes(c), x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE }));
