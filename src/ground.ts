import * as THREE from 'three';
import { CROSSINGS, HILLS, ICE_FIELD, MAP_SIZE, offshore, RIVERBED as WATER, ROCKS, SOFT_GROUND } from './layout';
import { isWinter } from './season';
import { crest, nearRidge, noise, ridgesOf, TALLEST, type Circle, type Ridge } from './ridges';
import { drawing, isDry } from './water';
import { heightAt } from './sim/heights';
import { SCALE } from './sim/rules';

/** Height of the surface of the lakes, in map units. */
export const WATER_LEVEL = -0.13;

/** Water near each square of the map, so that not all of it is asked for every step of every unit. */
const nearby = new Map<number, typeof WATER>();
const squareOf = (x: number, z: number) => Math.floor(x) * 1000 + Math.floor(z);
function waterNear(x: number, z: number): typeof WATER {
  const square = squareOf(x, z);
  let found = nearby.get(square);
  if (!found) {
    const [mx, mz] = [Math.floor(x) + 0.5, Math.floor(z) + 0.5];
    nearby.set(square, (found = WATER.filter((c) => Math.hypot(mx - c.x / SCALE, mz - c.z / SCALE) < c.r / SCALE + 3.5)));
  }
  return found;
}

/** Map units from here to the nearest shore, negative on the water; Infinity far away from it. */
export function shoreDistance(x: number, z: number): number {
  let near = Infinity;
  for (const c of waterNear(x, z)) {
    const away = Math.hypot(x - c.x / SCALE, z - c.z / SCALE) - c.r / SCALE;
    // soft where two circles meet
    const k = Math.max(0, 0.9 - Math.abs(near - away)) / 0.9;
    near = Math.min(near, away) - (Number.isFinite(near) ? k * k * 0.225 : 0);
  }
  if (offshore) {
    const out = offshore(x, z) + 0.6;
    if (near < 0 || out < -1) near = Math.min(near, out);
  }
  // no lake is a perfect circle
  return near === Infinity ? near : near > 3 ? near : near + 0.38 * (noise(x * 0.8 + 11, z * 0.8) - 0.5) + 0.16 * (noise(x * 2.3, z * 2.3 + 7) - 0.5);
}

const softNear = new Map<number, typeof SOFT_GROUND>();
/** How far inside the swamp and the brook this place is, 0 at the edge to 1; the edge is as uneven as that of a lake. */
export function softness(x: number, z: number): { mire: number; brook: number } {
  const out = { mire: 0, brook: 0 };
  if (!SOFT_GROUND.length) return out;
  const square = squareOf(x, z);
  let near = softNear.get(square);
  if (!near) softNear.set(square, (near = SOFT_GROUND.filter((c) => Math.hypot(Math.floor(x) + 0.5 - c.x / SCALE, Math.floor(z) + 0.5 - c.z / SCALE) < c.r / SCALE + 1)));
  if (!near.length) return out;
  const rough = 0.7 * (noise(x * 0.9 + 5, z * 0.9) - 0.5) + 0.3 * (noise(x * 2.6, z * 2.6 + 3) - 0.5);
  for (const c of near) {
    const inside = c.r / SCALE - Math.hypot(x - c.x / SCALE, z - c.z / SCALE);
    const t = Math.min(1, Math.max(0, c.kind === 'mire' ? (inside + rough) / 1.1 : (inside + rough * 0.24) / 0.36));
    out[c.kind] = Math.max(out[c.kind], t * t * (3 - 2 * t));
  }
  return out;
}
/** Hummocks with pools between them, and the narrow bed of the brook. */
function sunk(x: number, z: number, height: number): number {
  const { mire, brook } = softness(x, z);
  if (mire > 0) height += (WATER_LEVEL + 0.03 + (noise(x * 1.15 + 17, z * 1.15) - 0.5) * 0.2 + (noise(x * 3.4, z * 3.4 + 9) - 0.5) * 0.09 - height) * mire;
  if (brook > 0) height += (Math.min(height, WATER_LEVEL - 0.085) - height) * brook;
  return height;
}

const circles = (): Circle[] => ROCKS.map((c) => ({ x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE }));
let rocks = circles();
let ridges = ridgesOf(rocks);
const rocky = new Map<number, { circles: Circle[]; ridges: Ridge[] }>();
function rocksNear(x: number, z: number): { circles: Circle[]; ridges: Ridge[] } {
  const square = squareOf(x, z);
  let found = rocky.get(square);
  if (!found) {
    const [mx, mz] = [Math.floor(x) + 0.5, Math.floor(z) + 0.5];
    const reaches = ({ ax, az, bx, bz, reach }: Ridge) => {
      const t = Math.min(1, Math.max(0, ((mx - ax) * (bx - ax) + (mz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      return Math.hypot(mx - ax - (bx - ax) * t, mz - az - (bz - az) * t) < reach + 3.5;
    };
    rocky.set(square, (found = { circles: rocks.filter((c) => Math.hypot(mx - c.x, mz - c.z) < c.r + 1.8), ridges: ridges.filter(reaches) }));
  }
  return found;
}

/** How far inside the mountains this place is, in map units, negative outside. The foot is uneven, but never beyond the circles. */
export function rockDepth(x: number, z: number): number {
  let depth = -1;
  for (const c of rocksNear(x, z).circles) depth = Math.max(depth, c.r - Math.hypot(x - c.x, z - c.z));
  if (depth <= -1) return depth;
  return depth - 0.4 * noise(x * 1.3 + 40, z * 1.3) - 0.14 * noise(x * 4.1, z * 4.1 + 40);
}

/** Cliffs at the foot, ledges, crests and peaks above. */
function rockHeight(x: number, z: number): number {
  const depth = rockDepth(x, z);
  if (depth <= 0) return 0;
  const rough = crest(x * 0.42 + 3.1, z * 0.42) * 0.55 + crest(x * 1.05, z * 1.05 + 8.2) * 0.3 + crest(x * 2.4, z * 2.4) * 0.15;
  const height = nearRidge(rocksNear(x, z).ridges, x, z, depth) * (0.78 + 0.4 * rough) + Math.min(1, depth / 0.3) * 0.3 * rough;
  const step = height / LEDGE + noise(x * 0.7, z * 0.7 + 20) * 1.5;
  const t = step - Math.floor(step);
  // low at the edge of the map, where it would be cut open
  const edge = Math.min(1, Math.max(0, (MAP_SIZE / 2 - Math.max(Math.abs(x), Math.abs(z))) / 2.5));
  return edge * Math.max(0, height + LEDGE * 0.7 * (Math.min(1, Math.max(0, (t - 0.55) / 0.35)) - t));
}
const LEDGE = 0.5;
/** Nothing is higher than this. */
const peak = () => (ROCKS.length ? TALLEST * 1.18 + 0.7 : 0);

/** The ground with the mountains and the beds of the lakes. */
export function bedHeight(x: number, z: number): number {
  return SOFT_GROUND.length ? Math.min(firmHeight(x, z), sunk(x, z, firmHeight(x, z))) : firmHeight(x, z);
}
function firmHeight(x: number, z: number): number {
  const shore = WATER.length ? shoreDistance(x, z) : Infinity;
  if (ROCKS.length && shore > 0.45) return Math.max(heightAt(HILLS, x * SCALE, z * SCALE) / SCALE, rockHeight(x, z), 0);
  if (shore > 0.45) return heightAt(HILLS, x * SCALE, z * SCALE) / SCALE;
  if (shore > 0) return WATER_LEVEL * (1 - shore / 0.45) ** 1.5;
  const deep = shore * 0.32 * Math.min(1, 0.45 - shore);
  const ford = inFord(x, z);
  return WATER_LEVEL + deep + (Math.max(deep, -FORD_DEPTH) - deep) * ford;
}

const FORD_DEPTH = 0.07;
/** The river carries people now, the fords too. */
const FROZEN = isWinter && ICE_FIELD.length > 0;
let FORDS = CROSSINGS.filter((c) => c.kind === 'ford');
/** 1 in the middle of a ford, 0 where the river is deep. */
function inFord(x: number, z: number): number {
  for (const f of FORDS) {
    const turned = f.wide > f.long;
    const [along, across, long, wide] = turned ? [z - f.z, x - f.x, f.wide, f.long] : [x - f.x, z - f.z, f.long, f.wide];
    const t = Math.min(1, Math.max(0, (wide / 2 + 1.1 - Math.abs(across)) / 1.1));
    if (t > 0 && Math.abs(along) < long) return t * t * (3 - 2 * t);
  }
  return 0;
}

let BRIDGES = CROSSINGS.filter((c) => c.kind === 'bridge');
const fallen = new Set<(typeof BRIDGES)[number]>();
/** After it has been blown up nobody stands on its boards. */
export function setBridge(at: { x: number; z: number }, down: boolean): void {
  for (const b of BRIDGES) if (b.x === at.x && b.z === at.z) fallen[down ? 'add' : 'delete'](b);
}
export const hasFallen = (bridge: { x: number; z: number }): boolean => [...fallen].some((b) => b.x === bridge.x && b.z === bridge.z);
/** Height of the boards of a bridge, or nothing beside it. It rises to the middle. */
export function deckHeight(x: number, z: number): number | null {
  for (const b of BRIDGES) {
    const [along, across, long, wide] = b.wide > b.long ? [z - b.z, x - b.x, b.wide, b.long] : [x - b.x, z - b.z, b.long, b.wide];
    if (Math.abs(along) <= long / 2 && Math.abs(across) <= wide / 2 + 0.15 && !fallen.has(b)) return 0.03 + 0.3 * (1 - (along / (long / 2)) ** 2);
  }
  return null;
}

/** In a swamp or a brook one goes through the water, in winter over the ice. */
const wades = (x: number, z: number): boolean => {
  if (!SOFT_GROUND.length || isWinter || shoreDistance(x, z) < 0) return false;
  const { mire, brook } = softness(x, z);
  return mire > 0 || brook > 0;
};
/** What one stands and points on, in map units: the ground, the bridge, or the surface of the water; in a ford one wades. */
export function groundHeight(x: number, z: number): number {
  const deck = deckHeight(x, z);
  if (deck !== null) return deck;
  const bed = bedHeight(x, z);
  return bed >= WATER_LEVEL || (!FROZEN && inFord(x, z) > 0.5) || wades(x, z) ? bed : WATER.length + SOFT_GROUND.length ? WATER_LEVEL : Math.max(0, bed);
}

const corners = (x: number, z: number, halfX: number, halfZ: number) =>
  [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, k]) => groundHeight(x + i! * halfX, z + k! * halfZ));

/** Buildings stand on the lowest corner, the rest is sunk into the slope. */
export const baseHeight = (x: number, z: number, halfX: number, halfZ: number): number => Math.min(...corners(x, z, halfX, halfZ));
export const topHeight = (x: number, z: number, halfX: number, halfZ: number): number => Math.max(...corners(x, z, halfX, halfZ));

type Place = { x: number; y: number; z: number };
const highest = () => Math.max(peak(), ...HILLS.map((h) => h.height / SCALE), BRIDGES.length ? 0.35 : 0);
let HIGHEST = highest();
/** After the map has been drawn anew: forget what was known about the old one. */
export function groundChanged(): void {
  nearby.clear();
  softNear.clear();
  rocky.clear();
  rocks = circles();
  ridges = ridgesOf(rocks);
  fallen.clear();
  [FORDS, BRIDGES] = (['ford', 'bridge'] as const).map((kind) => CROSSINGS.filter((c) => c.kind === kind)) as [typeof FORDS, typeof BRIDGES];
  HIGHEST = highest();
}

/** Where a ray from above meets the ground first. */
export function hitGround(from: Place, way: Place): Place | null {
  if (way.y >= 0) return null;
  const at = (t: number) => ({ x: from.x + way.x * t, y: from.y + way.y * t, z: from.z + way.z * t });
  const below = (t: number) => { const p = at(t); return p.y <= groundHeight(p.x, p.z) + 1e-9; };
  const STEPS = ROCKS.length ? 120 : 48;
  const [first, last] = [(HIGHEST - from.y) / way.y, ((WATER.length + SOFT_GROUND.length ? WATER_LEVEL - (FORDS.length ? FORD_DEPTH : 0) - (SOFT_GROUND.length ? 0.1 : 0) : 0) - from.y) / way.y];
  let [above, hit] = [first, last];
  for (let i = 0; i <= STEPS; i++) {
    const t = first + ((last - first) * i) / STEPS;
    if (below(t)) { hit = t; break; }
    above = t;
  }
  for (let i = 0; i < 14; i++) {
    const middle = (above + hit) / 2;
    if (below(middle)) hit = middle;
    else above = middle;
  }
  return at(hit);
}

const UP = new THREE.Vector3(0, 1, 0);
const normal = new THREE.Vector3();
export function groundNormal(x: number, z: number, out = normal, height = groundHeight): THREE.Vector3 {
  const d = 0.05;
  return out.set((height(x - d, z) - height(x + d, z)) / (2 * d), 1, (height(x, z - d) - height(x, z + d)) / (2 * d)).normalize();
}

/** Something flat that lies on the ground here. */
export function layDown(dummy: THREE.Object3D, x: number, z: number): void {
  dummy.position.set(x, groundHeight(x, z), z);
  dummy.quaternion.setFromUnitVectors(UP, groundNormal(x, z));
}

/** A part of the map, from its corner. */
export interface Square { x: number; z: number; size: number }
/** Is there swamp or brook in this square of one map unit? */
export const soggy = (i: number, k: number): boolean => [0, 0.5, 1].some((a) => [0, 0.5, 1].some((b) => { const { mire, brook } = softness(i + a, k + b); return mire + brook > 0; }));
/** The whole map, or a part of it; only where hills, mountains and lakes are it is cut into small pieces. */
export function groundShape(size: number, part: Square = { x: -size / 2, z: -size / 2, size }): THREE.BufferGeometry {
  const places: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const rocks: number[] = [];
  const shores: number[] = [];
  const mires: number[] = [];
  const index: number[] = [];
  for (let i = part.x; i < part.x + part.size; i++) {
    for (let k = part.z; k < part.z + part.size; k++) {
      const hilly = HILLS.some((h) => Math.hypot(i + 0.5 - h.x / SCALE, k + 0.5 - h.z / SCALE) < h.r / SCALE + 0.75);
      const n = SOFT_GROUND.length && soggy(i, k) ? 8 : ROCKS.some((c) => Math.hypot(i + 0.5 - c.x / SCALE, k + 0.5 - c.z / SCALE) < c.r / SCALE + 0.75) ? 8 : hilly || shoreDistance(i + 0.5, k + 0.5) < 1.6 ? 5 : 1;
      const start = places.length / 3;
      for (let a = 0; a <= n; a++) {
        for (let b = 0; b <= n; b++) {
          const [x, z] = [i + a / n, k + b / n];
          places.push(x, bedHeight(x, z), z);
          normals.push(...groundNormal(x, z, normal, bedHeight).toArray());
          rocks.push(rockDepth(x, z));
          if (SOFT_GROUND.length || drawing) { const { mire, brook } = softness(x, z); mires.push(mire, brook); }
          if (isDry) shores.push(Math.min(9, shoreDistance(x, z)));
          uvs.push(x / size + 0.5, 0.5 - z / size);
          if (a === n || b === n) continue;
          const c = start + a * (n + 1) + b;
          index.push(c, c + 1, c + n + 1, c + 1, c + n + 2, c + n + 1);
        }
      }
    }
  }
  const shape = new THREE.BufferGeometry();
  if (SOFT_GROUND.length || drawing) shape.setAttribute('aMire', new THREE.Float32BufferAttribute(mires, 2));
  if (isDry) shape.setAttribute('aPond', new THREE.Float32BufferAttribute(shores, 1));
  return shape
    .setAttribute('position', new THREE.Float32BufferAttribute(places, 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    .setAttribute('aRock', new THREE.Float32BufferAttribute(rocks, 1))
    .setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    .setIndex(index);
}
