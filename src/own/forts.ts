import type { Builder, Surface } from './builder';
import { keg, turned, wheel } from './models';
import { archedDoor, chimney, doorAt, eachWall, flag, gabledVolume, windowAt } from './parts';

/** Star forts of the age of gunpowder, low and wide, on ground of 5 by 5. Cannonballs find no tall wall, and no corner is out of sight. */
type P2 = [x: number, z: number];
type P3 = [number, number, number];
const TOP = 0.62;
/** Half of the yard in the middle. */
const YARD = 1.02;

/** One corner, from one curtain to the next one, against the clock as seen from above; `inner`: what lies behind each point on the edge of the yard. */
const BASTION: { at: P2; inner: P2 }[] = [
  { at: [1.52, 0.78], inner: [YARD, 0.62] }, { at: [2.02, 0.92], inner: [YARD, YARD] }, { at: [2.42, 2.42], inner: [YARD, YARD] }, { at: [0.92, 2.02], inner: [YARD, YARD] }, { at: [0.78, 1.52], inner: [0.62, YARD] },
];
const turnedBy = ([x, z]: P2, quarter: number): P2 => [[x, z], [-z, x], [-x, -z], [z, -x]][quarter] as P2;
export const OUTLINE = [0, 1, 2, 3].flatMap((q) => BASTION.map(({ at, inner }) => ({ at: turnedBy(at, q), inner: turnedBy(inner, q) })));

const lift = ([x, z]: P2, y: number): P3 => [x, y, z];
const between = ([ax, az]: P2, [bx, bz]: P2, t: number): P2 => [ax + (bx - ax) * t, az + (bz - az) * t];

function gun(b: Builder): void {
  for (const x of [-0.1, 0.1]) b.at(x, 0.09, 0, Math.PI / 2, () => wheel(b, 0.09));
  b.beam('timber', [0, 0.09, 0.02], [0, 0.03, -0.3], 0.06);
  turned(b, 'bronze', [0, 0.13, -0.16], [[0, 0.03], [0.02, 0.055], [0.2, 0.046], [0.44, 0.034], [0.46, 0.044], [0.49, 0.044]], true, 10);
}

function starFort(b: Builder, wall: Surface, cover: Surface, plaster: Surface): void {
  const n = OUTLINE.length;
  // a dry ditch all around, only hinted at
  for (let i = 0; i < n; i++) {
    const [p, q] = [OUTLINE[i]!, OUTLINE[(i + 1) % n]!];
    const slope = (o: typeof p) => between(o.inner, o.at, 0.955); // the walls lean back
    const [low, high] = [[p.at, q.at], [slope(p), slope(q)]] as [[P2, P2], [P2, P2]];
    b.quad(wall, [lift(low[1], 0), lift(low[0], 0), lift(high[0], TOP), lift(high[1], TOP)]);
    // the round moulding below the parapet
    b.beam('ashlar', lift(high[0], TOP), lift(high[1], TOP), 0.055, 1.15);
    const [crest, walk] = [(o: typeof p) => between(o.inner, o.at, 0.9), (o: typeof p) => between(o.inner, o.at, 0.7)];
    b.quad(wall, [lift(high[1], TOP), lift(high[0], TOP), lift(crest(p), TOP + 0.13), lift(crest(q), TOP + 0.13)], { shade: 1.05 });
    b.quad('turf', [lift(crest(q), TOP + 0.13), lift(crest(p), TOP + 0.13), lift(walk(p), TOP - 0.06), lift(walk(q), TOP - 0.06)]);
    const same = Math.hypot(p.inner[0] - q.inner[0], p.inner[1] - q.inner[1]) < 0.01;
    if (same) b.triangle('earth', [lift(walk(q), TOP - 0.06), lift(walk(p), TOP - 0.06), lift(p.inner, TOP - 0.06)], 1.1);
    else {
      b.quad('earth', [lift(walk(q), TOP - 0.06), lift(walk(p), TOP - 0.06), lift(p.inner, TOP - 0.06), lift(q.inner, TOP - 0.06)], { shade: 1.1 });
      b.quad(wall, [lift(q.inner, TOP - 0.06), lift(p.inner, TOP - 0.06), lift(p.inner, 0), lift(q.inner, 0)], { shade: 0.92 });
    }
  }
  b.box('stone', 0, 0, 0, 2 * YARD, 0.02, 2 * YARD, 0.95);
  // three guns in every bastion, two of them along the walls
  for (let q = 0; q < 4; q++) b.at(0, 0, 0, (q * Math.PI) / 2, () => {
    for (const [x, z, turn] of [[1.78, 1.78, Math.PI / 4], [1.7, 1.1, Math.PI / 2], [1.1, 1.7, 0]] as const) b.at(x, TOP - 0.06, z, turn, () => gun(b));
  });
  // the gate in the front, with the arms of the side, and a bridge over the ditch
  b.at(0, 0, 1.5, 0, () => {
    b.box('ashlar', 0, 0, -0.1, 0.72, TOP + 0.28, 0.3, 1.05);
    b.triangle('ashlar', [[-0.4, TOP + 0.28, 0.06], [0.4, TOP + 0.28, 0.06], [0, TOP + 0.48, 0.06]], 1.1);
    b.triangle('ashlar', [[0.4, TOP + 0.28, -0.26], [-0.4, TOP + 0.28, -0.26], [0, TOP + 0.48, -0.26]], 1.1);
    for (const side of [1, -1]) b.quad(cover, side > 0 ? [[0.42, TOP + 0.27, 0.08], [0.42, TOP + 0.27, -0.28], [0, TOP + 0.5, -0.28], [0, TOP + 0.5, 0.08]] : [[-0.42, TOP + 0.27, -0.28], [-0.42, TOP + 0.27, 0.08], [0, TOP + 0.5, 0.08], [0, TOP + 0.5, -0.28]]);
    b.at(0, 0, 0.052, 0, () => {
      archedDoor(b, 0, 0.32, 0.5);
      for (const x of [-0.28, 0.28]) b.box('ashlar', x, 0, 0.02, 0.09, TOP + 0.25, 0.05, 1.15);
      b.box('team', 0, 0.62, 0.012, 0.2, 0.2, 0.02);
    });
    b.box('planks', 0, 0.01, 0.48, 0.4, 0.04, 0.85);
    for (const x of [-0.2, 0.2]) { b.beam('timber', [x, 0.2, 0.1], [x, 0.2, 0.88], 0.025); for (const z of [0.12, 0.5, 0.88]) b.beam('timber', [x, 0, z], [x, 0.21, z], 0.03); }
  });
  // quarters of the garrison
  b.at(0, 0.02, -0.62, 0, () => {
    gabledVolume(b, { length: 1.5, depth: 0.52, wall: 0.56, roof: 0.36, cover, walls: plaster, overhang: 0.05 });
    eachWall(b, 1.5, 0.52, (_, side) => {
      if (side !== 'front') return;
      for (const x of [-0.58, -0.3, 0.3, 0.58]) for (const y of [0.1, 0.34]) windowAt(b, x, y, 0.08, 0.13, 'team');
      doorAt(b, 0, 0.17, 0.3);
    });
    for (const x of [-0.45, 0.45]) chimney(b, x, -0.05, 1.02);
  });
  // powder under a thick roof, kegs beside it, cannonballs in a pile
  b.at(0.66, 0.02, 0.45, Math.PI / 2, () => {
    b.box('stone', 0, 0, 0, 0.52, 0.24, 0.42);
    turned(b, 'stone', [0, 0.2, -0.24], [[0, 0.22], [0.48, 0.22]], true, 12);
    b.at(0, 0, -0.21, Math.PI, () => doorAt(b, 0, 0.15, 0.24));
  });
  for (const [x, z] of [[-0.62, 0.2], [-0.78, 0.36], [-0.56, 0.42]] as const) keg(b, [x, 0.02, z], 0.2);
  for (const [layer, count] of [[0, 3], [1, 2], [2, 1]] as const) for (let i = 0; i < count; i++) for (let k = 0; k < count; k++) {
    const [x, z, y] = [-0.68 + (i - (count - 1) / 2) * 0.075, 0.74 + (k - (count - 1) / 2) * 0.075, 0.022 + layer * 0.053];
    turned(b, 'pitch', [x, y, z], [[0, 0.012], [0.018, 0.034], [0.037, 0.037], [0.056, 0.034], [0.074, 0.01]], false, 8);
  }
  flag(b, 0.2, 0.02, 0.35, 1.45);
}

export const FORT_MODELS: Record<string, (b: Builder) => void> = {
  fort_brick: (b) => starFort(b, 'brick', 'slate', 'plaster'),
  fort_ashlar: (b) => starFort(b, 'ashlar', 'slate', 'plaster'),
  fort_stone: (b) => starFort(b, 'stone', 'tile', 'plaster'),
  fort_red: (b) => starFort(b, 'brick', 'tile', 'ochre'),
};
export const FORTS: Record<string, string> = {
  england: 'fort_brick', france: 'fort_ashlar', habsburg: 'fort_red', sweden: 'fort_stone', swiss: 'fort_stone', scots: 'fort_stone', poland: 'fort_red', hussites: 'fort_red', ottomans: 'fort_ashlar',
};
