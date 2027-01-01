/** Railways: a line joins two stations, and one train goes to and fro. Whole numbers only, both computers have to agree. */
import { PathGrid } from './paths';
import { RAIL, SCALE, TICKS_PER_SECOND } from './rules';

type Point = [x: number, z: number];
export interface Stop { x: number; z: number; halfX: number; halfZ: number; turns: number }

/** Kept with the station the line begins at. */
export interface Line {
  /** The station at the other end. */
  to: number;
  /** From the far end of the first platform to the far end of the other one. */
  way: Point[];
  /** Where the front of the engine is, counted along the way. */
  at: number;
  /** To the other station (1) or back (-1). */
  dir: 1 | -1;
  /** Ticks until it leaves. */
  wait: number;
  /** So many ticks it has been standing on the way, because something is in front of it. */
  held?: number;
  /** With a gun wagon: the tick of its last shot. */
  gun?: number;
  /** Where the rails are blown up, counted along the way, and how much of the work is done. */
  broken?: { at: number; work: number }[];
}

const length = (a: Point, b: Point): number => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]));
export const longOf = (way: Point[]): number => way.slice(1).reduce((sum, p, i) => sum + length(way[i]!, p), 0);

/** Both ends of the rails in front of a platform; stations stand square, so everything stays whole. */
export function endsOf({ x, z, turns }: Stop): [Point, Point] {
  const [along, out] = [2 * SCALE, RAIL.front];
  const place = (a: number): Point => {
    switch (((turns % 4) + 4) % 4) {
      case 0: return [x + a, z + out];
      case 1: return [x + out, z - a];
      case 2: return [x - a, z - out];
      default: return [x - out, z + a];
    }
  };
  return [place(-along), place(along)];
}

/** Straight on for a bit, so that the curve does not begin on the platform. */
const lead = (from: Point, end: Point, far: number): Point => [end[0] + Math.sign(end[0] - from[0]) * far, end[1] + Math.sign(end[1] - from[1]) * far];

/** The shortest line between two stations over free ground, or null. */
export function layRails(a: Stop, b: Stop, free: PathGrid, halfSize: number): Point[] | null {
  let [best, least]: [Point[] | null, number] = [null, Infinity];
  /** Does the way go back at this corner? No train gets round there, so it is only for want of something better. */
  const isBack = (p: Point, q: Point, r: Point) => (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]) < 0;
  const [ends, others] = [endsOf(a), endsOf(b)];
  for (const i of [0, 1] as const) for (const k of [0, 1] as const) {
    const [start, out] = [ends[1 - i as 0 | 1], ends[i]];
    const [into, last] = [others[k], others[1 - k as 0 | 1]];
    const [from, to] = [lead(start, out, RAIL.lead), lead(last, into, RAIL.lead)];
    if ([from, to].some(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) > halfSize - SCALE / 2)) continue;
    // right at the station the ground counts as taken by itself
    if (!free.sees(...lead(start, out, SCALE), ...from) || !free.sees(...lead(last, into, SCALE), ...to) || !free.connected(...from, ...to)) continue;
    const path = free.find(...from, ...to).path;
    const end = path.at(-1)!;
    if (end[0] !== to[0] || end[1] !== to[1]) continue;
    const way = [start, out, from, ...path, into, last];
    const bends = way.filter((q, n) => n > 0 && n + 1 < way.length && isBack(way[n - 1]!, q, way[n + 1]!)).length;
    const cost = longOf(way) + bends * 40 * SCALE;
    if (cost < least) [best, least] = [way, cost];
  }
  return best;
}

/** The place so far along the way. */
export function spotOn(way: Point[], at: number): Point {
  let left = Math.max(0, at);
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1]!, way[i]!];
    const long = length(a, b);
    if (left <= long && long) return [a[0] + Math.trunc(((b[0] - a[0]) * left) / long), a[1] + Math.trunc(((b[1] - a[1]) * left) / long)];
    left -= long;
  }
  return way.at(-1)!;
}

/** The place on the rails that is nearest to this point, if it is near enough and not at a platform. */
export function nearestOn(way: Point[], x: number, z: number, reach: number): number | null {
  const [long, step] = [longOf(way), SCALE / 4];
  let [best, away] = [-1, reach];
  for (let at = RAIL.platform; at <= long - RAIL.platform; at += step) {
    const [px, pz] = spotOn(way, at);
    const far = Math.floor(Math.sqrt((px - x) ** 2 + (pz - z) ** 2));
    if (far < away) [best, away] = [at, far];
  }
  return best < 0 ? null : best;
}

/** Is there a gap under the train or right in front of it? */
export function meetsGap({ broken, at, dir }: Line): boolean {
  const [from, to] = dir > 0 ? [at - RAIL.train, at + RAIL.brake] : [at - RAIL.train - RAIL.brake, at];
  return !!broken?.some((gap) => gap.at + RAIL.gap > from && gap.at - RAIL.gap < to);
}

const stretch = ({ way }: Line, from: number, to: number): Point[] => {
  const [first, last] = [Math.max(0, from), Math.min(longOf(way), to)];
  const steps = Math.max(1, Math.ceil((last - first) / (SCALE / 2)));
  return first > last ? [] : Array.from({ length: steps + 1 }, (_, i) => spotOn(way, first + Math.trunc(((last - first) * i) / steps)));
};
/** Where the train is, from one end to the other. */
export const bodyOf = (line: Line): Point[] => stretch(line, line.at - RAIL.train, line.at);
/** The next stretch in front of it, whichever way it goes. */
export const aheadOf = (line: Line, far: number): Point[] => (line.dir > 0 ? stretch(line, line.at, line.at + far) : stretch(line, line.at - RAIL.train - far, line.at - RAIL.train));

/** One tick; true when it has just arrived at the end it was going to. */
export function run(line: Line): 'left' | 'arrived' | null {
  if (line.wait > 0) return --line.wait ? null : 'left';
  const [first, last] = [RAIL.train, longOf(line.way)];
  line.at = Math.max(first, Math.min(last, line.at + line.dir * RAIL.pace));
  if (line.at !== (line.dir > 0 ? last : first)) return null;
  line.dir = line.dir > 0 ? -1 : 1;
  line.wait = RAIL.stop * TICKS_PER_SECOND;
  return 'arrived';
}

/** Does the box touch the rails? */
export function onRails(way: Point[], x: number, z: number, halfX: number, halfZ: number): boolean {
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1]!, way[i]!];
    const steps = Math.max(1, Math.ceil(length(a, b) / (SCALE / 4)));
    for (let k = 0; k <= steps; k++) {
      const [px, pz] = [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps];
      if (Math.abs(px - x) < halfX + RAIL.wide && Math.abs(pz - z) < halfZ + RAIL.wide) return true;
    }
  }
  return false;
}
