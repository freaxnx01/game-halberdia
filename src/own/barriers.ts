import type { Builder } from './builder';

type P3 = [number, number, number];

/** So high stands who has climbed a rampart. */
export const RAMPART_TOP = 0.42;

/** One log, not quite straight, with its point. */
function log(b: Builder, x: number, z: number, high: number, r = 0.055): void {
  const [dx, dz] = [(b.random() - 0.5) * 0.03, (b.random() - 0.5) * 0.03];
  b.beam('bark', [x, -0.05, z], [x + dx, high, z + dz], r * 2, 0.85 + b.random() * 0.35);
  point(b, [x + dx, high, z + dz], [0, 0.12, 0], r);
}

/** Where the axe has been the wood is light. */
function point(b: Builder, [x, y, z]: P3, [ux, uy, uz]: P3, r: number): void {
  const tip: P3 = [x + ux, y + uy, z + uz];
  const ring: P3[] = [[x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r], [x - r, y, z - r]];
  ring.forEach((c, i) => b.triangle('timber', [c, ring[(i + 1) % 4]!, tip], 1.35));
}

/** All straight pieces lie along z, half a unit to both sides. */
function palisade(b: Builder): void {
  for (let i = 0; i < 9; i++) log(b, 0, -0.5 + (i + 0.5) / 9, 0.72 + b.random() * 0.1);
  for (const y of [0.2, 0.55]) b.beam('timber', [-0.075, y, -0.5], [-0.075, y, 0.5], 0.045, 0.9);
  for (const z of [-0.3, 0.22]) b.beam('timber', [-0.36, 0, z], [-0.06, 0.52, z], 0.045, 0.85);
}

function palisadePost(b: Builder): void {
  for (const [x, z] of [[0, 0], [0.09, 0.05], [-0.08, 0.06], [0.03, -0.1]] as const) log(b, x, z, 0.84 + b.random() * 0.08, 0.06);
  b.box('timber', 0, 0.5, 0, 0.27, 0.05, 0.27, 0.8);
}

/** Half the width at a height. */
const SLOPE: [number, number][] = [[0.5, 0], [0.42, 0.2], [0.3, 0.36], [0.2, RAMPART_TOP]];

function rampart(b: Builder): void {
  for (const side of [-1, 1]) for (let i = 0; i + 1 < SLOPE.length; i++) {
    const [[w, y], [w2, y2]] = [SLOPE[i]!, SLOPE[i + 1]!];
    const face: [P3, P3, P3, P3] = [[side * w, y, side * 0.5], [side * w, y, -side * 0.5], [side * w2, y2, -side * 0.5], [side * w2, y2, side * 0.5]];
    b.quad('earth', face, { shade: 1 - i * 0.07 });
  }
  // the cut ends, seen only in its picture
  for (const end of [-1, 1]) for (let i = 0; i + 1 < SLOPE.length; i++) {
    const [[w, y], [w2, y2]] = [SLOPE[i]!, SLOPE[i + 1]!];
    b.quad('earth', [[-end * w, y, end * 0.499], [end * w, y, end * 0.499], [end * w2, y2, end * 0.499], [-end * w2, y2, end * 0.499]], { shade: 0.8 });
  }
  b.box('planks', 0, RAMPART_TOP - 0.015, 0, 0.3, 0.02, 1, 0.75);
  // a row of short stakes keeps the earth from sliding
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) b.beam('bark', [side * 0.24, 0.3, -0.4 + i * 0.2], [side * 0.22, 0.47 + b.random() * 0.03, -0.4 + i * 0.2], 0.035, 0.9 + b.random() * 0.2);
    b.beam('timber', [side * 0.245, 0.4, -0.5], [side * 0.245, 0.4, 0.5], 0.03, 0.8);
  }
}

function rampartPost(b: Builder): void {
  const sides = 12;
  const at = (i: number, [r, y]: [number, number]): P3 => [Math.cos((i * 2 * Math.PI) / sides) * r, y, -Math.sin((i * 2 * Math.PI) / sides) * r];
  for (let k = 0; k + 1 < SLOPE.length; k++) for (let i = 0; i < sides; i++) b.quad('earth', [at(i, SLOPE[k]!), at(i + 1, SLOPE[k]!), at(i + 1, SLOPE[k + 1]!), at(i, SLOPE[k + 1]!)], { shade: 1 - k * 0.07 });
  for (let i = 0; i < sides; i++) b.triangle('earth', [at(i, SLOPE[3]!), at(i + 1, SLOPE[3]!), [0, RAMPART_TOP, 0]], 0.9);
}

/** Leaning out to one side from a hole with trodden earth around it. */
function stake(b: Builder, x: number, z: number, lean: P3, r = 0.028): void {
  const wobble = (b.random() - 0.5) * 0.09;
  const top: P3 = [x + lean[0] + wobble * (lean[0] ? 0.4 : 1), lean[1] * (0.9 + b.random() * 0.2), z + lean[2] + wobble * (lean[0] ? 1 : 0.4)];
  b.beam('bark', [x, -0.04, z], top, r * 2, 0.95 + b.random() * 0.35);
  const long = Math.hypot(top[0] - x, top[1], top[2] - z);
  point(b, top, [((top[0] - x) / long) * 0.12, (top[1] / long) * 0.12, ((top[2] - z) / long) * 0.12], r);
  b.box('earth', x, 0, z, 0.13, 0.03, 0.13, 0.85 + b.random() * 0.2);
}

function stakes(b: Builder): void {
  for (let i = 0; i < 4; i++) {
    stake(b, -0.12, -0.42 + i * 0.25, [0.3, 0.42, 0]);
    stake(b, 0.12, -0.3 + i * 0.25, [-0.3, 0.42, 0]);
  }
}

function stakesPost(b: Builder): void {
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) stake(b, x * 0.06, z * 0.06, [x * 0.26, 0.4, z * 0.26]);
}

/** Spikes of iron scattered on the ground; each stands on three and points up with the fourth. */
function caltrops(b: Builder): void {
  for (let i = 0; i < 15; i++) {
    // scattered evenly, but in no rows
    const [x, z] = [((i * 0.618 + 0.09) % 1) * 0.92 - 0.46, ((i * 0.381 + (i % 5) * 0.21) % 1) * 0.92 - 0.46];
    const turn = i * 1.7;
    const size = 0.036 + (i % 3) * 0.005;
    const heart: P3 = [x, size * 0.45, z];
    b.beam('steel', heart, [x + Math.sin(turn) * 0.006, size * 1.55, z], 0.008, i % 2 ? 0.55 : 0.8);
    for (let k = 0; k < 3; k++) {
      const a = turn + (k * 2 * Math.PI) / 3;
      b.beam('steel', heart, [x + Math.cos(a) * size, 0.004, z + Math.sin(a) * size], 0.008, k ? 0.5 : 0.7);
    }
  }
}

/** One strand from post to post that sags a little, with its barbs. */
function strand(b: Builder, from: P3, to: P3, sag = 0.02): void {
  const at = (t: number): P3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  for (let i = 0; i < 4; i++) b.beam('steel', at(i / 4), at((i + 1) / 4), 0.011, 0.62);
  for (let i = 0; i < 4; i++) {
    const [x, y, z] = at((i + 0.5) / 4);
    const [u, v] = [0.022, 0.022 * (i % 2 ? 1 : -1)];
    b.beam('steel', [x - u, y - v, z], [x + u, y + v, z], 0.009, 0.8);
  }
}
/** Three rows of posts, wire along each of them and crosswise between them. */
function wire(b: Builder): void {
  const rows = [[-0.26, 0.26], [0, 0.4], [0.26, 0.26]] as const;
  for (const [x, high] of rows) for (const z of [-0.25, 0.25]) log(b, x, z, high, 0.02);
  for (const [x, high] of rows) for (const y of high > 0.3 ? [0.38, 0.2] : [0.24, 0.1]) strand(b, [x, y, -0.5], [x, y, 0.5], 0.03);
  for (const side of [-1, 1]) for (const z of [-0.5, 0]) {
    strand(b, [0, 0.38, z], [side * 0.26, 0.12, z + 0.5]);
    strand(b, [side * 0.26, 0.24, z], [0, 0.18, z + 0.5]);
  }
}
function wirePost(b: Builder): void {
  log(b, 0, 0, 0.4, 0.022);
  for (let i = 0; i < 4; i++) {
    const [x, z] = [Math.sin((i * Math.PI) / 2 + 0.6) * 0.3, Math.cos((i * Math.PI) / 2 + 0.6) * 0.3];
    log(b, x, z, 0.24, 0.018);
    strand(b, [0, 0.38, 0], [x, 0.22, z]);
    strand(b, [x, 0.12, z], [-z, 0.12, x]);
  }
}

/** The water of a moat, a hand above the ground, which cannot be cut open. */
const MOAT_WATER = 0.045;
function moat(b: Builder): void {
  b.box('pool', 0, 0, 0, 1, MOAT_WATER, 1, 0.8);
}
/** The bank on one side of it, towards -z: grass outside, wet earth and a row of stakes inside. */
function moatRim(b: Builder): void {
  const n = 5;
  const top = Array.from({ length: n + 1 }, (_, i): P3 => [-0.5 + i / n, 0.1 + (i % n ? b.random() * 0.03 : 0.012), -0.47 + (i % n ? (b.random() - 0.5) * 0.05 : 0)]);
  for (let i = 0; i < n; i++) {
    const [p, q] = [top[i]!, top[i + 1]!];
    b.quad('earth', [[p[0], 0.02, -0.33], [q[0], 0.02, -0.33], q, p], { shade: 0.72 });
    b.quad('turf', [p, q, [q[0], -0.03, -0.68], [p[0], -0.03, -0.68]], { shade: 0.72 });
  }
  for (let i = 0; i < 4; i++) {
    const x = -0.4 + i * 0.26 + b.random() * 0.05;
    b.beam('bark', [x, 0, -0.35], [x + 0.01, 0.11 + b.random() * 0.03, -0.37], 0.03, 0.8 + b.random() * 0.3);
  }
  for (let i = 0; i < 3; i++) {
    const [x, z] = [-0.42 + b.random() * 0.84, -0.6 + b.random() * 0.06];
    for (let k = 0; k < 4; k++) b.beam('green', [x + k * 0.012, 0.03, z], [x + (k - 1.5) * 0.035, 0.12 + b.random() * 0.06, z + (b.random() - 0.5) * 0.05], 0.01, 0.8 + b.random() * 0.4);
  }
}

/** Lies along z like a gate, so one walks over it along x. The frame stands on the side of -x; the deck is a part of its own. */
function drawbridge(b: Builder): void {
  b.box('pool', 0, 0, 0, 1, MOAT_WATER, 2, 0.8);
  for (const side of [0, 1]) for (const z of [-0.5, 0.5]) b.at(0, 0, z, side ? Math.PI / 2 : -Math.PI / 2, () => moatRim(b));
  // abutments of stone on both banks
  for (const x of [-0.5, 0.5]) b.box('ashlar', x, -0.02, 0, 0.26, 0.15, 0.92, 0.95);
  for (const z of [-0.42, 0.42]) {
    b.box('timber', -0.52, 0, z, 0.11, 1.2, 0.11, 1.05);
    b.beam('timber', [-0.86, 0, z], [-0.55, 0.62, z], 0.07, 0.9);
    // the arm the chain hangs from
    b.beam('timber', [-0.78, 1.17, z], [-0.1, 1.24, z], 0.075, 1.1);
  }
  b.box('timber', -0.52, 1.16, 0, 0.12, 0.1, 1.02, 1.1);
  b.box('planks', -0.52, 0.86, 0, 0.05, 0.28, 0.72, 0.9);
  b.box('team', -0.49, 0.89, 0, 0.012, 0.22, 0.2, 1.1);
}
/** Its hinge is at the origin; it reaches out to +x. */
function drawbridgeDeck(b: Builder): void {
  for (let i = 0; i < 9; i++) b.box('planks', 0.05 + i * 0.104, 0, 0, 0.096, 0.045, 0.74, 0.8 + b.random() * 0.35);
  for (const z of [-0.3, 0.3]) b.box('timber', 0.46, -0.04, z, 0.96, 0.05, 0.07, 0.8);
  for (const z of [-0.36, 0.36]) b.box('timber', 0.46, 0.04, z, 0.94, 0.05, 0.035, 1.15);
}

export const BARRIER_MODELS: Record<string, (b: Builder) => void> = { palisade, palisade_post: palisadePost, rampart, rampart_post: rampartPost, stakes, stakes_post: stakesPost, caltrops, caltrops_post: caltrops, wire, wire_post: wirePost, moat, moat_post: moat, moat_rim: moatRim, moat_shown: (b) => { moat(b); for (const side of [-1, 1]) b.at(0, 0, 0, side < 0 ? 0 : Math.PI, () => moatRim(b)); }, drawbridge, drawbridge_deck: drawbridgeDeck };
