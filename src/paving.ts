import * as THREE from 'three';
import { MAP_SIZE } from './layout';
import { SCALE } from './sim/rules';
import type { Sim } from './sim/sim';

/** Paved ground of the creative mode: one square of the map after the other, drawn by the ground itself. */
type Point = { x: number; z: number };

/** Squares whose middle lies within `reach` of the way from one place to the other, in map units; their middles in steps of the simulation. */
export function brush(from: Point, to: Point, reach: number, size = MAP_SIZE): [number, number][] {
  const cells: [number, number][] = [];
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const long = dx * dx + dz * dz;
  const first = (n: number) => Math.max(0, Math.floor(n + size / 2 - reach));
  const last = (n: number) => Math.min(size - 1, Math.floor(n + size / 2 + reach));
  for (let k = first(Math.min(from.z, to.z)); k <= last(Math.max(from.z, to.z)); k++) {
    for (let i = first(Math.min(from.x, to.x)); i <= last(Math.max(from.x, to.x)); i++) {
      const [x, z] = [i + 0.5 - size / 2, k + 0.5 - size / 2];
      const t = long ? Math.max(0, Math.min(1, ((x - from.x) * dx + (z - from.z) * dz) / long)) : 0;
      if (Math.hypot(from.x + t * dx - x, from.z + t * dz - z) <= reach) cells.push([Math.round(x * SCALE), Math.round(z * SCALE)]);
    }
  }
  return cells;
}

const data = new Uint8Array(MAP_SIZE * MAP_SIZE);
/** One point for each square, white where it is paved. */
export const PAVED = new THREE.DataTexture(data, MAP_SIZE, MAP_SIZE, THREE.RedFormat);
PAVED.magFilter = PAVED.minFilter = THREE.LinearFilter;
PAVED.unpackAlignment = 1;
PAVED.needsUpdate = true;

let shown = '';
/** Shows on the ground what is paved in the game. */
export function showPaving(sim: Sim): void {
  // the numbers only grow, so together with how many there are they tell whether something has changed
  let sum = 0;
  for (const id of sim.paving.keys()) sum += id;
  const now = `${sim.paving.size}|${sum}`;
  if (now === shown) return;
  shown = now;
  data.fill(0);
  for (const { x, z } of sim.paving.values()) data[Math.floor(z / SCALE + MAP_SIZE / 2) * MAP_SIZE + Math.floor(x / SCALE + MAP_SIZE / 2)] = 255;
  PAVED.needsUpdate = true;
}

/** How many stones there are along one map unit. */
const STONES = 7.6;
/**
 * Old cobbles, each of its own shape and laid in rough rows. A stone is whole or not there at all, so that the border is not cut with a ruler,
 * and those at the border are the larger, paler kerb. Every stone is domed: bright towards the sun, dark away from it. Needs `noise` and `hash` of the ground.
 */
export const paveShader = (isWinter: boolean): string => `
        float soft = max(fwidth(vGround.x), fwidth(vGround.y)) * ${STONES.toFixed(2)};
        float near = texture2D(uPaved, vGround / ${MAP_SIZE.toFixed(1)} + 0.5).r;
        if (near > 0.02) {
          vec2 laid = vGround * vec2(${STONES.toFixed(2)}, ${(STONES * 1.18).toFixed(2)}) + (vec2(noise(vGround * 0.7), noise(vGround * 0.7 + 40.0)) - 0.5) * 1.6;
          laid.x += 0.5 * mod(floor(laid.y), 2.0);
          vec2 cell = floor(laid);
          vec2 inCell = fract(laid);
          // the middle of the nearest stone, then how far it is to the joint with the closest neighbour
          vec2 mine = vec2(0.0);
          vec2 mineId = cell;
          float best = 9.0;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 at = vec2(float(i), float(j));
            vec2 middle = at + 0.5 + (vec2(hash(cell + at), hash(cell + at + 31.0)) - 0.5) * vec2(0.5, 0.36) - inCell;
            float d = dot(middle, middle);
            if (d < best) { best = d; mine = middle; mineId = cell + at; }
          }
          float rim = 9.0;
          for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
            vec2 at = vec2(float(i), float(j));
            vec2 middle = at + 0.5 + (vec2(hash(cell + at), hash(cell + at + 31.0)) - 0.5) * vec2(0.5, 0.36) - inCell;
            vec2 apart = middle - mine;
            if (dot(apart, apart) > 0.001) rim = min(rim, dot(0.5 * (mine + middle), normalize(apart)));
          }
          float there = texture2D(uPaved, (vGround + mine / ${STONES.toFixed(2)}) / ${MAP_SIZE.toFixed(1)} + 0.5).r + (hash(mineId + 9.0) - 0.5) * 0.24;
          if (there > 0.45) {
            // from far away only the colour of the whole place is left
            float close = 1.0 - smoothstep(0.35, 1.1, soft);
            float round = min(rim, 0.6 - length(mine) * 0.95);
            float top = smoothstep(0.035 - soft * 0.4, 0.075 + soft * 0.6, round);
            float tone = hash(mineId + 3.0);
            float grain = noise(vGround * 34.0) * 0.6 + noise(vGround * 71.0) * 0.4;
            vec3 cobble = mix(vec3(0.15, 0.138, 0.12), vec3(0.3, 0.275, 0.232), tone);
            // some are of red sandstone, some blue-grey from the river
            cobble = mix(cobble, vec3(0.27, 0.18, 0.14), 0.6 * step(0.88, hash(mineId + 5.0)));
            cobble = mix(cobble, vec3(0.17, 0.185, 0.2), 0.6 * step(0.86, hash(mineId + 7.0)));
            cobble = mix(cobble, vec3(0.33, 0.3, 0.25), 0.5 * (1.0 - smoothstep(0.55, 0.85, there)));
            cobble *= 0.86 + 0.28 * grain;
            // worn smooth and pale where most people walk
            cobble *= 0.9 + 0.22 * noise(vGround * 0.45);
            vec2 sunwards = inverseTransformDirection(directionalLights[0].direction, viewMatrix).xz;
            float slope = 1.0 - smoothstep(0.06, 0.34, round);
            cobble *= 1.0 + close * (0.42 * slope * dot(-mine / max(length(mine), 0.05), sunwards / max(length(sunwards), 0.3)) + 0.1 * (1.0 - slope));
            vec3 joint = mix(vec3(0.06, 0.05, 0.036), vec3(0.065, 0.075, 0.034), smoothstep(0.62, 0.8, noise(vGround * 0.9)));${isWinter ? `
            joint = vec3(0.62, 0.68, 0.76);
            cobble = mix(cobble, vec3(0.74, 0.79, 0.86), smoothstep(0.42, 0.7, noise(vGround * 1.1) * 0.65 + noise(vGround * 7.0) * 0.2 + (1.0 - top) * 0.3));` : ''}
            diffuseColor.rgb = mix(mix(cobble, joint, 0.18), mix(joint, cobble, top), close);
          }
        }`;
