import * as THREE from 'three';
import { bedHeight, shoreDistance, softness, WATER_LEVEL } from './ground';
import { CROSSINGS, MAP_SIZE, SEA, SOFT_GROUND, WATER } from './layout';
import { seededRandom } from './random';
import { noise } from './ridges';
import { isWinter } from './season';
import { SCALE } from './sim/rules';
import { drawing, isDry } from './water';
import { WIND } from './wind';

type Rgb = [number, number, number];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as Rgb;

/** A clump of narrow leaves that bend outwards, dark at the foot; reeds carry brown cobs. */
function clump(seed: number, leaves: number, height: number, spread: number, cobs: number, low: Rgb, high: Rgb): THREE.BufferGeometry {
  const random = seededRandom(seed);
  const [places, normals, colours, index]: number[][] = [[], [], [], []];
  const strip = (points: [number, number, number][], widths: number[], turn: number, tones: Rgb[]) => {
    const start = places!.length / 3;
    points.forEach(([x, y, z], i) => {
      for (const side of [-1, 1]) {
        places!.push(x + Math.cos(turn) * widths[i]! * side, y, z - Math.sin(turn) * widths[i]! * side);
        normals!.push(Math.sin(turn) * 0.3, 0.95, Math.cos(turn) * 0.3); // lit like the grass around it
        colours!.push(...tones[i]!);
      }
      if (i) { const a = start + i * 2 - 2; index!.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
  };
  for (let i = 0; i < leaves + cobs; i++) {
    const cob = i >= leaves;
    const [way, out, tall] = [random() * Math.PI * 2, Math.sqrt(random()) * spread, height * (cob ? 0.95 + random() * 0.25 : 0.6 + random() * 0.45)];
    const lean = cob ? 0.05 : (0.12 + random() * 0.3) * height;
    const at = (t: number): [number, number, number] => [Math.cos(way) * (out + lean * t * t), tall * t * (cob ? 1 : 1 - 0.12 * t * t), Math.sin(way) * (out + lean * t * t)];
    const tone = mix(low, high, 0.35 + random() * 0.65);
    const turn = random() * Math.PI;
    const wide = 0.0075 + random() * 0.004;
    strip([at(0), at(0.45), at(0.8), at(1)], cob ? [0.004, 0.004, 0.004, 0.003] : [wide * 0.8, wide, wide * 0.7, 0.001], turn, [mix([0, 0, 0], low, 0.55), mix(low, tone, 0.6), tone, tone]);
    if (!cob) continue;
    const [x, y, z] = at(0.93);
    for (const quarter of [0, Math.PI / 2]) strip([[x, y - 0.055, z], [x, y - 0.045, z], [x, y + 0.04, z], [x, y + 0.05, z]], [0.004, 0.013, 0.013, 0.003], turn + quarter, Array(4).fill([0.17, 0.08, 0.035]) as Rgb[]);
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(places!, 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute(normals!, 3))
    .setAttribute('color', new THREE.Float32BufferAttribute(colours!, 3))
    .setIndex(index!);
}

export interface Clump { kind: 'reed' | 'sedge'; x: number; z: number; y: number; size: number; turn: number }

/** Reeds stand in belts along quiet water, with gaps to look through; in the swamp also around the pools, and sedge on the hummocks. Not by the sea. */
export function clumpsOf(random = seededRandom(41)): Clump[] {
  if (isDry || drawing) return [];
  const all: Clump[] = [];
  const half = MAP_SIZE / 2 - 0.3;
  const quiet = (x: number, z: number) => Math.abs(x) < half && Math.abs(z) < half
    && !CROSSINGS.some((c) => Math.abs(c.x - x) < c.long / 2 + 1 && Math.abs(c.z - z) < c.wide / 2 + 1)
    && !SEA.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.8);
  const put = (kind: Clump['kind'], x: number, z: number, size: number) => all.push({ kind, x, z, y: Math.max(bedHeight(x, z), WATER_LEVEL - 0.12) - 0.01, size, turn: random() * Math.PI * 2 });
  for (const c of WATER) {
    const [cx, cz, r] = [c.x / SCALE, c.z / SCALE, c.r / SCALE];
    for (let i = 0; i < r * 46; i++) {
      const [turn, far] = [random() * Math.PI * 2, r + (random() - 0.6) * 1.1];
      const [x, z] = [cx + Math.cos(turn) * far, cz + Math.sin(turn) * far];
      // nearer to the viewer they would hide the water
      const belt = noise(x * 0.42 + 60, z * 0.42) - (x + z > cx + cz ? 0.1 : 0);
      const away = shoreDistance(x, z);
      if (away > 0.1 || away < -0.42 || belt < 0.46 || !quiet(x, z)) continue;
      put('reed', x, z, 0.8 + random() * 0.4);
    }
  }
  for (const c of SOFT_GROUND) {
    if (c.kind !== 'mire') continue;
    const [cx, cz, r] = [c.x / SCALE, c.z / SCALE, c.r / SCALE];
    for (let i = 0; i < r * r * 17; i++) {
      const [turn, far] = [random() * Math.PI * 2, Math.sqrt(random()) * r];
      const [x, z] = [cx + Math.cos(turn) * far, cz + Math.sin(turn) * far];
      if (softness(x, z).mire < 0.35 || shoreDistance(x, z) < 0.05 || !quiet(x, z)) continue;
      const deep = WATER_LEVEL - bedHeight(x, z);
      if (deep > -0.035) { if (noise(x * 0.6 + 60, z * 0.6) > 0.42) put('reed', x, z, 0.7 + random() * 0.4); }
      else if (random() < 0.6) put('sedge', x, z, 0.7 + random() * 0.6);
    }
  }
  return all;
}

/** Everything that grows at the water's edge and sways in the wind. */
export class Reeds {
  private readonly meshes: { mesh: THREE.InstancedMesh; clumps: Clump[] }[] = [];
  private known = -1;

  constructor(scene: THREE.Scene) {
    const clumps = clumpsOf();
    if (!clumps.length) return;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uWind = WIND;
      shader.vertexShader = 'uniform float uWind;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 foot = instanceMatrix[3].xz;
        float bend = position.y * position.y * 2.4;
        float gust = 0.5 + 0.5 * sin(uWind * 0.7 - foot.x * 0.5 - foot.y * 0.35);
        transformed.x += bend * (gust * 0.09 + 0.035 * sin(uWind * 2.9 + foot.x * 5.0 + position.x * 9.0));
        transformed.z += bend * (gust * 0.05 + 0.03 * sin(uWind * 2.3 + foot.y * 6.0 + position.z * 9.0));`);
      // both sides of a leaf are lit alike
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    };
    material.customProgramCacheKey = () => 'reeds';
    // dry and yellow in the cold
    const [low, high]: [Rgb, Rgb] = isWinter ? [[0.2, 0.15, 0.08], [0.52, 0.42, 0.25]] : [[0.05, 0.1, 0.02], [0.27, 0.33, 0.08]];
    const shapes = { reed: [clump(3, 13, 0.42, 0.07, 2, low, high), clump(8, 11, 0.46, 0.08, 1, low, high)], sedge: [clump(5, 15, 0.17, 0.035, 0, low, isWinter ? high : [0.42, 0.38, 0.12]), clump(6, 12, 0.14, 0.04, 0, low, high)] };
    for (const kind of ['reed', 'sedge'] as const) shapes[kind].forEach((shape, i) => {
      const own = clumps.filter((c, n) => c.kind === kind && n % 2 === i);
      if (!own.length) return;
      const mesh = new THREE.InstancedMesh(shape, material, own.length);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.meshes.push({ mesh, clumps: own });
      scene.add(mesh);
    });
    this.clear([]);
  }

  /** What stands where there is a pier or a house now is cut down. */
  clear(buildings: { x: number; z: number; halfX: number; halfZ: number }[]): void {
    if (buildings.length === this.known) return;
    this.known = buildings.length;
    const at = new THREE.Object3D();
    for (const { mesh, clumps } of this.meshes) {
      let count = 0;
      for (const { x, y, z, size, turn } of clumps) {
        if (buildings.some((b) => Math.abs(b.x / SCALE - x) < b.halfX / SCALE + 0.15 && Math.abs(b.z / SCALE - z) < b.halfZ / SCALE + 0.15)) continue;
        at.position.set(x, y, z);
        at.rotation.y = turn;
        at.scale.setScalar(size);
        at.updateMatrix();
        mesh.setMatrixAt(count++, at.matrix);
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
