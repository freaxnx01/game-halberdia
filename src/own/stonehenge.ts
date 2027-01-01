import * as THREE from 'three';
import { seededRandom } from '../random';
import { LINTELS, STONES } from '../sim/stones';
import { SCALE } from '../sim/rules';
import type { Builder } from './builder';

const AROUND = 24;
const LEVELS = 16;

/** A rough block, `h` high, standing on the origin: worn edges, dents and lichen, no two alike. */
function block(b: Builder, place: THREE.Matrix4, w: number, d: number, h: number, seed: number, taper: number): void {
  const random = seededRandom(seed * 977 + 13);
  const wave = Array.from({ length: 5 }, () => ({ turn: Math.ceil(random() * 3), up: 1.5 + random() * 5, at: random() * 7, deep: 0.003 + random() * 0.007 }));
  // dents and weathered hollows, small and sharper than the waves
  const dents = Array.from({ length: Math.round(5 + h * 7) }, () => ({ a: random() * Math.PI * 2, y: random() * h, r: 0.05 + random() * 0.11, deep: 0.012 + random() * 0.022 }));
  const spots = Array.from({ length: Math.round(8 + h * 8) }, () => ({ a: random() * Math.PI * 2, y: random() * h, r: 0.06 + random() * 0.2, light: random() < 0.45 ? 0.3 : -0.32 }));
  const points: THREE.Vector3[] = [];
  const shades: number[] = [];
  const tone = 0.86 + random() * 0.2;
  const ring = (y: number, shrink: number) => {
    for (let i = 0; i < AROUND; i++) {
      const a = (i / AROUND) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      // nearly a rectangle with round corners
      const square = (n: number) => Math.sign(n) * Math.abs(n) ** 0.3;
      const rough = wave.reduce((sum, v) => sum + v.deep * Math.sin(a * v.turn + (y / h) * v.up + v.at), 0);
      const near = (p: { a: number; y: number; r: number }) => Math.max(0, 1 - Math.hypot(Math.sin((a - p.a) / 2) * w * 1.3, y - p.y) / p.r);
      const hollow = dents.reduce((sum, p) => sum + p.deep * near(p), 0);
      const wide = (1 - taper * (y / h) ** 1.5) * shrink;
      const out = rough - hollow + (random() - 0.5) * 0.005;
      points.push(new THREE.Vector3(square(c) * (w / 2) * wide + c * out, y + (y > h * 0.9 ? rough - hollow : 0), square(s) * (d / 2) * wide + s * out));
      const lichen = spots.reduce((sum, p) => sum + p.light * Math.min(1, near(p) * 1.6), 0);
      shades.push(Math.max(0.42, Math.min(1.35, tone + lichen - hollow * 7 + (random() - 0.5) * 0.2)));
    }
  };
  for (let k = 0; k <= LEVELS; k++) ring((k / LEVELS) * (h - 0.022), 1);
  ring(h, 0.92);
  // the flat ends have edges of their own, or their light would run down the sides
  const ends = points.length;
  for (const from of [(LEVELS + 1) * AROUND, 0]) for (let i = 0; i < AROUND; i++) {
    points.push(points[from + i]!.clone());
    shades.push(shades[from + i]!);
  }
  const top = points.length;
  points.push(new THREE.Vector3(0, h + 0.004, 0), new THREE.Vector3(0, 0, 0));
  shades.push(tone + 0.06, tone * 0.7);
  const index: number[] = [];
  for (let k = 0; k <= LEVELS; k++) for (let i = 0; i < AROUND; i++) {
    const [p, q] = [k * AROUND + i, k * AROUND + ((i + 1) % AROUND)];
    index.push(p, p + AROUND, q, q, p + AROUND, q + AROUND);
  }
  for (let i = 0; i < AROUND; i++) {
    const next = (i + 1) % AROUND;
    index.push(top, ends + next, ends + i, top + 1, ends + AROUND + i, ends + AROUND + next);
  }
  const shape = new THREE.BufferGeometry().setFromPoints(points);
  shape.setIndex(index);
  shape.computeVertexNormals();
  const normals = points.map((_, i) => new THREE.Vector3().fromBufferAttribute(shape.getAttribute('normal'), i).transformDirection(place));
  const uv = index.flatMap((i) => {
    const p = points[i]!;
    return [(Math.abs(normals[i]!.x) > 0.7 ? p.z : p.x) / 0.7 + seed * 0.37, (p.y + p.z * 0.6) / 0.7 + seed * 0.61];
  });
  const placed = points.map((p) => p.clone().applyMatrix4(place));
  b.push('sarsen', index.map((i) => placed[i]!), index.map((i, at) => {
    // where the stone breaks off sharply, each face has its own light
    const [p, q, s] = [0, 1, 2].map((k) => placed[index[at - (at % 3) + k]!]!) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const face = q.clone().sub(p).cross(s.clone().sub(p)).normalize();
    return face.dot(normals[i]!) < 0.5 ? face : normals[i]!;
  }), uv, index.map((i) => shades[i]!));
}

const place = new THREE.Matrix4();
const posed = (x: number, y: number, z: number, turn: number, lean: number, roll = 0) => place.makeRotationFromEuler(new THREE.Euler(lean, turn, roll, 'YXZ')).setPosition(x, y, z);

/** How deep they stand in the ground, so that no gap shows where it is uneven. */
const SUNK = 0.14;

export function stonehenge(b: Builder): void {
  STONES.forEach(({ x, z, w, d, h, kind, turn, lean }, i) => {
    const [px, pz] = [x / SCALE, z / SCALE];
    // the grass is worn around them
    if (kind === 'lying') {
      // along its length on the ground: the block is laid on its side
      block(b, posed(px + (Math.cos(turn) * w) / 2, h * 0.36, pz - (Math.sin(turn) * w) / 2, turn, 0.03, Math.PI / 2), h, d, w, i, 0.12);
    } else block(b, posed(px, -SUNK, pz, turn, lean), w, d, h + SUNK, i, kind === 'heel' ? 0.45 : kind === 'blue' ? 0.3 : 0.1);
  });
  LINTELS.forEach(([p, q], i) => {
    const [from, to] = [STONES[p]!, STONES[q]!];
    const [dx, dz] = [(to.x - from.x) / SCALE, (to.z - from.z) / SCALE];
    const turn = -Math.atan2(dz, dx);
    const long = Math.hypot(dx, dz) + (from.kind === 'trilithon' ? 0.5 : -0.012);
    const [mx, mz] = [(from.x + to.x) / 2 / SCALE, (from.z + to.z) / 2 / SCALE];
    const thick = from.kind === 'trilithon' ? 0.27 : 0.22;
    block(b, posed(mx + (Math.cos(turn) * long) / 2, from.h + thick / 2 - 0.012, mz - (Math.sin(turn) * long) / 2, turn, 0, Math.PI / 2), thick, from.d + 0.05, long, i + 60, 0.02);
  });
}
