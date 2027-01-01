import * as THREE from 'three';
import type { Line } from './sim/rails';
import { SCALE } from './sim/rules';

/** Points along the line, one every STEP, with rounded corners. */
export interface Track { points: THREE.Vector2[]; long: number }
export const STEP = 0.2;

/** The corners become curves, as wide as there is room for. */
export function trackOf(way: Line['way']): Track {
  const corners = way.map(([x, z]) => new THREE.Vector2(x / SCALE, z / SCALE)).filter((p, i, all) => !i || p.distanceTo(all[i - 1]!) > 0.01);
  const line: THREE.Vector2[] = [corners[0]!];
  for (let i = 1; i + 1 < corners.length; i++) {
    const [a, p, b] = [corners[i - 1]!, corners[i]!, corners[i + 1]!];
    const cut = Math.min(1.7, p.distanceTo(a) / 2, p.distanceTo(b) / 2);
    const [from, to] = [p.clone().lerp(a, cut / p.distanceTo(a)), p.clone().lerp(b, cut / p.distanceTo(b))];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      line.push(from.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p, 2 * t * (1 - t)).addScaledVector(to, t * t));
    }
  }
  line.push(corners.at(-1)!);
  const points = [line[0]!.clone()];
  let rest = STEP;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!];
    const long = a.distanceTo(b);
    let at = rest;
    for (; at <= long; at += STEP) points.push(a.clone().lerp(b, at / long));
    rest = at - long;
  }
  return { points, long: (points.length - 1) * STEP };
}

/** Where one is after `s` map units; before and behind the ends it goes straight on. */
export function placeOn({ points }: Track, s: number): THREE.Vector2 {
  const i = Math.max(0, Math.min(points.length - 2, Math.floor(s / STEP)));
  return points[i]!.clone().lerp(points[i + 1]!, 1).sub(points[i]!).multiplyScalar(s / STEP - i).add(points[i]!);
}

/** So long is a platform; there the station brings its own rails. */
const PLATFORM = 4;

/** The part of the track that is laid between two platforms, a bit under the rails of the stations at both ends, so that there is no gap. */
export function laidOf({ points }: Track): THREE.Vector2[] {
  const first = Math.round(PLATFORM / STEP) - 1;
  return points.slice(first, points.length - first + 1);
}
