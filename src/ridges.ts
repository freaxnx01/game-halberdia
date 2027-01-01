/** Mountains are given as circles that nobody can cross. This makes chains of them: ridges from circle to circle, spurs, and peaks of different heights. */
export interface Circle { x: number; z: number; r: number }
/** A line on top of the mountains, with the height at both ends; `reach`: how far from it it still counts. */
export interface Ridge { ax: number; az: number; bx: number; bz: number; a: number; b: number; reach: number }

export const TALLEST = 6.6;

const chance = (i: number, k: number) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Smooth, from 0 to 1. */
export function noise(x: number, z: number): number {
  const [i, k] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - k].map((t) => t * t * (3 - 2 * t)) as [number, number];
  return (chance(i, k) * (1 - u) + chance(i + 1, k) * u) * (1 - v) + (chance(i, k + 1) * (1 - u) + chance(i + 1, k + 1) * u) * v;
}
/** Sharp where it is highest, like a crest. */
export const crest = (x: number, z: number) => 1 - Math.abs(2 * noise(x, z) - 1);

const away = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.z - b.z);
export const overlap = (a: Circle, b: Circle) => away(a, b) < a.r + b.r;
const heightOf = ({ x, z, r }: Circle) => (0.5 + 0.72 * Math.min(r, 5.5)) * (0.62 + 0.76 * chance(Math.round(x * 10), Math.round(z * 10)));

export function ridgesOf(circles: Circle[]): Ridge[] {
  // one that lies within another adds nothing
  const all = circles.filter((c, i) => !circles.some((o, k) => k !== i && away(c, o) + c.r <= o.r && (o.r > c.r || k < i)));
  const ridges: Ridge[] = [];
  for (const c of all) {
    const near = all.filter((o) => o !== c && overlap(c, o));
    // joined to those that no other one lies between
    const joined = near.filter((o) => !near.some((k) => k !== o && away(c, k) < away(c, o) && away(k, o) < away(c, o)));
    const height = heightOf(c);
    for (const o of joined) if (c.x < o.x || (c.x === o.x && c.z < o.z)) ridges.push({ ax: c.x, az: c.z, bx: o.x, bz: o.z, a: height, b: heightOf(o), reach: Math.max(c.r, o.r) });
    const luck = (n: number) => chance(Math.round(c.x * 10) + n * 7, Math.round(c.z * 10) - n * 13);
    // with a bend, and a saddle or another peak on the way
    const spur = (angle: number, long: number, low: number, n: number) => {
      const [half, bend] = [long * c.r * 0.5, (luck(n) - 0.5) * 1.1];
      const [mx, mz] = [c.x + Math.cos(angle + bend) * half, c.z + Math.sin(angle + bend) * half];
      const middle = height * (0.45 + 0.6 * luck(n + 20));
      ridges.push({ ax: c.x, az: c.z, bx: mx, bz: mz, a: height, b: middle, reach: c.r });
      ridges.push({ ax: mx, az: mz, bx: mx + Math.cos(angle - bend) * half, bz: mz + Math.sin(angle - bend) * half, a: middle, b: height * low, reach: c.r });
    };
    let along = luck(1) * Math.PI * 2;
    if (joined.length) along = Math.atan2(joined[0]!.z - c.z, joined[0]!.x - c.x);
    // where the chain ends it runs out, and one that stands alone is long as well
    if (joined.length < 2) spur(along + Math.PI + (luck(2) - 0.5) * 0.9, 0.82, 0.25 + luck(3) * 0.3, 11);
    if (!joined.length) spur(along + (luck(4) - 0.5) * 0.7, 0.82, 0.3 + luck(5) * 0.4, 12);
    // and to the side
    const side = luck(6) < 0.5 ? 1 : -1;
    if (c.r > 1.6) spur(along + side * (1.1 + luck(7) * 0.9), 0.75, 0.12 + luck(8) * 0.15, 13);
    if (c.r > 4) spur(along - side * (1.0 + luck(9) * 0.9), 0.8, 0.12 + luck(10) * 0.15, 14);
  }
  return ridges;
}

/** How high the mountain is here; `inside`: how far it is to the foot. */
export function nearRidge(ridges: Ridge[], x: number, z: number, inside: number): number {
  if (inside <= 0) return 0;
  // no ridge is straight
  const px = x + (noise(x * 0.55 + 60, z * 0.55) - 0.5) * 1.5 + (noise(x * 1.7, z * 1.7 + 60) - 0.5) * 0.4;
  const pz = z + (noise(x * 0.55, z * 0.55 + 90) - 0.5) * 1.5 + (noise(x * 1.7 + 90, z * 1.7) - 0.5) * 0.4;
  let [near, sum, weight, wide] = [Infinity, 0, 0, 0];
  for (const { ax, az, bx, bz, a, b, reach } of ridges) {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
    // it counts less and less towards its end
    const fade = 1 - d / (reach + 1.2);
    if (fade <= 0) continue;
    if (d < near) [near, wide] = [d, reach];
    const w = (fade * fade) / (d * d + 0.12) ** 2;
    [sum, weight] = [sum + w * (a + (b - a) * t), weight + w];
  }
  if (!weight) return 0;
  // 1 on the ridge, 0 at the foot
  const up = inside / (inside + near);
  const uneven = 0.6 + 0.5 * noise(x * 0.33 + 5, z * 0.33) + 0.26 * crest(x * 0.6, z * 0.6 + 30);
  // a wide mountain has low foothills, so that it is no dome
  const hollow = 1.1 + 0.9 * Math.min(1, Math.max(0, (wide - 2.5) / 3));
  return Math.min(TALLEST, (sum / weight) * uneven * up ** hollow * Math.min(1, inside / 0.25 + 0.3));
}
