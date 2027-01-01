import { Color } from 'three';
import type * as THREE from 'three';
import { Sculptor, type Ring, type Skin, type Weights } from './sculptor';
import { BASKET, type Fighting } from './motions';
import { isWinter } from '../season';
import type { Machine, P3 } from './skeleton';

const SKIN = 0xdba27c;
const HAIR = [0x4a2f1c, 0x6b4526, 0x2e2018];
const LEATHER = 0x5e3d22;
const WOOD = 0x7a5230;
const STEEL = 0xb4bac2;
const MAIL = 0x8c9199;
const LINEN = 0xd9ccae;

export interface FigureSpec {
  fighting: Fighting;
  mounted?: boolean;
  /** The gun and its two men come with a horse. */
  drawn?: boolean;
  /** Comes on a bicycle. */
  cycle?: boolean;
  machine?: Machine;
  /** How the two men serve a gun that needs no burning match. */
  crew?: 'maxim' | 'breech';
  sculpt: (s: Sculptor) => void;
}

/** Who has something on the back already: a cape, wings or a quiver. */
const wrapped = new WeakSet<Sculptor>();
const between = (a: string, b: string, t = 0.5): Weights => [[a, 1 - t], [b, t]];
const mirrored = (draw: (side: 'L' | 'R', x: number) => void): void => { draw('L', 1); draw('R', -1); };

function legs(s: Sculptor, hose: number, boots: number): void {
  mirrored((side, x) => {
    const [thigh, shin, foot] = [`thigh${side}`, `shin${side}`, `foot${side}`];
    const c = x * 0.1;
    s.tube([
      { at: [c * 0.75, 0.96, 0], r: [0.07, 0.085], on: between('hips', thigh) },
      { at: [c * 0.95, 0.8, 0], r: [0.08, 0.09], on: thigh },
      { at: [c, 0.6, 0.005], r: [0.066, 0.074], on: thigh },
      { at: [c, 0.5, 0.012], r: [0.058, 0.064], on: between(thigh, shin) },
      { at: [c, 0.38, -0.012], r: [0.058, 0.068], on: shin },
    ], { colour: hose });
    s.tube([
      { at: [c, 0.42, -0.01], r: [0.069, 0.078], on: shin },
      { at: [c, 0.34, -0.014], r: [0.064, 0.074], on: shin },
      { at: [c, 0.16, -0.008], r: [0.045, 0.05], on: shin },
      { at: [c, 0.08, -0.005], r: [0.045, 0.056], on: between(shin, foot) },
    ], { fabric: 'plain', colour: boots });
    s.tube([
      { at: [c, 0.045, -0.075], r: [0.02, 0.03] }, { at: [c, 0.05, -0.05], r: [0.042, 0.048] },
      { at: [c, 0.05, 0.05], r: [0.048, 0.046] }, { at: [c, 0.032, 0.15], r: [0.042, 0.03] }, { at: [c, 0.028, 0.19], r: [0.012, 0.014] },
    ], { fabric: 'plain', colour: boots, on: foot });
  });
}

function trunk(s: Sculptor, skin: Skin, girth = 1): void {
  s.tube([
    { at: [0, 0.9, 0], r: [0.165 * girth, 0.115 * girth], on: 'hips' },
    { at: [0, 1.02, 0], r: [0.15 * girth, 0.105 * girth], on: 'hips' },
    { at: [0, 1.14, 0.004], r: [0.155 * girth, 0.112 * girth], on: between('hips', 'chest', 0.7) },
    { at: [0, 1.3, 0.008], r: [0.182 * girth, 0.126 * girth], on: 'chest' },
    { at: [0, 1.41, 0], r: [0.18 * girth, 0.108 * girth], on: 'chest' },
    { at: [0, 1.475, -0.004], r: [0.1, 0.075], on: 'chest' },
    { at: [0, 1.5, 0], r: [0.055, 0.055], on: 'chest' },
  ], { sides: 10, ...skin });
}

/** Lower part of a tunic; follows both thighs a little. */
function skirt(s: Sculptor, skin: Skin, length: number, flare = 1): void {
  const follow = (share: number) => (p: THREE.Vector3): Weights => {
    const left = Math.min(1, Math.max(0, 0.5 + p.x * 4));
    return [['hips', 1 - share], ['thighL', share * left], ['thighR', share * (1 - left)]];
  };
  const rings: Ring[] = [0, 0.33, 0.66, 1].map((k) => ({ at: [0, 1.02 - (length + 0.08) * k, 0], r: [(0.155 + 0.075 * k) * flare, (0.11 + 0.085 * k) * flare] }));
  s.tube(rings, { sides: 10, ...skin, on: (p) => follow(0.72 * Math.min(1, Math.max(0, (1.0 - p.y) / 0.35)))(p) });
}

function belt(s: Sculptor): void {
  s.tube([{ at: [0, 1.055, 0], r: [0.166, 0.12] }, { at: [0, 1.015, 0], r: [0.168, 0.122] }], { fabric: 'plain', colour: 0x3a2616, on: 'hips', sides: 10 });
  s.bar([0, 1.055, 0.124], [0, 1.015, 0.126], 0.02, 0.008, { fabric: 'steel', colour: 0xc9a54e, on: 'hips' });
}

function arms(s: Sculptor, upper: Skin, lower: Skin, thick = 1): void {
  mirrored((side, x) => {
    const [arm, fore, hand] = [`arm${side}`, `fore${side}`, `hand${side}`];
    s.tube([
      { at: [x * 0.14, 1.455, 0], r: [0.02, 0.05], on: 'chest' },
      { at: [x * 0.195, 1.43, 0], r: [0.062 * thick, 0.07 * thick], on: between('chest', arm, 0.75) },
      { at: [x * 0.222, 1.34, 0], r: [0.056 * thick, 0.064 * thick], on: arm },
      { at: [x * 0.23, 1.2, 0], r: [0.047 * thick, 0.053 * thick], on: arm },
      { at: [x * 0.23, 1.13, 0], r: [0.045 * thick, 0.05 * thick], on: between(arm, fore) },
    ], upper);
    s.tube([
      { at: [x * 0.23, 1.15, 0], r: [0.044 * thick, 0.049 * thick], on: between(arm, fore) },
      { at: [x * 0.23, 1.06, 0], r: [0.045 * thick, 0.049 * thick], on: fore },
      { at: [x * 0.23, 0.9, 0.006], r: [0.033 * thick, 0.036 * thick], on: fore },
    ], lower);
    s.tube([
      { at: [x * 0.23, 0.905, 0.006], r: [0.026, 0.03], on: hand }, { at: [x * 0.23, 0.86, 0.012], r: [0.026, 0.042], on: hand },
      { at: [x * 0.23, 0.81, 0.016], r: [0.022, 0.036], on: hand }, { at: [x * 0.23, 0.79, 0.016], r: [0.006, 0.01], on: hand },
    ], { fabric: 'plain', colour: SKIN, sides: 6 });
  });
}

/** Head with hair; the face is painted with vertex colours. */
function head(s: Sculptor, hair: number, beard: boolean, paint?: number): void {
  const front = (a: number) => Math.cos(a);
  s.tube([
    { at: [0, 1.46, 0], r: [0.05, 0.052], on: between('chest', 'head') },
    { at: [0, 1.545, 0.006], r: [0.052, 0.058] },
    { at: [0, 1.57, 0.018], r: [0.062, 0.078] },
    { at: [0, 1.615, 0.012], r: [0.076, 0.092] },
    { at: [0, 1.665, 0.008], r: [0.08, 0.097] },
    { at: [0, 1.715, 0.002], r: [0.076, 0.092] },
    { at: [0, 1.755, -0.004], r: [0.052, 0.064] },
    { at: [0, 1.772, -0.006], r: [0.006, 0.008] },
  ], {
    fabric: 'plain', on: 'head', sides: 12,
    colour: (a, k) => {
      if (k <= 1) return SKIN;
      if (k >= 6 || front(a) < (k >= 5 ? 0.9 : 0.15)) return hair;
      if (beard && k <= 3) return hair;
      // one half of the face
      if (paint !== undefined && Math.sin(a) > 0.1) return paint;
      return k === 4 ? 0xb98160 : SKIN;
    },
  });
  s.bar([0, 1.665, 0.1], [0, 1.625, 0.122], 0.012, 0.014, { fabric: 'plain', colour: 0xd49c78, on: 'head' });
}

/** A beard for the men, and a smooth face for the boys, who are drawn with the same figure. */
function grownHead(s: Sculptor, hair: number, beard: boolean): void {
  if (!beard) return head(s, hair, false);
  s.as('grown', () => head(s, hair, true));
  s.as('young', () => head(s, hair, false));
}

function hood(s: Sculptor, skin: Skin): void {
  s.tube([
    { at: [0, 1.36, 0], r: [0.215, 0.14], on: 'chest' }, { at: [0, 1.43, 0], r: [0.19, 0.125], on: 'chest' },
    { at: [0, 1.5, -0.006], r: [0.1, 0.092], on: between('chest', 'head') }, { at: [0, 1.545, -0.012], r: [0.078, 0.078], on: 'head' },
  ], { sides: 10, ...skin });
  // open at the front: the rings sit further back than the face
  s.tube([
    { at: [0, 1.545, -0.03], r: [0.082, 0.074] }, { at: [0, 1.62, -0.032], r: [0.092, 0.088] }, { at: [0, 1.7, -0.026], r: [0.093, 0.096] },
    { at: [0, 1.765, -0.02], r: [0.07, 0.08] }, { at: [0, 1.795, -0.045], r: [0.03, 0.04] }, { at: [0, 1.79, -0.09], r: [0.004, 0.004] },
  ], { sides: 10, ...skin, on: 'head' });
}

function kettleHat(s: Sculptor): void {
  s.tube([
    { at: [0, 1.695, 0], r: [0.155, 0.172] }, { at: [0, 1.715, 0], r: [0.1, 0.116] }, { at: [0, 1.76, 0], r: [0.094, 0.11] },
    { at: [0, 1.81, 0], r: [0.062, 0.074] }, { at: [0, 1.83, 0], r: [0.004, 0.004] },
  ], { fabric: 'steel', colour: STEEL, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.694, 0], r: [0.155, 0.172] }, { at: [0, 1.7, 0], r: [0.07, 0.08] }], { fabric: 'steel', colour: 0x4b4f56, on: 'head', sides: 12 });
}

/** Pointed helmet with mail over neck and shoulders. */
function bascinet(s: Sculptor): void {
  s.tube([
    { at: [0, 1.66, -0.004], r: [0.09, 0.104] }, { at: [0, 1.72, -0.006], r: [0.09, 0.106] }, { at: [0, 1.79, -0.018], r: [0.062, 0.074] },
    { at: [0, 1.85, -0.034], r: [0.02, 0.024] }, { at: [0, 1.866, -0.04], r: [0.002, 0.002] },
  ], { fabric: 'steel', colour: STEEL, on: 'head', sides: 10 });
  s.bar([0, 1.71, 0.1], [0, 1.62, 0.118], 0.012, 0.007, { fabric: 'steel', colour: STEEL, on: 'head' });
  s.tube([
    { at: [0, 1.38, 0], r: [0.2, 0.134], on: 'chest' }, { at: [0, 1.45, 0], r: [0.15, 0.115], on: 'chest' },
    { at: [0, 1.53, 0], r: [0.088, 0.086], on: between('chest', 'head') }, { at: [0, 1.59, -0.006], r: [0.088, 0.088], on: 'head' },
    { at: [0, 1.675, -0.012], r: [0.088, 0.09], on: 'head' },
  ], { fabric: 'mail', colour: MAIL, sides: 10 });
}

function strawHat(s: Sculptor): void {
  s.tube([
    { at: [0, 1.7, 0], r: [0.19, 0.2] }, { at: [0, 1.725, 0], r: [0.092, 0.106] }, { at: [0, 1.79, 0], r: [0.076, 0.088] }, { at: [0, 1.805, 0], r: [0.004, 0.004] },
  ], { colour: 0xd8b566, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.699, 0], r: [0.19, 0.2] }, { at: [0, 1.705, 0], r: [0.07, 0.08] }], { colour: 0x7d6534, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.728, 0], r: [0.095, 0.109] }, { at: [0, 1.75, 0], r: [0.09, 0.104] }], { colour: 0xffffff, team: true, on: 'head', sides: 12 });
}

/** Held in the right hand; in the rest pose it points forward. */
function sword(s: Sculptor): void {
  const [x, y] = [-0.23, 0.835];
  const prop = { on: 'handR', prop: true } as const;
  s.bar([x, y, -0.06], [x, y, 0.08], 0.014, 0.014, { ...prop, fabric: 'plain', colour: LEATHER });
  s.bar([x, y - 0.1, 0.085], [x, y + 0.1, 0.085], 0.014, 0.014, { ...prop, fabric: 'steel', colour: 0xa8914e });
  s.tube([{ at: [x, y, -0.095], r: [0.004, 0.004] }, { at: [x, y, -0.078], r: [0.024, 0.024] }, { at: [x, y, -0.06], r: [0.004, 0.004] }], { ...prop, fabric: 'steel', colour: 0xa8914e, sides: 6 });
  s.tube([{ at: [x, y, 0.09], r: [0.007, 0.032] }, { at: [x, y, 0.75], r: [0.006, 0.024] }, { at: [x, y, 0.88], r: [0.001, 0.002] }], { ...prop, fabric: 'steel', colour: 0xdfe4ea, sides: 4 });
}

function axe(s: Sculptor): void {
  const [x, y] = [-0.23, 0.835];
  const prop = { on: 'handR', prop: true } as const;
  s.bar([x, y, -0.16], [x, y, 0.5], 0.015, 0.015, { ...prop, fabric: 'plain', colour: WOOD });
  s.tube([{ at: [x, y + 0.03, 0.46], r: [0.018, 0.03] }, { at: [x, y - 0.05, 0.46], r: [0.012, 0.04] }, { at: [x, y - 0.13, 0.46], r: [0.002, 0.075] }], { ...prop, fabric: 'steel', colour: STEEL, sides: 4 });
}

/** All the tools of a citizen and all he can carry home; the picture shows what fits his work. */
function tools(s: Sculptor): void {
  const [x, y] = [-0.23, 0.835];
  const prop = { on: 'handR', prop: true } as const;
  const wood = { ...prop, fabric: 'plain', colour: WOOD } as const;
  const steel = { ...prop, fabric: 'steel', colour: STEEL } as const;
  s.as('axe', () => axe(s));
  s.as('pick', () => {
    s.bar([x, y, -0.16], [x, y, 0.5], 0.015, 0.015, wood);
    s.tube([{ at: [x, y + 0.2, 0.36], r: [0.003, 0.003] }, { at: [x, y + 0.1, 0.44], r: [0.014, 0.018] }, { at: [x, y, 0.47], r: [0.022, 0.026] }, { at: [x, y - 0.12, 0.44], r: [0.014, 0.018] }, { at: [x, y - 0.24, 0.35], r: [0.003, 0.003] }], { ...steel, sides: 6 });
  });
  s.as('sickle', () => {
    s.bar([x, y, -0.07], [x, y, 0.12], 0.017, 0.017, wood);
    s.tube([{ at: [x, y, 0.11], r: [0.006, 0.012] }, { at: [x, y + 0.02, 0.26], r: [0.006, 0.026] }, { at: [x, y - 0.05, 0.4], r: [0.006, 0.03] }, { at: [x, y - 0.18, 0.44], r: [0.006, 0.026] }, { at: [x, y - 0.3, 0.37], r: [0.002, 0.003] }], { ...steel, sides: 4 });
  });
  s.as('hammer', () => {
    s.bar([x, y, -0.1], [x, y, 0.36], 0.015, 0.015, wood);
    s.bar([x, y + 0.08, 0.35], [x, y - 0.11, 0.35], 0.04, 0.045, { ...steel, colour: 0x70757d });
  });
  s.as('spear', () => {
    s.tube([{ at: [x, y, -0.7], r: [0.012, 0.012] }, { at: [x, y, 0.8], r: [0.012, 0.012] }], { ...wood, sides: 6 });
    s.tube([{ at: [x, y, 0.78], r: [0.02, 0.03] }, { at: [x, y, 0.86], r: [0.012, 0.034] }, { at: [x, y, 1.02], r: [0.002, 0.003] }], { ...steel, sides: 4 });
  });
  s.as('knife', () => {
    s.bar([x, y, -0.05], [x, y, 0.06], 0.013, 0.016, wood);
    s.tube([{ at: [x, y, 0.06], r: [0.005, 0.02] }, { at: [x, y, 0.2], r: [0.005, 0.018] }, { at: [x, y + 0.008, 0.27], r: [0.001, 0.002] }], { ...steel, sides: 4 });
  });
  s.as('mug', () => {
    s.tube([{ at: [x, y, -0.002], r: [0.002, 0.002] }, { at: [x, y, 0], r: [0.05, 0.05] }, { at: [x, y, 0.13], r: [0.043, 0.043] }, { at: [x, y, 0.155], r: [0.036, 0.036] }, { at: [x, y, 0.165], r: [0.002, 0.002] }], { ...wood, colour: (_, k) => (k > 2 ? 0xf2e8d2 : 0x8a5f36), sides: 8 });
    s.bar([x - 0.085, y, 0.03], [x - 0.085, y, 0.11], 0.01, 0.01, wood);
  });
  s.as('bucket', () => {
    s.tube([{ at: [x, y - 0.3, 0.02], r: [0.002, 0.002] }, { at: [x, y - 0.298, 0.02], r: [0.075, 0.075] }, { at: [x, y - 0.08, 0.02], r: [0.105, 0.105] }, { at: [x, y - 0.1, 0.02], r: [0.09, 0.09] }, { at: [x, y - 0.102, 0.02], r: [0.002, 0.002] }], { ...wood, colour: (_, k) => (k > 2 ? 0x6fa3c4 : 0x9a6f42), sides: 10 });
    for (const up of [-0.25, -0.13]) s.tube([{ at: [x, y + up - 0.012, 0.02], r: [0.09 + (up + 0.25) * 0.14, 0.09 + (up + 0.25) * 0.14] }, { at: [x, y + up + 0.012, 0.02], r: [0.094 + (up + 0.25) * 0.14, 0.094 + (up + 0.25) * 0.14] }], { ...steel, colour: 0x5a5f66, sides: 10 });
    for (const side of [-1, 1]) s.bar([x, y, 0.02], [x + side * 0.1, y - 0.09, 0.02], 0.006, 0.006, steel);
  });
  // on the back
  const back = { on: 'chest', prop: true } as const;
  s.as('logs', () => {
    for (const [i, up, out] of [[0, 1.12, -0.24], [1, 1.12, -0.38], [2, 1.25, -0.31], [3, 1.36, -0.24]] as const) {
      const [from, to] = [-0.4 + 0.03 * (i % 3), 0.38 + 0.04 * (i % 2)];
      const end = (at: number, r: number) => ({ at: [at, up, out] as P3, r: [r, r] as [number, number] });
      s.tube([end(from, 0.002), end(from + 0.002, 0.066), end(to, 0.066), end(to + 0.002, 0.002)], { ...back, fabric: 'plain', colour: (_, k) => (k === 0 || k === 3 ? 0xd9b98a : i % 2 ? 0x5b4129 : 0x6a4c30), sides: 8 });
    }
    for (const side of [-0.2, 0.2]) s.tube([{ at: [side, 1.03, -0.3], r: [0.012, 0.16] }, { at: [side, 1.42, -0.27], r: [0.012, 0.12] }], { ...back, fabric: 'plain', colour: 0xb39a6a, sides: 6 });
  });
  const basket = () => {
    s.tube([{ at: [0, 0.94, -0.3], r: [0.002, 0.002] }, { at: [0, 0.942, -0.3], r: [0.12, 0.1] }, { at: [0, 1.32, -0.31], r: [0.18, 0.145] }, { at: [0, 1.36, -0.31], r: [0.19, 0.155] }, { at: [0, 1.3, -0.31], r: [0.15, 0.12] }], { ...back, fabric: 'mail', colour: (_, k) => (k === 3 ? 0xa57a45 : 0x8a6338), sides: 10 });
    mirrored((_, side) => s.bar([side * 0.13, 1.44, -0.12], [side * 0.13, 1.1, -0.2], 0.018, 0.01, { ...back, fabric: 'plain', colour: LEATHER }));
  };
  const heap = (bright: number, dark: number) => {
    for (let i = 0; i < 8; i++) {
      const [a, far] = [i * 2.4, i ? 0.09 : 0];
      const [px, pz, up] = [Math.cos(a) * far * 1.2, -0.31 + Math.sin(a) * far, 1.36 + (i ? 0.02 * (i % 3) : 0.07)];
      const r = 0.05 + 0.012 * (i % 3);
      s.tube([{ at: [px, up - r, pz], r: [0.004, 0.004] }, { at: [px + 0.01, up - r * 0.2, pz], r: [r, r * 0.9] }, { at: [px, up + r * 0.5, pz], r: [r * 0.7, r * 0.8] }, { at: [px, up + r, pz], r: [0.004, 0.004] }], { ...back, fabric: 'plain', colour: i % 2 ? bright : dark, sides: 5 });
    }
  };
  s.as('ore', () => { basket(); heap(0xffcf4a, 0xe0a628); });
  s.as('stones', () => { basket(); heap(0xb4b2ab, 0x8d8b85); });
  s.as('sack', () => {
    s.tube([{ at: [0, 0.9, -0.3], r: [0.03, 0.03] }, { at: [0, 0.94, -0.31], r: [0.16, 0.12] }, { at: [0, 1.12, -0.33], r: [0.2, 0.16] }, { at: [0.01, 1.32, -0.3], r: [0.15, 0.125] }, { at: [0.02, 1.42, -0.25], r: [0.05, 0.05] }, { at: [0.03, 1.5, -0.25], r: [0.085, 0.075] }, { at: [0.03, 1.505, -0.25], r: [0.004, 0.004] }], { ...back, colour: (_, k) => (k === 4 ? 0x8a6a3c : 0xd8c496), sides: 10 });
  });
}

/** Shield on the left side, carried by the chest so it always covers the body. */
function shield(s: Sculptor, long: boolean): void {
  const rows = long
    ? [{ y: 0.3, half: 0.1 }, { y: 0.27, half: 0.17 }, { y: 0.12, half: 0.2 }, { y: -0.1, half: 0.17 }, { y: -0.32, half: 0.1 }, { y: -0.5, half: 0.012 }]
    : [{ y: 0.24, half: 0.19 }, { y: 0.12, half: 0.195 }, { y: 0, half: 0.18 }, { y: -0.13, half: 0.13 }, { y: -0.27, half: 0.012 }];
  s.plate([0.2, 1.12, 0.31], rows, 0.07, 0.015, (row, column) => {
    const pale = long ? column === 1 || column === 2 : row === 1;
    return pale
      ? { fabric: 'plain', colour: 0xe6dcc0, on: 'chest', prop: true }
      : { fabric: 'plain', colour: 0xffffff, team: true, on: 'chest', prop: true };
  });
  s.tube([{ at: [0.2, 1.17, 0.3], r: [0.05, 0.05] }, { at: [0.2, 1.17, 0.34], r: [0.03, 0.03] }, { at: [0.2, 1.17, 0.35], r: [0.002, 0.002] }], { fabric: 'steel', colour: STEEL, on: 'chest', prop: true, sides: 8 });
}

/** Rest pose: the arm hangs, the bow lies crosswise and stands upright once the arm is raised. */
function longbow(s: Sculptor): void {
  const prop = { on: 'handL', prop: true } as const;
  const [x, y, z] = [0.23, 0.825, 0.02];
  s.tube([-1, -0.8, -0.5, -0.2, 0, 0.2, 0.5, 0.8, 1].map((k): Ring => ({
    at: [x + k * 0.86, y + 0.17 * k * k, z], r: [0.016 * (1.15 - Math.abs(k) * 0.75), 0.016 * (1.15 - Math.abs(k) * 0.75)],
  })), { ...prop, fabric: 'plain', colour: 0x9a6a35, sides: 4 });
  s.bar([x - 0.86, y + 0.17, z], [x + 0.86, y + 0.17, z], 0.004, 0.004, { ...prop, fabric: 'plain', colour: LINEN });
}

function quiver(s: Sculptor): void {
  wrapped.add(s);
  const [top, bottom]: P3[] = [[-0.17, 1.12, -0.12], [-0.2, 0.68, -0.02]] as [P3, P3];
  s.tube([{ at: bottom!, r: [0.03, 0.03] }, { at: top!, r: [0.048, 0.048] }], { fabric: 'plain', colour: LEATHER, on: 'hips', sides: 6, prop: true });
  for (const [dx, dz] of [[-0.018, 0], [0.018, 0.012], [0, -0.02], [0.004, 0.026]] as const) {
    s.bar([top![0] + dx, top![1] - 0.05, top![2] + dz], [top![0] + dx * 1.3, top![1] + 0.13, top![2] + dz - 0.03], 0.013, 0.013, { fabric: 'plain', colour: 0xe9e2cf, on: 'hips', prop: true });
  }
}

function crossbow(s: Sculptor): void {
  const prop = { on: 'gear', prop: true } as const;
  const [x, y] = [-0.06, 1.24];
  s.bar([x, y - 0.03, 0.06], [x, y, 0.66], 0.022, 0.03, { ...prop, fabric: 'plain', colour: WOOD });
  s.tube([-1, -0.5, 0, 0.5, 1].map((k): Ring => ({ at: [x + k * 0.33, y + 0.012, 0.62 - 0.13 * k * k], r: [0.014, 0.014] })), { ...prop, fabric: 'steel', colour: 0x7d8289, sides: 4 });
  s.bar([x - 0.33, y + 0.014, 0.49], [x + 0.33, y + 0.014, 0.49], 0.005, 0.005, { ...prop, fabric: 'plain', colour: LINEN });
}

function lance(s: Sculptor): void {
  const [x, z] = [-0.23, 0.03];
  const prop = { on: 'handR', prop: true } as const;
  // forearm level: the shaft points up
  s.tube([{ at: [x, 0.835, z - 0.75], r: [0.016, 0.016] }, { at: [x, 0.835, z + 1.5], r: [0.014, 0.014] }], { ...prop, fabric: 'plain', colour: WOOD, sides: 6 });
  s.tube([{ at: [x, 0.835, z + 1.5], r: [0.022, 0.022] }, { at: [x, 0.835, z + 1.56], r: [0.026, 0.01] }, { at: [x, 0.835, z + 1.7], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: 0xd6dbe2, sides: 4 });
  for (const back of [false, true]) {
    const p = (a: number, b: number): P3 => [x + 0.004 * (back ? -1 : 1) + Math.sin(a * 5) * 0.03, 0.835 + a, z + b];
    const corners: [P3, P3, P3, P3] = [p(0, 1.18), p(0, 1.44), p(0.42, 1.33), p(0.42, 1.29)];
    s.team.face(back ? corners : [corners[1], corners[0], corners[3], corners[2]], { ...prop, colour: 0xffffff, team: true, fabric: 'cloth' });
  }
}

function horse(s: Sculptor, coat: number, dark: number): void {
  const body = { fabric: 'plain', sides: 12 } as const;
  s.tube([
    { at: [0, 1.32, -0.9], r: [0.05, 0.06] }, { at: [0, 1.3, -0.84], r: [0.19, 0.2] }, { at: [0, 1.28, -0.62], r: [0.265, 0.285] },
    { at: [0, 1.24, -0.3], r: [0.27, 0.285] }, { at: [0, 1.22, 0.05], r: [0.27, 0.29] }, { at: [0, 1.24, 0.36], r: [0.25, 0.3] },
    { at: [0, 1.27, 0.58], r: [0.19, 0.25] }, { at: [0, 1.28, 0.7], r: [0.09, 0.13] }, { at: [0, 1.28, 0.73], r: [0.01, 0.01] },
  ], { ...body, colour: coat, on: 'horse' });
  s.tube([
    { at: [0, 1.3, 0.42], r: [0.15, 0.25], on: 'horse' }, { at: [0, 1.5, 0.6], r: [0.115, 0.19], on: between('horse', 'neck', 0.7) },
    { at: [0, 1.74, 0.78], r: [0.085, 0.135], on: 'neck' }, { at: [0, 1.94, 0.93], r: [0.075, 0.11], on: 'neck' }, { at: [0, 2.0, 0.98], r: [0.05, 0.07], on: 'neck' },
  ], { ...body, colour: coat });
  s.tube([
    { at: [0, 2.03, 0.9], r: [0.045, 0.05] }, { at: [0, 1.98, 0.99], r: [0.08, 0.105] }, { at: [0, 1.87, 1.13], r: [0.066, 0.082] },
    { at: [0, 1.75, 1.27], r: [0.048, 0.056] }, { at: [0, 1.69, 1.35], r: [0.048, 0.05] }, { at: [0, 1.665, 1.38], r: [0.01, 0.01] },
  ], { ...body, colour: (_, k) => (k >= 4 ? dark : coat), on: 'muzzle' });
  for (const x of [-0.045, 0.045]) s.tube([{ at: [x, 2.03, 0.92], r: [0.02, 0.016] }, { at: [x * 1.25, 2.13, 0.92], r: [0.002, 0.002] }], { ...body, sides: 4, colour: coat, on: 'muzzle' });
  // mane along the neck
  s.tube([
    { at: [0, 2.06, 0.94], r: [0.018, 0.03] }, { at: [0, 1.95, 0.8], r: [0.026, 0.06] }, { at: [0, 1.76, 0.63], r: [0.026, 0.075] }, { at: [0, 1.56, 0.42], r: [0.02, 0.05] },
  ], { fabric: 'cloth', sides: 6, colour: dark, on: (p) => (p.y > 1.6 ? [['neck', 1]] : between('horse', 'neck')) });
  s.tube([
    { at: [0, 1.42, -0.86], r: [0.03, 0.03] }, { at: [0, 1.36, -0.96], r: [0.05, 0.045] }, { at: [0, 1.1, -1.02], r: [0.06, 0.05] },
    { at: [0, 0.8, -1.02], r: [0.04, 0.035] }, { at: [0, 0.64, -1.0], r: [0.004, 0.004] },
  ], { fabric: 'cloth', sides: 6, colour: dark, on: 'tail' });
  mirrored((side, x) => {
    const c = x * 0.16;
    const colour = (_: number, k: number) => (k >= 5 ? 0x2a2019 : k >= 4 ? dark : coat);
    s.tube([
      { at: [c * 0.8, 1.28, 0.46], r: [0.09, 0.15], on: 'horse' }, { at: [c, 1.02, 0.48], r: [0.076, 0.105], on: between('horse', `front${side}`, 0.8) },
      { at: [c, 0.78, 0.5], r: [0.052, 0.062], on: `front${side}` }, { at: [c, 0.6, 0.505], r: [0.044, 0.05], on: between(`front${side}`, `frontLow${side}`) },
      { at: [c, 0.4, 0.5], r: [0.031, 0.036], on: `frontLow${side}` }, { at: [c, 0.15, 0.5], r: [0.04, 0.045], on: `frontLow${side}` },
      { at: [c, 0.09, 0.525], r: [0.045, 0.055], on: `frontLow${side}` }, { at: [c, 0, 0.54], r: [0.058, 0.07], on: `frontLow${side}` }, { at: [c, 0, 0.54], r: [0.002, 0.002], on: `frontLow${side}` },
    ], { fabric: 'plain', colour });
    s.tube([
      { at: [c * 0.8, 1.32, -0.6], r: [0.1, 0.2], on: 'horse' }, { at: [c, 1.04, -0.57], r: [0.095, 0.155], on: between('horse', `hind${side}`, 0.8) },
      { at: [c, 0.8, -0.62], r: [0.06, 0.085], on: `hind${side}` }, { at: [c, 0.63, -0.71], r: [0.045, 0.058], on: between(`hind${side}`, `hindLow${side}`) },
      { at: [c, 0.4, -0.69], r: [0.034, 0.04], on: `hindLow${side}` }, { at: [c, 0.15, -0.67], r: [0.042, 0.046], on: `hindLow${side}` },
      { at: [c, 0.09, -0.645], r: [0.046, 0.056], on: `hindLow${side}` }, { at: [c, 0, -0.63], r: [0.058, 0.07], on: `hindLow${side}` }, { at: [c, 0, -0.63], r: [0.002, 0.002], on: `hindLow${side}` },
    ], { fabric: 'plain', colour });
  });
}

function tack(s: Sculptor): void {
  // saddle cloth over the back, open below
  const half = (z: number, grow: number): Ring => ({ at: [0, 1.27, z], r: [0.285 + grow, 0.29 + grow] });
  s.tube([half(-0.42, 0), half(-0.4, 0.012), half(0.24, 0.012), half(0.26, 0)], { team: true, colour: 0xffffff, on: 'horse', sides: 12 });
  s.tube([
    { at: [0, 1.52, -0.3], r: [0.15, 0.03] }, { at: [0, 1.6, -0.26], r: [0.17, 0.1] }, { at: [0, 1.55, -0.1], r: [0.16, 0.06] },
    { at: [0, 1.56, 0.08], r: [0.14, 0.07] }, { at: [0, 1.62, 0.16], r: [0.08, 0.06] }, { at: [0, 1.6, 0.2], r: [0.01, 0.01] },
  ], { fabric: 'plain', colour: LEATHER, on: 'horse' });
  // bridle and breast strap
  s.tube([{ at: [0, 1.79, 1.215], r: [0.06, 0.07] }, { at: [0, 1.77, 1.245], r: [0.057, 0.066] }], { fabric: 'plain', colour: 0x3a2616, on: 'muzzle' });
  s.tube([{ at: [0, 1.34, 0.5], r: [0.225, 0.275] }, { at: [0, 1.33, 0.55], r: [0.21, 0.268] }], { team: true, colour: 0xd8d8d8, on: 'horse', sides: 12 });
  for (const x of [-1, 1]) s.bar([x * 0.055, 1.77, 1.23], [x * 0.13, 1.62, 0.3], 0.006, 0.006, { fabric: 'plain', colour: 0x3a2616, on: (p) => (p.z > 0.8 ? [['muzzle', 1]] : [['horse', 1]]) });
}

const cloth = (colour: number): Skin => ({ fabric: 'cloth', colour });
const team = (light = 0xffffff): Skin => ({ fabric: 'cloth', colour: light, team: true });
const mail: Skin = { fabric: 'mail', colour: MAIL };

function citizen(tunic: number, hat: boolean): FigureSpec {
  return {
    fighting: 'tool',
    sculpt: (s) => {
      legs(s, 0x6d6250, LEATHER);
      trunk(s, cloth(tunic), 1.04);
      skirt(s, cloth(tunic), 0.36);
      belt(s);
      arms(s, team(), cloth(LINEN), 1.04);
      grownHead(s, HAIR[1]!, true);
      if (hat && !isWinter) strawHat(s);
      else hood(s, team());
      tools(s);
    },
  };
}

/** A long skirt: from the hips down it goes with the legs, and the hem swings behind them. */
function gown(s: Sculptor, skin: Skin, { from = 1.03, to = 0.1, wide = 1, only }: { from?: number; to?: number; wide?: number; only?: 'front' } = {}): void {
  const on = (p: THREE.Vector3): Weights => {
    const left = Math.min(1, Math.max(0, 0.5 + p.x * 3));
    const leg = 0.8 * Math.min(1, Math.max(0, (0.98 - p.y) / 0.3));
    const low = 0.62 * Math.min(1, Math.max(0, (0.58 - p.y) / 0.25));
    return [['hips', 1 - leg], ['thighL', leg * (1 - low) * left], ['thighR', leg * (1 - low) * (1 - left)], ['shinL', leg * low * left], ['shinR', leg * low * (1 - left)]];
  };
  const rings = [0, 0.1, 0.25, 0.45, 0.65, 0.85, 1].map((k): Ring => {
    const y = from + (to - from) * k;
    const down = (1.03 - y) / 0.93;
    const out = Math.min(1, down * 5);
    const r: [number, number] = [(0.132 + 0.036 * out + 0.085 * down) * wide, (0.098 + 0.034 * out + 0.1 * down) * wide];
    return only ? { at: [0, y, r[1] * 0.55], r: [r[0] * 0.62, r[1] * 0.5] } : { at: [0, y, 0], r };
  });
  // the hem hangs, she does not stand on it
  s.tube(rings, { sides: only ? 8 : 14, ...skin, on, prop: true });
}

interface Dress { gown: number; apron?: number; hair?: number; head: 'veil' | 'kerchief' | 'braids' | 'loose' | 'straw'; shawl?: number; /** Two brooches hold the straps of the north. */ brooches?: boolean; /** She carries her pot instead of a tool. */ pot?: boolean }

/** A woman of the village, dressed for work: gown to the ankles, sleeves pushed up, the hair covered or in braids. */
function countrywoman({ gown: colour, apron, hair = HAIR[1]!, head: worn, shawl, brooches, pot }: Dress): FigureSpec {
  return {
    fighting: 'tool',
    sculpt: (s) => {
      legs(s, LINEN, LEATHER);
      const bodice = brooches ? cloth(LINEN) : cloth(colour);
      s.tube([
        { at: [0, 0.95, 0], r: [0.12, 0.09], on: 'hips' }, { at: [0, 1.03, 0], r: [0.13, 0.1], on: 'hips' }, { at: [0, 1.11, 0.002], r: [0.13, 0.098], on: between('hips', 'chest', 0.7) },
        { at: [0, 1.22, 0.012], r: [0.15, 0.12], on: 'chest' }, { at: [0, 1.29, 0.016], r: [0.162, 0.132], on: 'chest' }, { at: [0, 1.37, 0.004], r: [0.166, 0.11], on: 'chest' },
        { at: [0, 1.43, 0], r: [0.155, 0.092], on: 'chest' }, { at: [0, 1.475, -0.004], r: [0.09, 0.07], on: 'chest' }, { at: [0, 1.5, 0], r: [0.05, 0.05], on: 'chest' },
      ], { sides: 12, ...bodice });
      gown(s, cloth(colour));
      if (brooches) {
        // the apron dress reaches up under the arms
        s.tube([{ at: [0, 1.0, 0], r: [0.142, 0.108], on: 'hips' }, { at: [0, 1.11, 0.002], r: [0.138, 0.106], on: between('hips', 'chest', 0.7) }, { at: [0, 1.22, 0.012], r: [0.158, 0.128], on: 'chest' }, { at: [0, 1.31, 0.014], r: [0.168, 0.136], on: 'chest' }, { at: [0, 1.315, 0.012], r: [0.15, 0.118], on: 'chest' }], { sides: 12, ...team() });
        for (const x of [-0.075, 0.075]) {
          s.bar([x, 1.31, 0.128], [x * 1.15, 1.455, 0.02], 0.016, 0.006, { ...cloth(colour), on: 'chest' });
          s.tube([{ at: [x, 1.325, 0.118], r: [0.004, 0.004] }, { at: [x, 1.325, 0.134], r: [0.024, 0.03] }, { at: [x, 1.325, 0.147], r: [0.004, 0.004] }], { fabric: 'steel', colour: 0xc9a54e, on: 'chest', sides: 8 });
        }
        s.tube([{ at: [0, 1.318, 0.142], r: [0.07, 0.006] }, { at: [0, 1.306, 0.144], r: [0.07, 0.006] }], { fabric: 'plain', colour: 0xb0532e, on: 'chest', sides: 8 });
      }
      if (apron !== undefined) {
        gown(s, cloth(apron), { from: 1.02, to: 0.24, wide: 1.06, only: 'front' });
        s.tube([{ at: [0, 1.045, 0], r: [0.139, 0.105] }, { at: [0, 1.015, 0], r: [0.146, 0.112] }], { ...cloth(apron), on: 'hips', sides: 12 });
      } else s.tube([{ at: [0, 1.05, 0], r: [0.138, 0.104] }, { at: [0, 1.02, 0], r: [0.144, 0.11] }], { fabric: 'plain', colour: 0x3a2616, on: 'hips', sides: 12 });
      arms(s, brooches ? cloth(LINEN) : team(), cloth(LINEN), 0.84);
      head(s, hair, false);
      if (shawl !== undefined) {
        wrapped.add(s);
        s.tube([{ at: [0, 1.2, -0.02], r: [0.215, 0.15] }, { at: [0, 1.33, -0.01], r: [0.232, 0.15] }, { at: [0, 1.43, -0.01], r: [0.2, 0.125] }, { at: [0, 1.5, -0.014], r: [0.1, 0.086] }, { at: [0, 1.515, -0.014], r: [0.08, 0.072] }], { ...cloth(shawl), on: 'chest', sides: 12 });
      }
      const white = cloth(0xe9e2d0);
      if (worn === 'veil' || worn === 'straw') {
        // linen around neck and chin, and a cloth over the head that falls on the shoulders
        s.tube([{ at: [0, 1.43, 0], r: [0.12, 0.1], on: 'chest' }, { at: [0, 1.5, 0], r: [0.074, 0.074], on: between('chest', 'head') }, { at: [0, 1.562, -0.004], r: [0.073, 0.074], on: 'head' }], { ...white, sides: 12 });
        s.tube([
          { at: [0, 1.4, -0.075], r: [0.135, 0.05], on: 'chest' }, { at: [0, 1.5, -0.062], r: [0.105, 0.062], on: between('chest', 'head') }, { at: [0, 1.6, -0.034], r: [0.096, 0.082] }, { at: [0, 1.7, -0.022], r: [0.094, 0.096] },
          { at: [0, 1.76, -0.014], r: [0.068, 0.08] }, { at: [0, 1.788, -0.016], r: [0.004, 0.004] },
        ], { ...white, on: 'head', sides: 12 });
        if (worn === 'straw' && !isWinter) strawHat(s);
      } else if (worn === 'kerchief') {
        s.tube([{ at: [0, 1.52, -0.082], r: [0.03, 0.014] }, { at: [0, 1.6, -0.05], r: [0.076, 0.062] }, { at: [0, 1.69, -0.022], r: [0.089, 0.094] }, { at: [0, 1.75, -0.012], r: [0.07, 0.082] }, { at: [0, 1.785, -0.014], r: [0.004, 0.004] }], { ...(brooches ? white : team()), on: 'head', sides: 12 });
      }
      if (worn === 'braids') mirrored((_, x) => s.tube([{ at: [x * 0.07, 1.6, -0.03], r: [0.022, 0.026], on: 'head' }, { at: [x * 0.092, 1.5, 0.0], r: [0.024, 0.024], on: between('head', 'chest') }, { at: [x * 0.1, 1.4, 0.085], r: [0.021, 0.021], on: 'chest' }, { at: [x * 0.095, 1.24, 0.137], r: [0.017, 0.016], on: 'chest' }, { at: [x * 0.094, 1.19, 0.137], r: [0.004, 0.004], on: 'chest' }], { fabric: 'cloth', colour: hair, sides: 6 }));
      if (worn === 'loose') s.tube([{ at: [0, 1.7, -0.045], r: [0.08, 0.064], on: 'head' }, { at: [0, 1.6, -0.062], r: [0.09, 0.056], on: 'head' }, { at: [0, 1.48, -0.1], r: [0.1, 0.044], on: between('head', 'chest') }, { at: [0, 1.32, -0.145], r: [0.085, 0.028], on: 'chest' }, { at: [0, 1.25, -0.145], r: [0.05, 0.008], on: 'chest' }], { fabric: 'cloth', colour: hair, sides: 10 });
      if (pot) cauldron(s);
      else tools(s);
    },
  };
}

function archer(): FigureSpec {
  return {
    fighting: 'bow',
    sculpt: (s) => {
      legs(s, 0x4c5140, LEATHER);
      trunk(s, cloth(0xb9a077), 1.08); // padded jack
      skirt(s, cloth(0xb9a077), 0.26, 1.05);
      belt(s);
      arms(s, cloth(0xb9a077), { fabric: 'plain', colour: LEATHER }, 1.06);
      head(s, HAIR[0]!, false);
      hood(s, team());
      longbow(s);
      quiver(s);
    },
  };
}

function crossbowman(): FigureSpec {
  return {
    fighting: 'crossbow',
    sculpt: (s) => {
      legs(s, 0x574a44, 0x3f2c1c);
      trunk(s, team(), 1.08);
      skirt(s, team(0xe4e4e4), 0.3, 1.05);
      belt(s);
      arms(s, mail, cloth(0x8a7355), 1.04);
      head(s, HAIR[2]!, false);
      kettleHat(s);
      crossbow(s);
      quiver(s);
    },
  };
}

/** The tall shield on the back of a crossbowman, two halves in different paint and a rib down the middle. */
function paviseOnBack(s: Sculptor, other: number, badge: number): void {
  const on = { on: 'chest', prop: true, fabric: 'plain' } as const;
  const rows = [[1.62, 0.13], [1.5, 0.185], [1.05, 0.195], [0.66, 0.16]] as const;
  const at = (side: number, row: number, z = 0): P3 => [side * rows[row]![1], rows[row]![0], -0.19 - z - (side ? 0 : 0.045)];
  for (let row = 0; row + 1 < rows.length; row++) for (const side of [-1, 1]) {
    // seen from behind, and the bare boards towards his back
    const outer: [P3, P3, P3, P3] = side < 0 ? [at(-1, row), at(0, row), at(0, row + 1), at(-1, row + 1)] : [at(0, row), at(1, row), at(1, row + 1), at(0, row + 1)];
    if (side < 0) s.team.face(outer, { ...on, colour: 0xffffff, team: true });
    else s.face(outer, { ...on, colour: other });
    const inner = outer.map(([x, y, z]): P3 => [x, y, z + 0.018]) as typeof outer;
    s.face([inner[1], inner[0], inner[3], inner[2]], { ...on, colour: 0x5a4229 });
  }
  s.tube([{ at: [0, 1.63, -0.2], r: [0.02, 0.012] }, { at: [0, 1.5, -0.25], r: [0.034, 0.02] }, { at: [0, 1.05, -0.255], r: [0.036, 0.022] }, { at: [0, 0.65, -0.235], r: [0.03, 0.016] }], { ...on, colour: badge, sides: 6 });
  for (const y of [1.32, 0.92]) s.bar([-0.17, y, -0.222], [0.17, y, -0.222], 0.022, 0.03, { ...on, colour: badge });
  wrapped.add(s);
}

/** With a coat of plates over the quilt; what he shoots needs a winch. */
function paviseman(coat: number, hose: number, hair: number, other: number, badge: number): FigureSpec {
  return {
    fighting: 'crossbow',
    sculpt: (s) => {
      legs(s, hose, 0x3f2c1c);
      skirt(s, mail, 0.32, 1);
      trunk(s, cloth(coat), 1.12);
      skirt(s, team(0xe4e4e4), 0.24, 1.08);
      belt(s);
      arms(s, mail, cloth(coat), 1.06);
      head(s, hair, true);
      kettleHat(s);
      crossbow(s);
      paviseOnBack(s, other, badge);
    },
  };
}

/** Round, black, with its fuse burning, in the right hand; more of them in the bag. */
function grenades(s: Sculptor): void {
  const [x, y, z] = [-0.232, 0.8, 0.045];
  const hand = { on: 'handR', prop: true, fabric: 'plain' } as const;
  s.tube([[-0.05, 0.004], [-0.036, 0.036], [0, 0.05], [0.036, 0.036], [0.05, 0.004]].map(([dy, r]): Ring => ({ at: [x, y + dy!, z], r: [r!, r!] })), { ...hand, colour: 0x24211f, sides: 10 });
  s.bar([x, y + 0.04, z], [x + 0.012, y + 0.1, z + 0.012], 0.01, 0.01, { ...hand, colour: 0xcdbb95 });
  s.bar([x + 0.012, y + 0.1, z + 0.012], [x + 0.014, y + 0.115, z + 0.014], 0.018, 0.018, { ...hand, colour: 0xffa040 });
  const strap: P3[] = [[-0.12, 1.465, 0.04], [-0.075, 1.38, 0.135], [0.005, 1.26, 0.152], [0.09, 1.13, 0.135], [0.17, 1.03, 0.04]];
  s.tube(strap.map((at): Ring => ({ at, r: [0.03, 0.01] })), { fabric: 'plain', colour: 0xe9e2d0, on: 'chest', sides: 4 });
  s.bar([0.21, 0.95, 0.0], [0.21, 0.79, 0.0], 0.09, 0.19, { fabric: 'plain', colour: 0x4a3020, on: 'hips' });
  // the musket hangs across his back
  s.tube([{ at: [0.17, 0.82, -0.17], r: [0.045, 0.018] }, { at: [0.1, 1.05, -0.185], r: [0.024, 0.018] }, { at: [-0.16, 1.72, -0.16], r: [0.014, 0.014] }], { fabric: 'plain', colour: 0x6b3f22, on: 'chest', sides: 6 });
  s.bar([-0.15, 1.7, -0.175], [-0.215, 1.88, -0.16], 0.014, 0.014, { fabric: 'steel', colour: 0xc3c8ce, on: 'chest' });
  wrapped.add(s);
}

/** Pointed and without a brim, which would be in the way when he throws. */
function mitre(s: Sculptor, back: number, plate: number, front: Partial<Skin> = { colour: 0xffffff, team: true }): void {
  const on = { on: 'head', fabric: 'cloth' } as const;
  s.tube([{ at: [0, 1.67, -0.005], r: [0.1, 0.112] }, { at: [0, 1.76, -0.005], r: [0.096, 0.105] }, { at: [0, 1.88, 0.01], r: [0.06, 0.066] }, { at: [0, 1.99, 0.035], r: [0.008, 0.01] }], { ...on, colour: back, sides: 12 });
  s.plate([0, 1.8, 0.122], [{ y: 0.23, half: 0.012 }, { y: 0.14, half: 0.058 }, { y: 0.02, half: 0.092 }, { y: -0.12, half: 0.098 }], 0.055, 0.014, () => ({ ...on, colour: 0xffffff, ...front } as Skin));
  s.bar([0, 1.715, 0.132], [0, 1.75, 0.134], 0.15, 0.012, { on: 'head', fabric: 'plain', colour: plate });
  s.tube([{ at: [0, 1.79, 0.13], r: [0.008, 0.006] }, { at: [0, 1.825, 0.132], r: [0.032, 0.008] }, { at: [0, 1.87, 0.128], r: [0.008, 0.006] }], { on: 'head', fabric: 'plain', colour: plate, sides: 8 });
  s.tube([{ at: [0, 2.0, 0.085], r: [0.004, 0.004] }, { at: [0, 2.03, 0.08], r: [0.02, 0.02] }, { at: [0, 2.06, 0.078], r: [0.004, 0.004] }], { ...on, colour: plate, sides: 6 });
}

function grenadier(dress: (s: Sculptor) => void, cap: (s: Sculptor) => void): FigureSpec {
  return { fighting: 'grenade', sculpt: (s) => { dress(s); cap(s); grenades(s); } };
}

/** A musketeer on a horse. */
function mountedMusket(coat: number, dark: number, dress: (s: Sculptor) => void, hat: (s: Sculptor) => void): FigureSpec {
  return {
    fighting: 'gun',
    mounted: true,
    sculpt: (s) => {
      horse(s, coat, dark);
      tack(s);
      dress(s);
      belt(s);
      hat(s);
      wrapped.add(s);
      musket(s, false, 0x5a3520);
    },
  };
}

function swordsman(long: boolean): FigureSpec {
  return {
    fighting: 'sword',
    sculpt: (s) => {
      legs(s, MAIL, 0x3f2c1c);
      skirt(s, mail, 0.44, 0.98);
      trunk(s, team(), 1.1);
      skirt(s, team(0xe8e8e8), 0.36, 1.07);
      belt(s);
      arms(s, mail, mail, 1.08);
      head(s, HAIR[0]!, !long);
      if (long) bascinet(s);
      else kettleHat(s);
      if (!long) s.tube([{ at: [0, 1.4, 0], r: [0.185, 0.128], on: 'chest' }, { at: [0, 1.48, 0], r: [0.1, 0.09], on: 'chest' }, { at: [0, 1.55, -0.004], r: [0.075, 0.08], on: 'head' }], { ...mail, sides: 10 });
      sword(s);
      shield(s, long);
    },
  };
}

function knight(coat: number, dark: number, long: boolean): FigureSpec {
  return {
    fighting: 'lance',
    mounted: true,
    sculpt: (s) => {
      horse(s, coat, dark);
      tack(s);
      legs(s, MAIL, 0x3f2c1c);
      trunk(s, team(), 1.1);
      skirt(s, team(0xe8e8e8), 0.24, 1.08);
      belt(s);
      arms(s, mail, mail, 1.08);
      head(s, HAIR[0]!, false);
      bascinet(s);
      lance(s);
      shield(s, long);
    },
  };
}

/** Open helmet with a comb and a brim that rises in front and behind. */
function morion(s: Sculptor): void {
  const steel = { fabric: 'steel', colour: STEEL, on: 'head' } as const;
  s.tube([{ at: [0, 1.69, 0], r: [0.13, 0.19] }, { at: [0, 1.712, 0], r: [0.1, 0.12] }, { at: [0, 1.77, 0], r: [0.093, 0.108] }, { at: [0, 1.83, 0], r: [0.058, 0.074] }, { at: [0, 1.85, 0], r: [0.004, 0.004] }], { ...steel, sides: 12 });
  s.tube([{ at: [0, 1.76, 0.13], r: [0.006, 0.01] }, { at: [0, 1.84, 0.1], r: [0.011, 0.04] }, { at: [0, 1.89, 0], r: [0.011, 0.05] }, { at: [0, 1.84, -0.1], r: [0.011, 0.04] }, { at: [0, 1.76, -0.13], r: [0.006, 0.01] }], { ...steel, sides: 4 });
  for (const z of [-1, 1]) s.tube([{ at: [0, 1.69, z * 0.16], r: [0.075, 0.03] }, { at: [0, 1.735, z * 0.225], r: [0.004, 0.008] }], { ...steel, sides: 6 });
}

/** Broad felt hat with a feather. */
function plumedHat(s: Sculptor, felt: number): void {
  s.tube([{ at: [0, 1.7, 0], r: [0.2, 0.21] }, { at: [0, 1.722, 0], r: [0.1, 0.114] }, { at: [0, 1.8, -0.005], r: [0.088, 0.1] }, { at: [0, 1.812, -0.005], r: [0.004, 0.004] }], { colour: felt, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.699, 0], r: [0.2, 0.21] }, { at: [0, 1.705, 0], r: [0.07, 0.08] }], { colour: 0x2a2019, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.724, 0], r: [0.104, 0.118] }, { at: [0, 1.75, 0], r: [0.1, 0.114] }], { colour: 0xffffff, team: true, on: 'head', sides: 12 });
  s.tube([{ at: [0.1, 1.74, 0.03], r: [0.01, 0.01] }, { at: [0.12, 1.87, -0.04], r: [0.02, 0.05] }, { at: [0.12, 1.9, -0.15], r: [0.02, 0.055] }, { at: [0.11, 1.85, -0.24], r: [0.004, 0.006] }], { colour: 0xf2f2f2, team: true, on: 'head', sides: 6 });
}

/** Wide breeches to the knee. */
function breeches(s: Sculptor, skin: Skin): void {
  mirrored((side, x) => {
    const c = x * 0.1;
    s.tube([
      { at: [c * 0.8, 0.98, 0], r: [0.085, 0.1], on: between('hips', `thigh${side}`) }, { at: [c * 1.05, 0.8, 0], r: [0.115, 0.13], on: `thigh${side}` },
      { at: [c * 1.05, 0.62, 0], r: [0.105, 0.115], on: `thigh${side}` }, { at: [c, 0.53, 0.005], r: [0.065, 0.072], on: `thigh${side}` },
    ], { sides: 10, ...skin });
  });
}

function breastplate(s: Sculptor, colour = STEEL): void {
  s.tube([
    { at: [0, 1.06, 0], r: [0.2, 0.15] }, { at: [0, 1.1, 0.002], r: [0.168, 0.126] }, { at: [0, 1.2, 0.012], r: [0.192, 0.16] },
    { at: [0, 1.33, 0.012], r: [0.2, 0.15] }, { at: [0, 1.42, 0], r: [0.17, 0.116] }, { at: [0, 1.47, 0], r: [0.1, 0.08] },
  ], { fabric: 'steel', colour, on: 'chest', sides: 12 });
}

/** Sash in the team colour from the right shoulder to the left hip. */
function sash(s: Sculptor, skin: Partial<Skin> = { colour: 0xffffff, team: true }): void {
  s.tube([
    { at: [-0.12, 1.47, 0.03], r: [0.03, 0.012] }, { at: [-0.07, 1.38, 0.155], r: [0.045, 0.012] }, { at: [0.04, 1.24, 0.182], r: [0.05, 0.012] }, { at: [0.14, 1.1, 0.12], r: [0.045, 0.012] }, { at: [0.2, 1.05, 0], r: [0.02, 0.03] },
  ], { colour: 0xffffff, ...skin, on: 'chest', sides: 6 });
}

/** Held like the crossbow, but longer. */
function arquebus(s: Sculptor): void {
  const prop = { on: 'gear', prop: true } as const;
  const [x, y] = [-0.06, 1.24];
  s.tube([{ at: [x, y - 0.075, -0.2], r: [0.018, 0.05] }, { at: [x, y - 0.05, -0.04], r: [0.018, 0.034] }, { at: [x, y - 0.015, 0.1], r: [0.022, 0.026] }, { at: [x, y - 0.012, 0.86], r: [0.018, 0.018] }], { ...prop, fabric: 'plain', colour: WOOD, sides: 6 });
  s.tube([{ at: [x, y + 0.016, 0.04], r: [0.018, 0.018] }, { at: [x, y + 0.016, 1.0], r: [0.014, 0.014] }, { at: [x, y + 0.016, 1.02], r: [0.02, 0.02] }, { at: [x, y + 0.016, 1.04], r: [0.004, 0.004] }], { ...prop, fabric: 'steel', colour: 0x6d727a, sides: 6 });
  s.bar([x - 0.03, y + 0.05, 0.12], [x - 0.03, y - 0.01, 0.2], 0.01, 0.014, { ...prop, fabric: 'steel', colour: 0xa8914e });
}

/** Little wooden bottles with powder on a strap. */
function bandolier(s: Sculptor): void {
  const strap: P3[] = [[0.13, 1.46, 0.05], [0.08, 1.37, 0.13], [0, 1.26, 0.142], [-0.09, 1.14, 0.125], [-0.15, 1.05, 0.06]];
  s.tube(strap.map((at): Ring => ({ at, r: [0.022, 0.01] })), { fabric: 'plain', colour: LEATHER, on: 'chest', sides: 4 });
  for (const [x, y, z] of strap.slice(1, 4)) s.tube([{ at: [x!, y, z + 0.012], r: [0.014, 0.014] }, { at: [x!, y - 0.075, z + 0.018], r: [0.016, 0.016] }], { fabric: 'plain', colour: 0x9a7444, on: 'chest', sides: 6, prop: true });
}

function gunner(french: boolean): FigureSpec {
  return {
    fighting: 'gun',
    sculpt: (s) => {
      legs(s, french ? 0xcfc4a8 : 0x8a3a30, 0x3a281a);
      breeches(s, team(french ? 0xffffff : 0xdedede));
      const coat = french ? cloth(0xb7a27c) : cloth(0x9c8a66);
      trunk(s, coat, 1.08);
      skirt(s, coat, 0.16, 1.08);
      belt(s);
      arms(s, team(), cloth(LINEN), 1.12);
      head(s, HAIR[french ? 0 : 1]!, true);
      if (french) plumedHat(s, 0x5a4632);
      else morion(s);
      bandolier(s);
      arquebus(s);
    },
  };
}

function sabre(s: Sculptor): void {
  const [x, y] = [-0.23, 0.835];
  const prop = { on: 'handR', prop: true } as const;
  s.bar([x, y, -0.06], [x, y, 0.08], 0.014, 0.014, { ...prop, fabric: 'plain', colour: LEATHER });
  s.tube([{ at: [x, y - 0.01, -0.06], r: [0.006, 0.006] }, { at: [x, y - 0.07, 0.01], r: [0.008, 0.01] }, { at: [x, y - 0.02, 0.09], r: [0.016, 0.03] }], { ...prop, fabric: 'steel', colour: 0xc9a54e, sides: 4 });
  s.tube([{ at: [x, y, 0.09], r: [0.007, 0.03] }, { at: [x, y - 0.03, 0.42], r: [0.006, 0.028] }, { at: [x, y + 0.01, 0.75], r: [0.005, 0.024] }, { at: [x, y + 0.07, 0.95], r: [0.001, 0.002] }], { ...prop, fabric: 'steel', colour: 0xdfe4ea, sides: 4 });
}

/** Rider with breastplate and sabre. */
function cavalier(coat: number, dark: number, french: boolean): FigureSpec {
  return {
    fighting: 'sabre',
    mounted: true,
    sculpt: (s) => {
      horse(s, coat, dark);
      tack(s);
      legs(s, 0x4a3524, 0x2f2116);
      breeches(s, team(0xe2e2e2));
      trunk(s, team(), 1.08);
      skirt(s, french ? team(0xe8e8e8) : cloth(0xb08d55), 0.2, 1.08);
      breastplate(s, french ? 0x9ba2ab : STEEL);
      sash(s);
      belt(s);
      arms(s, french ? team() : cloth(0xb08d55), cloth(LINEN), 1.12);
      head(s, HAIR[french ? 2 : 1]!, true);
      if (french) plumedHat(s, 0x2f2a28);
      else morion(s);
      sabre(s);
    },
  };
}

const BRONZE = 0xb98a45;
function gunWheels(s: Sculptor, z: number, painted?: number): void {
  const wheels = { on: 'wheels', prop: true, fabric: 'plain' } as const;
  const [height, radius] = [0.52, 0.5];
  s.bar([-0.42, height, z], [0.42, height, z], 0.04, 0.04, { ...wheels, colour: WOOD });
  for (const x of [-0.34, 0.34]) {
    const rim = (i: number, k: number): P3 => [x, height + Math.sin((i * Math.PI) / 6) * k, z + Math.cos((i * Math.PI) / 6) * k];
    s.tube(Array.from({ length: 13 }, (_, i): Ring => ({ at: rim(i, radius - 0.035), r: [0.032, 0.035] })), { ...wheels, colour: painted ?? 0x6a4526, sides: 4 });
    for (let i = 0; i < 6; i++) s.bar(rim(i, radius - 0.05), rim(i + 6, radius - 0.05), 0.02, 0.02, { ...wheels, colour: 0x8a5f38 });
    s.tube([{ at: [x - 0.07, height, z], r: [0.05, 0.05] }, { at: [x + 0.07, height, z], r: [0.05, 0.05] }], { ...wheels, colour: 0x4b4f56, sides: 6 });
  }
}

/** What is left of a burst barrel: the bronze is torn into strips that bend outwards and back like the petals of a flower. */
function flower(s: Sculptor, [x, y, z]: P3, r: number): void {
  const petals = 7;
  const outside = { on: 'gun', prop: true, fabric: 'steel', colour: BRONZE } as const;
  // sooty near the powder, bright where the metal has just been torn
  const inside = (k: number) => ({ on: 'gun', prop: true, fabric: 'steel', colour: [0x3a2c1e, 0x5c4426, 0x8a6533, 0xb98a45, 0xdcae62][k]! }) as const;
  for (let i = 0; i < petals; i++) {
    const angle = ((i + 0.5) / petals) * 2 * Math.PI;
    // no two are torn alike
    const long = 0.85 + 0.15 * Math.sin(i * 2.6 + 1), curl = 1 + 0.2 * Math.sin(i * 4.1);
    const line = [[0, 0, 1], [0.03, 0.14, 1.3], [0.1, 0.27, 1.75], [0.21, 0.35, 1.9], [0.31, 0.34, 1.4], [0.38, 0.26, 0.25]] as const;
    const edge = (k: number, side: number, deep: number): P3 => {
      const [out, on, wide] = line[k]!;
      const [far, half] = [r + out * long * curl - deep, side * wide * r * Math.tan(Math.PI / petals)];
      return [x + Math.sin(angle) * far + Math.cos(angle) * half, y + Math.cos(angle) * far - Math.sin(angle) * half, z + on * long - (k > 2 ? deep : 0)];
    };
    for (let k = 0; k + 1 < line.length; k++) {
      s.face([edge(k, 1, 0), edge(k, -1, 0), edge(k + 1, -1, 0), edge(k + 1, 1, 0)], outside);
      s.face([edge(k, -1, 0.018), edge(k, 1, 0.018), edge(k + 1, 1, 0.018), edge(k + 1, -1, 0.018)], inside(k));
    }
  }
  s.tube([{ at: [x, y, z - 0.03], r: [r * 0.94, r * 0.94] }, { at: [x, y, z - 0.029], r: [0.002, 0.002] }], { on: 'gun', prop: true, fabric: 'plain', colour: 0x14100c, sides: 10 });
}

/** Barrel on a two-wheeled carriage, the trail behind it on the ground. */
function fieldGun(s: Sculptor, long: boolean, painted?: number): void {
  const z = 0.35;
  const gun = { on: 'gun', prop: true } as const;
  const [r, reach] = long ? [0.1, 1.05] : [0.12, 0.9];
  const y = 0.78;
  const rings: Ring[] = [
    { at: [0, y, z - 0.62], r: [0.004, 0.004] }, { at: [0, y, z - 0.6], r: [0.05, 0.05] }, { at: [0, y, z - 0.53], r: [0.035, 0.035] }, { at: [0, y, z - 0.5], r: [r * 1.35, r * 1.35] },
    { at: [0, y, z - 0.42], r: [r * 1.35, r * 1.35] }, { at: [0, y, z - 0.4], r: [r * 1.18, r * 1.18] }, { at: [0, y + 0.01, z + 0.1], r: [r * 1.06, r * 1.06] }, { at: [0, y + 0.01, z + 0.12], r: [r * 1.16, r * 1.16] },
    { at: [0, y + 0.01, z + 0.18], r: [r * 0.98, r * 0.98] }, { at: [0, y + 0.02, z + reach - 0.1], r: [r * 0.8, r * 0.8] }, { at: [0, y + 0.02, z + reach - 0.04], r: [r * 1.1, r * 1.1] }, { at: [0, y + 0.02, z + reach], r: [r, r] }, { at: [0, y + 0.02, z + reach], r: [r * 0.55, r * 0.55] },
  ];
  const torn = z + 0.44;
  s.tube(s.burst ? [...rings.filter(({ at }) => at[2] < torn - 0.02), { at: [0, y + 0.015, torn], r: [r * 0.93, r * 0.93] }] : rings, { ...gun, fabric: 'steel', colour: BRONZE, sides: 10 });
  if (s.burst) flower(s, [0, y + 0.015, torn], r * 0.93);
  else s.tube([{ at: [0, y + 0.02, z + reach + 0.004], r: [r * 0.56, r * 0.56] }, { at: [0, y + 0.02, z + reach + 0.005], r: [0.002, 0.002] }], { ...gun, fabric: 'plain', colour: 0x14100c, sides: 10 });
  for (const x of [-0.15, 0.15]) {
    s.tube([{ at: [x, 0.7, z + 0.32], r: [0.03, 0.08] }, { at: [x, 0.66, z - 0.1], r: [0.034, 0.11] }, { at: [x * 0.9, 0.42, z - 0.75], r: [0.032, 0.08] }, { at: [x * 0.7, 0.07, z - 1.4], r: [0.03, 0.06] }], { ...gun, fabric: 'plain', colour: painted ?? 0xffffff, team: painted === undefined, sides: 4 });
  }
  s.bar([-0.12, 0.12, z - 1.3], [0.12, 0.12, z - 1.3], 0.03, 0.05, { ...gun, fabric: 'plain', colour: WOOD });
  gunWheels(s, z, painted);
}

function crewman(s: Sculptor, french: boolean, first: boolean): void {
  legs(s, 0xcfc4a8, 0x3a281a);
  breeches(s, cloth(first ? 0x6d5a40 : 0x5c5348));
  trunk(s, first ? team() : cloth(0xb7a27c), 1.08);
  skirt(s, first ? team(0xe4e4e4) : cloth(0xb7a27c), 0.16, 1.08);
  belt(s);
  arms(s, team(), cloth(LINEN), 1.1);
  head(s, HAIR[first ? 0 : 1]!, !first);
  if (first === french) plumedHat(s, 0x5a4632);
  else morion(s);
}

/** Two men serve a gun; the first one has the burning match on a pole. */
function cannon(french: boolean, others = false): FigureSpec {
  return {
    fighting: 'cannon',
    sculpt: (s) => {
      crewman(s, french, true);
      const [x, y] = [-0.23, 0.835];
      s.bar([x, y, -0.25], [x, y, 0.62], 0.012, 0.012, { on: 'handR', prop: true, fabric: 'plain', colour: WOOD });
      s.bar([x, y, 0.6], [x, y + 0.03, 0.68], 0.018, 0.018, { on: 'handR', prop: true, fabric: 'plain', colour: 0xff8a30 });
      const second = new Sculptor();
      crewman(second, french, false);
      s.add(second, '2');
      if (!others) fieldGun(s, !french);
    },
  };
}

/** Thin barrels side by side in two rows on a cart, with one trough of powder behind each row. */
function organGun(french: boolean): FigureSpec {
  const crew = cannon(french, true);
  return {
    fighting: 'cannon',
    sculpt: (s) => {
      crew.sculpt(s);
      const gun = { on: 'gun', prop: true } as const;
      const iron = { ...gun, fabric: 'steel', colour: 0x5b6068 } as const;
      const z = 0.35;
      for (const [row, y] of [0.68, 0.79].entries()) {
        for (let i = 0; i < 6; i++) {
          const x = (i - 2.5) * 0.086;
          const spread = x * 0.12;
          s.tube([{ at: [x, y, z - 0.32], r: [0.004, 0.004] }, { at: [x, y, z - 0.31], r: [0.038, 0.038] }, { at: [x + spread * 0.5, y + 0.015, z + 0.1], r: [0.031, 0.031] }, { at: [x + spread, y + 0.03, z + 0.56], r: [0.028, 0.028] }, { at: [x + spread, y + 0.032, z + 0.6], r: [0.036, 0.036] }, { at: [x + spread, y + 0.032, z + 0.62], r: [0.018, 0.018] }], { ...iron, sides: 7 });
          s.tube([{ at: [x + spread, y + 0.032, z + 0.622], r: [0.02, 0.02] }, { at: [x + spread, y + 0.032, z + 0.623], r: [0.002, 0.002] }], { ...gun, fabric: 'plain', colour: 0x14100c, sides: 6 });
        }
        s.bar([-0.26, y + 0.045, z - 0.26], [0.26, y + 0.045, z - 0.26], 0.03, 0.035, { ...gun, fabric: 'plain', colour: 0x2e2620 });
        // straps of iron hold the barrels down
        for (const d of [-0.14, 0.3]) s.bar([-0.27, y + 0.045 + d * 0.03, z + d], [0.27, y + 0.045 + d * 0.03, z + d], 0.014, 0.04, iron);
        block(s, [-0.27, y - 0.058, z - 0.3], [0.27, y - 0.036, z + 0.42 - row * 0.06], plain('gun', WOOD));
      }
      for (const x of [-0.29, 0.29]) block(s, [x - 0.02, 0.56, z - 0.3], [x + 0.02, 0.8, z + 0.38], plain('gun', 0x6a4526));
      s.tube([{ at: [0, 0.56, z + 0.1], r: [0.08, 0.06] }, { at: [0, 0.4, z - 0.45], r: [0.06, 0.06] }, { at: [0, 0.07, z - 1.25], r: [0.045, 0.05] }], { ...gun, fabric: 'plain', colour: WOOD, sides: 6 });
      s.bar([-0.12, 0.61, z + 0.42], [0.12, 0.61, z + 0.42], 0.02, 0.09, { ...team(), on: 'gun', prop: true });
      gunWheels(s, z);
    },
  };
}

/** A short, fat barrel that points at the sky, between two cheeks on a cart. */
function mortar(french: boolean): FigureSpec {
  const crew = cannon(french, true);
  return {
    fighting: 'cannon',
    sculpt: (s) => {
      crew.sculpt(s);
      const gun = { on: 'gun', prop: true } as const;
      const [rise, run] = [Math.sin(0.95), Math.cos(0.95)];
      const along = (d: number): P3 => [0, 0.72 + d * rise, 0.3 + d * run];
      const ring = (d: number, r: number): Ring => ({ at: along(d), r: [r, r] });
      s.tube([ring(-0.24, 0.02), ring(-0.22, 0.12), ring(-0.1, 0.16), ring(0.02, 0.17), ring(0.05, 0.23), ring(0.12, 0.23), ring(0.15, 0.2), ring(0.4, 0.2), ring(0.42, 0.24), ring(0.5, 0.24), ring(0.5, 0.15)], { ...gun, fabric: 'steel', colour: BRONZE, sides: 12 });
      s.tube([ring(0.502, 0.152), ring(0.503, 0.003)], { ...gun, fabric: 'plain', colour: 0x14100c, sides: 12 });
      // two handles, as on the bronze ones
      for (const x of [-0.05, 0.05]) s.tube([0.2, 0.24, 0.32, 0.36].map((d, i): Ring => { const [, y, z] = along(d); const out = i % 3 ? 0.27 : 0.19; return { at: [x, y + out * run, z - out * rise], r: [0.014, 0.014] }; }), { ...gun, fabric: 'steel', colour: BRONZE, sides: 5 });
      for (const x of [-0.24, 0.24]) s.tube([{ at: [x, 0.62, 0.92], r: [0.035, 0.07] }, { at: [x, 0.7, 0.4], r: [0.04, 0.16] }, { at: [x, 0.62, 0.05], r: [0.04, 0.13] }, { at: [x, 0.16, -0.72], r: [0.035, 0.06] }], { ...gun, fabric: 'plain', colour: 0xffffff, team: true, sides: 4 });
      for (const z of [0.8, -0.05, -0.6]) s.bar([-0.24, z < -0.5 ? 0.24 : 0.56, z], [0.24, z < -0.5 ? 0.24 : 0.56, z], 0.05, 0.08, { ...gun, fabric: 'plain', colour: WOOD });
      // the next bombs lie ready
      for (const [x, z] of [[-0.09, -0.32], [0.09, -0.34]] as const) s.tube([[-0.09, 0.005], [-0.06, 0.065], [0, 0.09], [0.06, 0.065], [0.09, 0.02], [0.12, 0.018]].map(([d, r]): Ring => ({ at: [x, 0.55 + d!, z], r: [r!, r!] })), { ...gun, fabric: 'plain', colour: 0x26231f, sides: 8 });
      gunWheels(s, 0.35);
    },
  };
}

const TIMBER = 0x8a6238;
const HIDE = 0x7d5a3c;
const plain = (on: string, colour: number): Skin => ({ on, prop: true, fabric: 'plain', colour });
/** From stern to bow: place along the ship, half width, height of the edge and of the keel. */
type Rib = readonly [z: number, half: number, edge: number, keel: number];
/** Clinker-built hull, open at the top; the uppermost plank has the colour of the side. */
function hull(s: Sculptor, ribs: readonly Rib[], planks: number, thick = 0.05, paint?: (plank: number) => number): void {
  const point = ([z, w, top, keel]: Rib, j: number, side: number, inside = 0): P3 => {
    const u = j / planks;
    return [side * Math.max(0.01, w * Math.sin((u * Math.PI) / 2) - inside), keel + (top - keel) * (1 - Math.cos((u * Math.PI) / 2)) + inside * 0.6, z];
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i + 1 < ribs.length; i++) {
      for (let j = 0; j < planks; j++) {
        const quad = (inside: number): [P3, P3, P3, P3] => [point(ribs[i]!, j, side, inside), point(ribs[i + 1]!, j, side, inside), point(ribs[i + 1]!, j + 1, side, inside), point(ribs[i]!, j + 1, side, inside)];
        const [a, b, c, d] = quad(0);
        const skin = j === planks - 1 ? { ...plain('gun', 0xffffff), team: true } : plain('gun', paint?.(j) ?? [0x7a5230, 0x8a6038, 0x73492a][(i + j) % 3]!);
        s.face(side > 0 ? [a, d, c, b] : [a, b, c, d], skin);
        const [e, f, g, h] = quad(thick);
        s.face(side > 0 ? [e, f, g, h] : [e, h, g, f], plain('gun', j % 2 ? 0x5d4026 : 0x674729));
      }
      beam(s, point(ribs[i]!, planks, side), point(ribs[i + 1]!, planks, side), thick * 0.9, thick, 0x5a3b20);
    }
  }
}

/** Deck of boards across the ship, between two places along it. */
function deck(s: Sculptor, y: number, from: number, to: number, half: (z: number) => number): void {
  const boards = Math.round((to - from) / 0.2);
  for (let i = 0; i < boards; i++) {
    const [z0, z1] = [from + ((to - from) * i) / boards, from + ((to - from) * (i + 1)) / boards - 0.02];
    s.face([[-half(z0), y, z0], [-half(z1), y, z1], [half(z1), y, z1], [half(z0), y, z0]], plain('gun', [0xa47c4e, 0x95703f, 0xab8557][i % 3]!));
  }
}

/** A square sail full of wind, striped in the colour of the side, on a mast with ropes. */
function sail(s: Sculptor, z: number, foot: number, top: number, half: number, low: number, belly: number, ropes: number, white = false): void {
  beam(s, [0, foot, z], [0, top, z], 0.09, 0.09, 0x9a7044);
  const high = top - 0.45;
  beam(s, [-half - 0.15, high, z + 0.12], [half + 0.15, high, z + 0.12], 0.055, 0.055, 0x9a7044);
  const [across, down] = [6, 5];
  const at = (i: number, k: number): P3 => {
    const [u, v] = [i / across, k / down];
    return [(u * 2 - 1) * half * (1 - 0.06 * Math.sin(v * Math.PI)), high - v * (high - low), z + 0.16 + belly * Math.sin(u * Math.PI) ** 0.7 * Math.sin((0.15 + v * 0.85) * Math.PI * 0.8)];
  };
  for (let i = 0; i < across; i++) {
    for (let k = 0; k < down; k++) {
      const [a, b, c, d] = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
      const skin = i % 2 && !white ? { ...plain('gun', 0xffffff), team: true } : plain('gun', white && i % 2 ? 0xddd3ba : 0xe9dfc6);
      s.face([a, b, c, d], skin);
      s.face([a, d, c, b], skin);
    }
  }
  for (const x of [-ropes, ropes]) for (const back of [-0.55, -0.15]) beam(s, [0, top - 0.25, z], [x, low - 0.35, z + back], 0.014, 0.014, 0x6e5a38);
  // pennant
  const flag = { ...plain('gun', 0xffffff), team: true };
  const flap: [P3, P3, P3, P3] = [[0, top, z], [0, top - 0.24, z], [0, top - 0.15, z - 0.85], [0, top - 0.09, z - 0.85]];
  s.face(flap, flag);
  s.face([flap[0], flap[3], flap[2], flap[1]], flag);
}

/** Fighting platform with battlements, on posts over the end of the ship. */
function castle(s: Sculptor, y: number, from: number, to: number, half: number): void {
  deck(s, y, from, to, () => half);
  s.face([[-half, y - 0.05, from], [half, y - 0.05, from], [half, y - 0.05, to], [-half, y - 0.05, to]], plain('gun', 0x5d4026));
  const wall = (a: P3, b: P3) => {
    const steps = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.22) | 1);
    for (let i = 0; i < steps; i++) {
      const part = (t: number, height: number): P3 => [a[0] + (b[0] - a[0]) * t, height, a[2] + (b[2] - a[2]) * t];
      const top = y + (i % 2 ? 0.3 : 0.52);
      const [t0, t1] = [i / steps, (i + 1) / steps];
      const face: [P3, P3, P3, P3] = [part(t0, y - 0.12), part(t1, y - 0.12), part(t1, top), part(t0, top)];
      const skin = i % 4 === 2 ? { ...plain('gun', 0xffffff), team: true } : plain('gun', i % 2 ? 0x8a6038 : 0x7a5230);
      s.face(face, skin);
      s.face([face[0], face[3], face[2], face[1]], skin);
    }
  };
  wall([-half, y, from], [half, y, from]);
  wall([-half, y, to], [half, y, to]);
  wall([-half, y, from], [-half, y, to]);
  wall([half, y, from], [half, y, to]);
  for (const x of [-half + 0.08, half - 0.08]) for (const z of [from + 0.08, to - 0.08]) beam(s, [x * 0.8, y - 1.1, z], [x, y, z], 0.05, 0.05, 0x5a3b20);
}

/** Broad ship for soldiers: a low open hold with benches and one big sail. */
function cog(s: Sculptor): void {
  const ribs: Rib[] = [[-3.3, 0.5, 2.1, 0.9], [-2.8, 1.0, 1.85, 0.35], [-1.6, 1.38, 1.5, 0.05], [0, 1.48, 1.4, 0], [1.5, 1.32, 1.5, 0.06], [2.6, 0.82, 1.8, 0.4], [3.2, 0.3, 2.15, 1], [3.45, 0.04, 2.35, 1.5]];
  hull(s, ribs, 6, 0.07);
  deck(s, 0.95, -2.3, 2.4, (z) => 1.16 - Math.max(0, z - 0.8) * 0.36 - Math.max(0, -z - 1.4) * 0.3);
  deck(s, 1.7, -3.2, -2.1, (z) => 0.95 + (z + 2.1) * 0.35);
  for (const z of [-1.4, -0.7, 0.9]) beam(s, [-1.2, 1.2, z], [1.2, 1.2, z], 0.035, 0.14, 0x9a7044);
  sail(s, 0.2, 0.9, 5.2, 1.55, 2.35, 0.55, 1.35);
  // rudder, stem and gangway along the side
  beam(s, [0, 0.4, -3.35], [0, 2.3, -3.42], 0.05, 0.16, 0x5a3b20);
  beam(s, [0, 2.25, -3.4], [0, 2.3, -2.7], 0.035, 0.035, 0x9a7044);
  beam(s, [0, 1.6, 3.42], [0, 2.9, 3.75], 0.07, 0.09, 0x5a3b20);
  beam(s, [1.25, 1.55, -1.3], [1.32, 1.55, 1.3], 0.04, 0.2, 0xa47c4e);
  // barrels and sacks
  for (const [x, z] of [[-0.8, 1.9], [-0.45, 2.1], [0.75, -1.85]] as const) {
    s.tube([{ at: [x, 0.95, z], r: [0.17, 0.17] }, { at: [x, 1.15, z], r: [0.21, 0.21] }, { at: [x, 1.36, z], r: [0.17, 0.17] }, { at: [x, 1.36, z], r: [0.01, 0.01] }], { ...plain('gun', 0x8a6038), sides: 9 });
  }
}

/** Higher and longer, with a castle at either end, shields along the side and a big crossbow at the bow. */
function warship(s: Sculptor): void {
  const ribs: Rib[] = [[-3.9, 0.7, 2.5, 1.2], [-3.3, 1.12, 2.2, 0.45], [-2, 1.4, 1.85, 0.08], [0, 1.48, 1.7, 0], [1.8, 1.32, 1.85, 0.08], [3.1, 0.82, 2.2, 0.5], [3.9, 0.3, 2.6, 1.3], [4.2, 0.04, 2.85, 1.9]];
  hull(s, ribs, 7, 0.07);
  deck(s, 1.35, -2.7, 2.6, (z) => 1.26 - Math.max(0, z - 1) * 0.34 - Math.max(0, -z - 1.8) * 0.2);
  castle(s, 2.5, -4.0, -2.35, 0.98);
  castle(s, 2.35, 1.75, 3.5, 0.72);
  sail(s, -0.35, 1.3, 6.4, 1.75, 2.85, 0.65, 1.4);
  // top castle
  s.tube([{ at: [0, 5.35, -0.35], r: [0.1, 0.1] }, { at: [0, 5.45, -0.35], r: [0.3, 0.3] }, { at: [0, 5.85, -0.35], r: [0.36, 0.36] }, { at: [0, 5.85, -0.35], r: [0.3, 0.3] }, { at: [0, 5.5, -0.35], r: [0.2, 0.2] }], { ...plain('gun', 0x7a5230), sides: 10 });
  beam(s, [0, 0.6, -4.0], [0, 2.7, -4.12], 0.05, 0.17, 0x5a3b20);
  beam(s, [0, 2.2, 4.1], [0, 3.1, 5.1], 0.06, 0.06, 0x5a3b20);
  // shields between the castles
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = -1.95 + i * 0.58;
      const x = side * (1.47 - Math.abs(z) * 0.035);
      s.tube([{ at: [x, 1.72, z], r: [0.23, 0.23] }, { at: [x + side * 0.07, 1.72, z], r: [0.2, 0.2] }, { at: [x + side * 0.12, 1.72, z], r: [0.05, 0.05] }], i % 2 ? { ...plain('gun', 0xffffff), team: true, sides: 9 } : { ...plain('gun', 0xe2d6b4), sides: 9 });
    }
  }
  // crossbow on the bow castle
  beam(s, [0, 2.35, 3.05], [0, 2.85, 3.05], 0.06, 0.06, 0x5a3b20);
  beam(s, [0, 2.88, 2.5], [0, 2.95, 3.75], 0.05, 0.07, 0x9a7044);
  for (const side of [-1, 1]) {
    beam(s, [0, 2.95, 3.6], [side * 0.62, 2.95, 3.35], 0.035, 0.05, 0x5a3b20);
    beam(s, [side * 0.62, 2.95, 3.35], [0, 2.95, 2.75], 0.01, 0.01, 0xd8c79c);
  }
  beam(s, [0, 3.0, 2.8], [0, 3.04, 3.95], 0.02, 0.02, 0xb9c0c8);
}

/** The ship of the time of gunpowder: high castles, two masts with square sails, and guns that look out of the side. */
function carrack(s: Sculptor): void {
  const ribs: Rib[] = [[-4.1, 0.85, 3.0, 1.1], [-3.4, 1.3, 2.7, 0.4], [-2, 1.62, 2.15, 0.05], [0, 1.72, 1.9, 0], [1.8, 1.55, 2.05, 0.06], [3.1, 1.0, 2.55, 0.45], [3.9, 0.42, 3.0, 1.2], [4.3, 0.04, 3.3, 1.9]];
  hull(s, ribs, 8, 0.08);
  deck(s, 1.6, -2.5, 2.4, (z) => 1.45 - Math.max(0, z - 1) * 0.34 - Math.max(0, -z - 1.7) * 0.2);
  stem(s, ribs);
  castle(s, 2.5, -4.05, -1.7, 1.18);
  castle(s, 3.35, -4.1, -2.9, 0.92);
  castle(s, 2.75, 1.9, 3.85, 0.85);
  sail(s, -0.2, 1.5, 7.2, 1.95, 3.1, 0.7, 1.5);
  sail(s, 2.5, 2.7, 6.1, 1.15, 3.65, 0.45, 0.85);
  s.tube([{ at: [0, 6.0, -0.2], r: [0.1, 0.1] }, { at: [0, 6.1, -0.2], r: [0.34, 0.34] }, { at: [0, 6.5, -0.2], r: [0.4, 0.4] }, { at: [0, 6.5, -0.2], r: [0.34, 0.34] }, { at: [0, 6.15, -0.2], r: [0.2, 0.2] }], { ...plain('gun', 0x7a5230), sides: 10 });
  beam(s, [0, 0.6, -4.2], [0, 3.2, -4.32], 0.06, 0.18, 0x5a3b20);
  beam(s, [0, 2.6, 4.1], [0, 3.8, 5.5], 0.07, 0.07, 0x5a3b20);
  // wales along the hull
  for (const side of [-1, 1]) for (const y of [1.12, 1.62]) {
    const along: P3[] = [[side * 1.42, y, -2.7], [side * (y > 1.5 ? 1.68 : 1.6), y, -1.4], [side * (y > 1.5 ? 1.74 : 1.66), y, 0], [side * (y > 1.5 ? 1.6 : 1.5), y, 1.6], [side * 1.22, y + 0.06, 2.6]];
    for (let i = 0; i + 1 < along.length; i++) beam(s, along[i]!, along[i + 1]!, 0.05, 0.07, 0x4b3019);
  }
  // guns in their ports, the lids open above them
  const metal = plain('gun', 0x3b3a3c);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = -1.75 + i * 1.05;
    const x = side * (1.6 - Math.abs(z) * 0.06);
    beam(s, [x - side * 0.06, 1.38, z], [x + side * 0.05, 1.38, z], 0.3, 0.3, 0x1d1511);
    s.tube([{ at: [x - side * 0.1, 1.38, z], r: [0.11, 0.11] }, { at: [x + side * 0.42, 1.42, z], r: [0.09, 0.09] }, { at: [x + side * 0.42, 1.42, z], r: [0.12, 0.12] }, { at: [x + side * 0.5, 1.425, z], r: [0.12, 0.12] }, { at: [x + side * 0.5, 1.425, z], r: [0.05, 0.05] }], { ...metal, sides: 8 });
    beam(s, [x + side * 0.03, 1.56, z], [x + side * 0.24, 1.74, z], 0.3, 0.03, 0xb3322a);
  }
  // a lantern at the stern
  beam(s, [0, 3.35, -4.1], [0, 4.15, -4.3], 0.03, 0.03, 0x3b3a3c);
  s.tube([{ at: [0, 4.1, -4.32], r: [0.05, 0.05] }, { at: [0, 4.16, -4.32], r: [0.13, 0.13] }, { at: [0, 4.4, -4.32], r: [0.13, 0.13] }, { at: [0, 4.52, -4.32], r: [0.02, 0.02] }], { ...plain('gun', 0xe8b84a), sides: 8 });
}

/** The post at the bow that both sides end at. */
function stem(s: Sculptor, ribs: readonly Rib[]): void {
  const [z, , top, low] = ribs.at(-1)!;
  const [before, , , keel] = ribs.at(-2)!;
  beam(s, [0, low - 0.05, z], [0, top + 0.12, z + 0.02], 0.13, 0.13, 0x4b3019);
  beam(s, [0, keel, before], [0, low, z], 0.12, 0.12, 0x4b3019);
}

/** Black felt, a brass plate, a peak and a plume. */
function shako(s: Sculptor, plume: number, felt = 0x1c1b1e): void {
  const on = { fabric: 'plain', on: 'head' } as const;
  s.tube([{ at: [0, 1.69, 0], r: [0.093, 0.108] }, { at: [0, 1.8, 0], r: [0.092, 0.105] }, { at: [0, 1.9, 0.002], r: [0.1, 0.112] }, { at: [0, 1.905, 0.002], r: [0.004, 0.004] }], { ...on, colour: felt, sides: 12 });
  s.tube([{ at: [0, 1.692, 0.075], r: [0.075, 0.07] }, { at: [0, 1.68, 0.1], r: [0.072, 0.066] }, { at: [0, 1.679, 0.1], r: [0.004, 0.004] }], { ...on, colour: 0x111013, sides: 10 });
  s.bar([0, 1.75, 0.106], [0, 1.84, 0.11], 0.035, 0.012, { ...on, colour: 0xd8b04a });
  s.tube([{ at: [0, 1.89, 0.095], r: [0.014, 0.014] }, { at: [0, 1.96, 0.1], r: [0.022, 0.022] }, { at: [0, 2.03, 0.1], r: [0.006, 0.006] }], { ...on, colour: plume, sides: 6 });
}

/** The tall fur cap of the old guard. */
function bearskin(s: Sculptor): void {
  const fur = { fabric: 'cloth', on: 'head', colour: 0x1d1916 } as const;
  s.tube([{ at: [0, 1.68, -0.005], r: [0.098, 0.112] }, { at: [0, 1.76, 0], r: [0.12, 0.13] }, { at: [0, 1.9, 0.005], r: [0.125, 0.132] }, { at: [0, 2.0, 0], r: [0.095, 0.1] }, { at: [0, 2.03, 0], r: [0.006, 0.006] }], { ...fur, sides: 12 });
  s.bar([0, 1.72, 0.125], [0, 1.83, 0.135], 0.09, 0.012, { fabric: 'plain', on: 'head', colour: 0xc99a3c });
  s.tube([{ at: [0.1, 1.82, 0.03], r: [0.014, 0.014] }, { at: [0.125, 1.95, 0.02], r: [0.022, 0.022] }, { at: [0.12, 2.06, 0.01], r: [0.006, 0.006] }], { fabric: 'cloth', on: 'head', colour: 0xc8322a, sides: 6 });
}

/** White belts across the chest, with a cartridge box and a knapsack. */
function crossBelts(s: Sculptor, colour = 0xf1ece0): void {
  for (const side of [1, -1]) {
    const strap: P3[] = [[side * 0.12, 1.465, 0.04], [side * 0.075, 1.38, 0.135], [side * -0.005, 1.26, 0.152], [side * -0.09, 1.13, 0.135], [side * -0.17, 1.03, 0.04]];
    s.tube(strap.map((at): Ring => ({ at, r: [0.024, 0.01] })), { fabric: 'plain', colour, on: 'chest', sides: 4 });
  }
  s.bar([0.2, 0.94, -0.06], [0.2, 0.84, -0.06], 0.07, 0.14, { fabric: 'plain', colour: 0x1d1a18, on: 'hips' });
  s.bar([0, 1.42, -0.165], [0, 1.17, -0.185], 0.27, 0.11, { fabric: 'plain', colour: 0x6f5a42, on: 'chest' });
  s.bar([-0.16, 1.455, -0.16], [0.16, 1.455, -0.16], 0.085, 0.085, { fabric: 'cloth', colour: 0x8b8a86, on: 'chest' });
  wrapped.add(s);
}

/** A flintlock, with or without the bayonet. */
function musket(s: Sculptor, bayonet: boolean, wood = 0x6b3f22): void {
  const prop = { on: 'gear', prop: true } as const;
  const [x, y] = [-0.06, 1.24];
  s.tube([{ at: [x, y - 0.085, -0.24], r: [0.016, 0.055] }, { at: [x, y - 0.05, -0.05], r: [0.017, 0.03] }, { at: [x, y - 0.012, 0.08], r: [0.02, 0.026] }, { at: [x, y - 0.01, 0.86], r: [0.015, 0.015] }], { ...prop, fabric: 'plain', colour: wood, sides: 6 });
  s.tube([{ at: [x, y + 0.012, 0.05], r: [0.015, 0.015] }, { at: [x, y + 0.012, 0.98], r: [0.011, 0.011] }, { at: [x, y + 0.012, 0.985], r: [0.003, 0.003] }], { ...prop, fabric: 'steel', colour: bayonet ? 0xc3c8ce : 0x5d5146, sides: 6 });
  s.bar([x - 0.025, y + 0.04, 0.06], [x - 0.025, y - 0.012, 0.15], 0.01, 0.014, { ...prop, fabric: 'steel', colour: 0xc9ced6 });
  for (const z of [0.35, 0.62]) s.tube([{ at: [x, y, z], r: [0.022, 0.026] }, { at: [x, y, z + 0.02], r: [0.022, 0.026] }], { ...prop, fabric: 'steel', colour: 0xc99a3c, sides: 6 });
  if (bayonet) s.tube([{ at: [x + 0.018, y + 0.005, 0.93], r: [0.007, 0.007] }, { at: [x + 0.024, y + 0.004, 1.02], r: [0.011, 0.009] }, { at: [x + 0.022, y + 0.004, 1.4], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: 0xe3e8ee, sides: 4 });
}

const CREAM = 0xe4ddcc;
/** Coat with facings, white trousers and black gaiters. */
function uniform(s: Sculptor, coat: Skin, facing: number | Skin, trousers: number, gaiters = 0x1f1c1b, tails = 0.2): void {
  legs(s, trousers, gaiters);
  trunk(s, coat, 1.06);
  skirt(s, coat, tails, 1.04);
  arms(s, coat, coat, 1.06);
  // collar, cuffs and white lace on the chest
  s.tube([{ at: [0, 1.46, 0], r: [0.085, 0.08] }, { at: [0, 1.525, 0.004], r: [0.07, 0.074] }], { ...(typeof facing === 'number' ? cloth(facing) : facing), on: 'chest', sides: 10 });
  for (const y of [1.36, 1.28, 1.2]) s.bar([-0.055, y, 0.137 - (1.36 - y) * 0.02], [0.055, y, 0.137 - (1.36 - y) * 0.02], 0.016, 0.012, { fabric: 'plain', colour: CREAM, on: 'chest' });
}

const lineSoldier = (french: boolean): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    uniform(s, team(), french ? 0xb93a30 : 0xd9b44a, french ? 0xefe9dc : 0x9b9a96, french ? 0x1f1c1b : 0x2b2827);
    head(s, HAIR[french ? 2 : 1]!, false);
    crossBelts(s);
    shako(s, french ? 0xc8322a : 0xf0ece2);
    musket(s, true);
  },
});

const oldGuard = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    uniform(s, team(0xb9c2d8), 0xc8322a, 0xf3eee2, 0xf3eee2, 0.34);
    head(s, HAIR[2]!, true);
    crossBelts(s);
    // red epaulettes
    for (const x of [-1, 1]) s.tube([{ at: [x * 0.13, 1.475, 0], r: [0.02, 0.05] }, { at: [x * 0.21, 1.455, 0], r: [0.035, 0.06] }, { at: [x * 0.24, 1.42, 0], r: [0.02, 0.05] }], { fabric: 'cloth', colour: 0xc8322a, on: 'chest', sides: 6 });
    bearskin(s);
    musket(s, true);
  },
});

/** White coat; collar, sash and blanket show whose side he is on. */
function whiteCoat(s: Sculptor, coat = 0xe9e5da, trousers = 0xe4e0d4): void {
  uniform(s, cloth(coat), team(), trousers, 0x1f1c1b, 0.24);
  sash(s);
  s.tube([-0.19, -0.18, 0, 0.18, 0.19].map((x, i): Ring => ({ at: [x, 1.475, -0.17], r: i % 4 ? [0.06, 0.06] : [0.02, 0.02] })), { ...team(), on: 'chest', sides: 10 });
}

const austrian = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    whiteCoat(s);
    head(s, HAIR[1]!, false);
    crossBelts(s);
    shako(s, 0xe0b23c);
    musket(s, true);
  },
});

/** From the mountains of Tyrol: pike-grey, with a hat turned up on one side. */
const tyrolean = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    uniform(s, cloth(0x8f9c9a), team(), 0x7f8c8b, 0x1b1a1a, 0.14);
    head(s, HAIR[2]!, true);
    crossBelts(s, 0x1b1a1c);
    sash(s);
    s.tube([-0.19, -0.18, 0, 0.18, 0.19].map((x, i): Ring => ({ at: [x, 1.475, -0.17], r: i % 4 ? [0.06, 0.06] : [0.02, 0.02] })), { ...team(), on: 'chest', sides: 10 });
    const felt = { fabric: 'plain', on: 'head', colour: 0x23211f } as const;
    s.tube([{ at: [0, 1.7, 0], r: [0.17, 0.18] }, { at: [0, 1.725, 0], r: [0.165, 0.175] }, { at: [0, 1.73, 0], r: [0.1, 0.112] }, { at: [0, 1.84, 0], r: [0.092, 0.1] }, { at: [0, 1.86, 0], r: [0.005, 0.005] }], { ...felt, sides: 12 });
    s.bar([0.13, 1.72, 0], [0.105, 1.87, 0], 0.03, 0.2, felt);
    s.tube([{ at: [0.125, 1.82, 0.01], r: [0.012, 0.012] }, { at: [0.13, 1.95, 0], r: [0.022, 0.026] }, { at: [0.115, 2.05, -0.02], r: [0.004, 0.004] }], { fabric: 'cloth', on: 'head', colour: 0x2f6b3a, sides: 6 });
    musket(s, false, 0x5a3520);
  },
});

const greenJacket = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    uniform(s, cloth(0x35523a), team(), 0x3f5a42, 0x1b1a1a, 0.14);
    head(s, HAIR[0]!, true);
    crossBelts(s, 0x1b1a1c);
    sash(s);
    // his blanket shows whose side he is on
    s.tube([-0.19, -0.18, 0, 0.18, 0.19].map((x, i): Ring => ({ at: [x, 1.475, -0.17], r: i % 4 ? [0.06, 0.06] : [0.02, 0.02] })), { ...team(), on: 'chest', sides: 10 });
    shako(s, 0x3c7a3f);
    musket(s, false, 0x4c2c18);
  },
});

/** A light rider with a sabre: braids on the chest and a second jacket over the shoulder, or an English one with a shako. */
const lightRider = (french: boolean, hungarian = false): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    horse(s, hungarian ? 0xb9b1a4 : french ? 0x4d3020 : 0x7a4a28, french ? 0x17100b : 0x22150d);
    tack(s);
    uniform(s, team(), french ? 0xb93a30 : 0xe4ddcc, french ? 0xb93a30 : 0x8d8c88, 0x1f1c1b, 0.1);
    for (let i = 0; i < 5; i++) s.bar([-0.1, 1.4 - i * 0.055, 0.128 + (i ? 0.012 : 0)], [0.1, 1.4 - i * 0.055, 0.128 + (i ? 0.012 : 0)], 0.014, 0.014, { fabric: 'plain', colour: french ? 0xe0b23c : CREAM, on: 'chest' });
    belt(s);
    head(s, HAIR[french ? 0 : 1]!, french);
    if (french) {
      s.tube([{ at: [0.17, 1.47, -0.02], r: [0.07, 0.1] }, { at: [0.24, 1.36, -0.06], r: [0.075, 0.11] }, { at: [0.27, 1.12, -0.1], r: [0.07, 0.11] }, { at: [0.27, 1.02, -0.1], r: [0.02, 0.06] }], { ...team(0xd6d6e2), on: 'chest', sides: 8 });
      s.tube([{ at: [0.18, 1.49, -0.02], r: [0.075, 0.105] }, { at: [0.2, 1.45, -0.03], r: [0.08, 0.115] }], { fabric: 'cloth', colour: 0x3b2f28, on: 'chest', sides: 8 });
      wrapped.add(s);
      if (hungarian) { shako(s, 0xe0b23c); sabre(s); return; }
      // fur cap with a coloured bag
      s.tube([{ at: [0, 1.69, 0], r: [0.1, 0.115] }, { at: [0, 1.78, 0], r: [0.112, 0.125] }, { at: [0, 1.86, 0], r: [0.108, 0.12] }, { at: [0, 1.87, 0], r: [0.004, 0.004] }], { fabric: 'cloth', colour: 0x2a211c, on: 'head', sides: 12 });
      s.tube([{ at: [0.05, 1.87, 0], r: [0.05, 0.06] }, { at: [0.13, 1.83, -0.01], r: [0.03, 0.05] }, { at: [0.15, 1.72, -0.01], r: [0.008, 0.012] }], { fabric: 'cloth', colour: 0xc8322a, on: 'head', sides: 6 });
      s.tube([{ at: [0, 1.85, 0.11], r: [0.014, 0.014] }, { at: [0, 1.98, 0.115], r: [0.02, 0.02] }, { at: [0, 2.06, 0.11], r: [0.005, 0.005] }], { fabric: 'cloth', colour: 0xf0ece2, on: 'head', sides: 6 });
      wrapped.add(s);
    } else shako(s, 0xf0ece2);
    sabre(s);
  },
});

/** A light gun: two men in uniform, a carriage painted olive in France and grey in England. */
const lightGun = (french: boolean, austrian = false, dress?: (to: Sculptor, first: boolean) => void): FigureSpec => ({
  fighting: 'cannon',
  sculpt: (s) => {
    const man = (to: Sculptor, first: boolean) => {
      if (dress) return dress(to, first);
      if (austrian) whiteCoat(to, 0x7a5a40);
      else uniform(to, team(french ? 0xc4cbe0 : 0x9aa3c4), french ? 0xb93a30 : 0xc8322a, french ? 0x39456b : 0x9b9a96);
      head(to, HAIR[first ? 0 : 1]!, !first);
      shako(to, french ? 0xc8322a : 0xf0ece2);
    };
    man(s, true);
    const [x, y] = [-0.23, 0.835];
    s.bar([x, y, -0.25], [x, y, 0.62], 0.012, 0.012, { on: 'handR', prop: true, fabric: 'plain', colour: WOOD });
    s.bar([x, y, 0.6], [x, y + 0.03, 0.68], 0.018, 0.018, { on: 'handR', prop: true, fabric: 'plain', colour: 0xff8a30 });
    const second = new Sculptor();
    man(second, false);
    s.add(second, '2');
    fieldGun(s, true, austrian ? 0xc99a3e : french ? 0x5e6b3f : 0x7d858c);
  },
});

/** Red with a white cross on the left arm, the sign of the Confederation. */
function armband(s: Sculptor): void {
  s.tube([{ at: [0.27, 1.32, 0], r: [0.064, 0.064] }, { at: [0.283, 1.2, 0], r: [0.064, 0.064] }], { fabric: 'plain', colour: 0xc42a1c, on: 'armL', sides: 9 });
  const white = { fabric: 'plain', colour: 0xfaf8f0, on: 'armL' } as const;
  for (const [w, h] of [[0.022, 0.08], [0.08, 0.022]] as const) {
    s.bar([0.341, 1.26 + h / 2, 0], [0.341, 1.26 - h / 2, 0], 0.008, w, white);
    s.bar([0.277, 1.26 + h / 2, 0.064], [0.277, 1.26 - h / 2, 0.064], w, 0.008, white);
  }
}
/** Dark blue coat of the Swiss militia; collar, sash and blanket show whose side he is on. */
function militia(s: Sculptor, coat = 0x2b3a5c, trousers = 0x7d8aa0): void {
  uniform(s, cloth(coat), team(), trousers, 0x1f1c1b, 0.2);
  sash(s);
  s.tube([-0.19, -0.18, 0, 0.18, 0.19].map((x, i): Ring => ({ at: [x, 1.475, -0.17], r: i % 4 ? [0.06, 0.06] : [0.02, 0.02] })), { ...team(), on: 'chest', sides: 10 });
  armband(s);
}
const militiaman = (): FigureSpec => ({ fighting: 'gun', sculpt: (s) => { militia(s); head(s, HAIR[0]!, false); crossBelts(s); shako(s, 0xf0ece2); musket(s, true); } });
/** Dark green, with a broad hat turned up at one side. */
const swissMarksman = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    militia(s, 0x2f4a38, 0x4a564e);
    head(s, HAIR[1]!, true);
    crossBelts(s, 0x1b1a1c);
    shako(s, 0x3c7a3f);
    musket(s, false, 0x5a3520);
  },
});
const swissGunner = (to: Sculptor, first: boolean): void => { militia(to, 0x2b3a5c, 0x39456b); head(to, HAIR[first ? 0 : 2]!, !first); shako(to, 0xc8322a); };

/** The same gun behind a horse, with a padded chest to sit on. */
const horseGun = (gun: FigureSpec, coat: number, dark: number): FigureSpec => ({
  fighting: 'cannon',
  drawn: true,
  sculpt: (s) => {
    gun.sculpt(s);
    horse(s, coat, dark);
    tack(s);
    // collar and traces
    s.tube([{ at: [0, 1.36, 0.56], r: [0.2, 0.27] }, { at: [0, 1.36, 0.64], r: [0.17, 0.25] }], { fabric: 'plain', colour: 0x2e1d12, on: 'horse', sides: 12 });
    for (const x of [-1, 1]) s.tube([{ at: [x * 0.21, 1.2, 0.56], r: [0.014, 0.022] }, { at: [x * 0.3, 1.12, 0], r: [0.014, 0.022] }, { at: [x * 0.29, 0.98, -0.75], r: [0.014, 0.022] }, { at: [x * 0.12, 0.62, -1.25], r: [0.012, 0.016] }], { fabric: 'plain', colour: 0x2e1d12, on: 'horse', prop: true, sides: 5 });
    block(s, [-0.13, 0.52, -0.42], [0.13, 0.74, 0.02], plain('gun', 0x4f5a45));
    s.tube([-0.44, -0.4, 0, 0.04].map((z, i): Ring => ({ at: [0, 0.76, z], r: i % 3 ? [0.14, 0.05] : [0.1, 0.02] })), { fabric: 'plain', colour: LEATHER, on: 'gun', prop: true, sides: 8 });
  },
});

/** A galley: long, low and narrow, a row of oars on both sides, a slanting yard with a three-cornered sail, guns in the bow only. */
function galley(s: Sculptor): void {
  const ribs: Rib[] = [[-5.1, 0.35, 2.05, 1.3], [-4.4, 0.72, 1.7, 0.5], [-2.6, 0.98, 1.36, 0.06], [0, 1.05, 1.28, 0], [2.6, 0.92, 1.34, 0.06], [4.3, 0.5, 1.55, 0.5], [5, 0.05, 1.75, 1.2]];
  const [RED, GILT, DARK] = [0x9c2f27, 0xd2a548, 0x4a2f1c];
  hull(s, ribs, 7, 0.06, (j) => (j === 6 ? GILT : j === 5 ? RED : j % 2 ? 0x7d5735 : 0x6f4c2d));
  block(s, [-0.5, 0, -1.2], [0.5, 0.12, 1.2], plain('gun', 0x6f4c2d));
  deck(s, 1.2, -4.5, 4.2, (z) => 0.93 - Math.max(0, Math.abs(z) - 2.2) * 0.2);
  // the frame that carries the oars, and the oars themselves with their benches
  for (const side of [-1, 1]) {
    beam(s, [side * 1.32, 1.36, -3.2], [side * 1.32, 1.36, 3], 0.05, 0.06, DARK);
    for (const z of [-3.2, -1.65, -0.1, 1.45, 3]) beam(s, [side * 0.8, 1.3, z], [side * 1.32, 1.36, z], 0.04, 0.05, DARK);
    s.bar([side * 1.36, 1.44, -3.2], [side * 1.36, 1.44, 3], 0.015, 0.075, { ...plain('gun', 0xffffff), team: true });
    for (let i = 0; i < 13; i++) {
      const z = -2.95 + i * 0.47;
      s.bar([side * 0.55, 1.52, z], [side * 2.75, 0.72, z - 0.18], 0.026, 0.026, plain('arm', 0xb08a58));
      s.bar([side * 2.6, 0.775, z - 0.168], [side * 3.15, 0.575, z - 0.213], 0.02, 0.075, plain('arm', 0xb08a58));
      if (i % 2) beam(s, [side * 0.18, 1.3, z], [side * 0.85, 1.3, z], 0.05, 0.12, 0x8f6a42);
    }
  }
  // gangway in the middle
  block(s, [-0.16, 1.2, -3.1], [0.16, 1.34, 2.6], plain('gun', 0x9a7044));
  // mast and yard; the sail hangs from the yard to one corner at the stern
  beam(s, [0, 1.1, 0.7], [0, 4.7, 0.7], 0.09, 0.09, 0x9a7044);
  const [low, high]: P3[] = [[0.1, 2.05, 3.5], [0.1, 6.5, -2.1]];
  s.tube([{ at: low!, r: [0.035, 0.035] }, { at: [0.1, 4.3, 0.7], r: [0.07, 0.07] }, { at: high!, r: [0.025, 0.025] }], { ...plain('gun', 0x9a7044), sides: 6 });
  const corner: P3 = [0.1, 1.95, -2.3];
  const on = (u: number, v: number): P3 => {
    // u along the yard, v down to the corner
    const top: P3 = [0.1, low![1] + (high![1] - low![1]) * u, low![2] + (high![2] - low![2]) * u];
    const foot: P3 = [0.1, low![1] + (corner[1] - low![1]) * u, low![2] + (corner[2] - low![2]) * u];
    return [0.13 + Math.sin(Math.PI * v) * Math.sin(Math.PI * Math.min(1, u * 0.95)) * 0.55, top[1] + (foot[1] - top[1]) * v, top[2] + (foot[2] - top[2]) * v];
  };
  for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) {
    const [a, b, c, d] = [on(i / 8, k / 5), on(i / 8, (k + 1) / 5), on((i + 1) / 8, (k + 1) / 5), on((i + 1) / 8, k / 5)];
    const skin = i % 2 ? { ...plain('gun', 0xffffff), team: true } : plain('gun', 0xe9dfc6);
    s.face([a, b, c, d], skin);
    s.face([a, d, c, b], skin);
  }
  for (const z of [-0.6, 1.9]) for (const x of [-1, 1]) beam(s, [0, 4.55, 0.7], [x * 1.05, 1.35, z], 0.013, 0.013, 0x6e5a38);
  // tent over the stern, where the captain sits
  const hoop = (k: number, r = 0.72): P3 => { const a = (k / 8) * Math.PI; return [Math.cos(a) * r, 1.75 + Math.sin(a) * 0.72, 0]; };
  for (let j = 0; j < 4; j++) for (let k = 0; k < 8; k++) {
    const [z0, z1] = [-5 + j * 0.42, -5 + (j + 1) * 0.42];
    const [p, q] = [hoop(k), hoop(k + 1)];
    const quad: [P3, P3, P3, P3] = [[p[0], p[1], z0], [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0]];
    const skin = j % 2 ? plain('gun', 0xe9dfc6) : plain('gun', RED);
    s.face(quad, skin);
    s.face([quad[0], quad[3], quad[2], quad[1]], skin);
  }
  for (const x of [-0.72, 0.72]) for (const z of [-4.95, -3.35]) beam(s, [x, 1.25, z], [x, 1.76, z], 0.035, 0.035, GILT);
  // spur in front, and the guns above it: a big one in the middle and two small ones
  s.tube([{ at: [0, 1.62, 4.7], r: [0.11, 0.13] }, { at: [0, 1.72, 5.6], r: [0.07, 0.08] }, { at: [0, 1.8, 6.3], r: [0.02, 0.02] }], { ...plain('gun', DARK), sides: 7 });
  for (const [x, r, reach] of [[0, 0.12, 4.75], [-0.33, 0.075, 4.35], [0.33, 0.075, 4.35]] as const) {
    s.tube([{ at: [x, 1.56, 3.3], r: [0.01, 0.01] }, { at: [x, 1.56, 3.35], r: [r * 1.3, r * 1.3] }, { at: [x, 1.6, 4], r: [r * 1.1, r * 1.1] }, { at: [x, 1.66, reach - 0.05], r: [r, r] }, { at: [x, 1.66, reach], r: [r * 1.25, r * 1.25] }, { at: [x, 1.66, reach + 0.01], r: [0.01, 0.01] }], { on: 'gun', prop: true, fabric: 'steel', colour: BRONZE, sides: 9 });
    block(s, [x - 0.09, 1.2, 3.35], [x + 0.09, 1.5, 4], plain('gun', DARK));
  }
  // flag at the stern
  beam(s, [0, 2.3, -5.05], [0, 3.5, -5.2], 0.03, 0.03, GILT);
  s.ensign([0, 3.48, -5.2], 1, 0.66, 0.125);
}

/** A ship of the line: black and yellow bands with two rows of guns, three masts under white sails. */
function liner(s: Sculptor): void {
  const ribs: Rib[] = [[-4.5, 1.05, 3.5, 1.3], [-3.7, 1.5, 3.1, 0.45], [-2, 1.82, 2.6, 0.05], [0, 1.9, 2.45, 0], [2, 1.74, 2.55, 0.06], [3.4, 1.16, 2.85, 0.45], [4.2, 0.5, 3.15, 1.2], [4.6, 0.04, 3.35, 1.9]];
  const [BLACK, OCHRE] = [0x25211f, 0xd2a548];
  hull(s, ribs, 9, 0.08, (j) => (j < 3 ? 0x6b4a34 : j % 2 ? BLACK : OCHRE));
  deck(s, 2.25, -2.6, 2.6, (z) => 1.62 - Math.max(0, z - 1) * 0.3 - Math.max(0, -z - 1.7) * 0.16);
  deck(s, 3.0, -4.3, -2.1, () => 1.12);
  s.face([[-1.12, 2.2, -2.1], [1.12, 2.2, -2.1], [1.12, 3.0, -2.1], [-1.12, 3.0, -2.1]], plain('gun', 0x8a6038));
  deck(s, 2.75, 2.6, 3.7, () => 0.72);
  stem(s, ribs);
  // windows of the captain at the stern, in a gilded frame
  for (const y of [2.05, 2.75]) {
    beam(s, [-0.85, y, -4.5], [0.85, y, -4.5], 0.42, 0.1, 0xc99a3c);
    for (const x of [-0.6, -0.2, 0.2, 0.6]) beam(s, [x, y - 0.13, -4.55], [x, y + 0.13, -4.55], 0.26, 0.06, 0x9fc4d8);
  }
  for (const [z, foot, top, half] of [[-2.5, 3.0, 6.6, 1.25], [0, 2.2, 7.9, 1.75], [2.5, 2.6, 7.2, 1.5]] as const) {
    const middle = foot + (top - foot) * 0.56;
    sail(s, z, foot, middle + 0.45, half * 1.25, foot + 0.55, 0.5, 1.45, true);
    sail(s, z, middle, top, half * 0.95, middle + 0.25, 0.4, 0.5, true);
    s.tube([{ at: [0, middle - 0.08, z], r: [0.08, 0.08] }, { at: [0, middle, z], r: [0.34, 0.26] }, { at: [0, middle + 0.05, z], r: [0.34, 0.26] }], { ...plain('gun', 0x5a3b20), sides: 8 });
  }
  beam(s, [0, 2.95, 4.3], [0, 4.1, 6.0], 0.07, 0.07, 0x7a5230);
  for (const side of [1, -1]) {
    const jib: [P3, P3, P3, P3] = [[0, 4.0, 5.85], [0, 6.2, 2.7], [side * 0.12, 3.5, 3.6], [side * 0.06, 3.7, 4.7]];
    s.face(side > 0 ? jib : [jib[0], jib[3], jib[2], jib[1]], plain('gun', 0xe4dabf));
  }
  // the big flag at the stern
  beam(s, [0, 3.0, -4.4], [0, 4.7, -4.85], 0.035, 0.035, 0x7a5230);
  s.ensign([0, 4.65, -4.84], 1.2, 0.8, 0.265);
  const metal = plain('gun', 0x2b2a2c);
  for (const side of [-1, 1]) for (const [y, out] of [[1.25, 1.72], [1.95, 1.8]] as const) for (let i = 0; i < 7; i++) {
    const z = -2.55 + i * 0.82;
    const x = side * (out - 0.045 * z * z * 0.8);
    beam(s, [x - side * 0.1, y, z], [x + side * 0.06, y, z], 0.27, 0.27, 0x120f0e);
    s.tube([{ at: [x, y, z], r: [0.075, 0.075] }, { at: [x + side * 0.32, y + 0.02, z], r: [0.065, 0.065] }, { at: [x + side * 0.36, y + 0.02, z], r: [0.085, 0.085] }, { at: [x + side * 0.361, y + 0.02, z], r: [0.03, 0.03] }], { ...metal, sides: 6 });
  }
}

/** The Vasa of 1628: high and narrow, two rows of guns, and a stern like a palace, carved, red and gilded. */
function vasa(s: Sculptor): void {
  const ribs: Rib[] = [[-4.5, 0.95, 4.3, 1.4], [-3.7, 1.36, 3.6, 0.45], [-2, 1.66, 2.75, 0.05], [0, 1.72, 2.45, 0], [2, 1.56, 2.6, 0.06], [3.3, 1.02, 2.95, 0.45], [4.1, 0.42, 3.25, 1.2], [4.45, 0.04, 3.45, 1.9]];
  const [OAK, DARK, RED] = [0x7d5230, 0x5e3b20, 0x9c2f25];
  hull(s, ribs, 10, 0.08, (j) => (j < 3 ? 0x4b3524 : j === 8 ? RED : j % 2 ? OAK : DARK));
  deck(s, 2.2, -2.4, 2.5, (z) => 1.48 - Math.max(0, z - 1) * 0.32 - Math.max(0, -z - 1.6) * 0.16);
  deck(s, 2.85, -3.7, -2.0, () => 1.12);
  deck(s, 3.65, -4.45, -3.1, () => 0.86);
  s.face([[-1.12, 2.15, -2.0], [1.12, 2.15, -2.0], [1.12, 2.85, -2.0], [-1.12, 2.85, -2.0]], plain('gun', RED));
  s.face([[-0.9, 2.8, -3.1], [0.9, 2.8, -3.1], [0.9, 3.65, -3.1], [-0.9, 3.65, -3.1]], plain('gun', RED));
  deck(s, 2.8, 2.5, 3.6, () => 0.66);
  stem(s, ribs);
  // the stern: narrow and high, red with golden carvings and two rows of windows
  const [back, foot, head] = [-4.62, 1.75, 5.15];
  const wide = (y: number) => 0.98 - Math.max(0, y - 2.4) * 0.13;
  s.face([[-wide(foot), foot, back], [-wide(head), head, back], [wide(head), head, back], [wide(foot), foot, back]], plain('gun', RED));
  s.face([[-wide(foot), foot, back + 0.02], [wide(foot), foot, back + 0.02], [wide(head), head, back + 0.02], [-wide(head), head, back + 0.02]], plain('gun', DARK));
  for (const y of [1.78, 2.55, 3.2, 3.85, 4.5, 5.15]) beam(s, [-wide(y) - 0.05, y, back - 0.05], [wide(y) + 0.05, y, back - 0.05], 0.09, 0.13, GOLD);
  for (const y of [2.88, 3.52]) for (const x of [-0.58, -0.2, 0.2, 0.58]) {
    beam(s, [x, y - 0.17, back - 0.04], [x, y + 0.17, back - 0.04], 0.24, 0.05, 0x9fc4d8);
    beam(s, [x + (x < 0 ? -0.18 : 0.18), y - 0.26, back - 0.07], [x + (x < 0 ? -0.18 : 0.18), y + 0.26, back - 0.07], 0.07, 0.08, GOLD);
  }
  // two lions hold the arms of the kingdom
  beam(s, [0, 3.95, back - 0.06], [0, 4.4, back - 0.06], 0.34, 0.07, 0xffffff);
  s.bar([0, 3.98, back - 0.1], [0, 4.37, back - 0.1], 0.27, 0.05, { ...plain('gun', 0xffffff), team: true });
  for (const side of [-1, 1]) {
    s.tube([{ at: [side * 0.56, 3.95, back - 0.07], r: [0.07, 0.06] }, { at: [side * 0.45, 4.12, back - 0.09], r: [0.1, 0.07] }, { at: [side * 0.36, 4.3, back - 0.1], r: [0.09, 0.08] }, { at: [side * 0.33, 4.42, back - 0.1], r: [0.03, 0.03] }], { ...plain('gun', GOLD), sides: 7 });
    s.tube([{ at: [side * 0.3, 4.72, back - 0.07], r: [0.05, 0.05] }, { at: [side * 0.3, 4.86, back - 0.07], r: [0.1, 0.07] }, { at: [side * 0.3, 5.02, back - 0.07], r: [0.03, 0.03] }], { ...plain('gun', GOLD), sides: 7 });
    // the galleries at the sides, with little towers on top
    for (const [z, y] of [[-4.2, 2.5], [-3.5, 2.35]] as const) {
      const x = side * (z < -4 ? 1.12 : 1.38);
      s.tube([{ at: [x, y - 0.45, z], r: [0.03, 0.05] }, { at: [x, y - 0.12, z], r: [0.17, 0.27] }, { at: [x, y + 0.5, z], r: [0.17, 0.27] }, { at: [x, y + 0.53, z], r: [0.21, 0.31] }, { at: [x, y + 0.75, z], r: [0.12, 0.15] }, { at: [x, y + 1.1, z], r: [0.01, 0.01] }], { ...plain('gun', RED), sides: 8 });
      for (const h of [-0.12, 0.5]) s.tube([{ at: [x, y + h - 0.03, z], r: [0.2, 0.3] }, { at: [x, y + h + 0.03, z], r: [0.2, 0.3] }], { ...plain('gun', GOLD), sides: 8 });
      beam(s, [x + side * 0.16, y + 0.06, z], [x + side * 0.16, y + 0.4, z], 0.05, 0.24, 0x9fc4d8);
    }
    // golden rails, and the row of carved heads between them
    const rail: P3[] = [[side * 1.12, 3.98, -4.2], [side * 1.5, 3.1, -2.9], [side * 1.68, 2.72, -1.6], [side * 1.74, 2.5, 0], [side * 1.6, 2.62, 1.8], [side * 1.06, 2.98, 3.25]];
    for (let i = 0; i + 1 < rail.length; i++) beam(s, rail[i]!, rail[i + 1]!, 0.06, 0.08, GOLD);
    for (let i = 0; i < 9; i++) {
      const t = 0.4 + i * 0.42;
      const [a, c] = [rail[Math.floor(t)]!, rail[Math.floor(t) + 1]!];
      const p = a.map((v, k) => v + (c[k]! - v) * (t % 1)) as P3;
      s.tube([{ at: [p[0], p[1] - 0.24, p[2]], r: [0.02, 0.02] }, { at: [p[0] + side * 0.03, p[1] - 0.16, p[2]], r: [0.065, 0.065] }, { at: [p[0], p[1] - 0.04, p[2]], r: [0.03, 0.03] }], { ...plain('gun', GOLD), sides: 6 });
    }
  }
  // the beak with the leaping lion
  for (const side of [-1, 1]) beam(s, [side * 0.42, 2.45, 3.9], [0, 2.75, 5.5], 0.05, 0.12, RED);
  beam(s, [0, 2.2, 4.3], [0, 2.7, 5.5], 0.1, 0.12, DARK);
  s.tube([{ at: [0, 2.72, 4.75], r: [0.04, 0.05] }, { at: [0, 2.86, 4.95], r: [0.1, 0.11] }, { at: [0, 3.0, 5.3], r: [0.12, 0.13] }, { at: [0, 3.2, 5.52], r: [0.15, 0.15] }, { at: [0, 3.26, 5.72], r: [0.08, 0.08] }, { at: [0, 3.23, 5.8], r: [0.02, 0.02] }], { ...plain('gun', GOLD), sides: 8 });
  for (const side of [-1, 1]) s.tube([{ at: [side * 0.08, 3.02, 5.3], r: [0.04, 0.05] }, { at: [side * 0.11, 2.95, 5.65], r: [0.035, 0.035] }, { at: [side * 0.1, 3.02, 5.85], r: [0.02, 0.02] }], { ...plain('gun', GOLD), sides: 5 });
  // three masts; the last one carries a slanting sail
  for (const [z, base, top, half] of [[0.1, 2.2, 8.3, 1.65], [2.75, 2.7, 7.4, 1.4]] as const) {
    const middle = base + (top - base) * 0.56;
    sail(s, z, base, middle + 0.45, half * 1.22, base + 0.6, 0.55, 1.4, true);
    sail(s, z, middle, top, half * 0.82, middle + 0.25, 0.42, 0.5, true);
    s.tube([{ at: [0, middle - 0.12, z], r: [0.1, 0.1] }, { at: [0, middle, z], r: [0.33, 0.3] }, { at: [0, middle + 0.14, z], r: [0.37, 0.34] }, { at: [0, middle + 0.14, z], r: [0.28, 0.25] }, { at: [0, middle, z], r: [0.1, 0.1] }], { ...plain('gun', OAK), sides: 9 });
  }
  beam(s, [0, 2.8, -2.75], [0, 6.7, -2.75], 0.08, 0.08, 0x9a7044);
  beam(s, [0.1, 3.75, -1.25], [0.1, 6.75, -4.35], 0.055, 0.055, 0x9a7044);
  const lateen: [P3, P3, P3, P3] = [[0.12, 3.8, -1.3], [0.12, 6.65, -4.25], [0.34, 4.6, -4.2], [0.36, 4.0, -2.6]];
  for (const face of [lateen, [lateen[3], lateen[2], lateen[1], lateen[0]] as typeof lateen]) s.face(face, plain('gun', 0xe9dfc6));
  beam(s, [0, 2.95, 4.0], [0, 4.5, 6.1], 0.07, 0.07, 0x7a5230);
  // the great flag
  beam(s, [0, 5.1, -4.6], [0, 6.7, -4.8], 0.04, 0.04, 0x7a5230);
  s.ensign([0, 6.65, -4.8], 1.65, 1.1, 0.125);
  // guns of bronze; the lids are red inside
  for (const side of [-1, 1]) for (const [y, out] of [[1.22, 1.55], [1.86, 1.64]] as const) for (let i = 0; i < 7; i++) {
    const z = -2.5 + i * 0.8;
    const x = side * (out - 0.036 * z * z);
    beam(s, [x - side * 0.1, y, z], [x + side * 0.06, y, z], 0.27, 0.27, 0x120f0e);
    s.tube([{ at: [x, y, z], r: [0.08, 0.08] }, { at: [x + side * 0.32, y + 0.02, z], r: [0.065, 0.065] }, { at: [x + side * 0.37, y + 0.02, z], r: [0.088, 0.088] }, { at: [x + side * 0.371, y + 0.02, z], r: [0.03, 0.03] }], { ...plain('gun', BRONZE), sides: 7 });
    beam(s, [x + side * 0.05, y + 0.16, z], [x + side * 0.24, y + 0.3, z], 0.27, 0.03, 0xb8322a);
    s.tube([{ at: [x + side * 0.13, y + 0.23, z], r: [0.07, 0.07] }, { at: [x + side * 0.16, y + 0.18, z], r: [0.01, 0.01] }], { ...plain('gun', GOLD), sides: 6 });
  }
}

/** An old boat, tarred and full of straw, wood and pitch, with hooks at the bow that hold on to the enemy. */
function fireship(s: Sculptor): void {
  const ribs: Rib[] = [[-2.9, 0.45, 1.8, 0.8], [-2.4, 0.9, 1.6, 0.3], [-1.3, 1.2, 1.3, 0.04], [0, 1.28, 1.22, 0], [1.3, 1.12, 1.32, 0.05], [2.3, 0.7, 1.6, 0.35], [2.85, 0.26, 1.9, 0.9], [3.05, 0.04, 2.05, 1.3]];
  hull(s, ribs, 5, 0.07);
  deck(s, 0.8, -2.1, 2.1, (z) => 1.0 - Math.max(0, z - 0.8) * 0.36 - Math.max(0, -z - 1.2) * 0.3);
  deck(s, 1.5, -2.85, -1.9, (z) => 0.84 + (z + 1.9) * 0.35);
  // bundles of straw and split wood, piled up
  for (let i = 0; i < 11; i++) {
    const [x, z, y] = [((i * 5) % 7) * 0.24 - 0.72, -1.35 + ((i * 3) % 11) * 0.27, 0.95 + (i % 3) * 0.24];
    const turn = ((i * 7) % 5) * 0.12 - 0.24;
    const wood = i % 3 === 0;
    s.tube([-0.5, -0.46, 0, 0.46, 0.5].map((t, k): Ring => ({ at: [x + t * Math.cos(turn), y, z + t * Math.sin(turn)], r: k === 0 || k === 4 ? [0.02, 0.02] : k === 2 ? [0.14, 0.14] : [0.19, 0.19] })), { ...plain('gun', wood ? 0x6b4a2a : [0xcaa64f, 0xb8913d][i % 2]!), sides: 7 });
  }
  // barrels of pitch, black where it ran over
  for (const [x, z] of [[-0.55, 1.35], [0.45, 1.5], [0.62, -1.5], [-0.05, 1.75], [-0.6, -1.65]] as const) {
    s.tube([{ at: [x, 0.8, z], r: [0.19, 0.19] }, { at: [x, 1.05, z], r: [0.24, 0.24] }, { at: [x, 1.3, z], r: [0.19, 0.19] }], { ...plain('gun', 0x5d3f25), sides: 9 });
    s.tube([{ at: [x, 1.24, z], r: [0.205, 0.205] }, { at: [x, 1.32, z], r: [0.2, 0.2] }, { at: [x, 1.32, z], r: [0.01, 0.01] }], { ...plain('gun', 0x15110f), sides: 9 });
  }
  sail(s, 0.1, 0.8, 4.1, 1.15, 2.2, 0.4, 1.1);
  beam(s, [0, 0.35, -2.95], [0, 1.95, -3.02], 0.05, 0.15, 0x3c2a1b);
  for (const side of [-1, 1]) {
    beam(s, [side * 0.25, 1.75, 2.6], [side * 0.7, 1.85, 3.5], 0.04, 0.04, 0x3c2a1b);
    beam(s, [side * 0.7, 1.85, 3.5], [side * 0.92, 2.1, 3.42], 0.03, 0.03, 0x5b5f66);
    beam(s, [side * 0.7, 1.85, 3.5], [side * 0.5, 2.1, 3.6], 0.03, 0.03, 0x5b5f66);
  }
}

/** Small boat with a mast, two oars, a net over the side and a basket of fish. */
function fishingBoat(s: Sculptor): void {
  hull(s, [[-2.05, 0.1, 1.15, 0.62], [-1.8, 0.46, 0.98, 0.26], [-1.1, 0.78, 0.8, 0.06], [-0.2, 0.88, 0.74, 0], [0.7, 0.82, 0.78, 0.03], [1.45, 0.54, 0.94, 0.2], [1.95, 0.16, 1.2, 0.55], [2.12, 0.03, 1.36, 0.85]], 4);
  beam(s, [0, 0.62, -2.05], [0, 1.42, -2.2], 0.05, 0.06, 0x5a3b20);
  beam(s, [0, 0.8, 2.08], [0, 1.72, 2.28], 0.05, 0.06, 0x5a3b20);
  // floor and benches
  s.face([[-0.5, 0.2, -1.6], [-0.5, 0.2, 1.4], [0.5, 0.2, 1.4], [0.5, 0.2, -1.6]], plain('gun', 0x6d4c2c));
  for (const z of [-0.62, 0.35]) beam(s, [-0.76, 0.56, z], [0.76, 0.56, z], 0.03, 0.13, 0x9a7044);
  // mast with the sail tied up to the yard
  beam(s, [0, 0.1, 0.35], [0, 2.75, 0.35], 0.05, 0.05, 0x9a7044);
  beam(s, [-0.95, 2.45, 0.41], [0.95, 2.45, 0.41], 0.032, 0.032, 0x9a7044);
  s.tube([-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((x, i): Ring => ({ at: [x, 2.36 - (i % 2) * 0.03, 0.41], r: i % 2 ? [0.12, 0.14] : [0.07, 0.08] })), { ...plain('gun', 0xffffff), team: true, sides: 8 });
  for (const x of [-0.7, 0.7]) beam(s, [0, 2.65, 0.35], [x, 0.76, -0.15], 0.01, 0.01, 0xcdb98c);
  // oars
  for (const side of [-1, 1]) {
    beam(s, [side * 0.2, 1.08, -0.52], [side * 1.95, 0.16, -0.42], 0.025, 0.025, 0xb08a58, 'arm');
    beam(s, [side * 1.6, 0.33, -0.44], [side * 2.15, 0.05, -0.41], 0.012, 0.075, 0xb08a58, 'arm');
  }
  // net over the side, with floats
  for (let i = 0; i < 6; i++) {
    const z = 0.72 + i * 0.13;
    beam(s, [0.6, 0.92, z], [1.02, 0.12, z + 0.05], 0.009, 0.009, 0xd8c79c);
    beam(s, [0.66 + i * 0.06, 0.82 - i * 0.115, 0.68], [0.66 + i * 0.06, 0.82 - i * 0.115, 1.46], 0.009, 0.009, 0xd8c79c);
    stone(s, [1.04, 0.1, z + 0.05], 0.045, 'gun');
  }
  s.tube([{ at: [-0.3, 0.2, 0.85], r: [0.17, 0.17] }, { at: [-0.3, 0.42, 0.85], r: [0.23, 0.23] }, { at: [-0.3, 0.42, 0.85], r: [0.01, 0.01] }], { ...plain('gun', 0xb08a4e), sides: 10 });
  for (let i = 0; i < 5; i++) beam(s, [-0.42 + i * 0.06, 0.44, 0.74], [-0.38 + i * 0.05, 0.47, 0.96], 0.022, 0.03, 0xb9c8d0);
}

/** Straight beam with square ends. */
const beam = (s: Sculptor, from: P3, to: P3, width: number, thick = width, colour = TIMBER, on = 'gun') => s.bar(from, to, width, thick, plain(on, colour));

/** Two axles with four wheels made of boards. */
function wagon(s: Sculptor, half: number, front: number, back: number): void {
  for (const [on, z] of [['front', 0.8], ['back', -0.8]] as const) {
    const r = 0.38;
    beam(s, [-half - 0.1, 0.4, z], [half + 0.1, 0.4, z], 0.045, 0.045, WOOD, on);
    for (const x of [-half, half]) {
      const out = Math.sign(x) * 0.05;
      s.tube([{ at: [x - out, 0.4, z], r: [0.01, 0.01] }, { at: [x - out, 0.4, z], r: [r, r] }, { at: [x + out, 0.4, z], r: [r, r] }, { at: [x + out, 0.4, z], r: [0.01, 0.01] }], { ...plain(on, 0x6a4526), sides: 12 });
      beam(s, [x + out * 1.2, 0.4 - r * 0.9, z], [x + out * 1.2, 0.4 + r * 0.9, z], 0.012, 0.05, 0x4b4f56, on);
      beam(s, [x + out * 1.2, 0.4, z - r * 0.9], [x + out * 1.2, 0.4, z + r * 0.9], 0.012, 0.05, 0x4b4f56, on);
    }
  }
  for (const x of [-half + 0.14, half - 0.14]) beam(s, [x, 0.55, back], [x, 0.55, front], 0.06, 0.08);
  for (const z of [back + 0.08, 0, front - 0.08]) beam(s, [-half + 0.1, 0.56, z], [half - 0.1, 0.56, z], 0.06, 0.06);
}

/** Steep roof of hides over a swinging beam with an iron head. */
function ram(s: Sculptor): void {
  wagon(s, 0.62, 1.35, -1.35);
  for (const z of [-1.2, 0, 1.2]) {
    for (const x of [-0.56, 0.56]) beam(s, [x, 0.55, z], [x, 1.5, z], 0.05);
    beam(s, [-0.6, 1.5, z], [0.6, 1.5, z], 0.05);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const [z, next] = [-1.45 + i * 0.483, -1.45 + (i + 1) * 0.483 + 0.03];
      const shade = [HIDE, 0x8d6846, 0x6f4e33][(i + (side > 0 ? 1 : 0)) % 3]!;
      s.face([[side * 0.8, 1.32, side > 0 ? next : z], [side * 0.8, 1.32, side > 0 ? z : next], [0, 2.2, side > 0 ? z : next], [0, 2.2, side > 0 ? next : z]], plain('gun', shade));
      s.face([[side * 0.78, 1.31, side > 0 ? z : next], [side * 0.78, 1.31, side > 0 ? next : z], [0, 2.17, side > 0 ? next : z], [0, 2.17, side > 0 ? z : next]], plain('gun', 0x4a3524));
    }
    s.bar([side * 0.81, 1.36, -1.46], [side * 0.81, 1.36, 1.46], 0.02, 0.07, { ...plain('gun', 0xffffff), team: true });
  }
  beam(s, [0, 2.2, -1.5], [0, 2.2, 1.5], 0.05, 0.05, WOOD);
  s.tube([{ at: [0, 1.05, -1.3], r: [0.01, 0.01] }, { at: [0, 1.05, -1.29], r: [0.14, 0.14] }, { at: [0, 1.05, 1.5], r: [0.16, 0.16] }], { ...plain('arm', 0x6b4526), sides: 8 });
  s.tube([{ at: [0, 1.05, 1.46], r: [0.19, 0.19] }, { at: [0, 1.05, 1.66], r: [0.2, 0.2] }, { at: [0, 1.05, 1.86], r: [0.1, 0.12] }, { at: [0, 1.05, 1.92], r: [0.01, 0.01] }], { ...plain('arm', 0x565b63), fabric: 'steel', sides: 8 });
  for (const z of [-0.8, 0.8]) beam(s, [0, 1.05, z], [0, 1.5, z], 0.025, 0.025, 0xb59a6a, 'arm');
}

const stone = (s: Sculptor, at: P3, r: number, on: string) => s.tube([-1, -0.7, 0, 0.7, 1].map((k): Ring => ({ at: [at[0], at[1] + k * r, at[2]], r: [Math.max(0.005, r * Math.sqrt(1 - k * k)), Math.max(0.005, r * Math.sqrt(1 - k * k))] })), { ...plain(on, 0x9b9a94), sides: 6 });

/** One arm with a spoon that strikes against a padded crossbar. */
function catapult(s: Sculptor): void {
  wagon(s, 0.62, 1.1, -1.3);
  for (const x of [-0.5, 0.5]) {
    beam(s, [x, 0.55, 0.12], [x, 1.95, 0.12], 0.06, 0.08);
    beam(s, [x, 0.6, 1.0], [x, 1.8, 0.16], 0.05);
    beam(s, [x, 0.6, -0.9], [x, 1.3, 0.1], 0.045);
  }
  s.tube([{ at: [-0.56, 1.95, 0.12], r: [0.08, 0.08] }, { at: [0.56, 1.95, 0.12], r: [0.08, 0.08] }], { ...plain('gun', 0xffffff), team: true, sides: 8 });
  s.tube([{ at: [-0.52, 1.3, 0], r: [0.11, 0.11] }, { at: [0.52, 1.3, 0], r: [0.11, 0.11] }], { ...plain('gun', 0xb59a6a), sides: 8 }); // twisted ropes
  beam(s, [0, 1.25, 0], [0, 2.75, 0], 0.055, 0.07, WOOD, 'arm');
  s.tube([{ at: [0, 2.72, -0.02], r: [0.2, 0.05] }, { at: [0, 2.95, -0.02], r: [0.22, 0.06] }, { at: [0, 3.1, -0.02], r: [0.12, 0.05] }], { ...plain('arm', 0x6a4526), sides: 8 });
  stone(s, [0.95, 0.14, 0.1], 0.13, 'gun');
  stone(s, [0.98, 0.14, -0.15], 0.12, 'gun');
}

/** Long arm with a heavy box at the short end and a sling at the other. */
function trebuchet(s: Sculptor): void {
  wagon(s, 0.75, 1.5, -1.5);
  for (const x of [-0.5, 0.5]) {
    beam(s, [x * 1.3, 0.55, 1.05], [x * 0.8, 2.55, 0], 0.06, 0.07);
    beam(s, [x * 1.3, 0.55, -1.05], [x * 0.8, 2.55, 0], 0.06, 0.07);
    beam(s, [x * 1.15, 1.2, -0.68], [x * 1.15, 1.2, 0.68], 0.045);
  }
  beam(s, [-0.52, 2.5, 0], [0.52, 2.5, 0], 0.06, 0.06, 0x4b4f56);
  s.tube([{ at: [0, 1.75, 0], r: [0.1, 0.1] }, { at: [0, 2.5, 0], r: [0.1, 0.1] }, { at: [0, 5, 0], r: [0.045, 0.045] }], { ...plain('arm', WOOD), sides: 6 });
  s.tube([{ at: [0, 1.95, 0], r: [0.01, 0.01] }, { at: [0, 1.94, 0], r: [0.3, 0.32] }, { at: [0, 1.4, 0], r: [0.26, 0.28] }, { at: [0, 1.39, 0], r: [0.01, 0.01] }], { ...plain('arm', 0x6a4526), sides: 4 });
  s.tube([{ at: [0, 1.8, 0], r: [0.31, 0.33] }, { at: [0, 1.68, 0], r: [0.3, 0.32] }], { ...plain('arm', 0xffffff), team: true, sides: 4 });
  beam(s, [0, 4.98, 0], [0, 4.6, 0.55], 0.015, 0.015, 0xb59a6a, 'arm');
  stone(s, [0, 4.55, 0.6], 0.15, 'arm');
  stone(s, [1.05, 0.15, 0.3], 0.14, 'gun');
  stone(s, [1.1, 0.15, 0], 0.15, 'gun');
}

/** A crossbow as big as a cart. */
function ballista(s: Sculptor): void {
  wagon(s, 0.55, 1.05, -1.15);
  for (const x of [-0.2, 0.2]) beam(s, [x, 0.55, 0.1], [x, 1.05, 0.1], 0.06);
  beam(s, [0, 1.12, -1.3], [0, 1.18, 1.1], 0.11, 0.07, TIMBER, 'arm');
  for (const x of [-1, 1]) {
    s.tube([{ at: [x * 0.02, 1.2, 0.85], r: [0.05, 0.05] }, { at: [x * 0.55, 1.22, 0.75], r: [0.05, 0.05] }, { at: [x * 1.05, 1.22, 0.35], r: [0.025, 0.025] }], { ...plain('arm', WOOD), sides: 6 });
    s.tube([{ at: [x * 0.2, 1.02, 0.84], r: [0.09, 0.09] }, { at: [x * 0.2, 1.42, 0.84], r: [0.09, 0.09] }], { ...plain('arm', 0xffffff), team: true, sides: 8 });
    beam(s, [x * 1.04, 1.22, 0.35], [0, 1.22, -0.55], 0.01, 0.01, 0xd8c79a, 'arm');
  }
  beam(s, [0, 1.25, -0.55], [0, 1.27, 1.25], 0.022, 0.022, 0x9c7a4a, 'arm');
  s.tube([{ at: [0, 1.27, 1.2], r: [0.045, 0.02] }, { at: [0, 1.27, 1.42], r: [0.003, 0.003] }], { ...plain('arm', STEEL), fabric: 'steel', sides: 4 });
  beam(s, [-0.32, 1.12, -1.15], [0.32, 1.12, -1.15], 0.035, 0.035, WOOD, 'arm');
}

/** As high as a wall, with a bridge at the top and a ladder behind. */
function siegeTower(s: Sculptor): void {
  wagon(s, 0.72, 1.05, -1.05);
  const [w, d, top] = [0.66, 0.95, 3.5];
  for (const x of [-w, w]) for (const z of [-d, d]) beam(s, [x, 0.5, z], [x, top, z], 0.06);
  const deck = 2.45;
  const wall = (corners: [P3, P3], from: number, to: number, team = false) => {
    const rows = Math.round((to - from) / 0.3);
    for (let i = 0; i < rows; i++) {
      const [y0, y1] = [from + ((to - from) * i) / rows, from + ((to - from) * (i + 1)) / rows - 0.02];
      const shade = [HIDE, 0x8a6446, 0x75543a][i % 3]!;
      const [a, b] = corners;
      const skin = { ...plain('gun', team ? 0xffffff : shade), team };
      s.face([[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]]], skin);
      s.face([[b[0], y0, b[2]], [a[0], y0, a[2]], [a[0], y1, a[2]], [b[0], y1, b[2]]], { ...plain('gun', 0x5a4229) });
    }
  };
  const [fl, fr, bl, br]: [P3, P3, P3, P3] = [[-w, 0, d], [w, 0, d], [-w, 0, -d], [w, 0, -d]];
  wall([fl, fr], 0.55, deck);
  wall([fr, br], 0.55, deck + 0.5);
  wall([bl, fl], 0.55, deck + 0.5);
  wall([br, bl], 1.5, deck);
  wall([[w + 0.01, 0, d * 0.6], [w + 0.01, 0, -d * 0.6]], deck - 0.35, deck - 0.05, true);
  wall([[-w - 0.01, 0, -d * 0.6], [-w - 0.01, 0, d * 0.6]], deck - 0.35, deck - 0.05, true);
  for (let i = 0; i < 6; i++) beam(s, [-w + 0.11 + i * 0.22, deck, -d], [-w + 0.11 + i * 0.22, deck, d], 0.1, 0.02, i % 2 ? TIMBER : 0x7d5732);
  // the bridge lies ready, a little higher than a wall
  for (let i = 0; i < 5; i++) beam(s, [-0.44 + i * 0.22, deck + 0.02, d], [-0.44 + i * 0.22, deck + 0.1, d + 0.85], 0.1, 0.025, i % 2 ? 0x9a7043 : TIMBER);
  for (const side of [-1, 1]) {
    beam(s, [side * 0.55, deck + 0.1, d + 0.8], [side * w, top - 0.05, d], 0.012, 0.012, 0xb59a6a);
    s.face(side > 0 ? [[w + 0.12, top - 0.1, d + 0.12], [w + 0.12, top - 0.1, -d - 0.12], [0, top + 0.45, -d - 0.12], [0, top + 0.45, d + 0.12]] : [[-w - 0.12, top - 0.1, -d - 0.12], [-w - 0.12, top - 0.1, d + 0.12], [0, top + 0.45, d + 0.12], [0, top + 0.45, -d - 0.12]], plain('gun', HIDE));
    beam(s, [side * 0.25, 0.3, -d - 0.45], [side * 0.25, deck, -d - 0.05], 0.03);
  }
  for (let i = 1; i < 8; i++) beam(s, [-0.25, 0.3 + i * 0.27, -d - 0.45 + i * 0.05], [0.25, 0.3 + i * 0.27, -d - 0.45 + i * 0.05], 0.02);
  beam(s, [0, top + 0.4, 0], [0, top + 1, 0], 0.018, 0.018, WOOD);
  s.ensign([0, top + 0.98, 0], 0.6, 0.4);
}

function fisherman(s: Sculptor, first: boolean): void {
  legs(s, 0x5c5348, 0x3a281a);
  breeches(s, cloth(first ? 0x4f5a5e : 0x6d5a40));
  trunk(s, first ? cloth(0xb7a27c) : team(), 1.04);
  skirt(s, first ? cloth(0xb7a27c) : team(), 0.16, 1.04);
  belt(s);
  arms(s, cloth(LINEN), cloth(LINEN), 1.06);
  head(s, HAIR[first ? 1 : 0]!, first);
  // hat with a wide brim
  s.tube([{ at: [0, 1.7, 0], r: [0.19, 0.2] }, { at: [0, 1.72, 0], r: [0.1, 0.11] }, { at: [0, 1.82, 0], r: [0.08, 0.09] }, { at: [0, 1.83, 0], r: [0.004, 0.004] }], { colour: 0xc9ab66, on: 'head', sides: 10 });
}

/** Wide trousers of sailcloth down to the ankles: easy to roll up when the deck is washed. */
function slops(s: Sculptor, skin: Skin): void {
  mirrored((side, x) => {
    const [c, thigh, shin] = [x * 0.1, `thigh${side}`, `shin${side}`];
    s.tube([
      { at: [c * 0.8, 0.98, 0], r: [0.085, 0.1], on: between('hips', thigh) }, { at: [c * 1.02, 0.8, 0], r: [0.1, 0.112], on: thigh }, { at: [c * 1.04, 0.56, 0.004], r: [0.092, 0.1], on: thigh },
      { at: [c * 1.04, 0.46, 0], r: [0.09, 0.098], on: between(thigh, shin) }, { at: [c * 1.06, 0.15, 0], r: [0.108, 0.116], on: shin }, { at: [c * 1.06, 0.14, 0], r: [0.04, 0.05], on: shin },
    ], { sides: 10, ...skin });
  });
}
/** A flat cap of felt, as wide as a plate, with a band around the head. */
function flatCap(s: Sculptor, felt: Skin, band: Skin): void {
  s.tube([{ at: [0, 1.695, 0], r: [0.092, 0.106] }, { at: [0, 1.735, 0], r: [0.094, 0.108] }], { ...band, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.733, 0], r: [0.094, 0.108] }, { at: [0, 1.748, -0.004], r: [0.158, 0.17] }, { at: [0, 1.772, -0.006], r: [0.15, 0.162] }, { at: [0, 1.782, -0.006], r: [0.004, 0.004] }], { ...felt, on: 'head', sides: 14 });
}
/** Stripes around the chest, as they are knitted into the shirt. */
function stripes(s: Sculptor, colour: number, girth: number): void {
  for (const [y, w, d] of [[1.1, 0.153, 0.11], [1.17, 0.161, 0.114], [1.24, 0.174, 0.122], [1.31, 0.184, 0.127], [1.38, 0.183, 0.117]] as const) {
    s.tube([{ at: [0, y - 0.013, 0.006], r: [w * girth, d * girth] }, { at: [0, y + 0.013, 0.006], r: [w * girth, d * girth] }], { ...cloth(colour), on: 'chest', sides: 10 });
  }
}
const [NAVY, SAIL] = [0x2b3f66, 0xe9e2d0];

/** Sailors of the Middle Ages and until about 1700: a striped shirt, wide trousers of sailcloth, bare feet and a flat cap with a band in the colour of the side. */
function sailor(s: Sculptor, first: boolean): void {
  legs(s, SKIN, SKIN);
  slops(s, cloth(first ? SAIL : 0x8c9aa6));
  trunk(s, cloth(SAIL), 1.05);
  skirt(s, cloth(SAIL), 0.1, 1.05);
  stripes(s, first ? 0x2f4a7c : 0x9a3b30, 1.075);
  s.tube([{ at: [0, 1.055, 0], r: [0.172, 0.126] }, { at: [0, 1.005, 0], r: [0.176, 0.13] }], { ...team(), on: 'hips', sides: 10 });
  arms(s, cloth(SAIL), { fabric: 'plain', colour: SKIN }, 1.05);
  head(s, HAIR[first ? 1 : 0]!, first);
  flatCap(s, cloth(first ? 0x2b3346 : 0x5a4632), team());
}

/** At the oars and the sail of a longship: a woollen tunic, a cap and no armour. */
function rower(s: Sculptor, first: boolean): void {
  legs(s, 0x6d5a40, 0x4a3526);
  const tunic = first ? team() : cloth(0x9c8a68);
  trunk(s, tunic, 1.05);
  skirt(s, tunic, 0.22, 1.05);
  belt(s);
  arms(s, tunic, { fabric: 'plain', colour: SKIN }, 1.05);
  head(s, HAIR[first ? 1 : 0]!, true);
  s.tube([{ at: [0, 1.69, -0.004], r: [0.093, 0.107] }, { at: [0, 1.73, -0.006], r: [0.09, 0.104] }, { at: [0, 1.79, -0.008], r: [0.055, 0.064] }, { at: [0, 1.81, -0.008], r: [0.004, 0.004] }], { ...cloth(first ? 0x5a4632 : 0x6f7f5a), on: 'head', sides: 12 });
}

/** On the galleys of the Ottomans: baggy trousers, a waistcoat over the shirt, a sash and a red cap. */
function levend(s: Sculptor, first: boolean): void {
  legs(s, SKIN, 0x8a4a2c);
  breeches(s, cloth(first ? 0x2f4a6e : 0x7c8a5a));
  trunk(s, cloth(SAIL), 1.03);
  s.tube([{ at: [0, 1.1, -0.012], r: [0.166, 0.118] }, { at: [0, 1.3, -0.012], r: [0.194, 0.13] }, { at: [0, 1.42, -0.012], r: [0.186, 0.108] }], { ...team(), on: 'chest', sides: 10 });
  s.bar([0, 1.12, 0.112], [0, 1.4, 0.112], 0.1, 0.03, { ...cloth(SAIL), on: 'chest' });
  s.tube([{ at: [0, 1.09, 0], r: [0.172, 0.13] }, { at: [0, 1.0, 0], r: [0.178, 0.134] }], { ...cloth(first ? 0xc9983a : 0xa23a2e), on: 'hips', sides: 10 });
  arms(s, cloth(SAIL), { fabric: 'plain', colour: SKIN }, 1.08);
  head(s, HAIR[first ? 0 : 1]!, true);
  s.tube([{ at: [0, 1.7, -0.004], r: [0.092, 0.106] }, { at: [0, 1.82, -0.01], r: [0.07, 0.08] }, { at: [0, 1.825, -0.01], r: [0.004, 0.004] }], { ...cloth(0xa8372a), on: 'head', sides: 12 });
  if (first) s.tube([{ at: [0, 1.695, -0.004], r: [0.1, 0.114] }, { at: [0, 1.72, -0.004], r: [0.112, 0.126] }, { at: [0, 1.75, -0.006], r: [0.096, 0.11] }], { ...cloth(SAIL), on: 'head', sides: 12 });
}

/** An officer in a coat with a hat across, and a sailor. */
function navy(s: Sculptor, first: boolean): void {
  if (!first) {
    // about 1800: a short blue jacket over a striped shirt, white trousers and a tarred hat
    legs(s, 0xe8e2d2, 0x1f1c1b);
    slops(s, cloth(SAIL));
    trunk(s, cloth(SAIL), 1.03);
    stripes(s, 0x3a5a8c, 1.05);
    s.tube([{ at: [0, 1.08, -0.02], r: [0.17, 0.114] }, { at: [0, 1.3, -0.02], r: [0.198, 0.126] }, { at: [0, 1.42, -0.014], r: [0.19, 0.106] }], { ...cloth(NAVY), on: 'chest', sides: 10 });
    s.bar([0, 1.1, 0.108], [0, 1.4, 0.104], 0.12, 0.028, { ...cloth(SAIL), on: 'chest' });
    for (const y of [1.14, 1.22, 1.3, 1.38]) s.bar([-0.06, y, 0.124], [0.06, y, 0.124], 0.022, 0.008, { ...cloth(0x3a5a8c), on: 'chest' });
    arms(s, cloth(NAVY), cloth(NAVY), 1.04);
    s.tube([{ at: [0, 1.44, 0], r: [0.12, 0.1] }, { at: [0, 1.5, -0.004], r: [0.074, 0.074] }], { ...team(), on: 'chest', sides: 10 });
    head(s, HAIR[0]!, false);
    s.tube([{ at: [0, 1.715, 0], r: [0.165, 0.18] }, { at: [0, 1.73, 0], r: [0.096, 0.11] }, { at: [0, 1.81, 0], r: [0.1, 0.112] }, { at: [0, 1.815, 0], r: [0.004, 0.004] }], { fabric: 'plain', colour: 0x23211f, on: 'head', sides: 12 });
    return;
  }
  uniform(s, team(0x8f96b8), 0xf1ece0, 0xf1ece0, 0x1f1c1b, 0.3);
  head(s, HAIR[1]!, false);
  s.tube([[-0.21, 0.02, 0.02], [-0.13, 0.07, 0.07], [0, 0.11, 0.1], [0.13, 0.07, 0.07], [0.21, 0.02, 0.02]].map(([x, high, deep]): Ring => ({ at: [x!, 1.75 + high! * 0.5, 0], r: [deep!, high!] })), { colour: 0x1b1a1e, on: 'head', sides: 8 });
}

const boat = (machine: Machine, build: (s: Sculptor) => void, crew: (s: Sculptor, first: boolean) => void = sailor): FigureSpec => ({
  fighting: 'cannon',
  machine,
  sculpt: (s) => {
    crew(s, true);
    const second = new Sculptor();
    crew(second, false);
    s.add(second, '2');
    build(s);
  },
});

const engine = (machine: Machine, draw: (s: Sculptor) => void, french: boolean): FigureSpec => ({
  fighting: 'cannon',
  machine,
  sculpt: (s) => {
    workman(s, true, french);
    const second = new Sculptor();
    workman(second, false, french);
    s.add(second, '2');
    draw(s);
  },
});

/** Serves a siege engine: tunic and hood instead of the hats of a later age. */
function workman(s: Sculptor, first: boolean, french: boolean): void {
  legs(s, 0x6d5a40, 0x3a281a);
  const coat = first ? team() : cloth(french ? 0x9a8f7c : 0x8a6a45);
  trunk(s, coat);
  skirt(s, coat, 0.3);
  belt(s);
  arms(s, coat, cloth(LINEN));
  head(s, HAIR[first ? 0 : 1]!, first);
}

const GOLD = 0xe0b23c;
const PLATE: Skin = { fabric: 'steel', colour: 0xc3cad2 };

function crown(s: Sculptor): void {
  const gold = { fabric: 'steel', colour: GOLD, on: 'head' } as const;
  s.tube([{ at: [0, 1.7, -0.005], r: [0.1, 0.116] }, { at: [0, 1.755, -0.008], r: [0.106, 0.122] }, { at: [0, 1.757, -0.008], r: [0.09, 0.1] }], { ...gold, sides: 12 });
  for (let i = 0; i < 8; i++) {
    const [x, z] = [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)];
    s.tube([{ at: [x * 0.1, 1.745, z * 0.115 - 0.008], r: [0.026, 0.026] }, { at: [x * 0.112, i % 2 ? 1.8 : 1.835, z * 0.128 - 0.008], r: [0.004, 0.004] }], { ...gold, sides: 4 });
  }
}

/** From the shoulders down the back, in the colour of the side. */
function cape(s: Sculptor, skin = team(0xd0d0d0), hem = 0xf3ecd8): void {
  wrapped.add(s);
  s.tube([
    { at: [0, 1.47, -0.05], r: [0.14, 0.06], on: 'chest' }, { at: [0, 1.38, -0.12], r: [0.22, 0.04], on: 'chest' }, { at: [0, 1.1, -0.18], r: [0.24, 0.03], on: between('chest', 'hips') },
    { at: [0, 0.75, -0.23], r: [0.28, 0.03], on: 'hips' }, { at: [0, 0.42, -0.28], r: [0.31, 0.03], on: 'hips' },
  ], { ...skin, sides: 10 });
  s.tube([{ at: [0, 0.44, -0.278], r: [0.312, 0.036] }, { at: [0, 0.39, -0.285], r: [0.316, 0.036] }], { colour: hem, on: 'hips', sides: 10 });
}

/** Henry V on foot, as at Agincourt: plate armour, surcoat, and the crown around his helmet. */
function king(): FigureSpec {
  return {
    fighting: 'sword',
    sculpt: (s) => {
      legs(s, 0xb9c0c8, 0x8d949c);
      skirt(s, mail, 0.4, 0.98);
      trunk(s, team(), 1.12);
      skirt(s, team(), 0.34, 1.09);
      belt(s);
      arms(s, PLATE, PLATE, 1.14);
      mirrored((side, x) => s.tube([{ at: [x * 0.2, 1.48, 0], r: [0.05, 0.06] }, { at: [x * 0.225, 1.44, 0], r: [0.088, 0.096] }, { at: [x * 0.24, 1.35, 0], r: [0.074, 0.08] }], { ...PLATE, on: between('chest', `arm${side}`, 0.7) }));
      // golden lions, from afar three bars
      for (const y of [1.36, 1.27, 1.18]) s.bar([-0.085, y, 0.146], [0.085, y, 0.146], 0.022, 0.01, { fabric: 'steel', colour: GOLD, on: 'chest' });
      head(s, HAIR[1]!, false);
      bascinet(s);
      crown(s);
      cape(s);
      sword(s);
      shield(s, false);
    },
  };
}

/** White, with golden lilies and a golden edge; she is said to have loved it more than her sword. */
function banner(s: Sculptor): void {
  const [x, y, z] = [-0.23, 0.835, 0.03];
  const prop = { on: 'handR', prop: true } as const;
  s.tube([{ at: [x, y, z - 0.6], r: [0.017, 0.017] }, { at: [x, y, z + 1.75], r: [0.015, 0.015] }], { ...prop, fabric: 'plain', colour: WOOD, sides: 6 });
  s.tube([{ at: [x, y, z + 1.75], r: [0.024, 0.024] }, { at: [x, y, z + 1.8], r: [0.03, 0.012] }, { at: [x, y, z + 1.92], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: GOLD, sides: 4 });
  for (const back of [1, -1]) {
    const p = (a: number, b: number, lift = 0): P3 => [x + (0.004 + lift) * back + Math.sin(a * 6) * 0.045, y + a, z + b];
    const face = (corners: [P3, P3, P3, P3], colour: number, blue = false) =>
      (blue ? s.team : s.body).face(back < 0 ? corners : [corners[1], corners[0], corners[3], corners[2]], { ...prop, colour, team: blue, fabric: 'cloth' });
    const steps = [0.01, 0.2, 0.4, 0.6, 0.78];
    for (let i = 0; i + 1 < steps.length; i++) {
      const [a, b] = [steps[i]!, steps[i + 1]!];
      const half = (k: number) => 0.36 - 0.12 * k;
      const strip = (from: number, to: number, colour: number, blue = false) =>
        face([p(a, 1.32 + from * half(a)), p(a, 1.32 + to * half(a)), p(b, 1.32 + to * half(b)), p(b, 1.32 + from * half(b))], colour, blue);
      strip(-1, -0.86, GOLD);
      strip(-0.86, 0.86, 0xf6f1e2);
      strip(0.86, 1, GOLD);
    }
    // the end in the colour of the side
    face([p(0.78, 1.32 - 0.27), p(0.78, 1.32 + 0.27), p(1.0, 1.32 + 0.1), p(1.0, 1.32 - 0.1)], 0xffffff, true);
    for (const [a, b] of [[0.17, 0.12], [0.17, -0.12], [0.39, 0], [0.6, 0.1], [0.6, -0.1]] as const) {
      const m = 1.32 + b;
      face([p(a - 0.055, m, 0.006), p(a, m + 0.035, 0.006), p(a + 0.055, m, 0.006), p(a, m - 0.035, 0.006)], GOLD);
    }
  }
}

/** Joan of Arc on a white horse, bareheaded in white armour, with her banner. */
function maid(): FigureSpec {
  return {
    fighting: 'lance',
    mounted: true,
    sculpt: (s) => {
      horse(s, 0xeae5da, 0xc4bcab);
      tack(s);
      legs(s, 0xc3cad2, 0x9aa1a9);
      trunk(s, PLATE, 1.02);
      breastplate(s, 0xd3d9e0);
      skirt(s, team(), 0.26, 1.08);
      belt(s);
      arms(s, PLATE, PLATE, 1.06);
      mirrored((side, x) => s.tube([{ at: [x * 0.19, 1.48, 0], r: [0.045, 0.055] }, { at: [x * 0.215, 1.44, 0], r: [0.08, 0.088] }, { at: [x * 0.23, 1.36, 0], r: [0.068, 0.074] }], { ...PLATE, on: between('chest', `arm${side}`, 0.7) }));
      head(s, 0x3a2415, false);
      // cut short all around, as she wore it
      s.tube([{ at: [0, 1.545, -0.03], r: [0.09, 0.07] }, { at: [0, 1.6, -0.03], r: [0.1, 0.084] }, { at: [0, 1.68, -0.024], r: [0.097, 0.094] }, { at: [0, 1.75, -0.014], r: [0.076, 0.086] }, { at: [0, 1.79, -0.01], r: [0.006, 0.006] }], { colour: 0x3a2415, on: 'head', sides: 12 });
      banner(s);
    },
  };
}

/** Along the right side, so that it stands beside the man; see the gear in motions.ts. */
const SHAFT = { x: -0.25, y: 1.1 };
/** Five metres long in truth; a little less here, or it would reach into the next street. */
function pike(s: Sculptor): void {
  const { x, y } = SHAFT;
  const prop = { on: 'gear', prop: true } as const;
  s.tube([{ at: [x, y, -1.0], r: [0.017, 0.017] }, { at: [x, y, 2.35], r: [0.013, 0.013] }], { ...prop, fabric: 'plain', colour: 0x9a6f42, sides: 6 });
  s.tube([{ at: [x, y, 2.33], r: [0.02, 0.02] }, { at: [x, y, 2.42], r: [0.03, 0.01] }, { at: [x, y, 2.62], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: 0xd6dbe2, sides: 4 });
}

/** Axe blade, hook and spike on a shaft as high as a man. */
function halberd(s: Sculptor, gilded = false): void {
  const { x, y } = SHAFT;
  const prop = { on: 'gear', prop: true } as const;
  const steel = { ...prop, fabric: 'steel', colour: 0xd0d6dd, sides: 4 } as const;
  s.tube([{ at: [x, y, -1.0], r: [0.018, 0.018] }, { at: [x, y, 0.98], r: [0.016, 0.016] }], { ...prop, fabric: 'plain', colour: gilded ? 0x6b2a20 : WOOD, sides: 6 });
  // upright: the blade looks forward, which is down while the shaft lies level
  s.tube([{ at: [x, y - 0.01, 0.82], r: [0.012, 0.1] }, { at: [x, y - 0.12, 0.82], r: [0.01, 0.12] }, { at: [x, y - 0.2, 0.84], r: [0.002, 0.18] }], steel);
  s.tube([{ at: [x, y + 0.01, 0.86], r: [0.012, 0.05] }, { at: [x, y + 0.1, 0.84], r: [0.01, 0.025] }, { at: [x, y + 0.17, 0.78], r: [0.002, 0.004] }], steel);
  s.tube([{ at: [x, y, 0.96], r: [0.018, 0.018] }, { at: [x, y, 1.02], r: [0.024, 0.009] }, { at: [x, y, 1.36], r: [0.001, 0.001] }], steel);
  if (gilded) s.tube([{ at: [x, y, 0.62], r: [0.02, 0.02] }, { at: [x, y, 0.66], r: [0.04, 0.04] }, { at: [x, y, 0.54], r: [0.045, 0.045] }], { ...prop, colour: 0xffffff, team: true, sides: 6 });
}

/** The white cross that the Swiss sewed on their clothes, in front and behind. */
function cross(s: Sculptor, out: number): void {
  for (const z of [out, -out]) {
    s.bar([-0.075, 1.29, z], [0.075, 1.29, z], 0.022, 0.012, { fabric: 'plain', colour: 0xfaf8f0, on: 'chest' });
    s.bar([0, 1.365, z], [0, 1.215, z], 0.022, 0.012, { fabric: 'plain', colour: 0xfaf8f0, on: 'chest' });
  }
}

/** Flat slashed cap with a feather. */
function beret(s: Sculptor, colour: Skin): void {
  s.tube([{ at: [0, 1.7, 0], r: [0.092, 0.106] }, { at: [0.01, 1.735, 0], r: [0.15, 0.16] }, { at: [0.02, 1.77, -0.01], r: [0.135, 0.145] }, { at: [0.02, 1.785, -0.01], r: [0.005, 0.005] }], { ...colour, on: 'head', sides: 12 });
  s.tube([{ at: [0.11, 1.745, 0.02], r: [0.008, 0.01] }, { at: [0.14, 1.85, -0.05], r: [0.016, 0.045] }, { at: [0.15, 1.86, -0.17], r: [0.004, 0.02] }], { colour: 0xf4f0e4, on: 'head', sides: 6 });
}

function herdsman(): FigureSpec {
  return {
    fighting: 'tool',
    sculpt: (s) => {
      legs(s, 0x6a5a48, LEATHER);
      trunk(s, cloth(0xe2d9c2), 1.04);
      // short jacket without sleeves
      s.tube([{ at: [0, 1.08, 0], r: [0.172, 0.124] }, { at: [0, 1.3, 0.008], r: [0.197, 0.138] }, { at: [0, 1.42, 0], r: [0.19, 0.118] }, { at: [0, 1.47, 0], r: [0.11, 0.084] }], { ...team(), on: 'chest', sides: 10 });
      skirt(s, cloth(0x7a5a3c), 0.2);
      belt(s);
      arms(s, cloth(0xe2d9c2), cloth(0xe2d9c2), 1.06);
      grownHead(s, HAIR[0]!, true);
      // round cap of straw
      s.tube([{ at: [0, 1.7, -0.008], r: [0.086, 0.1] }, { at: [0, 1.76, -0.01], r: [0.078, 0.09] }, { at: [0, 1.79, -0.01], r: [0.004, 0.004] }], { colour: 0x3a3028, on: 'head', sides: 12 });
      tools(s);
    },
  };
}

function pikeman(): FigureSpec {
  return {
    fighting: 'pike',
    sculpt: (s) => {
      legs(s, 0xb8442e, 0x3f2c1c);
      trunk(s, team(), 1.08);
      skirt(s, team(0xe4e4e4), 0.24, 1.06);
      breastplate(s, 0x9ba2ab);
      belt(s);
      arms(s, team(), cloth(LINEN), 1.08);
      cross(s, 0.172);
      head(s, HAIR[1]!, false);
      kettleHat(s);
      pike(s);
    },
  };
}

function halberdier(): FigureSpec {
  return {
    fighting: 'halberd',
    sculpt: (s) => {
      legs(s, 0x5c4a3a, 0x3f2c1c);
      skirt(s, mail, 0.34, 0.98);
      trunk(s, team(), 1.12);
      skirt(s, team(0xe8e8e8), 0.24, 1.08);
      belt(s);
      arms(s, mail, { fabric: 'plain', colour: LEATHER }, 1.1);
      cross(s, 0.146);
      head(s, HAIR[2]!, true);
      bascinet(s);
      halberd(s);
    },
  };
}

/** The archer with the crossbow, but with the cross and the cap of the Swiss. */
function swissCrossbowman(): FigureSpec {
  return {
    fighting: 'crossbow',
    sculpt: (s) => {
      legs(s, 0x4c5140, 0x3f2c1c);
      trunk(s, cloth(0x7b5b3a), 1.08);
      skirt(s, cloth(0x7b5b3a), 0.26, 1.05);
      belt(s);
      arms(s, team(), cloth(LINEN), 1.06);
      cross(s, 0.142);
      head(s, HAIR[1]!, true);
      hood(s, team());
      crossbow(s);
      quiver(s);
    },
  };
}

const STRIPES = [0x2747a8, 0xe9b52a, 0x2747a8, 0xc42f26];
/** Stripes from top to bottom, one per side of the tube. */
const striped: Skin = { fabric: 'cloth', sides: 16, colour: (a) => STRIPES[Math.round((a * 16) / (2 * Math.PI)) % 4]! };

/** The papal guard of 1506 as one imagines it today: striped slashed dress, breastplate, plumed helmet, halberd. */
function guard(): FigureSpec {
  return {
    fighting: 'halberd',
    sculpt: (s) => {
      legs(s, 0x2747a8, 0x2a2019);
      mirrored((side, x) => {
        const c = x * 0.1;
        s.tube([
          { at: [c * 0.8, 1.0, 0], r: [0.09, 0.105], on: between('hips', `thigh${side}`) }, { at: [c * 1.2, 0.84, 0], r: [0.135, 0.15], on: `thigh${side}` },
          { at: [c * 1.2, 0.66, 0], r: [0.13, 0.14], on: `thigh${side}` }, { at: [c, 0.54, 0.005], r: [0.066, 0.074], on: `thigh${side}` },
        ], striped);
      });
      trunk(s, striped, 1.08);
      breastplate(s, 0xc3cad2);
      belt(s);
      arms(s, striped, striped, 1.16);
      mirrored((side, x) => s.tube([{ at: [x * 0.16, 1.47, 0], r: [0.05, 0.06], on: 'chest' }, { at: [x * 0.22, 1.42, 0], r: [0.092, 0.1], on: between('chest', `arm${side}`, 0.75) }, { at: [x * 0.23, 1.28, 0], r: [0.085, 0.092], on: `arm${side}` }, { at: [x * 0.23, 1.18, 0], r: [0.05, 0.055], on: `arm${side}` }], striped));
      sash(s);
      // white ruff
      s.tube([{ at: [0, 1.49, 0], r: [0.07, 0.07] }, { at: [0, 1.515, 0], r: [0.125, 0.125] }, { at: [0, 1.54, 0], r: [0.06, 0.066] }], { colour: 0xf6f3ea, on: between('chest', 'head'), sides: 12 });
      head(s, HAIR[1]!, true);
      morion(s);
      s.tube([{ at: [0, 1.86, 0.06], r: [0.012, 0.02] }, { at: [0, 1.96, 0.02], r: [0.03, 0.06] }, { at: [0, 1.97, -0.12], r: [0.035, 0.06] }, { at: [0, 1.86, -0.24], r: [0.02, 0.03] }, { at: [0, 1.78, -0.27], r: [0.003, 0.004] }], { colour: 0xffffff, team: true, on: 'head', sides: 8 });
      halberd(s, true);
    },
  };
}

/** Arnold Winkelried as the monuments show him: no knight, a broad man of the people in half armour. */
function winkelried(): FigureSpec {
  return {
    fighting: 'halberd',
    sculpt: (s) => {
      legs(s, 0xa8372a, 0x3f2c1c);
      breeches(s, cloth(0xa8372a));
      trunk(s, team(), 1.18);
      skirt(s, team(), 0.26, 1.16);
      breastplate(s, 0xc3cad2);
      belt(s);
      arms(s, cloth(LINEN), { fabric: 'plain', colour: LEATHER }, 1.24);
      mirrored((side, x) => s.tube([{ at: [x * 0.2, 1.48, 0], r: [0.05, 0.06] }, { at: [x * 0.225, 1.44, 0], r: [0.09, 0.098] }, { at: [x * 0.24, 1.35, 0], r: [0.076, 0.082] }], { ...PLATE, on: between('chest', `arm${side}`, 0.7) }));
      cross(s, 0.178);
      head(s, HAIR[1]!, true);
      beret(s, cloth(0xa8372a));
      cape(s);
      halberd(s);
    },
  };
}

const FUR = 0x4a3524;
/** Round board with a boss, painted in quarters. */
function roundShield(s: Sculptor): void {
  const [x, y, z] = [0.2, 1.1, 0.3];
  const on = { on: 'chest', prop: true, sides: 16 } as const;
  s.tube([{ at: [x, y, z - 0.012], r: [0.3, 0.3] }, { at: [x, y, z + 0.02], r: [0.3, 0.3] }, { at: [x, y, z + 0.021], r: [0.265, 0.265] }], { ...on, fabric: 'plain', colour: 0x6d4c2c });
  s.tube([{ at: [x, y, z + 0.022], r: [0.268, 0.268] }, { at: [x, y, z + 0.034], r: [0.09, 0.09] }], { ...on, fabric: 'plain', colour: 0xffffff, team: true });
  for (const turn of [0, 1]) s.bar(turn ? [x - 0.26, y, z + 0.034] : [x, y - 0.26, z + 0.034], turn ? [x + 0.26, y, z + 0.034] : [x, y + 0.26, z + 0.034], 0.05, 0.008, { on: 'chest', prop: true, fabric: 'plain', colour: 0xe9dfc4 });
  s.tube([{ at: [x, y, z + 0.03], r: [0.078, 0.078] }, { at: [x, y, z + 0.07], r: [0.05, 0.05] }, { at: [x, y, z + 0.085], r: [0.004, 0.004] }], { ...on, fabric: 'steel', colour: STEEL });
}

/** Pointed iron cap with a strip over the nose; horns are an invention of the opera. */
function noseHelmet(s: Sculptor, gilded = false): void {
  const steel = { on: 'head', fabric: 'steel', colour: 0xaab1ba } as const;
  const trim = { ...steel, colour: gilded ? GOLD : 0x8a7a55 };
  s.tube([{ at: [0, 1.675, 0], r: [0.1, 0.116] }, { at: [0, 1.73, 0], r: [0.096, 0.112] }, { at: [0, 1.79, 0], r: [0.066, 0.076] }, { at: [0, 1.86, 0], r: [0.004, 0.004] }], { ...steel, sides: 12 });
  s.tube([{ at: [0, 1.672, 0], r: [0.104, 0.12] }, { at: [0, 1.7, 0], r: [0.104, 0.12] }], { ...trim, sides: 12 });
  s.bar([0, 1.7, 0.122], [0, 1.6, 0.128], 0.022, 0.01, trim);
}

/** Longer than the usual one. */
function greatBeard(s: Sculptor, colour: number): void {
  s.tube([{ at: [0, 1.6, 0.05], r: [0.07, 0.05] }, { at: [0, 1.53, 0.09], r: [0.062, 0.045] }, { at: [0, 1.45, 0.11], r: [0.034, 0.022] }, { at: [0, 1.39, 0.115], r: [0.004, 0.004] }], { colour, on: 'head', sides: 8 });
}

/** Long axe of the housecarls, for both hands. */
function daneAxe(s: Sculptor, gilded = false): void {
  const { x, y } = SHAFT;
  const prop = { on: 'gear', prop: true } as const;
  s.tube([{ at: [x, y, -0.8], r: [0.018, 0.018] }, { at: [x, y, 0.92], r: [0.017, 0.017] }], { ...prop, fabric: 'plain', colour: WOOD, sides: 6 });
  s.tube([{ at: [x, y + 0.03, 0.82], r: [0.022, 0.04] }, { at: [x, y - 0.06, 0.82], r: [0.014, 0.05] }, { at: [x, y - 0.16, 0.82], r: [0.006, gilded ? 0.09 : 0.12] }, { at: [x, y - (gilded ? 0.2 : 0.23), 0.82], r: [0.002, gilded ? 0.13 : 0.17] }], { ...prop, fabric: 'steel', colour: gilded ? 0xe6d9a8 : 0xd0d6dd, sides: 4 });
}

function spear(s: Sculptor): void {
  const { x, y } = SHAFT;
  const prop = { on: 'gear', prop: true } as const;
  s.tube([{ at: [x, y, -0.95], r: [0.017, 0.017] }, { at: [x, y, 1.15], r: [0.014, 0.014] }], { ...prop, fabric: 'plain', colour: 0x9a6f42, sides: 6 });
  s.tube([{ at: [x, y, 1.12], r: [0.02, 0.02] }, { at: [x, y, 1.2], r: [0.042, 0.01] }, { at: [x, y, 1.46], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: 0xd6dbe2, sides: 4 });
}

/** The axe for the left hand. */
function secondAxe(s: Sculptor): void {
  const [x, y] = [0.23, 0.835];
  const prop = { on: 'handL', prop: true } as const;
  s.bar([x, y, -0.16], [x, y, 0.42], 0.015, 0.015, { ...prop, fabric: 'plain', colour: WOOD });
  s.tube([{ at: [x, y + 0.03, 0.38], r: [0.018, 0.03] }, { at: [x, y - 0.05, 0.38], r: [0.012, 0.04] }, { at: [x, y - 0.13, 0.38], r: [0.002, 0.075] }], { ...prop, fabric: 'steel', colour: STEEL, sides: 4 });
}

const raider = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x6b5a45, 0x3f2c1c);
    skirt(s, mail, 0.28, 0.98);
    trunk(s, team(), 1.1);
    skirt(s, team(0xe0e0e0), 0.2, 1.06);
    belt(s);
    arms(s, mail, cloth(0x7d6a4c), 1.1);
    head(s, 0xa86a2e, true);
    greatBeard(s, 0xa86a2e);
    noseHelmet(s);
    axe(s);
    roundShield(s);
  },
});

/** Quick on her feet: a short mail shirt, a tunic to the knee, the hair in a long braid, a sword and the shield. */
const shieldmaid = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    const hair = 0xb8894a;
    legs(s, 0x6a5741, 0x3f2c1c);
    skirt(s, team(0xe6e6e6), 0.4, 1.02);
    s.tube([
      { at: [0, 0.84, 0], r: [0.168, 0.132], on: 'hips' }, { at: [0, 0.96, 0], r: [0.142, 0.108], on: 'hips' }, { at: [0, 1.07, 0.002], r: [0.134, 0.102], on: between('hips', 'chest', 0.7) },
      { at: [0, 1.2, 0.012], r: [0.153, 0.122], on: 'chest' }, { at: [0, 1.28, 0.017], r: [0.166, 0.135], on: 'chest' }, { at: [0, 1.37, 0.004], r: [0.172, 0.113], on: 'chest' },
      { at: [0, 1.43, 0], r: [0.16, 0.095], on: 'chest' }, { at: [0, 1.475, -0.004], r: [0.09, 0.072], on: 'chest' }, { at: [0, 1.5, 0], r: [0.05, 0.05], on: 'chest' },
    ], { sides: 12, ...mail });
    s.tube([{ at: [0, 1.065, 0], r: [0.143, 0.11] }, { at: [0, 1.02, 0], r: [0.148, 0.115] }], { fabric: 'plain', colour: 0x4a2f1c, on: 'hips', sides: 12 });
    arms(s, team(), { fabric: 'plain', colour: LEATHER }, 0.92);
    head(s, hair, false);
    // a band around the forehead, the hair falls behind and ends in a braid
    s.tube([{ at: [0, 1.7, -0.045], r: [0.081, 0.064], on: 'head' }, { at: [0, 1.6, -0.06], r: [0.086, 0.052], on: 'head' }, { at: [0, 1.5, -0.088], r: [0.055, 0.042], on: between('head', 'chest') }, { at: [0, 1.38, -0.135], r: [0.032, 0.03], on: 'chest' }, { at: [0, 1.24, -0.15], r: [0.03, 0.027], on: 'chest' }, { at: [0, 1.1, -0.145], r: [0.02, 0.02], on: 'chest' }, { at: [0, 1.06, -0.143], r: [0.003, 0.003], on: 'chest' }], { fabric: 'cloth', colour: hair });
    s.tube([{ at: [0, 1.722, -0.012], r: [0.0905, 0.1] }, { at: [0, 1.702, -0.012], r: [0.0925, 0.1015] }], { fabric: 'plain', colour: 0x7a3b22, on: 'head', sides: 12 });
    sword(s);
    roundShield(s);
  },
});

/** Bare chest, war paint and the skin of a bear. */
const berserker = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x5a4632, FUR);
    skirt(s, team(), 0.24, 1.04);
    trunk(s, cloth(SKIN), 1.14);
    belt(s);
    arms(s, cloth(SKIN), { fabric: 'plain', colour: LEATHER }, 1.22);
    s.bar([-0.12, 1.4, 0.135], [0.1, 1.18, 0.155], 0.045, 0.01, { on: 'chest', fabric: 'cloth', colour: 0xffffff, team: true });
    head(s, 0xc48a3c, true);
    greatBeard(s, 0xc48a3c);
    hood(s, cloth(FUR));
    // ears of the bear, and the skin down his back
    for (const x of [-0.065, 0.065]) s.tube([{ at: [x, 1.76, -0.02], r: [0.03, 0.022] }, { at: [x * 1.15, 1.825, -0.02], r: [0.022, 0.014] }, { at: [x * 1.15, 1.84, -0.02], r: [0.003, 0.003] }], { colour: FUR, on: 'head', sides: 6 });
    s.tube([{ at: [0, 1.47, -0.05], r: [0.15, 0.065], on: 'chest' }, { at: [0, 1.34, -0.13], r: [0.23, 0.045], on: 'chest' }, { at: [0, 1.05, -0.18], r: [0.2, 0.035], on: between('chest', 'hips') }, { at: [0, 0.8, -0.21], r: [0.14, 0.03], on: 'hips' }], { ...cloth(FUR), sides: 10 });
    axe(s);
    secondAxe(s);
  },
});

const hunter = (coat: Skin, hair: number): FigureSpec => ({
  fighting: 'bow',
  sculpt: (s) => {
    legs(s, 0x6b5a45, 0x3f2c1c);
    trunk(s, team(), 1.02);
    skirt(s, team(0xe0e0e0), 0.26, 1.04);
    belt(s);
    arms(s, coat, coat);
    head(s, hair, true);
    s.tube([{ at: [0, 1.68, -0.005], r: [0.1, 0.116] }, { at: [0, 1.75, -0.005], r: [0.094, 0.108] }, { at: [0, 1.81, -0.02], r: [0.03, 0.03] }, { at: [0, 1.815, -0.02], r: [0.003, 0.003] }], { ...coat, on: 'head', sides: 10 });
    longbow(s);
    quiver(s);
  },
});

/** The strap doubled over, with the stone in its pouch, and a bag of pebbles at the hip. */
function sling(s: Sculptor): void {
  const [x, y, z] = [-0.232, 0.8, 0.02];
  const hand = { on: 'handR', prop: true, fabric: 'plain' } as const;
  for (const side of [-1, 1]) s.bar([x, y, z], [x + side * 0.018, y - 0.36, z + 0.004], 0.013, 0.007, { ...hand, colour: 0xa8875a });
  s.tube([[-0.05, 0.006, 0.006], [-0.03, 0.032, 0.022], [0, 0.044, 0.028], [0.03, 0.026, 0.016]].map(([dy, rx, rz]): Ring => ({ at: [x, y - 0.38 + dy!, z], r: [rx!, rz!] })), { ...hand, colour: 0x6b4a2c, sides: 8 });
  s.tube([[-0.028, 0.004], [-0.018, 0.024], [0.004, 0.03], [0.024, 0.02], [0.034, 0.004]].map(([dy, r]): Ring => ({ at: [x, y - 0.36 + dy!, z + 0.014], r: [r!, r!] })), { ...hand, colour: 0xb4b0a6, sides: 8 });
  s.bar([-0.13, 1.45, 0.06], [0.19, 1.0, 0.13], 0.03, 0.01, { on: 'chest', fabric: 'plain', colour: LEATHER });
  s.tube([[0, 0.05, 0.03], [-0.05, 0.085, 0.055], [-0.12, 0.09, 0.06], [-0.17, 0.05, 0.035]].map(([dy, rx, rz]): Ring => ({ at: [0.21, 0.98 + dy!, 0.07], r: [rx!, rz!] })), { on: 'hips', fabric: 'plain', colour: 0x7a5a38, sides: 8 });
}

const slinger = (dress: (s: Sculptor) => void): FigureSpec => ({ fighting: 'sling', sculpt: (s) => { dress(s); sling(s); } });

/** Harald Hardrada: mail to the knees, gilded helmet, cloak and the long axe. */
const harald = (): FigureSpec => ({
  fighting: 'halberd',
  sculpt: (s) => {
    legs(s, 0x4d4236, 0x3f2c1c);
    skirt(s, mail, 0.34, 1);
    trunk(s, team(), 1.12);
    skirt(s, team(0xdadada), 0.28, 1.12);
    belt(s);
    arms(s, mail, { fabric: 'plain', colour: LEATHER }, 1.12);
    s.tube([{ at: [0, 1.38, 0], r: [0.21, 0.14] }, { at: [0, 1.46, 0], r: [0.2, 0.135] }, { at: [0, 1.52, -0.01], r: [0.1, 0.095] }], { ...cloth(FUR), on: 'chest', sides: 12 });
    head(s, 0xc9953f, true);
    greatBeard(s, 0xc9953f);
    noseHelmet(s, true);
    cape(s);
    daneAxe(s, true);
  },
});

/** A peasant of the levy with spear and shield. */
const fyrd = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, 0x8a7a5c, 0x4a3626);
    trunk(s, team(), 1.04);
    skirt(s, team(0xe4e4e4), 0.28, 1.06);
    belt(s);
    arms(s, cloth(0xb09a70), cloth(0xb09a70), 1.04);
    head(s, HAIR[1]!, true);
    s.tube([{ at: [0, 1.67, -0.005], r: [0.101, 0.117] }, { at: [0, 1.74, -0.005], r: [0.097, 0.112] }, { at: [0, 1.8, -0.01], r: [0.05, 0.056] }, { at: [0, 1.815, -0.01], r: [0.003, 0.003] }], { colour: LEATHER, on: 'head', sides: 10 });
    spear(s);
    roundShield(s);
  },
});

const housecarl = (): FigureSpec => ({
  fighting: 'halberd',
  sculpt: (s) => {
    legs(s, 0x5c4a3a, 0x3f2c1c);
    skirt(s, mail, 0.42, 1);
    trunk(s, mail, 1.12);
    s.tube([{ at: [0, 1.02, 0], r: [0.176, 0.13] }, { at: [0, 1.2, 0.005], r: [0.19, 0.14] }, { at: [0, 1.4, 0], r: [0.2, 0.13] }, { at: [0, 1.46, 0], r: [0.13, 0.1] }], { ...team(), on: 'chest', sides: 10 });
    belt(s);
    arms(s, mail, mail, 1.14);
    head(s, HAIR[0]!, true);
    noseHelmet(s);
    daneAxe(s);
  },
});

/** Alfred of Wessex, a scholar in a long gown; the sword he would rather have left at home. */
const alfred = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x6a5a48, 0x3f2c1c);
    skirt(s, cloth(0xe9dfc8), 0.46, 1.02);
    trunk(s, team(), 1.1);
    skirt(s, team(), 0.32, 1.1);
    s.tube([{ at: [0, 0.66, 0], r: [0.222, 0.182] }, { at: [0, 0.62, 0], r: [0.228, 0.188] }], { colour: GOLD, on: 'hips', sides: 12 });
    belt(s);
    arms(s, team(), cloth(0xe9dfc8), 1.1);
    head(s, 0x9a7a4c, true);
    crown(s);
    cape(s);
    sword(s);
    roundShield(s);
  },
});

/** On each side of a longship. */
const SHIP_SHIELDS = 13;
const [RED, OCHRE, BLUE, GREEN, CHALK, SOOT] = [0xa52c1c, 0xdba52b, 0x2c5f96, 0x47793a, 0xece2c8, 0x2b2622];
/** What is painted on the shields: eight wedges, from the top all the way round; null is the colour of the side. */
const PAINTED: (number | null)[][] = [
  [RED, RED, CHALK, CHALK, RED, RED, CHALK, CHALK],
  [OCHRE, SOOT, OCHRE, SOOT, OCHRE, SOOT, OCHRE, SOOT],
  [BLUE, BLUE, BLUE, BLUE, OCHRE, OCHRE, OCHRE, OCHRE],
  [null, null, CHALK, CHALK, null, null, CHALK, CHALK],
  [GREEN, GREEN, OCHRE, OCHRE, GREEN, GREEN, OCHRE, OCHRE],
  [CHALK, BLUE, CHALK, BLUE, CHALK, BLUE, CHALK, BLUE],
  [SOOT, SOOT, RED, RED, SOOT, SOOT, RED, RED],
  [OCHRE, OCHRE, OCHRE, OCHRE, OCHRE, OCHRE, OCHRE, OCHRE],
  [null, CHALK, null, CHALK, null, CHALK, null, CHALK],
  [GREEN, CHALK, GREEN, CHALK, GREEN, CHALK, GREEN, CHALK],
];
/** Round shield hung over the rail of a ship, each a little over the next one like shingles. */
function paintedShield(s: Sculptor, [x, y, z]: P3, side: number, r: number, which: number): void {
  const at = (angle: number, share: number, out: number): P3 => {
    const across = Math.sin(angle) * r * share;
    return [x + side * (out + 0.035 + (across / r) * 0.035), y + Math.cos(angle) * r * share, z + across];
  };
  const step = Math.PI / 8;
  for (let i = 0; i < 16; i++) { // wooden edge with a rim of raw hide
    const [a, b] = [i * step, (i + 1) * step];
    const corners: [P3, P3, P3, P3] = [at(a, 1, 0), at(a, 1, 0.03), at(b, 1, 0.03), at(b, 1, 0)];
    s.face(side > 0 ? corners : corners.reverse() as typeof corners, plain('gun', 0x8a6238));
  }
  PAINTED[which % PAINTED.length]!.forEach((colour, i) => {
    const a = i * 2 * step;
    const corners: [P3, P3, P3, P3] = [at(0, 0, 0.055), at(a, 1, 0.03), at(a + step, 1, 0.03), at(a + 2 * step, 1, 0.03)];
    s.face(side > 0 ? corners : corners.reverse() as typeof corners, colour === null ? { ...plain('gun', 0xffffff), team: true } : plain('gun', colour));
  });
  s.tube([{ at: at(0, 0, 0.04), r: [r * 0.27, r * 0.27] }, { at: at(0, 0, 0.085), r: [r * 0.2, r * 0.2] }, { at: at(0, 0, 0.11), r: [0.004, 0.004] }], { ...plain('gun', STEEL), fabric: 'steel', sides: 8 });
}

/** Long, low and slender, the same at both ends; `beast`: with the head of a dragon. */
function longship(s: Sculptor, size: number, beast: boolean, shields: boolean): void {
  const k = size;
  const ribs = ([[-4.3, 0.004, 2.5, 1.9], [-3.9, 0.3, 1.9, 1.1], [-3.1, 0.75, 1.35, 0.4], [-1.8, 1.08, 1.08, 0.06], [0, 1.18, 1, 0], [1.8, 1.08, 1.08, 0.06], [3.1, 0.75, 1.35, 0.4], [3.9, 0.3, 1.9, 1.1], [4.3, 0.004, 2.5, 1.9]] as const).map(([z, h, e, y]): Rib => [z * k, h * k, (e + 0.2) * k, y * k]);
  hull(s, ribs, 6, 0.06);
  deck(s, 0.92 * k, -3 * k, 3 * k, (z) => (1.02 - Math.max(0, Math.abs(z) / k - 1.4) * 0.27) * k);
  for (const z of [-2.2, -1.4, 0.9, 1.7, 2.4]) beam(s, [-0.95 * k, 1.06 * k, z * k], [0.95 * k, 1.06 * k, z * k], 0.035, 0.16, 0x9a7044);
  sail(s, 0.1, 0.92 * k, 4.9 * k, 1.75 * k, 2.0 * k, 0.6, 1.05 * k);
  const dark = 0x4f331c;
  // stem and stern rise in a curve
  for (const end of [-1, 1]) {
    s.tube([[4.2, 1.9], [4.42, 2.5], [4.5, 3.05], [4.38, 3.5]].map(([z, y], i): Ring => ({ at: [0, y! * k, end * z! * k], r: [0.075 - i * 0.008, 0.12 - i * 0.012] })), { ...plain('gun', dark), sides: 7 });
    if (end > 0 && beast) {
      s.tube([[4.34, 3.42, 0.13], [4.5, 3.56, 0.17], [4.72, 3.55, 0.13], [4.98, 3.46, 0.08], [5.02, 3.45, 0.01]].map(([z, y, r]): Ring => ({ at: [0, y! * k, z! * k], r: [r! * 0.75, r!] })), { ...plain('gun', 0x9c2f1f), sides: 8 });
      for (const x of [-1, 1]) {
        beam(s, [x * 0.07, 3.68 * k, 4.42 * k], [x * 0.12, 3.92 * k, 4.2 * k], 0.03, 0.05, 0xd9b35a);
        s.tube([{ at: [x * 0.09, 3.6 * k, 4.6 * k], r: [0.035, 0.035] }, { at: [x * 0.125, 3.61 * k, 4.61 * k], r: [0.004, 0.004] }], { ...plain('gun', 0xffe28a), sides: 6 });
      }
      for (const [z, y] of [[4.2, 3.55], [4.24, 3.25], [4.3, 2.95]] as const) beam(s, [0, y * k, (z + 0.05) * k], [0, (y + 0.12) * k, (z - 0.16) * k], 0.02, 0.06, 0xd9b35a);
    } else s.tube([[4.38, 3.5, 0.08], [4.2, 3.68, 0.1], [4.02, 3.55, 0.08], [4.08, 3.4, 0.05], [4.1, 3.38, 0.005]].map(([z, y, r]): Ring => ({ at: [0, y! * k, end * z! * k], r: [r! * 0.7, r!] })), { ...plain('gun', beast ? 0x9c2f1f : dark), sides: 7 });
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = (-2.4 + i * 0.6) * k;
      if (i % 2) {
        beam(s, [side * 0.7 * k, 1.15 * k, z], [side * 2.2 * k, 0.98, z - 0.25], 0.022, 0.022, 0xb08a58);
        beam(s, [side * 1.95 * k, 1.02, z - 0.21], [side * 2.45 * k, 0.86, z - 0.29], 0.012, 0.08, 0xb08a58);
      }
    }
  }
  if (shields) for (const side of [-1, 1]) for (let i = 0; i < SHIP_SHIELDS; i++) {
    const z = (i - (SHIP_SHIELDS - 1) / 2) * 0.42;
    const x = side * (1.18 - Math.max(0, Math.abs(z) - 0.6) * 0.075);
    paintedShield(s, [x * k, 1.2 * k, z * k], side, 0.3 * k, i + (side > 0 ? 0 : 5));
  }
  beam(s, [0.95 * k, 1.5 * k, -3 * k], [1.05 * k, 0.05, -3.25 * k], 0.04, 0.16, dark);
}

/** Pauldrons for both shoulders. */
function pauldrons(s: Sculptor): void {
  mirrored((side, x) => s.tube([{ at: [x * 0.2, 1.48, 0], r: [0.05, 0.06] }, { at: [x * 0.225, 1.44, 0], r: [0.088, 0.096] }, { at: [x * 0.24, 1.35, 0], r: [0.074, 0.08] }], { ...PLATE, on: between('chest', `arm${side}`, 0.7) }));
}

/** The white band across the red coat, in front and behind. */
function whiteBand(s: Sculptor): void {
  s.tube([{ at: [0, 1.2, 0.004], r: [0.196, 0.146] }, { at: [0, 1.31, 0.004], r: [0.203, 0.144] }], { colour: 0xf4f0e4, on: 'chest', sides: 12 });
}

/** Closed helmet with a pointed visor, as the knights of 1386 wore it. */
function houndskull(s: Sculptor): void {
  bascinet(s);
  s.tube([{ at: [0, 1.655, 0.07], r: [0.078, 0.07] }, { at: [0, 1.65, 0.13], r: [0.052, 0.05] }, { at: [0, 1.635, 0.2], r: [0.012, 0.014] }, { at: [0, 1.632, 0.21], r: [0.002, 0.002] }], { fabric: 'steel', colour: 0xc9cfd6, on: 'head', sides: 8 });
  s.bar([-0.055, 1.69, 0.128], [0.055, 1.69, 0.128], 0.01, 0.012, { fabric: 'plain', colour: 0x15130f, on: 'head' });
}

/** Lance cut short to fight on foot with it. */
function shortLance(s: Sculptor): void {
  const { x, y } = SHAFT;
  const prop = { on: 'gear', prop: true } as const;
  s.tube([{ at: [x, y, -0.9], r: [0.024, 0.024] }, { at: [x, y, -0.3], r: [0.028, 0.028] }, { at: [x, y, 1.3], r: [0.018, 0.018] }], { ...prop, fabric: 'plain', colour: 0xb58a55, sides: 7 });
  s.tube([{ at: [x, y, 1.27], r: [0.024, 0.024] }, { at: [x, y, 1.36], r: [0.038, 0.014] }, { at: [x, y, 1.62], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: 0xd6dbe2, sides: 4 });
  s.tube([{ at: [x, y, 0.98], r: [0.022, 0.022] }, { at: [x, y, 1.1], r: [0.045, 0.045] }, { at: [x, y, 1.18], r: [0.02, 0.02] }], { ...prop, colour: 0xffffff, team: true, sides: 7 });
}

/** The great sword of the lansquenets, for both hands. */
function greatSword(s: Sculptor): void {
  const { x, y } = SHAFT;
  const prop = { on: 'gear', prop: true } as const;
  const steel = { ...prop, fabric: 'steel', colour: 0xd3d9e0, sides: 4 } as const;
  s.tube([{ at: [x, y, -0.36], r: [0.034, 0.034] }, { at: [x, y, -0.3], r: [0.018, 0.018] }, { at: [x, y, 0.2], r: [0.018, 0.018] }], { ...prop, fabric: 'plain', colour: LEATHER, sides: 6 });
  s.bar([x, y - 0.21, 0.21], [x, y + 0.21, 0.21], 0.018, 0.026, steel);
  s.tube([{ at: [x, y, 0.22], r: [0.01, 0.042] }, { at: [x, y, 1.12], r: [0.008, 0.034] }, { at: [x, y, 1.28], r: [0.001, 0.002] }], steel);
  s.bar([x, y - 0.09, 0.36], [x, y + 0.09, 0.36], 0.014, 0.03, steel);
}

const footKnight = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, 0xb9c0c8, 0x8d949c);
    skirt(s, mail, 0.34, 0.98);
    trunk(s, team(), 1.12);
    skirt(s, team(), 0.24, 1.09);
    whiteBand(s);
    belt(s);
    arms(s, PLATE, PLATE, 1.12);
    pauldrons(s);
    head(s, HAIR[0]!, false);
    houndskull(s);
    shortLance(s);
  },
});

/** The same man on his horse. */
const habsburgKnight = (): FigureSpec => ({
  fighting: 'lance',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x2f2622, 0x14100d);
    tack(s);
    legs(s, 0xb9c0c8, 0x8d949c);
    trunk(s, team(), 1.12);
    skirt(s, team(), 0.24, 1.09);
    whiteBand(s);
    belt(s);
    arms(s, PLATE, PLATE, 1.12);
    pauldrons(s);
    head(s, HAIR[0]!, false);
    houndskull(s);
    lance(s);
    shield(s, false);
  },
});

const footman = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x4a4640, 0x3f2c1c);
    skirt(s, mail, 0.3, 0.98);
    trunk(s, team(), 1.08);
    skirt(s, team(0xe4e4e4), 0.2, 1.06);
    whiteBand(s);
    belt(s);
    arms(s, mail, { fabric: 'plain', colour: LEATHER }, 1.06);
    head(s, HAIR[1]!, true);
    kettleHat(s);
    sword(s);
    shield(s, false);
  },
});

const habsburgCrossbowman = (): FigureSpec => ({
  fighting: 'crossbow',
  sculpt: (s) => {
    legs(s, 0x6b5a45, 0x3f2c1c);
    trunk(s, team(), 1.06);
    skirt(s, team(0xe4e4e4), 0.26, 1.05);
    whiteBand(s);
    belt(s);
    arms(s, cloth(0x8a7a5c), cloth(LINEN), 1.06);
    head(s, HAIR[2]!, true);
    kettleHat(s);
    crossbow(s);
    quiver(s);
  },
});

/** Slashed sleeves and breeches in two colours, a flat hat with feathers. */
const lansquenet = (): FigureSpec => {
  const halves: Skin = { fabric: 'cloth', sides: 16, colour: (a) => (Math.round((a * 16) / (2 * Math.PI)) % 2 ? 0xf1ead6 : 0xa3202a) };
  return {
    fighting: 'greatsword',
    sculpt: (s) => {
      legs(s, 0xe2c15a, 0x3a281a);
      breeches(s, halves);
      trunk(s, team(), 1.12);
      skirt(s, team(), 0.16, 1.1);
      breastplate(s, 0xaeb5bd);
      belt(s);
      arms(s, halves, team(), 1.3);
      head(s, HAIR[1]!, true);
      plumedHat(s, 0x7d1f22);
      greatSword(s);
    },
  };
};

/** Leopold III in full armour; peacock feathers were the badge of the Habsburg knights. */
const leopold = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0xc3cad2, 0x9aa1a9);
    skirt(s, mail, 0.38, 0.98);
    trunk(s, team(), 1.14);
    skirt(s, team(), 0.32, 1.1);
    whiteBand(s);
    s.tube([{ at: [0, 1.06, 0], r: [0.184, 0.138] }, { at: [0, 1.02, 0], r: [0.188, 0.142] }], { fabric: 'steel', colour: GOLD, on: 'hips', sides: 12 });
    arms(s, PLATE, PLATE, 1.16);
    pauldrons(s);
    head(s, 0x7a5630, true);
    bascinet(s);
    crown(s);
    for (const [x, lean] of [[-0.05, -0.05], [0, 0], [0.05, 0.05]] as const) {
      s.tube([{ at: [x, 1.8, -0.06], r: [0.008, 0.008] }, { at: [x + lean, 1.98, -0.1], r: [0.026, 0.01] }, { at: [x + lean * 1.6, 2.07, -0.13], r: [0.034, 0.01] }, { at: [x + lean * 1.8, 2.12, -0.15], r: [0.003, 0.003] }], { colour: 0x1f7a5c, on: 'head', sides: 6 });
      s.tube([{ at: [x + lean * 1.6, 2.045, -0.112], r: [0.016, 0.004] }, { at: [x + lean * 1.65, 2.085, -0.124], r: [0.016, 0.004] }], { colour: 0x2a3fa8, on: 'head', sides: 6 });
    }
    cape(s);
    sword(s);
    shield(s, false);
  },
});

const WOAD = 0x3f6f9e;
/** Skin with painted bands; the Romans called them the painted people. */
const painted: Skin = { fabric: 'cloth', colour: (a, k) => ((k + Math.round((a * 6) / Math.PI)) % 3 === 0 ? WOAD : SKIN) };

/** Small shield with corners, as on the carved stones. */
function squareShield(s: Sculptor): void {
  const [x, y, z] = [0.2, 1.1, 0.3];
  const on = { on: 'chest', prop: true } as const;
  s.bar([x, y - 0.27, z], [x, y + 0.27, z], 0.4, 0.024, { ...on, fabric: 'plain', colour: 0x6d4c2c });
  s.bar([x, y - 0.24, z + 0.016], [x, y + 0.24, z + 0.016], 0.34, 0.012, { ...on, fabric: 'plain', colour: 0xffffff, team: true });
  for (const [dx, dy] of [[0.1, 0.15], [-0.1, 0.15], [0.1, -0.15], [-0.1, -0.15]] as const) s.tube([{ at: [x + dx, y + dy, z + 0.02], r: [0.036, 0.036] }, { at: [x + dx, y + dy, z + 0.032], r: [0.03, 0.03] }], { ...on, sides: 8, fabric: 'plain', colour: 0xe9dfc4 });
  s.tube([{ at: [x, y, z + 0.02], r: [0.075, 0.075] }, { at: [x, y, z + 0.06], r: [0.05, 0.05] }, { at: [x, y, z + 0.075], r: [0.004, 0.004] }], { ...on, sides: 12, fabric: 'steel', colour: STEEL });
}

/** Ring of twisted silver around the neck. */
function torque(s: Sculptor, colour = 0xc9ced6): void {
  s.tube([{ at: [0, 1.475, 0.005], r: [0.088, 0.084] }, { at: [0, 1.5, 0.005], r: [0.092, 0.088] }, { at: [0, 1.52, 0.005], r: [0.084, 0.08] }], { fabric: 'steel', colour, on: 'chest', sides: 12 });
}

const pictSpearman = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, 0x7a6a50, 0x4a3626);
    trunk(s, team(), 1.04);
    skirt(s, team(0xe0e0e0), 0.3, 1.05);
    belt(s);
    arms(s, painted, painted, 1.06);
    head(s, 0x9c5426, true);
    spear(s);
    squareShield(s);
  },
});

const pictWarrior = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x5f5140, 0x3f2c1c);
    trunk(s, painted, 1.1);
    skirt(s, team(), 0.32, 1.05);
    belt(s);
    // plaid over the shoulder
    s.bar([-0.13, 1.42, 0.125], [0.12, 1.1, 0.15], 0.09, 0.014, { on: 'chest', fabric: 'cloth', colour: 0xffffff, team: true });
    arms(s, painted, { fabric: 'plain', colour: LEATHER }, 1.14);
    torque(s);
    head(s, 0x8a4a22, true);
    greatBeard(s, 0x8a4a22);
    sword(s);
    squareShield(s);
  },
});

const pictCrossbowman = (): FigureSpec => ({
  fighting: 'crossbow',
  sculpt: (s) => {
    legs(s, 0x6b5a45, 0x3f2c1c);
    trunk(s, cloth(0x6f6a44), 1.04);
    skirt(s, cloth(0x625d3c), 0.3, 1.05);
    s.bar([-0.12, 1.4, 0.13], [0.1, 1.14, 0.15], 0.06, 0.012, { on: 'chest', fabric: 'cloth', colour: 0xffffff, team: true });
    belt(s);
    arms(s, cloth(0x6f6a44), painted, 1.04);
    head(s, 0x9c5426, true);
    hood(s, team(0xdadada));
    crossbow(s);
    quiver(s);
  },
});

/** Bareheaded on a shaggy little horse. */
const pictRider = (): FigureSpec => ({
  fighting: 'lance',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x8a6a48, 0x3a2a1c);
    tack(s);
    legs(s, 0x6b5a45, 0x3f2c1c);
    trunk(s, team(), 1.05);
    skirt(s, team(0xe0e0e0), 0.24, 1.05);
    belt(s);
    arms(s, painted, painted, 1.06);
    torque(s);
    head(s, 0x9c5426, true);
    lance(s);
    squareShield(s);
  },
});

/** Eóganán, the last great king of the Picts. */
const eoganan = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x5c4a3a, 0x3f2c1c);
    skirt(s, mail, 0.36, 1);
    trunk(s, team(), 1.12);
    skirt(s, team(0xdadada), 0.28, 1.1);
    belt(s);
    arms(s, team(0xdadada), painted, 1.12);
    s.tube([{ at: [0, 1.38, 0], r: [0.21, 0.14] }, { at: [0, 1.45, 0], r: [0.2, 0.135] }, { at: [0, 1.49, -0.01], r: [0.12, 0.1] }], { ...cloth(FUR), on: 'chest', sides: 12 });
    torque(s, GOLD);
    head(s, 0xa34f1e, true);
    greatBeard(s, 0xa34f1e);
    crown(s);
    cape(s);
    sword(s);
    squareShield(s);
  },
});

const SAFFRON = 0xc79a3c;
/** Quilted coat, sewn in upright rolls. */
const quilted: Skin = { fabric: 'cloth', sides: 16, colour: (a) => (Math.round((a * 16) / (2 * Math.PI)) % 2 ? 0xb9a67c : 0xa08d64) };

/** Two bands from corner to corner on the breast. */
function saltire(s: Sculptor, z = 0.155): void {
  for (const side of [-1, 1]) s.bar([side * 0.12, 1.4, z - 0.012], [side * -0.12, 1.12, z], 0.035, 0.01, { on: 'chest', fabric: 'cloth', colour: 0xf1eee4 });
}

/** Small round shield of wood and leather with a boss. */
function targe(s: Sculptor): void {
  const [x, y, z] = [0.2, 1.1, 0.3];
  const on = { on: 'chest', prop: true } as const;
  s.tube([{ at: [x, y, z], r: [0.2, 0.2] }, { at: [x, y, z + 0.022], r: [0.2, 0.2] }, { at: [x, y, z + 0.03], r: [0.17, 0.17] }], { ...on, sides: 16, fabric: 'plain', colour: 0x5a3a20 });
  s.tube([{ at: [x, y, z + 0.028], r: [0.15, 0.15] }, { at: [x, y, z + 0.036], r: [0.09, 0.09] }], { ...on, sides: 16, fabric: 'plain', colour: 0xffffff, team: true });
  s.tube([{ at: [x, y, z + 0.034], r: [0.05, 0.05] }, { at: [x, y, z + 0.07], r: [0.025, 0.025] }, { at: [x, y, z + 0.08], r: [0.002, 0.002] }], { ...on, sides: 10, fabric: 'steel', colour: GOLD });
}

/** The levy with its long spears, in the ranks of the schiltron. */
const scotsSpearman = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, 0x6d6250, 0x3f2c1c);
    trunk(s, quilted, 1.1);
    skirt(s, quilted, 0.34, 1.02);
    skirt(s, team(), 0.24, 1.1);
    s.bar([-0.12, 1.4, 0.135], [0.1, 1.12, 0.155], 0.07, 0.012, { on: 'chest', fabric: 'cloth', colour: 0xffffff, team: true });
    belt(s);
    arms(s, quilted, quilted, 1.12);
    head(s, 0x9c5426, true);
    kettleHat(s);
    pike(s);
  },
});

/** From the highlands and the isles: saffron shirt, mail above it, and a long axe. */
const highlander = (): FigureSpec => ({
  fighting: 'halberd',
  sculpt: (s) => {
    legs(s, 0xb98a68, 0x4a3220);
    trunk(s, mail, 1.1);
    skirt(s, cloth(SAFFRON), 0.4, 1.12);
    skirt(s, mail, 0.16, 1.1);
    // the mantle over the shoulder in the colour of the side
    s.tube([{ at: [0, 1.36, 0], r: [0.215, 0.145] }, { at: [0, 1.44, 0], r: [0.2, 0.135] }, { at: [0, 1.49, -0.01], r: [0.12, 0.1] }], { ...team(), on: 'chest', sides: 12 });
    s.bar([-0.1, 1.42, 0.13], [0.12, 1.06, 0.165], 0.1, 0.014, { on: 'chest', fabric: 'cloth', colour: 0xffffff, team: true });
    belt(s);
    arms(s, cloth(SAFFRON), { fabric: 'plain', colour: SKIN }, 1.18);
    head(s, 0x8a4a22, true);
    greatBeard(s, 0x8a4a22);
    noseHelmet(s);
    daneAxe(s);
  },
});

/** On a small horse, without the armour of a knight. */
const hobelar = (): FigureSpec => ({
  fighting: 'lance',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x7a6a58, 0x2e261e);
    tack(s);
    legs(s, 0x5f5344, 0x3f2c1c);
    trunk(s, team(), 1.08);
    skirt(s, quilted, 0.24, 1.08);
    saltire(s);
    belt(s);
    arms(s, quilted, { fabric: 'plain', colour: LEATHER }, 1.08);
    head(s, HAIR[1]!, true);
    kettleHat(s);
    lance(s);
    targe(s);
  },
});

/** With the great sword for both hands, plaid and bonnet. */
const claymore = (): FigureSpec => {
  const tartan: Skin = { fabric: 'cloth', sides: 16, colour: (a, k) => ((Math.round((a * 16) / (2 * Math.PI)) % 4 === 0) !== (k % 3 === 0) ? 0x9c9c9c : 0xffffff), team: true };
  return {
    fighting: 'greatsword',
    sculpt: (s) => {
      legs(s, SKIN, 0x4a3220);
      trunk(s, cloth(SAFFRON), 1.1);
      skirt(s, tartan, 0.36, 1.2);
      s.bar([0.13, 1.44, 0.12], [-0.1, 1.06, 0.16], 0.12, 0.016, { on: 'chest', fabric: 'cloth', colour: 0xffffff, team: true });
      belt(s);
      arms(s, cloth(SAFFRON), { fabric: 'plain', colour: SKIN }, 1.2);
      head(s, 0xa34f1e, true);
      greatBeard(s, 0xa34f1e);
      beret(s, team(0xd0d0d0));
      greatSword(s);
    },
  };
};

/** Robert the Bruce with crown over the helmet; with such an axe he struck down de Bohun before Bannockburn. */
const bruce = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x9aa1a9, 0x7c838b);
    skirt(s, mail, 0.4, 0.98);
    trunk(s, cloth(0xd9a932), 1.14);
    skirt(s, cloth(0xd9a932), 0.32, 1.1);
    // the red cross of Annandale on gold
    for (const side of [-1, 1]) s.bar([side * 0.12, 1.4, 0.15], [side * -0.12, 1.12, 0.162], 0.04, 0.012, { on: 'chest', fabric: 'cloth', colour: 0xa8251c });
    belt(s);
    arms(s, mail, mail, 1.14);
    pauldrons(s);
    head(s, 0x7a4a24, true);
    bascinet(s);
    crown(s);
    cape(s);
    axe(s);
    shield(s, false);
  },
});

/** William Wallace as in the film: long hair, half of the face blue, plaid over the leather, and the sword with both hands. */
const wallace = (): FigureSpec => {
  // the folds of the great plaid
  const tartan: Skin = { fabric: 'cloth', sides: 24, colour: (a) => (Math.round((a * 24) / (2 * Math.PI)) % 3 === 0 ? 0x2e2e2e : 0xf2f2f2), team: true };
  const hair = 0x5a3a20;
  return {
    fighting: 'greatsword',
    sculpt: (s) => {
      legs(s, SKIN, 0x4a3220);
      trunk(s, { fabric: 'plain', colour: 0x5b4128 }, 1.13);
      skirt(s, tartan, 0.38, 1.22);
      s.bar([0.13, 1.44, 0.125], [-0.11, 1.06, 0.165], 0.13, 0.018, { on: 'chest', fabric: 'cloth', colour: 0xe4e4e4, team: true });
      // the end of the plaid hangs from the shoulder
      s.tube([{ at: [0.13, 1.45, -0.06], r: [0.075, 0.05], on: 'chest' }, { at: [0.12, 1.2, -0.15], r: [0.1, 0.03], on: between('chest', 'hips') }, { at: [0.11, 0.86, -0.19], r: [0.11, 0.024], on: 'hips' }], { ...team(0xd8d8d8), sides: 8 });
      belt(s);
      arms(s, cloth(0xcbbd9a), { fabric: 'plain', colour: SKIN }, 1.18);
      head(s, hair, false, 0x2f62b4);
      // hair down to the shoulders, thin braids beside the face
      s.tube([{ at: [0, 1.782, -0.012], r: [0.01, 0.01], on: 'head' }, { at: [0, 1.745, -0.022], r: [0.072, 0.08], on: 'head' }, { at: [0, 1.64, -0.055], r: [0.1, 0.075], on: 'head' }, { at: [0, 1.53, -0.07], r: [0.115, 0.06], on: between('head', 'chest') }, { at: [0, 1.41, -0.1], r: [0.12, 0.042], on: 'chest' }, { at: [0, 1.35, -0.115], r: [0.07, 0.014], on: 'chest' }], { fabric: 'cloth', colour: hair, sides: 10 });
      mirrored((_, x) => s.tube([{ at: [x * 0.078, 1.69, 0.04], r: [0.014, 0.016], on: 'head' }, { at: [x * 0.088, 1.56, 0.055], r: [0.013, 0.013], on: 'head' }, { at: [x * 0.092, 1.44, 0.1], r: [0.005, 0.005], on: between('head', 'chest') }], { fabric: 'cloth', colour: hair, sides: 5 }));
      greatSword(s);
    },
  };
};

/** The kettle of Mère Royaume hangs from its handle in her right hand, full to the brim. */
function cauldron(s: Sculptor): void {
  const [x, y, z] = [-0.25, 0.835, 0.03];
  const iron = { on: 'handR', prop: true, fabric: 'steel', colour: 0x2f2e31, sides: 12 } as const;
  // her forearm is raised, so what shall hang down has to lean back here
  const lean = (55 * Math.PI) / 180;
  const at = (down: number, ahead = 0, side = 0): P3 => [x + side, y - down * Math.cos(lean) + ahead * Math.sin(lean), z - down * Math.sin(lean) - ahead * Math.cos(lean)];
  const ring = (down: number, r: number): Ring => ({ at: at(down), r: [r, r] });
  s.tube([ring(0.43, 0.02), ring(0.41, 0.09), ring(0.33, 0.135), ring(0.25, 0.13), ring(0.2, 0.115), ring(0.18, 0.135)], iron);
  s.tube([ring(0.178, 0.13), ring(0.175, 0.12), ring(0.18, 0.005)], { ...iron, fabric: 'plain', colour: 0xd9a13a });
  s.tube([0, 0.25, 0.5, 0.75, 1].map((k): Ring => ({ at: at(0.19 - 0.19 * Math.sin(Math.PI * k), -0.13 + 0.26 * k), r: [0.008, 0.008] })), { ...iron, sides: 5 });
  for (const [a, b] of [[0, 0.09], [0.08, -0.05], [-0.08, -0.05]] as const) s.bar(at(0.39, b, a), at(0.48, b * 1.1, a * 1.1), 0.012, 0.012, iron);
}

/** Wilhelm Tell as on the monument in Altdorf: herdsman's smock with a cowl, bare knees, a full beard, the crossbow. */
const tell = (): FigureSpec => ({
  fighting: 'crossbow',
  sculpt: (s) => {
    legs(s, SKIN, 0x4a3220);
    trunk(s, cloth(0xd8c9a2), 1.14);
    skirt(s, cloth(0xd8c9a2), 0.34, 1.12);
    belt(s);
    arms(s, cloth(0xd8c9a2), { fabric: 'plain', colour: SKIN }, 1.18);
    // the cowl lies on his shoulders
    s.tube([{ at: [0, 1.33, 0], r: [0.225, 0.15], on: 'chest' }, { at: [0, 1.42, 0], r: [0.2, 0.13], on: 'chest' }, { at: [0, 1.5, -0.01], r: [0.11, 0.1], on: 'chest' }, { at: [0, 1.53, -0.03], r: [0.09, 0.08], on: 'chest' }], { ...team(), sides: 12 });
    s.tube([{ at: [0, 1.5, -0.09], r: [0.08, 0.05], on: 'chest' }, { at: [0, 1.38, -0.16], r: [0.07, 0.04], on: 'chest' }, { at: [0, 1.27, -0.165], r: [0.01, 0.01], on: 'chest' }], { ...team(0xd8d8d8), sides: 8 });
    head(s, 0x4a2f1a, true);
    crossbow(s);
    quiver(s);
  },
});

/** Adrian von Bubenberg: a knight of the time of the Burgundian Wars, in full plate with a cloak. */
const bubenberg = (): FigureSpec => ({
  fighting: 'greatsword',
  sculpt: (s) => {
    legs(s, 0xaab2ba, 0x8d959e);
    trunk(s, team(), 1.12);
    skirt(s, team(), 0.24, 1.14);
    breastplate(s, 0xc9d0d7);
    cross(s, 0.178);
    belt(s);
    arms(s, PLATE, PLATE, 1.16);
    head(s, 0x8a8378, true);
    bascinet(s);
    cape(s);
    greatSword(s);
  },
});

const BRAT = 0x2f5a35;
/** The mantle of the Irish, thrown around both shoulders, with a ring brooch and a fringe. */
function brat(s: Sculptor, skin: Skin = cloth(BRAT)): void {
  s.tube([{ at: [0, 1.36, 0], r: [0.212, 0.142] }, { at: [0, 1.45, 0], r: [0.198, 0.134] }, { at: [0, 1.5, -0.01], r: [0.11, 0.095] }], { ...skin, on: 'chest', sides: 12 });
  s.tube([{ at: [0, 1.45, -0.06], r: [0.17, 0.06], on: 'chest' }, { at: [0, 1.2, -0.145], r: [0.2, 0.036], on: between('chest', 'hips') }, { at: [0, 0.8, -0.2], r: [0.2, 0.03], on: 'hips' }], { ...skin, sides: 10 });
  s.tube([{ at: [0, 0.82, -0.2], r: [0.203, 0.034] }, { at: [0, 0.78, -0.203], r: [0.206, 0.034] }], { colour: 0xe9dfc4, on: 'hips', sides: 10 });
  s.tube([{ at: [-0.08, 1.43, 0.135], r: [0.026, 0.026] }, { at: [-0.08, 1.43, 0.148], r: [0.02, 0.02] }], { fabric: 'steel', colour: GOLD, on: 'chest', sides: 8 });
}

/** Ready to be thrown; two more in the left hand. */
function javelins(s: Sculptor): void {
  const one = (x: number, y: number, on: string, back: number, front: number) => {
    const prop = { on, prop: true } as const;
    s.tube([{ at: [x, y, back], r: [0.012, 0.012] }, { at: [x, y, front], r: [0.011, 0.011] }], { ...prop, fabric: 'plain', colour: 0x9a6f42, sides: 5 });
    s.tube([{ at: [x, y, front - 0.02], r: [0.014, 0.014] }, { at: [x, y, front + 0.04], r: [0.03, 0.008] }, { at: [x, y, front + 0.2], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: 0xd6dbe2, sides: 4 });
  };
  one(-0.23, 0.835, 'handR', -0.55, 0.42);
  one(0.225, 0.84, 'handL', -0.5, 0.44);
  one(0.25, 0.825, 'handL', -0.54, 0.38);
}

/** The long shirt of linen was all they wore below the mantle. */
const irishSpearman = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, SKIN, 0x5a3d28);
    trunk(s, team(), 1.05);
    skirt(s, team(0xe8e8e8), 0.42, 1.1);
    belt(s);
    arms(s, team(), { fabric: 'plain', colour: SKIN }, 1.12);
    brat(s, cloth(0x6b5a3c));
    head(s, 0x9c5426, true);
    spear(s);
    targe(s);
  },
});

/** The axe came with the vikings; from then on they carried it like a walking stick. */
const irishAxeman = (): FigureSpec => ({
  fighting: 'halberd',
  sculpt: (s) => {
    legs(s, SKIN, 0x5a3d28);
    trunk(s, cloth(LINEN), 1.1);
    skirt(s, cloth(LINEN), 0.4, 1.12);
    skirt(s, team(), 0.22, 1.16);
    s.bar([-0.12, 1.42, 0.13], [0.12, 1.08, 0.16], 0.1, 0.014, { on: 'chest', fabric: 'cloth', colour: 0xffffff, team: true });
    belt(s);
    arms(s, cloth(LINEN), { fabric: 'plain', colour: SKIN }, 1.18);
    brat(s);
    torque(s);
    head(s, 0xa34f1e, true);
    greatBeard(s, 0xa34f1e);
    daneAxe(s);
  },
});

/** Light and barefoot, with a handful of javelins. */
const kern = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, SKIN, SKIN);
    trunk(s, cloth(0x8a7a52), 1.04);
    skirt(s, team(), 0.34, 1.12);
    belt(s);
    arms(s, team(), { fabric: 'plain', colour: SKIN }, 1.08);
    head(s, 0x8a4a22, true);
    hood(s, team(0xdadada));
    javelins(s);
  },
});

/** From the household of the king of the Dal gCais. */
const irishGuard = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x5c4a3a, 0x3f2c1c);
    skirt(s, mail, 0.36, 1);
    trunk(s, mail, 1.12);
    skirt(s, team(), 0.24, 1.14);
    belt(s);
    arms(s, mail, { fabric: 'plain', colour: LEATHER }, 1.14);
    brat(s);
    head(s, HAIR[1]!, true);
    greatBeard(s, 0x6b4526);
    noseHelmet(s, true);
    sword(s);
    roundShield(s);
  },
});

/** Brian Boru, high king of Ireland; he was over seventy at Clontarf. */
const brian = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x5c4a3a, 0x3f2c1c);
    skirt(s, cloth(0xe9dfc8), 0.46, 1.02);
    trunk(s, team(), 1.12);
    skirt(s, team(), 0.34, 1.12);
    s.tube([{ at: [0, 0.65, 0], r: [0.226, 0.186] }, { at: [0, 0.61, 0], r: [0.232, 0.192] }], { colour: GOLD, on: 'hips', sides: 12 });
    belt(s);
    arms(s, team(), cloth(0xe9dfc8), 1.12);
    cape(s);
    s.tube([{ at: [0, 1.36, 0], r: [0.216, 0.145] }, { at: [0, 1.45, 0], r: [0.2, 0.135] }, { at: [0, 1.5, -0.01], r: [0.11, 0.095] }], { ...cloth(BRAT), on: 'chest', sides: 12 });
    torque(s, GOLD);
    head(s, 0xe4e0d6, true);
    greatBeard(s, 0xe4e0d6);
    crown(s);
    sword(s);
    targe(s);
  },
});

/** Cloth wound around a cap; `high`: the great one of a sultan. */
function turban(s: Sculptor, cap: Skin, high = false): void {
  const k = high ? 1.32 : 1;
  const wound: Skin = { fabric: 'cloth', on: 'head', sides: 14, colour: (a, i) => ((Math.round((a * 14) / (2 * Math.PI)) + i) % 3 === 0 ? 0xd9d2bd : 0xf4efe0) };
  s.tube([{ at: [0, 1.685, 0], r: [0.092, 0.108] }, { at: [0, 1.705, 0], r: [0.12 * k, 0.136 * k] }, { at: [0, 1.745, -0.004], r: [0.132 * k, 0.15 * k] }, { at: [0, 1.785 + (high ? 0.03 : 0), -0.008], r: [0.118 * k, 0.134 * k] }, { at: [0, 1.81 + (high ? 0.06 : 0), -0.01], r: [0.07 * k, 0.08 * k] }], wound);
  const top = high ? 1.86 : 1.8;
  s.tube([{ at: [0, top, -0.01], r: [0.07 * k, 0.078 * k] }, { at: [0, top + 0.06, -0.014], r: [0.05 * k, 0.056 * k] }, { at: [0, top + 0.075, -0.016], r: [0.004, 0.004] }], { ...cap, on: 'head', sides: 10 });
}

/** Tall cap of white felt whose end falls down behind, with a golden band. */
function janissaryCap(s: Sculptor): void {
  s.tube([{ at: [0, 1.7, 0], r: [0.092, 0.106] }, { at: [0, 1.78, 0], r: [0.092, 0.1] }, { at: [0, 1.95, -0.01], r: [0.09, 0.07] }, { at: [0, 2.02, -0.05], r: [0.088, 0.05] }, { at: [0, 1.99, -0.11], r: [0.09, 0.03] }, { at: [0, 1.75, -0.165], r: [0.098, 0.022] }, { at: [0, 1.5, -0.185], r: [0.09, 0.016] }, { at: [0, 1.49, -0.185], r: [0.01, 0.004] }], { colour: 0xf3eee0, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.685, 0], r: [0.098, 0.112] }, { at: [0, 1.745, 0], r: [0.098, 0.11] }], { fabric: 'steel', colour: GOLD, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.74, 0.11], r: [0.012, 0.008] }, { at: [0, 1.87, 0.105], r: [0.022, 0.007] }, { at: [0, 1.94, 0.1], r: [0.003, 0.003] }], { colour: 0xffffff, team: true, on: 'head', sides: 6 });
}

/** Pointed helmet with a nose guard and mail down to the shoulders. */
function spikedHelmet(s: Sculptor): void {
  const steel = { fabric: 'steel', on: 'head', sides: 12 } as const;
  s.tube([{ at: [0, 1.69, 0], r: [0.098, 0.112] }, { at: [0, 1.75, 0], r: [0.094, 0.106] }, { at: [0, 1.83, -0.004], r: [0.062, 0.07] }, { at: [0, 1.9, -0.006], r: [0.02, 0.022] }, { at: [0, 2.0, -0.008], r: [0.002, 0.002] }], { ...steel, colour: STEEL });
  s.tube([{ at: [0, 1.685, 0], r: [0.102, 0.117] }, { at: [0, 1.715, 0], r: [0.101, 0.115] }], { ...steel, colour: GOLD });
  s.bar([0, 1.74, 0.113], [0, 1.62, 0.13], 0.014, 0.008, { fabric: 'steel', colour: GOLD, on: 'head' });
  s.tube([{ at: [0, 1.4, 0], r: [0.17, 0.12], on: 'chest' }, { at: [0, 1.5, -0.008], r: [0.1, 0.092], on: between('chest', 'head') }, { at: [0, 1.6, -0.02], r: [0.092, 0.088], on: 'head' }, { at: [0, 1.7, -0.014], r: [0.092, 0.1], on: 'head' }], { ...mail, sides: 10 });
}

/** Long coat, open in front, held by a sash. */
function kaftan(s: Sculptor, skin: Skin, length: number, lining = 0xe9dfc4): void {
  trunk(s, skin, 1.1);
  skirt(s, skin, length, 1.12);
  s.bar([0, 1.42, 0.12], [0, 1.08, 0.142], 0.05, 0.012, { on: 'chest', fabric: 'cloth', colour: lining });
  for (const y of [1.36, 1.28, 1.2, 1.12]) s.bar([-0.05, y, 0.146], [0.05, y, 0.146], 0.012, 0.006, { on: 'chest', fabric: 'steel', colour: GOLD });
  s.tube([{ at: [0, 1.075, 0], r: [0.182, 0.136] }, { at: [0, 1.0, 0], r: [0.186, 0.14] }], { ...cloth(0xb8862c), on: 'hips', sides: 12 });
}

/** Round shield of wound cane with a boss of steel. */
function kalkan(s: Sculptor): void {
  const [x, y, z] = [0.2, 1.12, 0.3];
  const on = { on: 'chest', prop: true, sides: 18 } as const;
  s.tube([{ at: [x, y, z], r: [0.24, 0.24] }, { at: [x, y, z + 0.02], r: [0.24, 0.24] }, { at: [x, y, z + 0.05], r: [0.17, 0.17] }, { at: [x, y, z + 0.066], r: [0.09, 0.09] }], { ...on, fabric: 'plain', colour: (_, k) => (k === 1 ? 0xe9dfc4 : 0xffffff), team: true });
  s.tube([{ at: [x, y, z + 0.06], r: [0.085, 0.085] }, { at: [x, y, z + 0.1], r: [0.045, 0.045] }, { at: [x, y, z + 0.115], r: [0.003, 0.003] }], { ...on, sides: 10, fabric: 'steel', colour: GOLD });
}

/** Short and bent back at the ends; glued from horn, wood and sinew. */
function hornBow(s: Sculptor): void {
  const prop = { on: 'handL', prop: true } as const;
  const [x, y, z] = [0.23, 0.825, 0.02];
  s.tube([[-0.56, 0.1], [-0.5, 0.17], [-0.36, 0.13], [-0.18, 0.02], [0, 0.035], [0.18, 0.02], [0.36, 0.13], [0.5, 0.17], [0.56, 0.1]].map(([a, up]): Ring => ({ at: [x + a!, y + up!, z], r: [0.017 - Math.abs(a!) * 0.012, 0.02 - Math.abs(a!) * 0.014] })), { ...prop, fabric: 'plain', colour: 0x8a2f22, sides: 5 });
  s.bar([x - 0.5, y + 0.17, z], [x + 0.5, y + 0.17, z], 0.004, 0.004, { ...prop, fabric: 'plain', colour: LINEN });
}

/** Unmarried young men from the villages, called up for one campaign. */
const azab = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x8a7a5c, 0x7a3b22);
    breeches(s, cloth(0xcbbf9f));
    kaftan(s, team(), 0.26);
    arms(s, team(), cloth(LINEN), 1.1);
    head(s, HAIR[2]!, true);
    turban(s, cloth(0xa8372a));
    sabre(s);
    kalkan(s);
  },
});

const ottomanArcher = (): FigureSpec => ({
  fighting: 'bow',
  sculpt: (s) => {
    legs(s, 0x8a7a5c, 0x7a3b22);
    breeches(s, cloth(0x8f3a2c));
    kaftan(s, cloth(0xc9a45c), 0.3);
    s.tube([{ at: [0, 1.08, 0], r: [0.186, 0.14] }, { at: [0, 0.99, 0], r: [0.19, 0.145] }], { ...team(), on: 'hips', sides: 12 });
    arms(s, team(), cloth(LINEN), 1.1);
    head(s, HAIR[2]!, true);
    turban(s, team());
    hornBow(s);
    quiver(s);
  },
});

/** Holds land from the sultan and comes with horse and armour. */
const sipahi = (): FigureSpec => ({
  fighting: 'lance',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0xb7a48c, 0x4a3c30);
    tack(s);
    legs(s, 0x8f3a2c, 0x7a3b22);
    skirt(s, mail, 0.3, 1.04);
    trunk(s, mail, 1.12);
    breastplate(s, 0xb9b2a0);
    s.tube([{ at: [0, 1.2, 0.166], r: [0.075, 0.075] }, { at: [0, 1.2, 0.182], r: [0.05, 0.05] }], { fabric: 'steel', colour: GOLD, on: 'chest', sides: 12 });
    skirt(s, team(), 0.2, 1.12);
    belt(s);
    arms(s, mail, { fabric: 'steel', colour: 0xb9b2a0 }, 1.1);
    head(s, HAIR[2]!, true);
    spikedHelmet(s);
    lance(s);
    kalkan(s);
  },
});

/** Raiders of the border, ahead of the army. */
const akinci = (): FigureSpec => ({
  fighting: 'bow',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x7a4526, 0x24150d);
    tack(s);
    legs(s, 0x8a7a5c, 0x7a3b22);
    breeches(s, cloth(0xcbbf9f));
    trunk(s, team(), 1.08);
    skirt(s, team(0xe4e4e4), 0.24, 1.08);
    belt(s);
    arms(s, cloth(0xc9a45c), cloth(LINEN), 1.08);
    // skin of a leopard around the shoulders
    s.tube([{ at: [0, 1.36, 0], r: [0.212, 0.142] }, { at: [0, 1.45, 0], r: [0.198, 0.134] }, { at: [0, 1.5, -0.01], r: [0.11, 0.095] }], { fabric: 'cloth', colour: (a, k) => ((k * 3 + Math.round((a * 12) / (2 * Math.PI))) % 4 === 0 ? 0x4a3016 : 0xd39a48), on: 'chest', sides: 12 });
    head(s, HAIR[2]!, true);
    s.tube([{ at: [0, 1.68, 0], r: [0.112, 0.126] }, { at: [0, 1.73, 0], r: [0.112, 0.126] }], { colour: FUR, on: 'head', sides: 12 });
    s.tube([{ at: [0, 1.72, 0], r: [0.092, 0.106] }, { at: [0, 1.82, -0.01], r: [0.06, 0.066] }, { at: [0, 1.88, -0.03], r: [0.004, 0.004] }], { ...cloth(0xa8372a), on: 'head', sides: 12 });
    hornBow(s);
    quiver(s);
  },
});

const janissary = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    legs(s, 0x2f4a78, 0xa8372a);
    breeches(s, cloth(0x2f4a78));
    kaftan(s, team(), 0.42);
    arms(s, team(), cloth(0xb8862c), 1.12);
    head(s, HAIR[0]!, false);
    // only the moustache, beards were for others
    s.bar([-0.045, 1.6, 0.108], [0.045, 1.6, 0.108], 0.016, 0.014, { fabric: 'plain', colour: HAIR[0]!, on: 'head' });
    janissaryCap(s);
    bandolier(s);
    arquebus(s);
  },
});

/** Süleyman; in Europe they called him the Magnificent. */
const suleyman = (): FigureSpec => ({
  fighting: 'sabre',
  sculpt: (s) => {
    legs(s, 0x8f3a2c, 0xc9a54e);
    kaftan(s, cloth(0xb8923c), 0.5, 0xa8372a);
    // the coat above it, lined with fur
    skirt(s, team(), 0.56, 1.24);
    s.tube([{ at: [0, 1.34, 0], r: [0.216, 0.146] }, { at: [0, 1.44, 0], r: [0.202, 0.137] }, { at: [0, 1.5, -0.01], r: [0.12, 0.1] }], { ...cloth(0x2f2116), on: 'chest', sides: 12 });
    arms(s, team(), cloth(0xb8923c), 1.2);
    cape(s);
    head(s, 0x3a2418, true);
    turban(s, cloth(0xa8372a), true);
    s.tube([{ at: [0, 1.76, 0.19], r: [0.02, 0.012] }, { at: [0, 1.9, 0.19], r: [0.03, 0.01] }, { at: [0, 2.02, 0.17], r: [0.036, 0.008] }, { at: [0, 2.08, 0.14], r: [0.004, 0.003] }], { colour: 0x20262e, on: 'head', sides: 6 });
    s.tube([{ at: [0, 1.765, 0.196], r: [0.028, 0.028] }, { at: [0, 1.765, 0.212], r: [0.012, 0.012] }], { fabric: 'steel', colour: 0xc02a34, on: 'head', sides: 8 });
    sabre(s);
  },
});

const ottomanPeasant = (): FigureSpec => ({
  fighting: 'tool',
  sculpt: (s) => {
    legs(s, 0x6d6250, LEATHER);
    breeches(s, cloth(0x8f8266));
    trunk(s, cloth(LINEN), 1.04);
    skirt(s, cloth(LINEN), 0.2, 1.04);
    s.tube([{ at: [0, 1.08, 0], r: [0.176, 0.13] }, { at: [0, 0.99, 0], r: [0.18, 0.134] }], { ...team(), on: 'hips', sides: 12 });
    arms(s, team(), cloth(LINEN), 1.04);
    grownHead(s, HAIR[2]!, true);
    turban(s, team());
    tools(s);
  },
});

/** The chalice on breast and back. */
function chaliceBadge(s: Sculptor, z = 0.142): void {
  const gold = { on: 'chest', fabric: 'cloth', colour: 0xe6b93c } as const;
  for (const side of [1, -1]) {
    const at = side * z;
    s.bar([0, 1.4, at], [0, 1.31, at], 0.085, 0.012, gold);
    s.bar([0, 1.31, at], [0, 1.2, at], 0.022, 0.012, gold);
    s.bar([0, 1.2, at], [0, 1.18, at], 0.08, 0.012, gold);
  }
}

/** The tool of the threshers, with iron bands and nails; swung with both hands. */
function flail(s: Sculptor): void {
  const { x, y } = SHAFT;
  const prop = { on: 'gear', prop: true } as const;
  s.tube([{ at: [x, y, -0.9], r: [0.02, 0.02] }, { at: [x, y, 0.8], r: [0.018, 0.018] }], { ...prop, fabric: 'plain', colour: 0x9a6f42, sides: 6 });
  s.tube([{ at: [x, y, 0.74], r: [0.026, 0.026] }, { at: [x, y, 0.82], r: [0.026, 0.026] }], { ...prop, fabric: 'steel', colour: 0x6d727a, sides: 6 });
  for (let i = 0; i < 3; i++) s.bar([x, y - i * 0.035, 0.83 + i * 0.012], [x, y - 0.03 - i * 0.035, 0.845 + i * 0.012], 0.012, 0.012, { ...prop, fabric: 'steel', colour: 0x8c9199 });
  // the beater droops at an angle
  const along = (k: number): P3 => [x, y - 0.1 - k * 0.42, 0.86 - k * 0.76];
  s.tube([{ at: along(0), r: [0.03, 0.03] }, { at: along(0.5), r: [0.036, 0.036] }, { at: along(0.51), r: [0.004, 0.004] }], { ...prop, fabric: 'plain', colour: 0x7a5230, sides: 6 });
  for (const k of [0.06, 0.24, 0.42]) {
    s.tube([{ at: along(k), r: [0.042, 0.042] }, { at: along(k + 0.05), r: [0.042, 0.042] }], { ...prop, fabric: 'steel', colour: 0x5c6169, sides: 6 });
    const [, cy, cz] = along(k + 0.025);
    for (const [dx, dy, dz] of [[0.07, 0, 0], [-0.07, 0, 0], [0, 0.045, -0.055], [0, -0.045, 0.055]] as const) s.bar([x, cy, cz], [x + dx, cy + dy, cz + dz], 0.014, 0.014, { ...prop, fabric: 'steel', colour: 0xc9ced6 });
  }
}

/** A short iron barrel on a pole, held under the arm. */
function handGun(s: Sculptor): void {
  const prop = { on: 'gear', prop: true } as const;
  const [x, y] = [-0.06, 1.24];
  s.tube([{ at: [x, y - 0.03, -0.42], r: [0.02, 0.02] }, { at: [x, y, 0.42], r: [0.022, 0.022] }], { ...prop, fabric: 'plain', colour: WOOD, sides: 6 });
  s.tube([{ at: [x, y, 0.36], r: [0.036, 0.036] }, { at: [x, y, 0.42], r: [0.042, 0.042] }, { at: [x, y, 0.5], r: [0.03, 0.03] }, { at: [x, y, 0.78], r: [0.03, 0.03] }, { at: [x, y, 0.82], r: [0.038, 0.038] }, { at: [x, y, 0.822], r: [0.016, 0.016] }], { ...prop, fabric: 'steel', colour: 0x5c6169, sides: 8 });
  s.bar([x, y - 0.02, 0.6], [x, y - 0.1, 0.6], 0.016, 0.02, { ...prop, fabric: 'steel', colour: 0x5c6169 });
}

/** Tall shield with a ridge down the middle, painted with the chalice. */
function pavise(s: Sculptor): void {
  const on = { on: 'chest', prop: true } as const;
  s.plate([0.2, 1.02, 0.3], [{ y: 0.36, half: 0.17 }, { y: 0.12, half: 0.2 }, { y: -0.14, half: 0.2 }, { y: -0.42, half: 0.17 }], 0.06, 0.016, () => ({ fabric: 'plain', colour: 0xffffff, team: true, ...on }));
  s.tube([{ at: [0.2, 1.38, 0.335], r: [0.034, 0.012] }, { at: [0.2, 1.02, 0.375], r: [0.04, 0.012] }, { at: [0.2, 0.62, 0.335], r: [0.034, 0.012] }], { ...on, fabric: 'plain', colour: 0xe9dfc4, sides: 4 });
  for (const [y, w, h] of [[1.2, 0.13, 0.08], [1.08, 0.03, 0.14], [0.98, 0.11, 0.03]] as const) s.bar([0.2, y + h / 2, 0.386], [0.2, y - h / 2, 0.386], w, 0.012, { ...on, fabric: 'plain', colour: 0xe6b93c });
}

const hussiteSpearman = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, 0x6d6250, LEATHER);
    trunk(s, cloth(0xb9a077), 1.08);
    skirt(s, cloth(0xb9a077), 0.3, 1.06);
    s.tube([{ at: [0, 1.08, 0], r: [0.184, 0.134] }, { at: [0, 1.3, 0.008], r: [0.206, 0.146] }, { at: [0, 1.43, 0], r: [0.19, 0.12] }, { at: [0, 1.48, 0], r: [0.11, 0.084] }], { ...team(), on: 'chest', sides: 10 });
    belt(s);
    arms(s, cloth(0xb9a077), cloth(LINEN), 1.08);
    head(s, HAIR[1]!, true);
    kettleHat(s);
    spear(s);
    pavise(s);
  },
});

const flailman = (): FigureSpec => ({
  fighting: 'halberd',
  sculpt: (s) => {
    legs(s, 0x5f5344, LEATHER);
    trunk(s, team(), 1.1);
    skirt(s, team(0xe4e4e4), 0.32, 1.08);
    chaliceBadge(s);
    belt(s);
    arms(s, team(), cloth(LINEN), 1.14);
    head(s, HAIR[0]!, true);
    hood(s, cloth(0x6b5a3c));
    flail(s);
  },
});

const hussiteCrossbowman = (): FigureSpec => ({
  fighting: 'crossbow',
  sculpt: (s) => {
    legs(s, 0x4f4a40, 0x3f2c1c);
    trunk(s, cloth(0x8a7a5c), 1.08);
    skirt(s, cloth(0x8a7a5c), 0.3, 1.06);
    s.bar([-0.12, 1.42, 0.13], [0.12, 1.1, 0.155], 0.07, 0.012, { on: 'chest', fabric: 'cloth', colour: 0xffffff, team: true });
    belt(s);
    arms(s, team(), cloth(LINEN), 1.06);
    head(s, HAIR[2]!, true);
    kettleHat(s);
    crossbow(s);
    quiver(s);
  },
});

const handGunner = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    legs(s, 0x5c5348, 0x3a281a);
    trunk(s, quilted, 1.1);
    skirt(s, quilted, 0.3, 1.06);
    skirt(s, team(), 0.16, 1.12);
    belt(s);
    arms(s, team(), { fabric: 'plain', colour: LEATHER }, 1.1);
    head(s, HAIR[1]!, true);
    hood(s, team(0xdadada));
    handGun(s);
  },
});

/** Jan Žižka: one eye lost early, the other one at a siege, and with the mace of a captain. */
const zizka = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x9aa1a9, 0x7c838b);
    skirt(s, mail, 0.38, 0.98);
    trunk(s, team(), 1.16);
    skirt(s, team(), 0.3, 1.12);
    chaliceBadge(s, 0.152);
    belt(s);
    arms(s, mail, PLATE, 1.16);
    pauldrons(s);
    head(s, 0x6e6458, false);
    // moustache, the patch and its strap
    s.bar([-0.06, 1.602, 0.108], [0.06, 1.602, 0.108], 0.026, 0.02, { fabric: 'plain', colour: 0x6e6458, on: 'head' });
    s.bar([0.012, 1.672, 0.1], [0.062, 1.672, 0.09], 0.038, 0.012, { fabric: 'plain', colour: 0x14100c, on: 'head' });
    s.tube([{ at: [0, 1.7, 0.002], r: [0.083, 0.1] }, { at: [0, 1.712, 0.002], r: [0.083, 0.1] }], { fabric: 'plain', colour: 0x14100c, on: 'head', sides: 12 });
    // hat with a brim of fur
    s.tube([{ at: [0, 1.715, 0], r: [0.112, 0.128] }, { at: [0, 1.775, 0], r: [0.116, 0.132] }], { colour: FUR, on: 'head', sides: 12 });
    s.tube([{ at: [0, 1.77, 0], r: [0.1, 0.114] }, { at: [0, 1.86, -0.01], r: [0.085, 0.096] }, { at: [0, 1.88, -0.01], r: [0.004, 0.004] }], { ...cloth(0x8f2b22), on: 'head', sides: 12 });
    cape(s);
    const [x, y] = [-0.23, 0.835];
    const prop = { on: 'handR', prop: true } as const;
    s.bar([x, y, -0.14], [x, y, 0.46], 0.014, 0.014, { ...prop, fabric: 'plain', colour: WOOD });
    s.tube([{ at: [x, y, 0.42], r: [0.02, 0.02] }, { at: [x, y, 0.48], r: [0.07, 0.07] }, { at: [x, y, 0.56], r: [0.07, 0.07] }, { at: [x, y, 0.62], r: [0.01, 0.01] }], { ...prop, fabric: 'steel', colour: GOLD, sides: 8 });
    shield(s, false);
  },
});

/** High boards with loopholes, a plank hung below them, and one horse in front. */
function battleWagon(s: Sculptor): void {
  const w = 0.62;
  for (const [on, z] of [['front', 0.8], ['back', -0.8]] as const) {
    // wheels turn around their axles, so they keep the places all engines have them at
    const r = 0.38;
    beam(s, [-w - 0.1, 0.4, z], [w + 0.1, 0.4, z], 0.045, 0.045, WOOD, on);
    for (const x of [-w, w]) {
      const out = Math.sign(x) * 0.05;
      s.tube([{ at: [x - out, 0.4, z], r: [0.01, 0.01] }, { at: [x - out, 0.4, z], r: [r, r] }, { at: [x + out, 0.4, z], r: [r, r] }, { at: [x + out, 0.4, z], r: [0.01, 0.01] }], { ...plain(on, 0x6a4526), sides: 12 });
      for (let i = 0; i < 3; i++) {
        const [u, v] = [Math.sin((i * Math.PI) / 3) * r * 0.88, Math.cos((i * Math.PI) / 3) * r * 0.88];
        beam(s, [x + out * 1.2, 0.4 - u, z - v], [x + out * 1.2, 0.4 + u, z + v], 0.012, 0.05, 0xa9824f, on);
      }
    }
  }
  const [front, back] = [1.25, -1.25];
  for (let i = 0; i < 6; i++) beam(s, [-0.46 + i * 0.184, 0.62, back], [-0.46 + i * 0.184, 0.62, front], 0.09, 0.03, i % 2 ? TIMBER : 0x7d5732);
  const board = (x: number, low: number, high: number, z0: number, z1: number, colour: number, painted = false) => {
    const skin = { ...plain('gun', colour), team: painted };
    s.bar([x, low, (z0 + z1) / 2], [x, high, (z0 + z1) / 2], 0.025, (z1 - z0) / 2, skin);
  };
  for (const side of [-1, 1]) {
    const x = side * (w - 0.04);
    for (const [i, [low, high]] of ([[0.62, 0.84], [0.85, 1.07], [1.08, 1.3]] as const).entries()) board(x, low, high, back, front, [0x9a7043, TIMBER, 0x7d5732][i]!);
    // the row with the loopholes
    for (const [z0, z1] of [[-1.25, -0.84], [-0.66, -0.1], [0.1, 0.66], [0.84, 1.25]] as const) board(x, 1.31, 1.56, z0, z1, 0x9a7043);
    board(x, 1.56, 1.72, back, front, TIMBER);
    board(x + side * 0.03, 1.1, 1.24, back + 0.05, front - 0.05, 0xffffff, true);
    for (const z of [back + 0.05, 0, front - 0.05]) beam(s, [x + side * 0.03, 0.55, z], [x + side * 0.03, 1.78, z], 0.035, 0.05, 0x5c3f24);
    // this board keeps everybody from crawling below
    board(x, 0.16, 0.42, -0.36, 0.36, TIMBER);
  }
  for (const z of [front, back]) for (const [i, y] of [0.64, 0.86, 1.08].entries()) beam(s, [-w + 0.06, y + 0.1, z], [w - 0.06, y + 0.1, z], 0.022, 0.1, i % 2 ? TIMBER : 0x9a7043);
  // banner at the back
  beam(s, [0.42, 0.6, back + 0.1], [0.42, 2.95, back + 0.1], 0.02, 0.02, WOOD);
  s.ensign([0.42, 2.92, back + 0.1], 0.84, 0.56);
  // the shafts
  for (const x of [-0.36, 0.36]) beam(s, [x, 0.6, front], [x, 1.05, front + 1.5], 0.03, 0.04, WOOD);
}

const warWagon = (): FigureSpec => ({
  fighting: 'cannon',
  machine: 'wagon',
  sculpt: (s) => {
    legs(s, 0x5c5348, 0x3a281a);
    trunk(s, quilted, 1.1);
    skirt(s, quilted, 0.3, 1.06);
    belt(s);
    arms(s, team(), { fabric: 'plain', colour: LEATHER }, 1.1);
    head(s, HAIR[1]!, true);
    kettleHat(s);
    handGun(s);
    const second = new Sculptor();
    legs(second, 0x5c5348, 0x3a281a);
    trunk(second, team(), 1.08);
    skirt(second, team(), 0.3, 1.06);
    belt(second);
    arms(second, team(), cloth(LINEN), 1.08);
    head(second, HAIR[0]!, true);
    hood(second, cloth(0x6b5a3c));
    axe(second);
    s.add(second, '2');
    horse(s, 0x6a3f22, 0x2b1a10);
    // collar in the colour of the side
    s.tube([{ at: [0, 1.4, 0.5], r: [0.2, 0.28] }, { at: [0, 1.38, 0.6], r: [0.18, 0.27] }], { team: true, colour: 0xffffff, on: 'horse', sides: 12 });
    battleWagon(s);
  },
});

/** A field ambulance of about 1900: a light wagon under white canvas, driver in front, orderly at the open back. The cross is green, because the red one belongs to the real helpers. */
const ambulance = (civ: string): FigureSpec => ({
  fighting: 'cannon',
  machine: 'wagon',
  sculpt: (s) => {
    const orderly = (to: Sculptor, second: boolean) => {
      INFANTRY[civ]!(to, second);
      // white band around the arm
      to.tube([{ at: [0.27, 1.3, 0], r: [0.062, 0.062] }, { at: [0.28, 1.2, 0], r: [0.062, 0.062] }], { fabric: 'plain', colour: 0xf2efe6, on: 'armL', sides: 9 });
    };
    orderly(s, false);
    const second = new Sculptor();
    orderly(second, true);
    s.add(second, '2');
    horse(s, 0x7a5230, 0x2b1a10);
    s.tube([{ at: [0, 1.4, 0.5], r: [0.2, 0.28] }, { at: [0, 1.38, 0.6], r: [0.18, 0.27] }], { team: true, colour: 0xffffff, on: 'horse', sides: 12 });
    const [w, front, back, CANVAS, GREEN, PAINT] = [0.62, 1.05, -2.15, 0xf0ead9, 0x2f7d46, 0x5f6b4c];
    for (const [on, z] of [['front', 0.8], ['back', -0.8]] as const) {
      const r = 0.38;
      beam(s, [-w - 0.08, 0.4, z], [w + 0.08, 0.4, z], 0.04, 0.04, WOOD, on);
      for (const x of [-w, w]) {
        for (let i = 0; i < 12; i++) {
          const [a, b] = [(i * Math.PI) / 6, ((i + 1) * Math.PI) / 6];
          beam(s, [x, 0.4 + Math.sin(a) * r, z + Math.cos(a) * r], [x, 0.4 + Math.sin(b) * r, z + Math.cos(b) * r], 0.035, 0.03, i % 2 ? 0x6a4526 : 0x73502f, on);
          if (i % 2) beam(s, [x, 0.4, z], [x, 0.4 + Math.sin(a) * r, z + Math.cos(a) * r], 0.018, 0.018, 0x8a6238, on);
        }
      }
    }
    // the box, painted, with a stripe in the colour of the side
    block(s, [-0.5, 0.58, back], [0.5, 0.65, front], plain('gun', TIMBER));
    for (const side of [-1, 1]) {
      const [a, b] = [side * 0.5, side * 0.54];
      block(s, [Math.min(a, b), 0.62, back], [Math.max(a, b), 1.12, 0.1], plain('gun', PAINT));
      block(s, [Math.min(a, b * 1.02), 0.98, back + 0.02], [Math.max(a, b * 1.02), 1.08, 0.08], { ...plain('gun', 0xffffff), team: true });
      beam(s, [side * 0.52, 0.66, front], [side * 0.52, 0.95, front], 0.03, 0.03, WOOD);
      beam(s, [side * 0.52, 1.0, 0.1], [side * 0.52, 0.95, front], 0.025, 0.03, WOOD);
    }
    block(s, [-0.5, 0.62, front - 0.04], [0.5, 0.98, front], plain('gun', PAINT));
    // canvas over hoops, open in front and at the back
    const arch = (k: number, out = 0): P3 => {
      const a = (k / 10) * Math.PI;
      return [Math.cos(a) * (0.56 + out), 1.1 + Math.min(1, Math.sin(a) * 1.25) ** 0.8 * (1.42 + out), 0];
    };
    const at = ([x, y]: P3, z: number): P3 => [x, y, z];
    const lengths = [back, back + 0.44, back + 0.88, -0.83];
    for (let j = 0; j < 3; j++) for (let k = 0; k < 10; k++) {
      const [p, q, z0, z1] = [arch(k), arch(k + 1), lengths[j]!, lengths[j + 1]!];
      const cloth_ = plain('gun', (j + k) % 2 ? CANVAS : 0xe8e1cd);
      s.face([at(p, z0), at(q, z0), at(q, z1), at(p, z1)], cloth_);
      s.face([at(p, z1), at(q, z1), at(q, z0), at(p, z0)], plain('gun', 0xbdb59f));
    }
    for (const z of lengths) for (let k = 0; k < 10; k++) beam(s, at(arch(k, 0.012), z), at(arch(k + 1, 0.012), z), 0.02, 0.02, 0xd9d0b8);
    // crosses on both sides
    for (const side of [-1, 1]) {
      const [x0, x1] = [side * 0.555, side * 0.6].sort((a, b) => a - b) as [number, number];
      const mid = (back - 0.83) / 2;
      block(s, [x0, 1.68, mid - 0.33], [x1, 1.9, mid + 0.33], plain('gun', GREEN));
      block(s, [x0, 1.46, mid - 0.11], [x1, 2.12, mid + 0.11], plain('gun', GREEN));
    }
    // a stretcher on the side, a lantern and a cask of water
    for (const y of [0.74, 0.9]) beam(s, [0.6, y, back + 0.1], [0.6, y, 0.05], 0.022, 0.022, WOOD);
    block(s, [0.585, 0.75, back + 0.35], [0.605, 0.89, -0.2], plain('gun', 0xd8cfb4));
    s.tube([{ at: [-0.3, 0.42, back + 0.1], r: [0.1, 0.1] }, { at: [-0.3, 0.42, back + 0.25], r: [0.12, 0.12] }, { at: [-0.3, 0.42, back + 0.4], r: [0.1, 0.1] }, { at: [-0.3, 0.42, back + 0.4], r: [0.01, 0.01] }], { ...plain('gun', 0x8a6238), sides: 10 });
    for (const x of [-0.36, 0.36]) beam(s, [x, 0.6, front], [x, 1.05, front + 1.5], 0.03, 0.04, WOOD);
  },
});

const CRIMSON = 0xa8232c;
/** Frames of wood behind the saddle, full of eagle feathers. */
function wings(s: Sculptor): void {
  wrapped.add(s);
  mirrored((_, x) => {
    const spine = ([[0.1, 1.02, -0.2], [0.13, 1.4, -0.27], [0.15, 1.78, -0.3], [0.16, 2.08, -0.22], [0.16, 2.24, -0.04], [0.15, 2.27, 0.12]] as const).map(([a, y, z]): P3 => [x * a, y, z]);
    s.tube(spine.map((at): Ring => ({ at, r: [0.014, 0.014] })), { fabric: 'plain', colour: CRIMSON, on: 'chest', sides: 5, prop: true });
    for (let i = 0; i < 11; i++) {
      const k = 0.6 + (i / 10) * (spine.length - 1.6);
      const [p, q] = [spine[Math.floor(k)]!, spine[Math.min(spine.length - 1, Math.floor(k) + 1)]!];
      const [x0, y0, z0] = p.map((v, n) => v + (q[n]! - v) * (k % 1)) as P3;
      // the feathers look backwards below, and upwards at the top
      const a = 0.25 + (i / 10) * 1.35;
      const [dy, dz] = [Math.sin(a) * 0.25, -Math.cos(a) * 0.25];
      s.tube([{ at: [x0, y0, z0], r: [0.008, 0.02] }, { at: [x0 + x * 0.01, y0 + dy * 0.55, z0 + dz * 0.55], r: [0.008, 0.036] }, { at: [x0 + x * 0.02, y0 + dy, z0 + dz], r: [0.002, 0.004] }], { fabric: 'cloth', colour: i % 3 === 2 ? 0x8a7a68 : 0xf3efe4, on: 'chest', sides: 4, prop: true });
    }
  });
}

/** Helmet with a tail of plates over the neck and cheek pieces. */
function lobsterHelmet(s: Sculptor): void {
  const steel = { fabric: 'steel', colour: 0xc3cad2, on: 'head' } as const;
  s.tube([{ at: [0, 1.7, 0], r: [0.1, 0.115] }, { at: [0, 1.76, 0], r: [0.096, 0.11] }, { at: [0, 1.82, 0], r: [0.062, 0.072] }, { at: [0, 1.85, 0], r: [0.02, 0.02] }, { at: [0, 1.9, 0], r: [0.004, 0.004] }], { ...steel, sides: 12 });
  s.tube([{ at: [0, 1.71, 0.1], r: [0.09, 0.012] }, { at: [0, 1.7, 0.18], r: [0.05, 0.008] }], { ...steel, sides: 8 });
  for (let i = 0; i < 3; i++) s.tube([{ at: [0, 1.7 - i * 0.045, -0.06 - i * 0.014], r: [0.094, 0.062] }, { at: [0, 1.655 - i * 0.045, -0.075 - i * 0.014], r: [0.1, 0.062] }], { ...steel, colour: i % 2 ? 0xaab1ba : 0xc3cad2, sides: 10 });
  for (const x of [-1, 1]) s.bar([x * 0.09, 1.7, 0.03], [x * 0.078, 1.58, 0.05], 0.012, 0.03, steel);
  s.bar([0, 1.76, 0.12], [0, 1.62, 0.135], 0.008, 0.008, { ...steel, colour: GOLD });
}

/** Longer than a pike, hollow and light, with a pennon of two colours. */
function kopia(s: Sculptor): void {
  const [x, z] = [-0.23, 0.03];
  const prop = { on: 'handR', prop: true } as const;
  s.tube([{ at: [x, 0.835, z - 0.7], r: [0.018, 0.018] }, { at: [x, 0.835, z - 0.1], r: [0.022, 0.022] }, { at: [x, 0.835, z + 0.14], r: [0.05, 0.05] }, { at: [x, 0.835, z + 0.2], r: [0.022, 0.022] }, { at: [x, 0.835, z + 2.1], r: [0.013, 0.013] }], { ...prop, fabric: 'plain', colour: (_, k) => (k >= 3 ? 0xe9e2cf : CRIMSON), sides: 6 });
  s.tube([{ at: [x, 0.835, z + 2.1], r: [0.02, 0.02] }, { at: [x, 0.835, z + 2.3], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: 0xd6dbe2, sides: 4 });
  for (const [colour, own, low] of [[0xffffff, true, 0], [CRIMSON, false, 0.13]] as const) for (const back of [false, true]) {
    const p = (a: number, b: number): P3 => [x + 0.004 * (back ? -1 : 1) + Math.sin(a * 5) * 0.03, 0.835 + a, z + b];
    const corners: [P3, P3, P3, P3] = [p(0, 1.9 - low), p(0, 2.03 - low), p(0.75, 1.97 - low * 1.6), p(0.75, 1.95 - low * 1.6)];
    const skin = { ...prop, colour, team: own, fabric: 'cloth' } as const;
    s.face(back ? corners : [corners[1], corners[0], corners[3], corners[2]], skin);
  }
}

const polishSpearman = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, 0x7a2f2a, 0x3f2c1c);
    trunk(s, quilted, 1.1);
    skirt(s, quilted, 0.32, 1.06);
    skirt(s, team(), 0.2, 1.12);
    s.bar([-0.12, 1.42, 0.135], [0.12, 1.1, 0.16], 0.06, 0.012, { on: 'chest', fabric: 'cloth', colour: CRIMSON });
    belt(s);
    arms(s, quilted, team(), 1.1);
    head(s, 0x9a7440, true);
    kettleHat(s);
    pike(s);
  },
});

const polishFootman = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0x6d5a40, 0x3f2c1c);
    skirt(s, mail, 0.3, 0.98);
    trunk(s, team(), 1.08);
    skirt(s, cloth(CRIMSON), 0.2, 1.08);
    belt(s);
    arms(s, mail, { fabric: 'plain', colour: LEATHER }, 1.08);
    head(s, 0x9a7440, true);
    bascinet(s);
    sword(s);
    shield(s, false);
  },
});

const polishKnight = (): FigureSpec => ({
  fighting: 'lance',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x4a2f1f, 0x1c120b);
    tack(s);
    legs(s, 0xb9c0c8, 0x8d949c);
    trunk(s, team(), 1.12);
    skirt(s, team(), 0.24, 1.09);
    // the eagle, as well as one can see it from up here
    for (const side of [-1, 1]) s.bar([0, 1.32, 0.146], [side * 0.1, 1.38, 0.132], 0.03, 0.01, { on: 'chest', fabric: 'cloth', colour: CRIMSON });
    s.bar([0, 1.4, 0.142], [0, 1.18, 0.15], 0.03, 0.01, { on: 'chest', fabric: 'cloth', colour: CRIMSON });
    belt(s);
    arms(s, PLATE, PLATE, 1.12);
    pauldrons(s);
    head(s, HAIR[1]!, false);
    houndskull(s);
    lance(s);
    shield(s, false);
  },
});

/** Light rider from the forests of Lithuania, or one of the Tatars who had settled there. */
const lithuanian = (): FigureSpec => ({
  fighting: 'bow',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0xa89880, 0x5a4a3a);
    tack(s);
    legs(s, 0x6d5a40, 0x4a3220);
    trunk(s, cloth(0x7a8a5c), 1.08);
    skirt(s, cloth(0x7a8a5c), 0.28, 1.08);
    belt(s);
    arms(s, team(), cloth(LINEN), 1.08);
    s.tube([{ at: [0, 1.36, 0], r: [0.212, 0.142] }, { at: [0, 1.45, 0], r: [0.198, 0.134] }, { at: [0, 1.5, -0.01], r: [0.11, 0.095] }], { ...cloth(FUR), on: 'chest', sides: 12 });
    head(s, 0x9a7440, true);
    s.tube([{ at: [0, 1.68, 0], r: [0.116, 0.13] }, { at: [0, 1.74, 0], r: [0.118, 0.132] }], { colour: 0x6a5236, on: 'head', sides: 12 });
    s.tube([{ at: [0, 1.73, 0], r: [0.098, 0.112] }, { at: [0, 1.82, -0.02], r: [0.07, 0.08] }, { at: [0, 1.84, -0.03], r: [0.004, 0.004] }], { ...team(), on: 'head', sides: 12 });
    hornBow(s);
    quiver(s);
  },
});

/** Foot soldier of the kings after 1550: short coat with laces, tall cap with a feather. */
const haiduk = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    legs(s, 0x7a2f2a, 0xc9a54e);
    kaftan(s, cloth(0x4f6a94), 0.26);
    s.tube([{ at: [0, 1.08, 0], r: [0.186, 0.14] }, { at: [0, 0.99, 0], r: [0.19, 0.145] }], { ...team(), on: 'hips', sides: 12 });
    arms(s, team(), cloth(0x4f6a94), 1.1);
    head(s, HAIR[1]!, false);
    s.bar([-0.05, 1.6, 0.108], [0.05, 1.6, 0.108], 0.02, 0.016, { fabric: 'plain', colour: HAIR[1]!, on: 'head' });
    s.tube([{ at: [0, 1.69, 0], r: [0.096, 0.11] }, { at: [0, 1.84, -0.01], r: [0.09, 0.1] }, { at: [0, 1.86, -0.01], r: [0.004, 0.004] }], { ...team(), on: 'head', sides: 12 });
    s.tube([{ at: [0.05, 1.8, 0.08], r: [0.008, 0.008] }, { at: [0.06, 1.96, 0.05], r: [0.01, 0.026] }, { at: [0.06, 2.04, 0], r: [0.002, 0.004] }], { colour: 0x8a7a68, on: 'head', sides: 5 });
    bandolier(s);
    arquebus(s);
  },
});

/** The winged hussar: half armour, the skin of a leopard, and the wings. */
const wingedHussar = (): FigureSpec => ({
  fighting: 'lance',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x8a4a28, 0x2a170d);
    tack(s);
    legs(s, CRIMSON, 0xc9a54e);
    breeches(s, cloth(CRIMSON));
    trunk(s, cloth(CRIMSON), 1.1);
    skirt(s, team(), 0.2, 1.12);
    breastplate(s, 0xc3cad2);
    for (const y of [1.14, 1.22]) s.tube([{ at: [0, y, 0.01], r: [0.186, 0.152] }, { at: [0, y + 0.018, 0.012], r: [0.189, 0.156] }], { fabric: 'steel', colour: GOLD, on: 'chest', sides: 12 });
    belt(s);
    arms(s, cloth(CRIMSON), PLATE, 1.12);
    pauldrons(s);
    // the skin hangs over the left shoulder
    s.tube([{ at: [0.12, 1.47, -0.02], r: [0.07, 0.09] }, { at: [0.2, 1.36, -0.08], r: [0.06, 0.1] }, { at: [0.12, 1.12, -0.165], r: [0.11, 0.02] }, { at: [0.08, 0.86, -0.2], r: [0.08, 0.014] }], { fabric: 'cloth', colour: (a, k) => ((k * 3 + Math.round((a * 12) / (2 * Math.PI))) % 4 === 0 ? 0x4a3016 : 0xd39a48), on: 'chest', sides: 12 });
    head(s, HAIR[1]!, false);
    s.bar([-0.055, 1.6, 0.108], [0.055, 1.6, 0.108], 0.02, 0.016, { fabric: 'plain', colour: HAIR[1]!, on: 'head' });
    lobsterHelmet(s);
    wings(s);
    kopia(s);
  },
});

/** Jagiełło, grand duke of Lithuania and king of Poland; people said that he dressed plainly. */
const jagiello = (): FigureSpec => ({
  fighting: 'lance',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0xe4dccb, 0xa89c88);
    tack(s);
    legs(s, 0xb9c0c8, 0x8d949c);
    skirt(s, mail, 0.32, 1);
    trunk(s, cloth(CRIMSON), 1.14);
    skirt(s, cloth(CRIMSON), 0.26, 1.1);
    for (const side of [-1, 1]) s.bar([0, 1.32, 0.148], [side * 0.11, 1.39, 0.132], 0.034, 0.01, { on: 'chest', fabric: 'cloth', colour: 0xf6f2e6 });
    s.bar([0, 1.41, 0.143], [0, 1.17, 0.152], 0.034, 0.01, { on: 'chest', fabric: 'cloth', colour: 0xf6f2e6 });
    belt(s);
    arms(s, PLATE, PLATE, 1.14);
    pauldrons(s);
    head(s, 0x7a6a58, true);
    bascinet(s);
    crown(s);
    cape(s);
    lance(s);
    shield(s, false);
  },
});

const FLAX = 0xc9a864;
const YELLOW = 0xe2b83c;
/** Three corners, white or yellow lace around the brim. */
function tricorne(s: Sculptor, lace = 0xf0ece2): void {
  const felt = { fabric: 'plain', colour: 0x1f1d20, on: 'head' } as const;
  s.tube([{ at: [0, 1.7, 0], r: [0.1, 0.114] }, { at: [0, 1.79, -0.005], r: [0.086, 0.098] }, { at: [0, 1.805, -0.005], r: [0.004, 0.004] }], { ...felt, sides: 12 });
  const corners: P3[] = [[0, 1.735, 0.235], [0.2, 1.745, -0.125], [-0.2, 1.745, -0.125]];
  const steps = 6;
  for (let i = 0; i < 3; i++) {
    const [a, c] = [corners[i]!, corners[(i + 1) % 3]!];
    // a brim folded up between two corners, leaning against the crown in the middle
    const along = (k: number, lift: number, pull: number): P3 => {
      const [u, bend] = [k / steps, 4 * (k / steps) * (1 - k / steps)];
      return [(a[0] + (c[0] - a[0]) * u) * (1 + pull * bend), a[1] + (c[1] - a[1]) * u + lift * bend, (a[2] + (c[2] - a[2]) * u) * (1 + pull * bend)];
    };
    for (let k = 0; k < steps; k++) {
      const [low, next, top, over] = [along(k, -0.045, 0.02), along(k + 1, -0.045, 0.02), along(k, 0.09, 0.2), along(k + 1, 0.09, 0.2)];
      s.face([low, next, over, top], felt);
      s.face([top, over, next, low], felt);
      s.bar(top, over, 0.016, 0.02, { ...felt, colour: lace });
    }
  }
}

/** Hooded, in the colours of the wood, a bag over the shoulder and a crooked stick in his hand. The dog is in hounds.ts. */
const scout = (coat: number): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, 0x5b4d3a, 0x4a3522);
    trunk(s, cloth(coat), 1.04);
    skirt(s, cloth(coat), 0.34);
    belt(s);
    arms(s, cloth(LINEN), cloth(0x6b4a2c), 1.04);
    head(s, HAIR[1]!, true);
    hood(s, team());
    // the strap across the chest and the bag at his side
    s.bar([0.12, 1.42, 0.115], [-0.13, 1.06, 0.145], 0.028, 0.01, { on: 'chest', fabric: 'plain', colour: 0x5a3a20 });
    s.bar([0.12, 1.42, -0.1], [-0.13, 1.06, -0.135], 0.028, 0.01, { on: 'chest', fabric: 'plain', colour: 0x5a3a20 });
    s.tube([{ at: [-0.19, 1.02, 0], r: [0.045, 0.085] }, { at: [-0.205, 0.94, 0], r: [0.055, 0.1] }, { at: [-0.2, 0.86, 0], r: [0.04, 0.085] }], { on: 'hips', fabric: 'plain', colour: 0x7a5230, sides: 8 });
    // grown, not turned: it bends, and ends in a knob
    const { x, y } = SHAFT;
    const stick = { on: 'gear', prop: true, fabric: 'plain', sides: 6, colour: 0x7d5a36 } as const;
    s.tube([{ at: [x, y, -1.0], r: [0.013, 0.013] }, { at: [x + 0.018, y + 0.008, -0.6], r: [0.016, 0.016] }, { at: [x - 0.016, y, -0.15], r: [0.018, 0.018] }, { at: [x + 0.012, y + 0.01, 0.22], r: [0.019, 0.019] }, { at: [x + 0.03, y + 0.02, 0.38], r: [0.031, 0.03] }, { at: [x + 0.02, y + 0.03, 0.45], r: [0.012, 0.012] }], stick);
  },
});

/** A pedlar, as anybody would think: a wide hat, a long plain coat, and a pack on his back. The colour of his side shows only at the neck. */
const spy = (coat: number, turban = false): FigureSpec => ({
  fighting: 'tool',
  sculpt: (s) => {
    legs(s, 0x4c4438, 0x3a2a1c);
    trunk(s, cloth(0xb5a582), 1.02);
    skirt(s, cloth(0xb5a582), 0.3);
    belt(s);
    arms(s, cloth(coat), cloth(coat), 1.12);
    cape(s, cloth(coat), coat);
    s.tube([{ at: [0, 1.4, 0], r: [0.2, 0.135] }, { at: [0, 1.46, 0], r: [0.17, 0.12] }, { at: [0, 1.51, -0.006], r: [0.1, 0.092] }], { ...team(), on: 'chest', sides: 12 });
    head(s, 0x3b2c20, true);
    if (turban) s.tube([{ at: [0, 1.685, 0], r: [0.1, 0.115] }, { at: [0, 1.735, 0], r: [0.13, 0.145] }, { at: [0, 1.79, -0.01], r: [0.112, 0.125] }, { at: [0, 1.825, -0.01], r: [0.05, 0.055] }, { at: [0, 1.835, -0.01], r: [0.004, 0.004] }], { ...cloth(0xc9b98f), on: 'head', sides: 12 });
    else s.tube([{ at: [0, 1.695, 0.005], r: [0.2, 0.215] }, { at: [0, 1.712, 0.002], r: [0.196, 0.21] }, { at: [0, 1.725, 0], r: [0.098, 0.112] }, { at: [0, 1.81, -0.006], r: [0.084, 0.094] }, { at: [0, 1.835, -0.008], r: [0.05, 0.056] }, { at: [0, 1.84, -0.008], r: [0.004, 0.004] }], { ...cloth(0x6b573d), on: 'head', sides: 14 });
    // the pack, with a blanket rolled up on top of it
    s.tube([{ at: [0, 1.0, -0.29], r: [0.1, 0.07] }, { at: [0, 1.08, -0.305], r: [0.145, 0.095] }, { at: [0, 1.32, -0.29], r: [0.135, 0.09] }, { at: [0, 1.39, -0.27], r: [0.05, 0.04] }], { fabric: 'plain', colour: 0x86643c, on: 'chest', sides: 10 });
    s.bar([-0.18, 1.44, -0.25], [0.18, 1.44, -0.25], 0.08, 0.08, { ...cloth(0x9a8a68), on: 'chest' });
  },
});

/** Long white robe, a wreath of oak leaves, a grey beard down to the belt and a staff of oak. */
const druid = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    const robe = cloth(0xe9e4d4);
    legs(s, 0x6b5a44, 0x4a3626);
    skirt(s, robe, 0.74, 1.04);
    trunk(s, robe, 1.08);
    s.tube([{ at: [0, 1.03, 0], r: [0.176, 0.136] }, { at: [0, 0.98, 0], r: [0.182, 0.142] }], { colour: 0x8a6a3a, on: 'hips', sides: 12 });
    arms(s, robe, robe, 1.24);
    cape(s);
    s.tube([{ at: [0, 1.38, 0], r: [0.212, 0.142] }, { at: [0, 1.45, 0], r: [0.196, 0.132] }, { at: [0, 1.5, -0.01], r: [0.11, 0.095] }], { ...team(), on: 'chest', sides: 12 });
    head(s, 0xd9d5ca, true);
    greatBeard(s, 0xd9d5ca);
    // oak leaves around the head
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI;
      const [x, z] = [Math.sin(a) * 0.094, Math.cos(a) * 0.108];
      s.bar([x, 1.7, z], [x * 1.22, 1.735 + (i % 2) * 0.02, z * 1.2], 0.05, 0.012, { fabric: 'plain', colour: i % 3 ? 0x5c7a34 : 0x7f9440, on: 'head' });
    }
    // the staff, with a branch of mistletoe at its top
    const { x, y } = SHAFT;
    const prop = { on: 'gear', prop: true, fabric: 'plain', sides: 6 } as const;
    s.tube([{ at: [x, y, -0.95], r: [0.016, 0.016] }, { at: [x + 0.01, y, -0.2], r: [0.02, 0.019] }, { at: [x - 0.008, y + 0.008, 0.4], r: [0.018, 0.02] }, { at: [x, y, 0.82], r: [0.026, 0.026] }, { at: [x + 0.05, y + 0.02, 0.96], r: [0.02, 0.02] }, { at: [x + 0.02, y + 0.03, 1.04], r: [0.012, 0.012] }], { ...prop, colour: 0x7a5a38 });
    for (const [a, b, c] of [[0.05, 0.05, 0.86], [-0.03, 0.055, 0.8], [0.055, -0.03, 0.78]] as const) {
      s.bar([x, y, c - 0.06], [x + a, y + b, c], 0.045, 0.012, { ...prop, colour: 0x7d9a45 });
      s.bar([x + a, y + b, c], [x + a * 1.1, y + b * 1.1, c + 0.02], 0.02, 0.02, { ...prop, colour: 0xf0eedc });
    }
  },
});

/** Which habit: black, white with a black apron, brown, grey; the preacher of the Hussites, and a dervish with his high hat of felt. */
const HABITS = {
  black: { robe: 0x37322f, apron: 0x2a2624 }, white: { robe: 0xe2dccb, apron: 0x35302d }, brown: { robe: 0x6f5037, apron: null }, grey: { robe: 0x8b867c, apron: 0x6e695f },
  preacher: { robe: 0x3b3a44, apron: null }, dervish: { robe: 0xddd3bd, apron: null },
} as const;
const monk = (habit: keyof typeof HABITS): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    const { robe: colour, apron } = HABITS[habit];
    const robe = cloth(colour);
    legs(s, 0x8a6a50, 0x4a3626);
    skirt(s, robe, 0.76, 1.06);
    trunk(s, robe, 1.1);
    arms(s, robe, robe, 1.3);
    // a rope around the waist, its end hanging down
    s.tube([{ at: [0, 1.03, 0], r: [0.18, 0.138] }, { at: [0, 1.0, 0], r: [0.182, 0.14] }], { fabric: 'plain', colour: 0xcdb98c, on: 'hips', sides: 12 });
    s.bar([0.07, 1.01, 0.14], [0.085, 0.72, 0.165], 0.02, 0.016, { fabric: 'plain', colour: 0xcdb98c, on: 'hips' });
    if (apron !== null) for (const side of [1, -1]) {
      s.bar([0, 1.4, side * 0.13], [0, 1.02, side * 0.152], 0.17, 0.012, { ...cloth(apron), on: 'chest' });
      s.bar([0, 1.02, side * 0.152], [0, 0.42, side * 0.2], 0.17, 0.012, { ...cloth(apron), on: 'hips' });
    }
    // the cowl lies on his shoulders, in the colour of the side
    s.tube([{ at: [0, 1.37, 0], r: [0.222, 0.146] }, { at: [0, 1.445, 0], r: [0.196, 0.134] }, { at: [0, 1.51, -0.012], r: [0.108, 0.1] }], { ...team(), on: 'chest', sides: 12 });
    // a book in a leather bag, as they wore it on the belt
    s.bar([-0.2, 1.01, 0.03], [-0.215, 0.9, 0.035], 0.022, 0.016, { fabric: 'plain', colour: 0x4a2f1c, on: 'hips' });
    s.bar([-0.215, 0.92, 0.035], [-0.225, 0.76, 0.04], 0.13, 0.055, { fabric: 'plain', colour: 0x7a4a2a, on: 'hips' });
    s.bar([-0.246, 0.9, 0.035], [-0.256, 0.78, 0.04], 0.1, 0.008, { fabric: 'plain', colour: 0xc9a54e, on: 'hips' });
    if (habit === 'preacher') {
      head(s, 0x5a4632, true);
      // a flat cap, and the cup on his chest
      s.tube([{ at: [0, 1.7, 0], r: [0.09, 0.106] }, { at: [0, 1.73, 0], r: [0.118, 0.13] }, { at: [0, 1.775, -0.005], r: [0.112, 0.122] }, { at: [0, 1.79, -0.005], r: [0.004, 0.004] }], { ...cloth(0x24232a), on: 'head', sides: 12 });
      const gold = { fabric: 'plain', colour: 0xe0b64a, on: 'chest' } as const;
      s.bar([0, 1.33, 0.142], [0, 1.27, 0.146], 0.075, 0.012, gold);
      s.bar([0, 1.27, 0.146], [0, 1.2, 0.148], 0.02, 0.012, gold);
      s.bar([0, 1.2, 0.148], [0, 1.185, 0.149], 0.06, 0.012, gold);
    } else if (habit === 'dervish') {
      head(s, 0x3a2c22, true);
      greatBeard(s, 0x3a2c22);
      s.tube([{ at: [0, 1.69, 0], r: [0.089, 0.106] }, { at: [0, 1.8, -0.012], r: [0.086, 0.1] }, { at: [0, 1.94, -0.03], r: [0.074, 0.084] }, { at: [0, 1.975, -0.033], r: [0.05, 0.056] }, { at: [0, 1.985, -0.034], r: [0.004, 0.004] }], { ...cloth(0xb08a5e), on: 'head', sides: 12 });
    } else {
      head(s, 0x5a4028, habit === 'brown');
      // the shaven crown
      s.tube([{ at: [0, 1.748, -0.004], r: [0.062, 0.074] }, { at: [0, 1.772, -0.006], r: [0.04, 0.05] }, { at: [0, 1.781, -0.006], r: [0.004, 0.004] }], { fabric: 'plain', colour: SKIN, on: 'head', sides: 12 });
    }
    const { x, y } = SHAFT;
    const prop = { on: 'gear', prop: true, fabric: 'plain', sides: 6, colour: 0x7a5a38 } as const;
    const cross = habit !== 'dervish' && habit !== 'preacher';
    s.tube([{ at: [x, y, -0.95], r: [0.016, 0.016] }, { at: [x, y, cross ? 0.9 : 0.55], r: [0.017, 0.017] }, { at: [x, y, cross ? 0.92 : 0.6], r: [0.008, 0.008] }], prop);
    if (cross) s.bar([x - 0.11, y, 0.74], [x + 0.11, y, 0.74], 0.03, 0.03, prop);
  },
});

/** Carries the banner of his side: the fist is where the pole will be, see standards.ts. */
const bannerman = (when: 'old' | 'late' | 'new' | 'east'): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    if (when === 'new') {
      uniform(s, team(), CREAM, 0xe4e0d4);
      s.tube([[0.13, 1.47, 0.02], [0.06, 1.34, 0.14], [-0.05, 1.18, 0.15], [-0.15, 1.04, 0.08]].map((at): Ring => ({ at: at as P3, r: [0.034, 0.012] })), { fabric: 'plain', colour: CREAM, on: 'chest', sides: 4 });
      head(s, HAIR[1]!, false);
      shako(s, 0xf0ece2);
    } else if (when === 'east') {
      legs(s, 0x8a7a5c, 0x7a3b22);
      kaftan(s, team(), 0.3);
      arms(s, team(), cloth(LINEN), 1.1);
      head(s, HAIR[2]!, true);
      turban(s, cloth(0xefe8d8));
    } else {
      legs(s, when === 'old' ? 0x7c6a4c : 0x4a4640, 0x3f2c1c);
      skirt(s, mail, 0.34, 1);
      trunk(s, team(), 1.08);
      skirt(s, team(0xe4e4e4), 0.24, 1.08);
      belt(s);
      arms(s, mail, { fabric: 'plain', colour: LEATHER }, 1.06);
      head(s, HAIR[1]!, when === 'old');
      if (when === 'old') s.tube([{ at: [0, 1.67, -0.005], r: [0.101, 0.117] }, { at: [0, 1.74, -0.005], r: [0.097, 0.112] }, { at: [0, 1.8, -0.01], r: [0.055, 0.062] }, { at: [0, 1.85, -0.01], r: [0.004, 0.004] }], { fabric: 'steel', colour: STEEL, on: 'head', sides: 12 });
      else kettleHat(s);
    }
  },
});

const swedishPikeman = (): FigureSpec => ({
  fighting: 'pike',
  sculpt: (s) => {
    legs(s, 0x8a7a5a, 0x3f2c1c);
    trunk(s, quilted, 1.1);
    skirt(s, team(), 0.28, 1.08);
    s.bar([0, 1.44, 0.13], [0, 1.1, 0.158], 0.05, 0.012, { on: 'chest', fabric: 'cloth', colour: YELLOW });
    s.bar([-0.12, 1.3, 0.146], [0.12, 1.3, 0.146], 0.05, 0.012, { on: 'chest', fabric: 'cloth', colour: YELLOW });
    belt(s);
    arms(s, team(), quilted, 1.1);
    head(s, FLAX, true);
    kettleHat(s);
    pike(s);
  },
});

/** A free peasant from Dalarna: leather jacket, blue hood, and the axe he fells trees with. */
const dalkarl = (): FigureSpec => ({
  fighting: 'sword',
  sculpt: (s) => {
    legs(s, 0xb5a27c, 0x3f2c1c);
    trunk(s, cloth(0x9a7a4e), 1.1);
    skirt(s, cloth(0x9a7a4e), 0.26, 1.06);
    belt(s);
    arms(s, team(), cloth(LINEN), 1.1);
    head(s, FLAX, true);
    hood(s, team());
    axe(s);
    roundShield(s);
  },
});

const swedishMusketeer = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    legs(s, 0xe0d6bc, 0x3a281a);
    breeches(s, cloth(YELLOW));
    trunk(s, team(), 1.08);
    skirt(s, team(0xe6e6e6), 0.18, 1.1);
    belt(s);
    arms(s, team(), team(), 1.12);
    s.tube([{ at: [0, 1.45, 0], r: [0.135, 0.105] }, { at: [0, 1.5, 0], r: [0.08, 0.078] }], { ...cloth(0xf2ecdc), on: 'chest', sides: 12 });
    head(s, FLAX, true);
    plumedHat(s, 0x4a3c30);
    bandolier(s);
    arquebus(s);
  },
});

/** Light rider from Finland: buff coat, open helmet, sword in the hand. */
const hakkapelit = (): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0xb08a5a, 0xe8dcc0);
    tack(s);
    legs(s, 0x4a3524, 0x2f2116);
    breeches(s, team(0xe2e2e2));
    trunk(s, cloth(0xc4a368), 1.1);
    skirt(s, cloth(0xc4a368), 0.26, 1.1);
    breastplate(s, 0x7b8088);
    sash(s);
    belt(s);
    arms(s, team(), cloth(0xc4a368), 1.12);
    head(s, FLAX, true);
    lobsterHelmet(s);
    sabre(s);
  },
});

/** One of the soldiers of Charles XII: long blue coat, everything else yellow. */
function carolineCoat(s: Sculptor, first = true): void {
  uniform(s, team(), YELLOW, YELLOW, 0x231d1a, 0.36);
  // the coat is folded back and shows its yellow lining
  for (const x of [-1, 1]) s.bar([x * 0.05, 0.98, 0.14], [x * 0.15, 0.7, 0.13], 0.05, 0.012, { fabric: 'cloth', colour: YELLOW, on: 'hips' });
  mirrored((side, x) => s.tube([{ at: [x * 0.23, 1.02, 0.002], r: [0.055, 0.06] }, { at: [x * 0.23, 0.92, 0.006], r: [0.055, 0.06] }], { fabric: 'cloth', colour: YELLOW, on: `fore${side}`, sides: 8 }));
  head(s, first ? FLAX : HAIR[1]!, false);
}

const caroline = (): FigureSpec => ({
  fighting: 'gun',
  sculpt: (s) => {
    carolineCoat(s);
    crossBelts(s, 0xd8bd7a);
    tricorne(s);
    musket(s, true);
  },
});

const dragoon = (): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x3a2a20, 0x140e0a);
    tack(s);
    carolineCoat(s);
    belt(s);
    tricorne(s, YELLOW);
    wrapped.add(s);
    sabre(s);
  },
});

/** So light that three men can pull it; later with a crew in blue and yellow. */
const leatherGun = (later: boolean): FigureSpec => ({
  fighting: 'cannon',
  sculpt: (s) => {
    const man = (to: Sculptor, first: boolean) => {
      if (!later) return crewman(to, first, first);
      carolineCoat(to, first);
      tricorne(to);
    };
    man(s, true);
    const [x, y] = [-0.23, 0.835];
    s.bar([x, y, -0.25], [x, y, 0.62], 0.012, 0.012, { on: 'handR', prop: true, fabric: 'plain', colour: WOOD });
    s.bar([x, y, 0.6], [x, y + 0.03, 0.68], 0.018, 0.018, { on: 'handR', prop: true, fabric: 'plain', colour: 0xff8a30 });
    const second = new Sculptor();
    man(second, false);
    s.add(second, '2');
    fieldGun(s, later, later ? 0x4c6f96 : 0x8f3428);
  },
});

/** A cocked hat with two corners; `across`: worn from ear to ear like Napoleon, else pointing ahead. */
function bicorne(s: Sculptor, across: boolean, plume?: number): void {
  const felt = { fabric: 'plain', colour: 0x1d1b1f, on: 'head' } as const;
  const put = (along: number, y: number, out: number): P3 => (across ? [along, y, out] : [out, y, along]);
  // how far from the middle, how high, half the height and half the depth there
  const half = [[0.275, 1.7, 0.006, 0.006], [0.235, 1.718, 0.034, 0.026], [0.165, 1.757, 0.066, 0.066], [0.09, 1.782, 0.093, 0.118], [0, 1.79, 0.104, 0.13]] as const;
  s.tube([...half.map(([a, y, h, d]): Ring => ({ at: put(-a, y + 0.02, 0), r: [d, h] })), ...half.slice(0, 4).reverse().map(([a, y, h, d]): Ring => ({ at: put(a, y + 0.02, 0), r: [d, h] }))], { ...felt, sides: 10 });
  // cockade and its strap, in front or on the side
  const x = across ? 0.05 : 0.02;
  s.bar(put(x, 1.73, 0.118), put(x, 1.88, 0.1), 0.02, 0.012, { ...felt, colour: 0xe0b23c });
  s.tube([{ at: put(x, 1.82, 0.112), r: [0.03, 0.03] }, { at: put(x, 1.82, 0.134), r: [0.026, 0.026] }, { at: put(x, 1.82, 0.136), r: [0.002, 0.002] }], { ...felt, colour: 0xf0ece2, sides: 8 });
  s.tube([{ at: put(x, 1.82, 0.134), r: [0.015, 0.015] }, { at: put(x, 1.82, 0.142), r: [0.002, 0.002] }], { ...felt, colour: 0xc8322a, sides: 8 });
  if (plume !== undefined) s.tube([{ at: put(x, 1.86, 0.09), r: [0.014, 0.014] }, { at: put(x, 1.95, 0.09), r: [0.026, 0.026] }, { at: put(x, 2.04, 0.085), r: [0.006, 0.006] }], { fabric: 'cloth', colour: plume, on: 'head', sides: 6 });
}

/** Golden shoulders of an officer. */
function epaulettes(s: Sculptor): void {
  for (const x of [-1, 1]) s.tube([{ at: [x * 0.12, 1.48, 0], r: [0.018, 0.045] }, { at: [x * 0.21, 1.462, 0], r: [0.03, 0.062] }, { at: [x * 0.245, 1.41, 0], r: [0.022, 0.055] }], { fabric: 'plain', colour: GOLD, on: 'chest', sides: 8 });
}

/** The star of an order on the left side of the chest. */
const star = (s: Sculptor): void => s.tube([{ at: [0.085, 1.27, 0.142], r: [0.004, 0.004] }, { at: [0.085, 1.3, 0.15], r: [0.03, 0.01] }, { at: [0.085, 1.33, 0.14], r: [0.004, 0.004] }], { fabric: 'plain', colour: 0xe6e8ec, on: 'chest', sides: 8 });

/** On his grey, in the plain coat of the chasseurs, with the open grey overcoat and the hat everybody knows. */
const napoleon = (): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0xe4e0d8, 0x8d8a86);
    tack(s);
    uniform(s, team(), 0xc8322a, 0xf4f0e6, 0x17130f, 0.24);
    // white waistcoat, and the grey coat over the shoulders and behind
    s.tube([{ at: [0, 1.44, 0.075], r: [0.05, 0.05] }, { at: [0, 1.36, 0.075], r: [0.075, 0.072] }, { at: [0, 1.2, 0.075], r: [0.08, 0.08] }, { at: [0, 1.06, 0.06], r: [0.08, 0.09] }, { at: [0, 1.04, 0.05], r: [0.04, 0.05] }], { ...cloth(0xf4f0e6), on: 'chest', sides: 10 });
    const grey = cloth(0x8f8d8a);
    for (const x of [-1, 1]) s.tube([{ at: [x * 0.1, 1.49, 0.02], r: [0.03, 0.06] }, { at: [x * 0.14, 1.38, 0.05], r: [0.04, 0.085] }, { at: [x * 0.15, 1.18, 0.05], r: [0.04, 0.085] }, { at: [x * 0.17, 1.0, 0.03], r: [0.045, 0.1] }, { at: [x * 0.19, 0.95, 0.02], r: [0.02, 0.05] }], { ...grey, on: 'chest', sides: 8 });
    s.tube([{ at: [0, 1.5, -0.05], r: [0.15, 0.1] }, { at: [0, 1.38, -0.075], r: [0.225, 0.125] }, { at: [0, 1.1, -0.1], r: [0.215, 0.13] }, { at: [0, 0.86, -0.17], r: [0.27, 0.17] }, { at: [0, 0.72, -0.25], r: [0.28, 0.16] }], { ...grey, on: 'chest', sides: 14 });
    epaulettes(s);
    star(s);
    head(s, 0x3a281c, false);
    bicorne(s, true);
    sabre(s);
  },
});

/** Wellington, on his chestnut: a dark plain coat and a hat that points ahead; the sash shows whose side he is on. */
const wellington = (): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x7c4522, 0x3a2010);
    tack(s);
    uniform(s, cloth(0x2a3350), team(), 0xf0ece2, 0x17130f, 0.36);
    s.tube([{ at: [0, 1.5, 0.004], r: [0.066, 0.07] }, { at: [0, 1.545, 0.008], r: [0.062, 0.068] }], { ...cloth(0xf6f2e8), on: 'chest', sides: 10 });
    sash(s);
    belt(s);
    epaulettes(s);
    star(s);
    head(s, 0x5b4028, false);
    bicorne(s, false, 0xf0ece2);
    sabre(s);
  },
});

/** A square flag of an Austrian regiment: white with a black double eagle, flames all around, half of them in the colour of the side. */
function flag(s: Sculptor): void {
  const [x, y, z] = [-0.23, 0.835, 0.03];
  const prop = { on: 'handR', prop: true } as const;
  s.tube([{ at: [x, y, z - 0.6], r: [0.017, 0.017] }, { at: [x, y, z + 1.75], r: [0.015, 0.015] }], { ...prop, fabric: 'plain', colour: WOOD, sides: 6 });
  s.tube([{ at: [x, y, z + 1.75], r: [0.024, 0.024] }, { at: [x, y, z + 1.8], r: [0.03, 0.012] }, { at: [x, y, z + 1.92], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: GOLD, sides: 4 });
  const [middle, half, wide] = [1.28, 0.38, 0.86];
  for (const back of [1, -1]) {
    const p = (a: number, b: number, lift = 0): P3 => [x + (0.004 + lift) * back + Math.sin(a * 6) * 0.05, y + a, z + middle + b];
    const face = (corners: [P3, P3, P3, P3], colour: number, own = false) =>
      (own ? s.team : s.body).face(back < 0 ? corners : [corners[1], corners[0], corners[3], corners[2]], { ...prop, colour, team: own, fabric: 'cloth' });
    const steps = [0.01, 0.12, 0.26, 0.4, 0.54, 0.68, wide];
    for (let i = 0; i + 1 < steps.length; i++) {
      const [a, b] = [steps[i]!, steps[i + 1]!];
      face([p(a, -half), p(a, half), p(b, half), p(b, -half)], 0xf4f0e4);
    }
    // flames point inwards
    for (let i = 0; i < 6; i++) {
      const [a, b] = [0.01 + (i * (wide - 0.01)) / 6, 0.01 + ((i + 1) * (wide - 0.01)) / 6];
      for (const side of [-1, 1]) {
        const [from, to] = side > 0 ? [b, a] : [a, b];
        const tip = p((a + b) / 2, side * (half - 0.1), 0.005);
        face([tip, tip, p(from, side * half, 0.005), p(to, side * half, 0.005)], i % 2 ? 0x2b2625 : 0xffffff, i % 2 === 0);
      }
    }
    for (let i = 0; i < 5; i++) {
      const [a, b] = [-half + (i * half * 2) / 5, -half + ((i + 1) * half * 2) / 5];
      const tip = p(wide - 0.1, (a + b) / 2, 0.005);
      face([tip, tip, p(wide, a, 0.005), p(wide, b, 0.005)], i % 2 ? 0x2b2625 : 0xffffff, i % 2 === 0);
    }
    const [m, dark] = [0.4, 0x2b2625];
    face([p(m - 0.0675, -0.12, 0.006), p(m - 0.0675, 0.14, 0.006), p(m + 0.0675, 0.14, 0.006), p(m + 0.0675, -0.12, 0.006)], dark);
    for (const side of [-1, 1]) {
      face([p(m + side * 0.0405, 0.12, 0.006), p(m + side * 0.297, 0.24, 0.006), p(m + side * 0.27, 0.02, 0.006), p(m + side * 0.054, -0.07, 0.006)], dark);
      face([p(m + side * 0.0135, 0.12, 0.006), p(m + side * 0.0405, 0.26, 0.006), p(m + side * 0.135, 0.24, 0.006), p(m + side * 0.0675, 0.16, 0.006)], dark);
      face([p(m, -0.10, 0.006), p(m + side * 0.027, -0.24, 0.006), p(m + side * 0.121, -0.25, 0.006), p(m + side * 0.054, -0.11, 0.006)], dark);
    }
    face([p(m - 0.0473, -0.06, 0.009), p(m - 0.0473, 0.08, 0.009), p(m + 0.0473, 0.08, 0.009), p(m + 0.0473, -0.06, 0.009)], GOLD);
  }
}

/** Archduke Charles, with the flag he is said to have taken up at Aspern. */
const archduke = (): FigureSpec => ({
  fighting: 'lance',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x2b2422, 0x0f0c0b);
    tack(s);
    uniform(s, cloth(0xefebe0), team(), 0xefebe0, 0x17130f, 0.34);
    sash(s);
    belt(s);
    epaulettes(s);
    star(s);
    head(s, 0xb08a50, false);
    bicorne(s, true, 0x4f8a3c);
    flag(s);
  },
});

/** Charles XII: no lace, no wig, no ribbon, only the plain blue coat of his soldiers and a very long sword. */
const charles = (): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0xb98a52, 0xe8dcc0);
    tack(s);
    carolineCoat(s);
    // black stock, elk gloves
    s.tube([{ at: [0, 1.5, 0.004], r: [0.068, 0.072] }, { at: [0, 1.545, 0.008], r: [0.062, 0.068] }], { ...cloth(0x1c1a1d), on: 'chest', sides: 10 });
    sash(s, { colour: 0xc9a468 });
    belt(s);
    tricorne(s, 0x1f1d20);
    sabre(s);
  },
});

/** Gustavus Adolphus: a coat of elk leather instead of armour, pointed beard, on his brown horse. */
const gustavus = (): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x6a3c20, 0x1c110a);
    tack(s);
    legs(s, 0x5a4028, 0x33241a);
    breeches(s, team());
    const elk = cloth(0xd0ad6c);
    trunk(s, elk, 1.14);
    skirt(s, elk, 0.34, 1.14);
    for (const y of [1.4, 1.32, 1.24, 1.16]) s.bar([-0.07, y, 0.15 - (1.4 - y) * 0.02], [0.07, y, 0.15 - (1.4 - y) * 0.02], 0.016, 0.012, { fabric: 'plain', colour: GOLD, on: 'chest' });
    sash(s);
    belt(s);
    arms(s, team(), elk, 1.18);
    // wide collar of white lace
    s.tube([{ at: [0, 1.43, 0], r: [0.19, 0.13] }, { at: [0, 1.475, 0], r: [0.13, 0.1] }, { at: [0, 1.52, 0], r: [0.075, 0.075] }], { ...cloth(0xf6f1e4), on: 'chest', sides: 14 });
    head(s, 0xc99a4a, true);
    s.tube([{ at: [0, 1.585, 0.1], r: [0.03, 0.02] }, { at: [0, 1.53, 0.115], r: [0.018, 0.014] }, { at: [0, 1.485, 0.12], r: [0.003, 0.003] }], { fabric: 'plain', colour: 0xc99a4a, on: 'head', sides: 6 });
    plumedHat(s, 0x3a322c);
    sabre(s);
  },
});

/** Cloaks of wool, in the colours of sheep and cheap dyes. */
const WOOL = [0x6b5a48, 0x7d7263, 0x54493e, 0x5e6656, 0x6d4d3c, 0x4f5663];

/** Winter: a collar of fur for everybody, and a cloak for those who have nothing on their back yet. */
export function wrapUp(s: Sculptor, name: string): void {
  // berserkers do not feel the cold
  if (name.startsWith('berserker')) return;
  const seed = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
  const fur = { fabric: 'cloth', colour: seed % 3 ? 0x8d7a62 : 0x5a4632, on: 'chest' } as const;
  s.tube([{ at: [0, 1.4, -0.005], r: [0.2, 0.135] }, { at: [0, 1.45, -0.005], r: [0.205, 0.15] }, { at: [0, 1.505, -0.01], r: [0.15, 0.13] }, { at: [0, 1.53, -0.015], r: [0.1, 0.1] }], { ...fur, sides: 11 });
  if (wrapped.has(s)) return;
  const low = /^(citizen|woman)/.test(name) ? 0.66 : 0.86;
  const wool = { fabric: 'cloth', colour: WOOL[seed % WOOL.length]! } as const;
  s.tube([
    { at: [0, 1.47, -0.05], r: [0.16, 0.075], on: 'chest' }, { at: [0, 1.36, -0.1], r: [0.225, 0.06], on: 'chest' }, { at: [0, 1.1, -0.155], r: [0.235, 0.045], on: between('chest', 'hips') },
    { at: [0, low, -0.2], r: [0.27, 0.035], on: 'hips' },
  ], { ...wool, sides: 10 });
  s.tube([{ at: [0, low + 0.03, -0.197], r: [0.272, 0.042] }, { at: [0, low - 0.03, -0.206], r: [0.276, 0.042] }], { ...fur, on: 'hips', sides: 10 });
}

/* The age of industry, about 1870 to 1914. */

/** A box between two corners. */
function block(s: Sculptor, [x0, y0, z0]: P3, [x1, y1, z1]: P3, skin: Skin): void {
  s.face([[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], skin);
  s.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], skin);
  s.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], skin);
  s.face([[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], skin);
  s.face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], skin);
  s.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], skin);
}

/** A bolt-action rifle: wood up to the muzzle, a magazine in front of the trigger, the bolt at the side. */
function repeater(s: Sculptor, bayonet = true): void {
  const prop = { on: 'gear', prop: true } as const;
  const [x, y] = [-0.06, 1.24];
  s.tube([{ at: [x, y - 0.08, -0.24], r: [0.017, 0.056] }, { at: [x, y - 0.045, -0.05], r: [0.017, 0.028] }, { at: [x, y - 0.012, 0.08], r: [0.02, 0.028] }, { at: [x, y - 0.006, 0.7], r: [0.016, 0.018] }], { ...prop, fabric: 'plain', colour: 0x6d4527, sides: 6 });
  s.tube([{ at: [x, y + 0.016, 0.04], r: [0.014, 0.014] }, { at: [x, y + 0.016, 0.85], r: [0.009, 0.009] }, { at: [x, y + 0.016, 0.855], r: [0.002, 0.002] }], { ...prop, fabric: 'steel', colour: 0x4d5258, sides: 6 });
  s.bar([x, y - 0.03, 0.1], [x, y - 0.075, 0.12], 0.02, 0.06, { ...prop, fabric: 'steel', colour: 0x3d4146 });
  s.bar([x, y + 0.016, 0.03], [x - 0.055, y - 0.012, 0.03], 0.012, 0.012, { ...prop, fabric: 'steel', colour: 0xb9bec5 });
  if (bayonet) s.tube([{ at: [x, y - 0.008, 0.78], r: [0.008, 0.008] }, { at: [x, y - 0.008, 0.84], r: [0.007, 0.012] }, { at: [x, y - 0.008, 1.14], r: [0.001, 0.001] }], { ...prop, fabric: 'steel', colour: 0xe3e8ee, sides: 4 });
}

/** A field uniform of one colour, with pouches of leather, a pack and a rolled blanket that shows whose side he is on. */
function fieldDress(s: Sculptor, coat: Skin, trousers: number, puttees: number, leather = 0x6b4a2c, blanket: Skin = team()): void {
  legs(s, trousers, puttees);
  trunk(s, coat, 1.06);
  skirt(s, coat, 0.2, 1.05);
  arms(s, coat, coat, 1.06);
  s.tube([{ at: [0, 1.46, 0], r: [0.085, 0.08] }, { at: [0, 1.52, 0.004], r: [0.072, 0.076] }], { ...blanket, on: 'chest', sides: 10 });
  const hide = { fabric: 'plain', colour: leather } as const;
  s.tube([{ at: [0, 1.035, 0], r: [0.186, 0.146] }, { at: [0, 0.99, 0], r: [0.188, 0.148] }], { ...hide, on: 'hips', sides: 12 });
  for (const x of [-0.12, -0.065, 0.065, 0.12]) s.bar([x, 1.045, 0.135 - Math.abs(x) * 0.25], [x, 0.965, 0.142 - Math.abs(x) * 0.25], 0.045, 0.045, { ...hide, on: 'hips' });
  for (const side of [1, -1]) s.tube([[side * 0.1, 1.475, 0.03], [side * 0.095, 1.36, 0.128], [side * 0.09, 1.2, 0.142], [side * 0.085, 1.05, 0.135]].map((at): Ring => ({ at: at as unknown as P3, r: [0.017, 0.009] })), { ...hide, on: 'chest', sides: 4 });
  s.bar([0, 1.41, -0.165], [0, 1.16, -0.185], 0.27, 0.12, { fabric: 'cloth', colour: 0x7a6a4c, on: 'chest' });
  s.tube([-0.19, -0.18, 0, 0.18, 0.19].map((x, i): Ring => ({ at: [x, 1.465, -0.17], r: i % 4 ? [0.062, 0.062] : [0.02, 0.02] })), { ...blanket, on: 'chest', sides: 10 });
  wrapped.add(s);
}

/** The cork helmet the English wore in the sun. */
function sunHelmet(s: Sculptor): void {
  const cork = { ...cloth(0xb7a273), on: 'head' } as const;
  s.tube([{ at: [0, 1.682, -0.012], r: [0.15, 0.19] }, { at: [0, 1.702, -0.008], r: [0.142, 0.178] }, { at: [0, 1.715, 0], r: [0.106, 0.122] }, { at: [0, 1.79, 0], r: [0.1, 0.113] }, { at: [0, 1.85, -0.004], r: [0.062, 0.072] }, { at: [0, 1.872, -0.004], r: [0.014, 0.014] }, { at: [0, 1.885, -0.004], r: [0.003, 0.003] }], { ...cork, sides: 14 });
  s.tube([{ at: [0, 1.717, 0], r: [0.11, 0.126] }, { at: [0, 1.742, 0], r: [0.108, 0.123] }], { ...team(), on: 'head', sides: 14 });
}
/** Soft, round and with a stiff peak; the kepi of the French is red, the field cap of the Austrians grey. */
function kepi(s: Sculptor, crown: number, band: Skin, high = 0.1): void {
  s.tube([{ at: [0, 1.69, 0], r: [0.092, 0.106] }, { at: [0, 1.735, 0], r: [0.092, 0.106] }], { ...band, on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.735, 0], r: [0.094, 0.108] }, { at: [0, 1.735 + high * 0.8, 0.012], r: [0.086, 0.098] }, { at: [0, 1.735 + high, 0.012], r: [0.076, 0.086] }, { at: [0, 1.735 + high, 0.012], r: [0.003, 0.003] }], { ...cloth(crown), on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.704, 0.072], r: [0.074, 0.062] }, { at: [0, 1.697, 0.092], r: [0.066, 0.056] }, { at: [0, 1.696, 0.092], r: [0.004, 0.004] }], { fabric: 'plain', on: 'head', colour: 0x141316, sides: 10 });
}

/** The infantryman of each side as he looked around 1900. */
const INFANTRY: Record<string, (s: Sculptor, second?: boolean) => void> = {
  england: (s, second = false) => { fieldDress(s, cloth(0xa08c5c), 0x9a8656, 0x7d6b42); head(s, HAIR[second ? 0 : 1]!, false); sunHelmet(s); },
  // blue coats and red trousers: the French kept them until 1914
  france: (s, second = false) => { fieldDress(s, team(0xb3bdd8), 0xb03a2e, 0x24201e, 0x1f1b19, cloth(0x7e8289)); head(s, HAIR[second ? 1 : 2]!, false); kepi(s, 0xb03a2e, team(0x8f9abc)); },
  habsburg: (s, second = false) => { fieldDress(s, cloth(0x8b9ba4), 0x84949d, 0x3a3f42); head(s, HAIR[second ? 2 : 1]!, false); kepi(s, 0x8b9ba4, cloth(0x7d8d96), 0.12); },
  // dark blue until 1914, with a high kepi
  swiss: (s, second = false) => { fieldDress(s, cloth(0x34456b), 0x76849c, 0x24201e, 0x1f1b19); head(s, HAIR[second ? 0 : 1]!, second); kepi(s, 0x232b40, team(), 0.14); },
  // the grey uniform of 1910 brought back the hat with three corners
  sweden: (s, second = false) => { fieldDress(s, cloth(0x8f979c), 0x878f94, 0x3c3f40); head(s, second ? HAIR[1]! : 0xb08d55, false); tricorne(s, YELLOW); },
};
const fusilier = (civ: string): FigureSpec => ({ fighting: 'gun', sculpt: (s) => { INFANTRY[civ]!(s); repeater(s); } });

/** A safety bicycle of about 1900: two equal wheels, a chain, and a bag in the frame. */
function bicycle(s: Sculptor): void {
  const of = (on: string, fabric: Skin['fabric'], colour: number) => ({ on, prop: true, fabric, colour }) as const;
  const [frame, chrome, rubber] = [of('bike', 'plain', 0x24282a), of('bike', 'steel', 0xb9bec5), 0x2a2725];
  const [front, rear]: P3[] = [[0, 0.34, 0.6], [0, 0.34, -0.46]];
  for (const [bone, [, y, z]] of [['spinF', front!], ['spinB', rear!]] as const) {
    const rim = (i: number, k: number, x = 0): P3 => [x, y + Math.sin((i * Math.PI) / 8) * k, z + Math.cos((i * Math.PI) / 8) * k];
    s.tube(Array.from({ length: 17 }, (_, i): Ring => ({ at: rim(i, 0.318), r: [0.021, 0.021] })), { ...of(bone, 'plain', rubber), sides: 5 });
    for (let i = 0; i < 8; i++) s.bar(rim(i, 0.31), rim(i + 8, 0.31), 0.007, 0.007, of(bone, 'steel', 0xaab0b6));
    s.tube([{ at: [-0.04, y, z], r: [0.022, 0.022] }, { at: [0.04, y, z], r: [0.022, 0.022] }], { ...of(bone, 'steel', 0x8a9096), sides: 6 });
    // mudguards
    s.tube(Array.from({ length: 7 }, (_, i): Ring => ({ at: rim(i + (bone === 'spinF' ? 2 : 3), 0.362), r: [0.03, 0.007] })), { ...frame, sides: 5 });
  }
  const [pedals, saddle, head]: P3[] = [[0, 0.3, 0.02], [0, 0.78, -0.14], [0, 0.8, 0.4]];
  const pipe = (a: P3, b: P3, w = 0.018) => s.tube([{ at: a, r: [w, w] }, { at: b, r: [w, w] }], { ...frame, sides: 6 });
  pipe(pedals!, saddle!); pipe(saddle!, head!); pipe(pedals!, [0, 0.68, 0.44], 0.02); pipe([0, 0.66, 0.445], [0, 0.94, 0.355], 0.02);
  for (const x of [-0.045, 0.045]) {
    pipe([x, 0.34, -0.46], [x * 0.3, 0.3, 0.02], 0.011); pipe([x, 0.34, -0.46], [x * 0.3, 0.76, -0.13], 0.009);
    pipe([x, 0.34, 0.6], [x, 0.7, 0.445], 0.012);
  }
  s.bar([-0.045, 0.7, 0.445], [0.045, 0.7, 0.445], 0.03, 0.03, frame);
  // post, saddle and handlebars
  s.tube([{ at: saddle!, r: [0.013, 0.013] }, { at: [0, 0.88, -0.17], r: [0.013, 0.013] }], { ...chrome, sides: 6 });
  s.tube([{ at: [0, 0.89, -0.3], r: [0.03, 0.015] }, { at: [0, 0.905, -0.25], r: [0.09, 0.022] }, { at: [0, 0.9, -0.14], r: [0.05, 0.018] }, { at: [0, 0.895, -0.03], r: [0.018, 0.014] }], { ...of('bike', 'plain', 0x5a3820), sides: 8 });
  s.tube(([[-0.24, 0.99, 0.2], [-0.24, 1.0, 0.32], [-0.15, 0.99, 0.39], [0, 0.95, 0.36], [0.15, 0.99, 0.39], [0.24, 1.0, 0.32], [0.24, 0.99, 0.2]] as P3[]).map((at): Ring => ({ at, r: [0.012, 0.012] })), { ...chrome, sides: 6 });
  for (const x of [-0.24, 0.24]) s.tube([{ at: [x, 0.99, 0.19], r: [0.018, 0.018] }, { at: [x, 0.998, 0.29], r: [0.018, 0.018] }], { ...of('bike', 'plain', 0x3a2a1e), sides: 6 });
  // lamp in front, bag in the frame, and a roll on the carrier in the colour of the side
  s.tube([{ at: [0, 0.86, 0.42], r: [0.035, 0.035] }, { at: [0, 0.86, 0.5], r: [0.05, 0.05] }, { at: [0, 0.86, 0.5], r: [0.01, 0.01] }], { ...of('bike', 'steel', 0xb9954a), sides: 8 });
  s.bar([0, 0.74, -0.06], [0, 0.6, 0.12], 0.05, 0.2, of('bike', 'plain', 0x7a5b38));
  s.bar([0, 0.72, -0.64], [0, 0.72, -0.2], 0.12, 0.012, frame);
  s.tube([-0.15, -0.14, 0.14, 0.15].map((x, i): Ring => ({ at: [x, 0.785, -0.47], r: i % 3 ? [0.055, 0.055] : [0.015, 0.015] })), { ...team(), on: 'bike', prop: true, sides: 9 });
  // chain wheel, chain and pedals
  const disc = (x: number, at: P3, r: number) => s.tube([{ at: [x - 0.006, at[1], at[2]], r: [r, r] }, { at: [x + 0.006, at[1], at[2]], r: [r, r] }, { at: [x + 0.006, at[1], at[2]], r: [0.01, 0.01] }], { ...of('crank', 'steel', 0x7d8389), sides: 12 });
  disc(-0.055, pedals!, 0.085);
  for (const y of [-1, 1]) s.bar([-0.055, 0.34 + y * 0.035, -0.46], [-0.055, 0.3 + y * 0.083, 0.02], 0.01, 0.01, of('bike', 'steel', 0x54595e));
  for (const [x, y] of [[0.065, 1], [-0.075, -1]] as const) {
    s.bar([x, 0.3, 0.02], [x, 0.3 + y * 0.16, 0.02], 0.014, 0.02, of('crank', 'steel', 0x9aa0a6));
    s.bar([x, 0.3 + y * 0.16, 0.02], [x * 2, 0.3 + y * 0.16, 0.02], 0.02, 0.06, of('crank', 'plain', 0x2a2725));
  }
  s.bar([0.05, 0.31, -0.02], [0.17, 0.0, -0.08], 0.013, 0.013, frame);
}
const cyclist = (civ: string): FigureSpec => ({ fighting: 'gun', cycle: true, sculpt: (s) => { INFANTRY[civ]!(s); repeater(s, false); bicycle(s); } });

/** Those who lead in the age of industry: a good horse, a plain field uniform and the cap of their country. */
const general = (coat: number | [number, number], dress: (s: Sculptor) => void): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    if (typeof coat === 'number') horse(s, coat, 0x17100c); else horse(s, ...coat);
    tack(s);
    dress(s);
    belt(s);
    star(s);
    sabre(s);
  },
});
/** Heavy cords of gold from the shoulder to the chest. */
const cords = (s: Sculptor): void => {
  for (const low of [0, 0.05]) s.tube(([[-0.17, 1.46, 0.05], [-0.16, 1.36 - low, 0.14], [-0.09, 1.3 - low, 0.165], [-0.03, 1.38, 0.15]] as P3[]).map((at): Ring => ({ at, r: [0.011, 0.011] })), { fabric: 'plain', colour: GOLD, on: 'chest', sides: 5 });
};
const plumeOf = (s: Sculptor, colour: number, from: P3, to: P3): void => s.tube([{ at: from, r: [0.012, 0.012] }, { at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.02, (from[2] + to[2]) / 2], r: [0.03, 0.03] }, { at: to, r: [0.006, 0.006] }], { fabric: 'cloth', colour, on: 'head', sides: 7 });
const GENERALS: Record<string, FigureSpec> = {
  england: general(0x6b3a20, (s) => { uniform(s, cloth(0xa08c5c), team(), 0x9a8656, 0x2a1c12, 0.3); sash(s); head(s, 0x8f8a84, false); sunHelmet(s); }),
  france: general(0x3a2620, (s) => { uniform(s, team(0xb3bdd8), 0xb03a2e, 0xb03a2e, 0x17130f, 0.24); epaulettes(s); cords(s); head(s, 0x4a3a2c, true); kepi(s, 0xb03a2e, { fabric: 'plain', colour: GOLD }); }),
  habsburg: general([0xe0dcd4, 0xa8a49e], (s) => { uniform(s, cloth(0x9fb0bd), team(), 0xb03a34, 0x17130f, 0.3); sash(s, { colour: 0xe0b23c }); cords(s); head(s, 0xd8d4cc, true); kepi(s, 0x23252a, { fabric: 'plain', colour: GOLD }, 0.13); plumeOf(s, 0x3f7a3a, [0, 1.84, 0.1], [0, 2.0, 0.06]); }),
  sweden: general(0x9a5a2c, (s) => { uniform(s, cloth(0x2a3a5e), team(), 0x2a3a5e, 0x17130f, 0.34); sash(s, { colour: 0x7fb0dc }); epaulettes(s); head(s, 0xe2ded6, true); bicorne(s, false, 0xf0ece2); }),
};

/** Guisan as on the pictures of 1939: grey-green, a high kepi with a wreath of gold, grey hair and a small moustache; he was a keen rider. */
GENERALS.swiss = general(0x4a2c1a, (s) => {
  uniform(s, cloth(0x76816e), team(), 0x6b7565, 0x17130f, 0.26);
  sash(s, { colour: 0x4a3220 });
  head(s, 0xbdb8b0, false);
  s.tube([[-0.034, 1.588, 0.09], [0, 1.594, 0.102], [0.034, 1.588, 0.09]].map((at, i): Ring => ({ at: at as P3, r: i === 1 ? [0.012, 0.01] : [0.005, 0.005] })), { ...cloth(0xa8a29a), on: 'head', sides: 6 });
  kepi(s, 0x76816e, { fabric: 'plain', colour: GOLD }, 0.14);
});
/** Dufour in 1847: dark blue, epaulettes, a hat worn across, white hair, the armband of the Confederation. */
const dufour = (): FigureSpec => ({
  fighting: 'sabre',
  mounted: true,
  sculpt: (s) => {
    horse(s, 0x8a5a34, 0x2b1a10);
    tack(s);
    uniform(s, cloth(0x25335a), team(), 0x8a94a6, 0x17130f, 0.34);
    sash(s);
    belt(s);
    epaulettes(s);
    star(s);
    armband(s);
    head(s, 0xd8d4cc, false);
    bicorne(s, true, 0xf0ece2);
    sabre(s);
  },
});

/** Two of them serve a gun of this age. */
const crewOf = (s: Sculptor, civ: string): void => {
  INFANTRY[civ]!(s);
  const second = new Sculptor();
  INFANTRY[civ]!(second, true);
  s.add(second, '2');
};

/** A water-cooled machine gun on a light carriage: one man fires, the other one feeds the belt. */
const maxim = (civ: string, paint: number): FigureSpec => ({
  fighting: 'cannon',
  crew: 'maxim',
  sculpt: (s) => {
    crewOf(s, civ);
    const gun = { on: 'gun', prop: true } as const;
    const z = 0.35;
    const metal = { ...gun, fabric: 'steel', colour: 0x59616a } as const;
    // receiver, jacket for the water, muzzle and the handles
    s.bar([0, 0.86, z - 0.42], [0, 0.86, z - 0.02], 0.11, 0.15, metal);
    s.tube([{ at: [0, 0.875, z - 0.03], r: [0.004, 0.004] }, { at: [0, 0.875, z - 0.02], r: [0.072, 0.072] }, { at: [0, 0.875, z + 0.5], r: [0.072, 0.072] }, { at: [0, 0.875, z + 0.53], r: [0.035, 0.035] }, { at: [0, 0.875, z + 0.62], r: [0.024, 0.024] }, { at: [0, 0.875, z + 0.625], r: [0.003, 0.003] }], { ...gun, fabric: 'steel', colour: paint, sides: 12 });
    for (const x of [-0.05, 0.05]) s.bar([x, 0.93, z - 0.43], [x, 0.8, z - 0.47], 0.022, 0.026, { ...gun, fabric: 'plain', colour: 0x4a2f1b });
    // the belt of cartridges, from a box at the side
    s.tube([[0.3, 0.6, z - 0.2], [0.24, 0.78, z - 0.2], [0.13, 0.87, z - 0.2], [0.04, 0.88, z - 0.2]].map((at): Ring => ({ at: at as unknown as P3, r: [0.01, 0.035] })), { ...gun, fabric: 'plain', colour: 0xc9a24c, sides: 4 });
    s.bar([0.32, 0.5, z - 0.32], [0.32, 0.5, z - 0.08], 0.12, 0.17, { ...gun, fabric: 'plain', colour: 0x55603f });
    // carriage and trail
    s.bar([0, 0.5, z], [0, 0.8, z - 0.12], 0.09, 0.1, { ...gun, fabric: 'plain', colour: paint });
    for (const x of [-0.07, 0.07]) s.bar([x, 0.6, z - 0.05], [x * 0.6, 0.06, z - 1.05], 0.035, 0.05, { ...gun, fabric: 'plain', colour: paint });
    gunWheels(s, z, paint);
  },
});

/** The French gun of 1897 and those that came after it: a shield, a long thin barrel of steel, and a cradle that takes the recoil. */
const quickGun = (civ: string, paint: number): FigureSpec => ({
  fighting: 'cannon',
  crew: 'breech',
  sculpt: (s) => {
    crewOf(s, civ);
    const gun = { on: 'gun', prop: true } as const;
    const z = 0.35;
    const y = 0.8;
    const painted = { ...gun, fabric: 'plain', colour: paint } as const;
    s.tube([{ at: [0, y, z - 0.5], r: [0.004, 0.004] }, { at: [0, y, z - 0.5], r: [0.085, 0.085] }, { at: [0, y, z - 0.28], r: [0.085, 0.085] }, { at: [0, y, z - 0.26], r: [0.066, 0.066] }, { at: [0, y + 0.02, z + 0.5], r: [0.05, 0.05] }, { at: [0, y + 0.04, z + 1.28], r: [0.04, 0.04] }, { at: [0, y + 0.04, z + 1.3], r: [0.052, 0.052] }, { at: [0, y + 0.045, z + 1.4], r: [0.052, 0.052] }, { at: [0, y + 0.045, z + 1.4], r: [0.026, 0.026] }, { at: [0, y + 0.045, z + 1.39], r: [0.002, 0.002] }], { ...gun, fabric: 'steel', colour: 0x6b737b, sides: 12 });
    s.bar([0, y - 0.1, z - 0.4], [0, y - 0.075, z + 0.75], 0.11, 0.085, painted);
    s.bar([0, y + 0.1, z - 0.5], [0, y + 0.1, z - 0.4], 0.05, 0.06, { ...gun, fabric: 'steel', colour: 0xb9bec5 });
    // the shield, bent back at its upper edge
    for (const [from, to] of [[-0.31, -0.07], [0.07, 0.31]] as const) block(s, [from, 0.5, z + 0.14], [to, 1.1, z + 0.165], painted);
    block(s, [-0.07, 0.5, z + 0.14], [0.07, 0.7, z + 0.165], painted);
    block(s, [-0.07, 0.9, z + 0.14], [0.07, 1.1, z + 0.165], painted);
    block(s, [-0.31, 1.1, z + 0.09], [0.31, 1.2, z + 0.115], painted);
    // one trail with a spade
    s.tube([{ at: [0, 0.62, z + 0.02], r: [0.1, 0.07] }, { at: [0, 0.5, z - 0.4], r: [0.085, 0.07] }, { at: [0, 0.09, z - 1.45], r: [0.05, 0.05] }], { ...painted, sides: 6 });
    s.bar([0, 0.16, z - 1.45], [0, 0.0, z - 1.5], 0.22, 0.03, { ...gun, fabric: 'steel', colour: 0x4b4f56 });
    gunWheels(s, z, paint);
  },
});

/** A balloon gun of about 1909: a long barrel that points at the sky, on a column that turns, with a wheel to raise it and one to turn it. */
const skyGun = (civ: string, paint: number): FigureSpec => ({
  fighting: 'cannon',
  crew: 'breech',
  sculpt: (s) => {
    crewOf(s, civ);
    const gun = { on: 'gun', prop: true } as const;
    const painted = { ...gun, fabric: 'plain', colour: paint } as const;
    const steel = { ...gun, fabric: 'steel', colour: 0x5d646c } as const;
    const z = 0.35;
    // along the barrel: 58 degrees up
    const [cos, sin] = [Math.cos(1.01), Math.sin(1.01)];
    const along = (d: number, off = 0): P3 => [0, 1.12 + sin * d + cos * off, z + cos * d - sin * off];
    // the carriage: a beam from trail to front, the column, and arms that are let down to the ground
    s.tube([{ at: [0, 0.09, z - 1.4], r: [0.05, 0.05] }, { at: [0, 0.46, z - 0.4], r: [0.09, 0.08] }, { at: [0, 0.5, z + 0.2], r: [0.12, 0.09] }], { ...painted, sides: 6 });
    s.bar([0, 0.16, z - 1.4], [0, 0, z - 1.45], 0.24, 0.03, steel);
    for (const x of [-1, 1]) {
      s.bar([x * 0.08, 0.48, z + 0.1], [x * 0.62, 0.06, z + 0.62], 0.05, 0.07, painted);
      s.tube([{ at: [x * 0.62, 0.0, z + 0.62], r: [0.1, 0.1] }, { at: [x * 0.62, 0.04, z + 0.62], r: [0.1, 0.1] }, { at: [x * 0.62, 0.05, z + 0.62], r: [0.01, 0.01] }], { ...steel, sides: 10 });
      // the cheeks that hold the cradle
      s.bar([x * 0.12, 0.8, z], [x * 0.12, 1.16, z], 0.035, 0.16, painted);
    }
    s.tube([{ at: [0, 0.5, z], r: [0.17, 0.17] }, { at: [0, 0.72, z], r: [0.11, 0.11] }, { at: [0, 0.8, z], r: [0.15, 0.15] }, { at: [0, 0.84, z], r: [0.15, 0.15] }, { at: [0, 0.84, z], r: [0.01, 0.01] }], { ...painted, sides: 12 });
    // cradle, barrel and breech, and the two springs above it that pull it back
    s.bar(along(-0.42, -0.09), along(0.62, -0.09), 0.12, 0.1, painted);
    s.tube([{ at: along(-0.5), r: [0.004, 0.004] }, { at: along(-0.5), r: [0.085, 0.085] }, { at: along(-0.26), r: [0.085, 0.085] }, { at: along(-0.24), r: [0.062, 0.062] }, { at: along(0.6), r: [0.05, 0.05] }, { at: along(1.3), r: [0.038, 0.038] }, { at: along(1.32), r: [0.05, 0.05] }, { at: along(1.4), r: [0.05, 0.05] }, { at: along(1.4), r: [0.024, 0.024] }, { at: along(1.34), r: [0.003, 0.003] }], { ...steel, sides: 12 });
    s.bar(along(-0.1, 0.09), along(0.42, 0.09), 0.09, 0.05, painted);
    s.bar(along(-0.5, 0.06), along(-0.4, 0.06), 0.05, 0.06, { ...gun, fabric: 'steel', colour: 0xb9bec5 });
    // hand wheels at the left, the sight, and a band in the colour of the side
    for (const [h, d] of [[0.98, -0.06], [0.76, -0.16]] as const) {
      const rim = (i: number): P3 => [-0.24, h + Math.sin((i * Math.PI) / 5) * 0.1, z + d + Math.cos((i * Math.PI) / 5) * 0.1];
      s.tube(Array.from({ length: 11 }, (_, i): Ring => ({ at: rim(i), r: [0.012, 0.012] })), { ...gun, fabric: 'steel', colour: 0xb9954a, sides: 4 });
      for (const i of [0, 2.5]) s.bar(rim(i), rim(i + 5), 0.014, 0.014, steel);
      s.bar([-0.24, h, z + d], [-0.1, h, z + d], 0.025, 0.025, steel);
    }
    s.bar([-0.13, 1.2, z - 0.06], [-0.13, 1.42, z + 0.1], 0.03, 0.03, { ...gun, fabric: 'steel', colour: 0xc29a4a });
    s.tube([{ at: along(0.3, -0.09), r: [0.09, 0.075] }, { at: along(0.42, -0.09), r: [0.09, 0.075] }], { ...team(), on: 'gun', prop: true, sides: 8 });
    // a box with shells
    block(s, [0.42, 0, z - 0.72], [0.72, 0.22, z - 0.3], { ...gun, fabric: 'plain', colour: 0x6f5a38 });
    for (let i = 0; i < 3; i++) s.tube([{ at: [0.5 + i * 0.075, 0.2, z - 0.5], r: [0.03, 0.03] }, { at: [0.5 + i * 0.075, 0.3, z - 0.5], r: [0.03, 0.03] }, { at: [0.5 + i * 0.075, 0.38, z - 0.5], r: [0.004, 0.004] }], { ...gun, fabric: 'steel', colour: 0xc29a4a, sides: 7 });
    gunWheels(s, z, paint);
  },
});

/** An arc lamp with its mirror in a drum, on a light carriage; the cable goes to a chest with the dynamo. */
const searchlight = (civ: string, paint: number): FigureSpec => ({
  fighting: 'cannon',
  crew: 'breech',
  sculpt: (s) => {
    crewOf(s, civ);
    const gun = { on: 'gun', prop: true } as const;
    const painted = { ...gun, fabric: 'plain', colour: paint } as const;
    const steel = { ...gun, fabric: 'steel', colour: 0x565d64 } as const;
    const z = 0.35;
    const [y, r] = [0.9, 0.3];
    const ring = (d: number, w: number): Ring => ({ at: [0, y + d * 0.14, z + d], r: [w, w] });
    s.tube([ring(-0.34, 0.01), ring(-0.33, 0.14), ring(-0.26, 0.25), ring(-0.16, r), ring(0.26, r), ring(0.26, r + 0.025), ring(0.31, r + 0.025), ring(0.31, r - 0.02), ring(0.27, r - 0.02)], { ...painted, sides: 18 });
    s.tube([ring(0.275, r - 0.015), ring(0.28, 0.01)], { ...gun, fabric: 'plain', colour: 0xfff7d6, sides: 18 });
    for (const x of [-0.16, 0, 0.16]) s.bar([x, y + 0.04 - Math.sqrt(0.09 - x * x), z + 0.3], [x, y + 0.04 + Math.sqrt(0.09 - x * x), z + 0.3], 0.012, 0.012, steel);
    // the chimney lets the heat of the arc out
    s.tube([{ at: [0, y + 0.28, z], r: [0.07, 0.07] }, { at: [0, y + 0.34, z], r: [0.07, 0.07] }, { at: [0, y + 0.34, z], r: [0.01, 0.01] }], { ...steel, sides: 10 });
    // fork, platform and trail
    for (const x of [-1, 1]) { s.bar([x * 0.37, 0.6, z], [x * 0.37, y, z], 0.03, 0.08, steel); s.bar([x * 0.33, y, z], [x * 0.4, y, z], 0.05, 0.05, steel); }
    s.bar([-0.37, 0.62, z], [0.37, 0.62, z], 0.05, 0.1, steel);
    s.bar([0, 0.55, z + 0.25], [0, 0.55, z - 0.45], 0.2, 0.05, painted);
    s.tube([{ at: [0, 0.52, z - 0.3], r: [0.06, 0.06] }, { at: [0, 0.1, z - 1.3], r: [0.045, 0.045] }], { ...painted, sides: 6 });
    s.bar([0, 0.1, z - 1.28], [0, 0, z - 1.32], 0.2, 0.03, steel);
    s.bar([-0.09, 0.6, z - 0.42], [0.09, 0.6, z - 0.42], 0.05, 0.05, { ...team(), on: 'gun', prop: true });
    // chest with the dynamo, and the cable to it
    s.bar([0.72, 0, z - 0.75], [0.72, 0.34, z - 0.75], 0.17, 0.24, painted);
    s.tube([{ at: [0.72, 0.24, z - 0.51], r: [0.07, 0.07] }, { at: [0.72, 0.24, z - 0.45], r: [0.07, 0.07] }, { at: [0.72, 0.24, z - 0.45], r: [0.01, 0.01] }], { ...steel, colour: 0xb9954a, sides: 10 });
    s.tube([[0.6, 0.12, -0.7], [0.45, 0.02, -0.55], [0.3, 0.02, -0.3], [0.2, 0.3, -0.1], [0.1, 0.55, -0.1]].map(([a, b, c]): Ring => ({ at: [a!, b!, z + c!], r: [0.014, 0.014] })), { ...gun, fabric: 'plain', colour: 0x1d1b19, sides: 5 });
    gunWheels(s, z, paint);
  },
});

/** A heavy howitzer of about 1910: a short, thick barrel that points steeply up, and plates around its wheels for soft ground. */
const howitzer = (civ: string, paint: number): FigureSpec => ({
  fighting: 'cannon',
  crew: 'breech',
  sculpt: (s) => {
    crewOf(s, civ);
    const gun = { on: 'gun', prop: true } as const;
    const painted = { ...gun, fabric: 'plain', colour: paint } as const;
    const steel = { ...gun, fabric: 'steel', colour: 0x565d64 } as const;
    const z = 0.35;
    const [cos, sin] = [Math.cos(0.82), Math.sin(0.82)];
    const along = (d: number, off = 0): P3 => [0, 0.88 + sin * d + cos * off, z + 0.02 + cos * d - sin * off];
    const ring = (d: number, r: number): Ring => ({ at: along(d), r: [r, r] });
    s.tube([ring(-0.5, 0.004), ring(-0.5, 0.15), ring(-0.2, 0.15), ring(-0.18, 0.125), ring(0.3, 0.115), ring(0.32, 0.1), ring(0.78, 0.092), ring(0.8, 0.115), ring(0.88, 0.115), ring(0.88, 0.07), ring(0.8, 0.004)], { ...steel, sides: 14 });
    // cradle below, the cylinder that takes the recoil above
    s.bar(along(-0.35, -0.15), along(0.55, -0.15), 0.17, 0.12, painted);
    s.tube([{ at: along(-0.12, 0.17), r: [0.05, 0.05] }, { at: along(0.5, 0.15), r: [0.05, 0.05] }, { at: along(0.5, 0.15), r: [0.004, 0.004] }], { ...painted, sides: 8 });
    s.bar(along(-0.5, 0.13), along(-0.36, 0.13), 0.08, 0.05, { ...gun, fabric: 'steel', colour: 0xb9bec5 });
    // a box trail of two cheeks, with ties and a broad spade
    for (const x of [-0.17, 0.17]) s.tube([{ at: [x, 0.8, z + 0.12], r: [0.03, 0.12] }, { at: [x, 0.62, z - 0.25], r: [0.035, 0.13] }, { at: [x * 0.8, 0.12, z - 1.5], r: [0.03, 0.07] }], { ...painted, sides: 4 });
    for (const [y, d] of [[0.42, -0.62], [0.2, -1.2]] as const) s.bar([-0.16, y, z + d], [0.16, y, z + d], 0.05, 0.07, painted);
    s.bar([0, 0.2, z - 1.5], [0, 0, z - 1.56], 0.46, 0.04, steel);
    s.bar([-0.05, 0.22, z - 1.42], [0.05, 0.22, z - 1.42], 0.1, 0.1, { ...team(), on: 'gun', prop: true });
    s.bar([-0.3, 0.72, z - 0.05], [-0.2, 0.72, z - 0.05], 0.03, 0.03, steel);
    s.tube(Array.from({ length: 11 }, (_, i): Ring => ({ at: [-0.3, 0.72 + Math.sin((i * Math.PI) / 5) * 0.1, z - 0.05 + Math.cos((i * Math.PI) / 5) * 0.1], r: [0.013, 0.013] })), { ...gun, fabric: 'steel', colour: 0xb9954a, sides: 4 });
    // shells beside it
    for (let i = 0; i < 3; i++) s.tube([{ at: [0.62 + i * 0.14, 0, z - 0.3], r: [0.055, 0.055] }, { at: [0.62 + i * 0.14, 0.2, z - 0.3], r: [0.055, 0.055] }, { at: [0.62 + i * 0.14, 0.28, z - 0.3], r: [0.035, 0.035] }, { at: [0.62 + i * 0.14, 0.33, z - 0.3], r: [0.004, 0.004] }], { ...steel, colour: 0x6a5b3a, sides: 9 });
    gunWheels(s, z, paint);
    // flat shoes all around the rims
    for (const x of [-0.36, 0.36]) for (let i = 0; i < 10; i++) {
      const [a, r] = [((i + 0.5) * Math.PI) / 5, 0.475];
      const [y, d] = [0.52 + Math.sin(a) * r, z + Math.cos(a) * r];
      s.bar([x, y - Math.cos(a) * 0.13, d + Math.sin(a) * 0.13], [x, y + Math.cos(a) * 0.13, d - Math.sin(a) * 0.13], 0.17, 0.028, { ...painted, on: 'wheels', colour: 0x5a4a34 });
    }
  },
});

/** An armoured car as they were tried out from 1902 on: a car whose chassis carries riveted plates, with a turret that turns. */
function armouredCar(s: Sculptor, paint: number): void {
  const dark = new Color(paint).multiplyScalar(0.72).getHex();
  const plate = { on: 'gun', prop: true, fabric: 'plain', colour: paint } as const;
  const steel = { on: 'gun', prop: true, fabric: 'steel', colour: 0x4b5057 } as const;
  /** A box whose upper side is smaller: slanting plates. */
  const shell = (low: [number, number, number, number], high: [number, number, number, number], skin: Skin) => {
    const [a, b] = [low, high].map(([x, z0, z1, y]) => [[-x, y, z0], [x, y, z0], [x, y, z1], [-x, y, z1]] as P3[]) as [P3[], P3[]];
    s.face([b[3]!, b[2]!, b[1]!, b[0]!], skin);
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; s.face([a[i]!, b[i]!, b[k]!, a[k]!], skin); }
  };
  block(s, [-0.5, 0.42, -1.75], [0.5, 0.56, 1.72], { ...steel, colour: 0x33363a });
  // cabin, engine in front with a grille of slats, and the box for tools behind
  shell([0.72, -1.35, 0.55, 0.52], [0.72, -1.35, 0.5, 1.0], plate);
  shell([0.72, -1.35, 0.5, 1.0], [0.56, -1.12, 0.28, 1.5], plate);
  shell([0.42, 0.5, 1.68, 0.54], [0.36, 0.42, 1.64, 1.08], plate);
  shell([0.5, -1.85, -1.33, 0.55], [0.46, -1.8, -1.33, 0.92], { ...plate, colour: dark });
  for (let i = 0; i < 5; i++) s.bar([-0.3, 0.64 + i * 0.085, 1.69], [0.3, 0.64 + i * 0.085, 1.68], 0.03, 0.035, steel);
  for (const x of [-1, 1]) {
    // louvres at the engine, a slit to look out, the door, rivets along the edges
    for (let i = 0; i < 4; i++) s.bar([x * 0.4, 0.7, 0.75 + i * 0.2], [x * 0.385, 0.92, 0.75 + i * 0.2], 0.02, 0.05, { ...plate, colour: dark });
    s.bar([x * 0.655, 1.24, -0.2], [x * 0.655, 1.24, 0.12], 0.03, 0.035, { ...steel, colour: 0x17191b });
    for (const z of [-0.78, -0.28]) s.bar([x * 0.725, 0.58, z], [x * 0.725, 0.98, z], 0.014, 0.018, { ...plate, colour: dark });
    for (let i = 0; i < 9; i++) block(s, [x * 0.725 - 0.012, 0.945, -1.28 + i * 0.21], [x * 0.725 + 0.012, 0.97, -1.255 + i * 0.21], { ...plate, colour: dark });
    // mudguards over the wheels, and the step between them
    for (const [z, r] of [[1.25, 0.52], [-1.2, 0.52]] as const) s.tube(Array.from({ length: 8 }, (_, i): Ring => { const a = (0.04 + i * 0.13) * Math.PI; return { at: [x * 0.8, 0.42 + Math.sin(a) * r, z + Math.cos(a) * r], r: [0.13, 0.014] }; }), { ...plate, colour: dark, sides: 4 });
    s.bar([x * 0.82, 0.4, -0.68], [x * 0.82, 0.4, 0.72], 0.2, 0.03, { ...plate, colour: 0x5a4a34 });
    // lamps of brass
    s.tube([{ at: [x * 0.52, 0.88, 1.42], r: [0.05, 0.05] }, { at: [x * 0.52, 0.88, 1.5], r: [0.095, 0.095] }, { at: [x * 0.52, 0.88, 1.58], r: [0.095, 0.095] }], { on: 'gun', prop: true, fabric: 'steel', colour: 0xc29a4a, sides: 10 });
    s.tube([{ at: [x * 0.52, 0.88, 1.578], r: [0.082, 0.082] }, { at: [x * 0.52, 0.88, 1.59], r: [0.004, 0.004] }], { on: 'gun', prop: true, fabric: 'plain', colour: 0xe9e2c4, sides: 10 });
    s.bar([x * 0.4, 0.8, 1.5], [x * 0.52, 0.82, 1.5], 0.03, 0.03, steel);
  }
  s.bar([-0.34, 1.29, 0.395], [0.34, 1.29, 0.395], 0.03, 0.06, { ...steel, colour: 0x17191b });
  // a spare wheel, a rolled tarpaulin and the colours of the side
  s.bar([-0.42, 1.0, -1.58], [0.42, 1.0, -1.58], 0.17, 0.17, { on: 'gun', prop: true, fabric: 'cloth', colour: 0x8a7a55 });
  for (const x of [-0.731, 0.731]) block(s, [x - 0.008, 0.6, -0.16], [x + 0.008, 0.9, 0.34], { ...team(), on: 'gun', prop: true });
  for (const [bone, z] of [['front', 1.25], ['back', -1.2]] as const) {
    const wheel = { on: bone, prop: true, fabric: 'plain' } as const;
    const [y, radius] = [0.42, 0.416];
    s.bar([-0.8, y, z], [0.8, y, z], 0.06, 0.06, { ...wheel, colour: 0x33363a });
    for (const x of [-0.8, 0.8]) {
      const rim = (i: number, k: number): P3 => [x, y + Math.sin((i * Math.PI) / 6) * k, z + Math.cos((i * Math.PI) / 6) * k];
      s.tube(Array.from({ length: 25 }, (_, i): Ring => ({ at: rim(i / 2, radius - 0.055), r: [0.065, 0.055] })), { ...wheel, colour: 0x26241f, sides: 6 });
      for (let i = 0; i < 6; i++) s.bar(rim(i, radius - 0.1), rim(i + 6, radius - 0.1), 0.04, 0.04, { ...wheel, colour: paint });
      s.tube([{ at: [x - 0.08, y, z], r: [0.075, 0.075] }, { at: [x + 0.08, y, z], r: [0.075, 0.075] }], { ...wheel, colour: 0x4b4f56, sides: 8 });
    }
  }
  // the turret: open on top, so that somebody can look out
  const turret = { ...plate, on: 'arm' } as const;
  const [y, z] = [1.5, -0.32];
  s.tube([{ at: [0, y - 0.03, z], r: [0.47, 0.47] }, { at: [0, y + 0.3, z], r: [0.44, 0.44] }, { at: [0, y + 0.37, z], r: [0.36, 0.36] }, { at: [0, y + 0.37, z], r: [0.24, 0.24] }, { at: [0, y + 0.3, z], r: [0.23, 0.23] }, { at: [0, y + 0.3, z], r: [0.005, 0.005] }], { ...turret, sides: 14 });
  s.tube([{ at: [0, y + 0.02, z], r: [0.478, 0.478] }, { at: [0, y + 0.085, z], r: [0.473, 0.473] }], { ...team(), on: 'arm', prop: true, sides: 14 });
  // the lid is folded back
  s.tube([{ at: [0, y + 0.42, z - 0.4], r: [0.22, 0.02] }, { at: [0, y + 0.44, z - 0.4], r: [0.22, 0.02] }], { ...turret, colour: dark, sides: 10 });
  s.bar([0, y + 0.19, z + 0.36], [0, y + 0.19, z + 0.52], 0.2, 0.2, { ...turret, colour: dark });
  s.tube([{ at: [0, y + 0.19, z + 0.5], r: [0.062, 0.062] }, { at: [0, y + 0.19, z + 0.9], r: [0.062, 0.062] }, { at: [0, y + 0.19, z + 0.93], r: [0.028, 0.028] }, { at: [0, y + 0.19, z + 1.04], r: [0.024, 0.024] }, { at: [0, y + 0.19, z + 1.04], r: [0.003, 0.003] }], { ...turret, fabric: 'steel', colour: 0x59616a, sides: 10 });
}
const carOf = (civ: string, paint: number): FigureSpec => ({
  fighting: 'cannon',
  machine: 'car',
  sculpt: (s) => {
    const officer = new Sculptor();
    INFANTRY[civ]!(officer, true);
    s.add(officer, '2');
    armouredCar(s, paint);
  },
});

/** Sailors about 1900 in a striped shirt with the wide collar, and with a flat cap and its ribbon. */
function bluejacket(s: Sculptor, first: boolean): void {
  const [suit, collar] = first ? [NAVY, 0x6f8fbf] : [0xf3efe6, 0x3a5f9c];
  legs(s, first ? NAVY : 0xf3efe6, 0x1f1c1b);
  slops(s, cloth(suit));
  trunk(s, cloth(0xf3efe6), 1.05);
  stripes(s, 0x2b4a86, 1.07);
  s.tube([{ at: [0, 1.06, 0], r: [0.17, 0.124] }, { at: [0, 0.99, 0], r: [0.174, 0.128] }], { ...cloth(suit), on: 'hips', sides: 10 });
  arms(s, cloth(0xf3efe6), cloth(0xf3efe6), 1.05);
  // striped sleeves too
  mirrored((side, x) => { for (const [y, part] of [[1.36, 'arm'], [1.28, 'arm'], [1.2, 'arm'], [1.08, 'fore'], [1.0, 'fore'], [0.93, 'fore']] as const) s.tube([{ at: [x * 0.228, y + 0.012, 0.002], r: [0.061, 0.068] }, { at: [x * 0.228, y - 0.012, 0.002], r: [0.061, 0.068] }].map(({ at, r }): Ring => ({ at: at as P3, r: r.map((n) => n * (y > 1.3 ? 1 : y > 1.1 ? 0.88 : 0.78)) as [number, number] })), { ...cloth(0x2b4a86), on: `${part}${side}` }); });
  // the collar hangs down the back as a square
  s.bar([0, 1.475, -0.088], [0, 1.27, -0.142], 0.27, 0.014, { ...cloth(collar), on: 'chest' });
  s.bar([0, 1.285, -0.147], [0, 1.27, -0.15], 0.27, 0.012, { ...cloth(0xffffff), on: 'chest' });
  s.tube([{ at: [0, 1.44, 0], r: [0.142, 0.108] }, { at: [0, 1.505, -0.004], r: [0.08, 0.078] }], { ...cloth(collar), on: 'chest', sides: 10 });
  s.bar([0, 1.43, 0.115], [0, 1.33, 0.142], 0.05, 0.016, { ...team(), on: 'chest' });
  head(s, HAIR[first ? 0 : 1]!, first);
  s.tube([{ at: [0, 1.7, 0], r: [0.093, 0.107] }, { at: [0, 1.74, 0], r: [0.095, 0.109] }], { ...cloth(0x1f2a44), on: 'head', sides: 12 });
  s.tube([{ at: [0, 1.738, 0], r: [0.095, 0.109] }, { at: [0, 1.755, 0], r: [0.158, 0.17] }, { at: [0, 1.775, 0], r: [0.15, 0.162] }, { at: [0, 1.782, 0], r: [0.004, 0.004] }], { ...cloth(0xf6f3ea), on: 'head', sides: 12 });
  for (const x of [-0.022, 0.022]) s.bar([x, 1.72, -0.108], [x * 2.2, 1.55, -0.135], 0.026, 0.006, { ...cloth(0x1f2a44), on: 'head' });
}

/** An armoured cruiser of steel, about 1900: a ram at the bow, a turret at either end, guns along the side and four tall funnels. */
function cruiser(s: Sculptor): void {
  const [GREY, LIGHT, DARK, PLANKS] = [0x7d868c, 0x9aa3a8, 0x4a5055, 0x9a8259];
  const ribs: Rib[] = [[-5.4, 0.3, 2.3, 1.4], [-4.7, 0.78, 2.25, 0.6], [-3.2, 1.06, 2.2, 0.05], [0, 1.16, 2.2, 0], [2.6, 0.98, 2.25, 0.05], [4.3, 0.56, 2.38, 0.1], [5.2, 0.18, 2.48, 0.25], [5.6, 0.05, 2.5, 0.75]];
  hull(s, ribs, 9, 0.06, (j) => (j < 3 ? 0x7a3a30 : j === 3 ? 0x2c3034 : GREY));
  deck(s, 2.15, -5.2, 5.0, (z) => Math.max(0.1, 1.07 - Math.max(0, z - 1) ** 1.35 * 0.16 - Math.max(0, -z - 2.8) * 0.32));
  s.bar([0, 0.55, 5.2], [0, 0.6, 6.1], 0.14, 0.18, plain('gun', 0x7a3a30));
  const drum = (x: number, y: number, z: number, high: number, r: number, colour: number, sides = 12) => s.tube([{ at: [x, y, z], r: [r, r] }, { at: [x, y + high, z], r: [r, r] }, { at: [x, y + high, z], r: [0.01, 0.01] }], { ...plain('gun', colour), sides });
  const barrel = (from: P3, to: P3, r: number) => s.tube([{ at: from, r: [r * 1.3, r * 1.3] }, { at: to, r: [r, r] }, { at: to, r: [r * 0.5, r * 0.5] }], { ...plain('gun', DARK), sides: 8 });
  // turrets with two guns each
  for (const [z, ahead] of [[3.2, 1], [-3.85, -1]] as const) {
    drum(0, 2.15, z, 0.14, 0.52, DARK, 14);
    s.tube([{ at: [0, 2.29, z], r: [0.48, 0.48] }, { at: [0, 2.56, z], r: [0.46, 0.46] }, { at: [0, 2.66, z], r: [0.36, 0.36] }, { at: [0, 2.67, z], r: [0.01, 0.01] }], { ...plain('gun', LIGHT), sides: 14 });
    for (const x of [-0.15, 0.15]) barrel([x, 2.46, z + ahead * 0.4], [x, 2.55, z + ahead * 1.75], 0.055);
  }
  // guns along the side in their casemates
  for (const side of [-1, 1]) for (const z of [-1.9, -0.9, 0.1, 1.1]) {
    const x = side * 1.06;
    block(s, [Math.min(x, x + side * 0.16), 1.5, z - 0.2], [Math.max(x, x + side * 0.16), 1.82, z + 0.2], plain('gun', LIGHT));
    barrel([x + side * 0.12, 1.67, z], [x + side * 0.62, 1.73, z + 0.2], 0.04);
  }
  // deckhouse, bridge and boats
  block(s, [-0.52, 2.15, -2.15], [0.52, 2.55, 1.35], plain('gun', LIGHT));
  drum(0, 2.55, 1.05, 0.5, 0.3, GREY);
  block(s, [-0.98, 3.02, 0.78], [0.98, 3.08, 1.3], plain('gun', PLANKS));
  block(s, [-0.36, 3.08, 0.84], [0.36, 3.42, 1.24], plain('gun', LIGHT));
  block(s, [-0.33, 3.22, 1.241], [0.33, 3.34, 1.25], plain('gun', 0x2a3338));
  for (const side of [-1, 1]) for (const z of [-1.55, -0.45]) s.tube([{ at: [side * 0.78, 2.56, z - 0.42], r: [0.01, 0.01] }, { at: [side * 0.78, 2.5, z - 0.2], r: [0.13, 0.1] }, { at: [side * 0.78, 2.5, z + 0.2], r: [0.13, 0.1] }, { at: [side * 0.78, 2.56, z + 0.42], r: [0.01, 0.01] }], { ...plain('gun', 0xe4ddcc), sides: 8 });
  // funnels with a band in the colour of the side
  for (const z of [0.4, -0.25, -0.9, -1.55]) {
    drum(0, 2.5, z, 1.35, 0.17, LIGHT);
    s.tube([{ at: [0, 3.35, z], r: [0.178, 0.178] }, { at: [0, 3.58, z], r: [0.178, 0.178] }], { ...plain('gun', 0xffffff), team: true, sides: 12 });
    s.tube([{ at: [0, 3.76, z], r: [0.19, 0.19] }, { at: [0, 3.88, z], r: [0.19, 0.19] }, { at: [0, 3.88, z], r: [0.12, 0.12] }, { at: [0, 3.7, z], r: [0.12, 0.12] }], { ...plain('gun', 0x25282b), sides: 12 });
  }
  // two pole masts with a lookout, and the rigging
  for (const [z, top] of [[1.55, 5.9], [-2.4, 5.5]] as const) {
    beam(s, [0, 2.15, z], [0, top, z - 0.12], 0.06, 0.06, 0x8d7a56);
    drum(0, top - 1.5, z - 0.07, 0.24, 0.17, LIGHT, 10);
    beam(s, [-0.5, top - 0.7, z - 0.1], [0.5, top - 0.7, z - 0.1], 0.03, 0.03, 0x8d7a56);
    for (const side of [-1, 1]) beam(s, [side * 0.8, 2.2, z - 0.3], [0, top - 1.2, z - 0.08], 0.012, 0.012, DARK);
  }
}

/** One of the first submarines, about 1905: a cigar of steel with a flat deck, a little tower and one periscope. Its crew is inside. */
function submarine(s: Sculptor): void {
  const [HULL, LIGHT, DARK] = [0x5c686c, 0x7b878b, 0x2c3236];
  const ring = (z: number, r: number, y = 0.75): Ring => ({ at: [0, y, z], r: [r, r] });
  s.tube([ring(-4.1, 0.01, 0.95), ring(-3.9, 0.1, 0.94), ring(-3.0, 0.36, 0.84), ring(-1.8, 0.62, 0.77), ring(0, 0.75), ring(1.8, 0.7), ring(3.0, 0.52, 0.8), ring(3.7, 0.3, 0.85), ring(4.05, 0.12, 0.88), ring(4.1, 0.01, 0.88)], { ...plain('gun', HULL), sides: 16 });
  for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) { const r = 0.752 - Math.abs(z) * 0.075; s.tube([ring(z - 0.02, r, 0.765), ring(z + 0.02, r, 0.765)], { ...plain('gun', DARK), sides: 16 }); }
  // the flat deck, the tower with its hatch and band, and the periscope
  block(s, [-0.3, 1.36, -2.3], [0.3, 1.56, 2.5], plain('gun', LIGHT));
  s.tube([{ at: [0, 1.5, 0.2], r: [0.34, 0.62] }, { at: [0, 2.2, 0.2], r: [0.3, 0.56] }, { at: [0, 2.26, 0.2], r: [0.26, 0.5] }, { at: [0, 2.27, 0.2], r: [0.01, 0.01] }], { ...plain('gun', HULL), sides: 14 });
  s.tube([{ at: [0, 1.86, 0.2], r: [0.325, 0.6] }, { at: [0, 2.02, 0.2], r: [0.318, 0.588] }], { ...plain('gun', 0xffffff), team: true, sides: 14 });
  s.tube([{ at: [0, 2.26, 0.3], r: [0.17, 0.17] }, { at: [0, 2.36, 0.3], r: [0.17, 0.17] }, { at: [0, 2.4, 0.3], r: [0.01, 0.01] }], { ...plain('gun', DARK), sides: 10 });
  beam(s, [0, 2.2, -0.1], [0, 3.25, -0.1], 0.04, 0.04, DARK);
  beam(s, [0, 3.2, -0.13], [0, 3.2, 0.08], 0.05, 0.05, DARK);
  block(s, [-0.03, 3.17, 0.08], [0.03, 3.23, 0.09], plain('gun', 0x9fc4d0));
  // rails, rudders, screw and the two mouths of the tubes
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) beam(s, [side * 0.27, 1.55, -2 + i * 0.42], [side * 0.27, 1.85, -2 + i * 0.42], 0.012, 0.012, DARK);
    beam(s, [side * 0.27, 1.84, -2], [side * 0.27, 1.84, -0.32], 0.01, 0.01, DARK);
    block(s, [Math.min(side * 0.1, side * 0.72), 0.92, -3.75], [Math.max(side * 0.1, side * 0.72), 0.97, -3.3], plain('gun', DARK));
    s.tube([{ at: [side * 0.2, 0.92, 3.55], r: [0.11, 0.11] }, { at: [side * 0.2, 0.92, 3.95], r: [0.1, 0.1] }, { at: [side * 0.2, 0.92, 3.95], r: [0.01, 0.01] }], { ...plain('gun', DARK), sides: 10 });
  }
  block(s, [-0.025, 0.35, -4.0], [0.025, 1.6, -3.5], plain('gun', DARK));
}

/** A torpedo boat of the 1890s: long, narrow and low, painted dark, with its tubes on the deck. */
function torpedoBoat(s: Sculptor): void {
  const [HULL, LIGHT, DARK, PLANKS] = [0x59646a, 0x78838a, 0x2f3539, 0x8b7752];
  const ribs: Rib[] = [[-4.5, 0.2, 2.36, 1.75], [-3.8, 0.42, 2.38, 0.9], [-2.4, 0.56, 2.4, 0], [0, 0.62, 2.4, 0], [2.2, 0.54, 2.42, 0], [3.6, 0.32, 2.5, 0.8], [4.5, 0.1, 2.56, 1.5], [4.75, 0.03, 2.56, 1.8]];
  hull(s, ribs, 12, 0.04, (j) => (j < 4 ? 0x6e352c : HULL));
  deck(s, 2.38, -4.4, 3.9, (z) => Math.max(0.05, 0.57 - Math.max(0, z - 1.2) ** 1.4 * 0.11 - Math.max(0, -z - 2.4) * 0.17));
  const drum = (x: number, y: number, z: number, high: number, r: number, skin: Skin, sides = 12) => s.tube([{ at: [x, y, z], r: [r, r] }, { at: [x, y + high, z], r: [r, r] }, { at: [x, y + high, z], r: [0.01, 0.01] }], { ...skin, sides });
  // a flat bottom, and the rudder below the stern
  block(s, [-0.5, 0, -1.2], [0.5, 0.12, 1.2], plain('gun', 0x6e352c));
  block(s, [-0.02, 1.0, -4.3], [0.02, 1.8, -4.1], plain('gun', DARK));
  // a back like a turtle's over the bow, so that the waves run off
  s.tube([{ at: [0, 2.42, 2.75], r: [0.4, 0.2] }, { at: [0, 2.46, 3.4], r: [0.3, 0.16] }, { at: [0, 2.5, 4.1], r: [0.14, 0.09] }, { at: [0, 2.54, 4.6], r: [0.02, 0.02] }], { ...plain('gun', HULL), sides: 12 });
  // conning tower with slits
  drum(0, 2.38, 1.55, 0.52, 0.27, plain('gun', LIGHT));
  drum(0, 2.72, 1.55, 0.07, 0.276, plain('gun', DARK));
  // two funnels, each with a band in the colour of the side
  for (const z of [0.55, -0.55]) {
    drum(0, 2.38, z, 0.95, 0.16, plain('gun', LIGHT));
    s.tube([{ at: [0, 2.92, z], r: [0.168, 0.168] }, { at: [0, 3.1, z], r: [0.168, 0.168] }], { ...plain('gun', 0xffffff), team: true, sides: 12 });
    s.tube([{ at: [0, 3.22, z], r: [0.18, 0.18] }, { at: [0, 3.33, z], r: [0.18, 0.18] }, { at: [0, 3.33, z], r: [0.115, 0.115] }, { at: [0, 3.18, z], r: [0.115, 0.115] }], { ...plain('gun', DARK), sides: 12 });
    drum(0.3, 2.38, z - 0.3, 0.26, 0.07, plain('gun', LIGHT), 8);
  }
  // the tubes on their turntables, one of them loaded: the nose of brass looks out
  for (const [z, turn] of [[-1.5, 0.3], [-2.5, -0.3]] as const) {
    drum(0, 2.38, z, 0.12, 0.24, plain('gun', DARK));
    const end = (d: number, r: number): Ring => ({ at: [Math.sin(turn) * d, 2.64, z + Math.cos(turn) * d], r: [r, r] });
    s.tube([end(-0.75, 0.01), end(-0.75, 0.13), end(-0.5, 0.115), end(0.62, 0.115), end(0.62, 0.135), end(0.72, 0.135), end(0.72, 0.01)], { ...plain('gun', LIGHT), sides: 12 });
    s.tube([end(0.7, 0.09), end(0.8, 0.085), end(0.88, 0.05), end(0.92, 0.004)], { ...plain('gun', 0xb9954a), sides: 10 });
  }
  // a light gun, the mast and a plank to walk on
  drum(0.22, 2.38, 2.45, 0.32, 0.05, plain('gun', DARK), 8);
  beam(s, [0.22, 2.74, 2.25], [0.22, 2.8, 3.05], 0.05, 0.05, DARK);
  beam(s, [0, 2.38, 1.1], [0, 4.5, 1.0], 0.045, 0.045, 0x8d7a56);
  for (const side of [-1, 1]) beam(s, [side * 0.48, 2.42, 0.85], [0, 4.0, 1.02], 0.01, 0.01, DARK);
  block(s, [-0.2, 2.38, -3.5], [0.2, 2.41, -2.85], plain('gun', PLANKS));
}

/** A small ship of steel that carries mines on rails and lets them slide over the stern, as navies had them from about 1900 on. */
function minelayer(s: Sculptor): void {
  const [GREY, LIGHT, DARK, PLANKS] = [0x868f94, 0xa2abb0, 0x474d52, 0x9a8259];
  const ribs: Rib[] = [[-4.3, 0.55, 2.42, 1.0], [-3.7, 0.8, 2.42, 0.6], [-2.4, 0.9, 2.42, 0.08], [0, 0.92, 2.42, 0], [2.0, 0.76, 2.5, 0.08], [3.4, 0.4, 2.66, 0.25], [4.2, 0.12, 2.78, 0.4], [4.45, 0.04, 2.8, 0.7]];
  hull(s, ribs, 9, 0.05, (j) => (j < 3 ? 0x7a3a30 : j === 3 ? 0x2c3034 : GREY));
  deck(s, 2.4, -4.2, 3.7, (z) => Math.max(0.08, 0.85 - Math.max(0, z - 0.8) ** 1.3 * 0.2 - Math.max(0, -z - 3) * 0.2));
  const drum = (x: number, y: number, z: number, high: number, r: number, skin: Skin, sides = 12) => s.tube([{ at: [x, y, z], r: [r, r] }, { at: [x, y + high, z], r: [r, r] }, { at: [x, y + high, z], r: [0.01, 0.01] }], { ...skin, sides });
  // bridge and two funnels, each with a band in the colour of the side
  block(s, [-0.5, 2.4, 0.3], [0.5, 2.95, 1.5], plain('gun', LIGHT));
  block(s, [-0.72, 2.95, 0.7], [0.72, 3.0, 1.55], plain('gun', PLANKS));
  block(s, [-0.36, 3.0, 0.8], [0.36, 3.4, 1.35], plain('gun', LIGHT));
  block(s, [-0.33, 3.18, 1.351], [0.33, 3.31, 1.36], plain('gun', 0x2a3338));
  for (const z of [-0.1, -0.85]) {
    drum(0, 2.4, z, 1.25, 0.17, plain('gun', LIGHT));
    s.tube([{ at: [0, 3.22, z], r: [0.178, 0.178] }, { at: [0, 3.42, z], r: [0.178, 0.178] }], { ...plain('gun', 0xffffff), team: true, sides: 12 });
    s.tube([{ at: [0, 3.55, z], r: [0.19, 0.19] }, { at: [0, 3.67, z], r: [0.19, 0.19] }, { at: [0, 3.67, z], r: [0.12, 0.12] }, { at: [0, 3.5, z], r: [0.12, 0.12] }], { ...plain('gun', 0x25282b), sides: 12 });
  }
  beam(s, [0, 2.4, 0.45], [0, 5.1, 0.35], 0.055, 0.055, 0x8d7a56);
  beam(s, [-0.42, 4.5, 0.37], [0.42, 4.5, 0.37], 0.03, 0.03, 0x8d7a56);
  for (const side of [-1, 1]) beam(s, [side * 0.7, 2.45, 0.1], [0, 4.4, 0.37], 0.012, 0.012, DARK);
  // a grating for the officer, rails along both sides out over the stern, and the mines on their little carts
  block(s, [-0.26, 2.4, -3.4], [0.26, 2.55, -2.8], plain('gun', PLANKS));
  for (const side of [-1, 1]) {
    for (const x of [0.38, 0.62]) beam(s, [side * x, 2.45, -1.2], [side * x, 2.45, -4.7], 0.03, 0.05, DARK);
    for (let i = 0; i < 5; i++) {
      const [x, y, z] = [side * 0.5, 2.68, -1.45 - i * 0.62];
      block(s, [x - 0.15, 2.47, z - 0.15], [x + 0.15, 2.53, z + 0.15], plain('gun', DARK));
      s.tube([-0.98, -0.75, -0.35, 0.1, 0.5, 0.85, 1].map((h): Ring => { const r = Math.max(0.01, 0.19 * Math.sqrt(1 - h * h)); return { at: [x, y + h * 0.19, z], r: [r, r] }; }), { ...plain('gun', 0x34393d), sides: 10 });
      for (const [dx, dz] of [[0, 0], [0.12, 0.05], [-0.1, 0.09], [0.02, -0.13]] as const) beam(s, [x + dx, y + 0.13, z + dz], [x + dx * 1.7, y + 0.25, z + dz * 1.7], 0.025, 0.025, 0x8b8f92);
    }
  }
}

/** Who flies wears leather and goggles; who only looks down keeps his uniform. */
function aviator(s: Sculptor): void {
  const leather: Skin = { fabric: 'plain', colour: 0x5d3f27 };
  legs(s, 0x6b5a40, 0x2f2219);
  trunk(s, leather, 1.12);
  skirt(s, leather, 0.16, 1.1);
  arms(s, leather, leather, 1.12);
  head(s, HAIR[1]!, false);
  // a scarf of the side, the cap and the goggles
  s.tube([{ at: [0, 1.43, 0], r: [0.13, 0.115] }, { at: [0, 1.5, 0], r: [0.1, 0.1] }, { at: [0, 1.53, 0], r: [0.08, 0.085] }], { ...team(), on: 'chest', sides: 10 });
  s.tube([{ at: [0, 1.6, -0.03], r: [0.092, 0.09] }, { at: [0, 1.7, -0.008], r: [0.1, 0.112] }, { at: [0, 1.77, -0.004], r: [0.084, 0.098] }, { at: [0, 1.815, -0.006], r: [0.04, 0.05] }, { at: [0, 1.82, -0.006], r: [0.003, 0.003] }], { ...leather, on: 'head', sides: 12 });
  for (const x of [-0.036, 0.036]) s.bar([x, 1.69, 0.098], [x, 1.69, 0.118], 0.026, 0.02, { fabric: 'steel', colour: 0x9fb4bc, on: 'head' });
}

/** Cotton with a rib every now and then, seen from the ring of the tube. */
const ribbed = (light: number, dark: number) => (_: number, ring: number) => (ring % 2 ? dark : light);

/** The monoplane that crossed the Channel in 1909: linen on ash and bamboo, bare at the back, held by wires. */
function monoplane(s: Sculptor): void {
  const [LINEN_, SEAM, ASH, WIRE] = [0xe6d9b8, 0xcbbb95, 0xb98f57, 0x55504a];
  const y = 1.3;
  // four spars that come together at the tail, with uprights in between
  const half = (z: number) => 0.09 + (0.3 - 0.09) * Math.min(1, (z + 3.7) / 4.4);
  const [nose, bare, tail] = [1.55, -0.95, -3.7];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) beam(s, [sx * half(nose), y + sy * half(nose) * 0.95, nose], [sx * half(tail), y + sy * half(tail) * 0.95, tail], 0.022, 0.022, ASH);
  for (const z of [-1.5, -2.05, -2.6, -3.15, -3.65]) {
    const h = half(z);
    for (const side of [-1, 1]) {
      beam(s, [side * h, y - h * 0.95, z], [side * h, y + h * 0.95, z], 0.014, 0.014, ASH);
      beam(s, [-h, y + side * h * 0.95, z], [h, y + side * h * 0.95, z], 0.014, 0.014, ASH);
      beam(s, [side * h, y - h * 0.95, z], [side * half(z + 0.55), y + half(z + 0.55) * 0.95, z + 0.55], 0.006, 0.006, WIRE);
    }
  }
  // covered as far as the seat
  const [a, b] = [half(nose), half(bare)];
  const cover = plain('gun', LINEN_);
  for (const side of [-1, 1]) {
    const wall: [P3, P3, P3, P3] = [[side * a, y - a * 0.95, nose], [side * b, y - b * 0.95, bare], [side * b, y + b * 0.95, bare], [side * a, y + a * 0.95, nose]];
    s.face(wall, cover);
    s.face([wall[1], wall[0], wall[3], wall[2]], cover);
  }
  s.face([[-a, y - a * 0.95, nose], [-b, y - b * 0.95, bare], [b, y - b * 0.95, bare], [a, y - a * 0.95, nose]], cover);
  s.face([[a, y - a * 0.95, nose], [b, y - b * 0.95, bare], [-b, y - b * 0.95, bare], [-a, y - a * 0.95, nose]], cover);
  const lid = half(0.1);
  s.face([[-a, y + a * 0.95, nose], [a, y + a * 0.95, nose], [lid, y + lid * 0.95, 0.1], [-lid, y + lid * 0.95, 0.1]], cover);
  s.face([[-lid, y + lid * 0.95, 0.1], [lid, y + lid * 0.95, 0.1], [a, y + a * 0.95, nose], [-a, y + a * 0.95, nose]], cover);
  // wings with rounded tips, a little higher outside; the ribs show through
  for (const side of [-1, 1]) {
    const from = 0.27, to = 3.5;
    const at = (x: number): P3 => [side * x, y + 0.2 + x * 0.075, 0.72];
    const ribs = 13;
    s.tube([{ at: at(from), r: [0.01, 0.01] }, ...Array.from({ length: ribs }, (_, i): Ring => { const x = from + ((to - from) * i) / (ribs - 1); return { at: at(x), r: [i === ribs - 1 ? 0.56 : i === ribs - 2 ? 0.74 : 0.8, 0.04] }; }), { at: at(to + 0.07), r: [0.3, 0.012] }, { at: at(to + 0.08), r: [0.01, 0.004] }], { ...plain('gun', 0), colour: ribbed(LINEN_, SEAM), sides: 10 });
    // a field in the colour of the side
    s.tube([{ at: at(2.35), r: [0.805, 0.045] }, { at: at(2.95), r: [0.79, 0.045] }], { ...plain('gun', 0xffffff), team: true, sides: 10 });
    for (const x of [1.5, 2.8]) for (const z of [0.3, 1.2]) {
      beam(s, [side * x, y + 0.2 + x * 0.075, z], [0, y + 0.98, 0.72], 0.006, 0.006, WIRE);
      beam(s, [side * x, y + 0.18 + x * 0.075, z], [side * 0.28, 0.62, 1.1], 0.006, 0.006, WIRE);
    }
    // the frame the wires come from
    for (const z of [0.45, 1]) beam(s, [side * 0.26, y + 0.24, z], [0, y + 1, 0.72], 0.018, 0.018, ASH);
    // tail plane
    const back = (x: number): P3 => [side * x, y - 0.1, -3.05];
    s.tube([{ at: back(0.05), r: [0.42, 0.025] }, { at: back(0.8), r: [0.42, 0.025] }, { at: back(1.05), r: [0.34, 0.02] }, { at: back(1.18), r: [0.12, 0.01] }], { ...plain('gun', 0), colour: ribbed(LINEN_, SEAM), sides: 8 });
    // undercarriage: a frame of ash and a wheel with spokes on each side
    const wheel = side * 0.72;
    for (const [z, x] of [[1.42, 0.27], [0.75, 0.27]] as const) beam(s, [side * x, y - 0.25, z], [side * 0.6, 0.36, 1.1], 0.026, 0.026, ASH);
    beam(s, [side * 0.6, 0.33, 1.1], [side * 0.6, y + 0.1, 1.42], 0.03, 0.03, ASH);
    const rim = (i: number): P3 => [wheel, 0.33 + Math.cos((i * Math.PI) / 7) * 0.31, 1.1 + Math.sin((i * Math.PI) / 7) * 0.31];
    for (let i = 0; i < 14; i++) beam(s, rim(i), rim(i + 1), 0.026, 0.026, 0x3a3632);
    for (let i = 0; i < 7; i++) beam(s, rim(i), rim(i + 7), 0.006, 0.006, 0xb4aea2);
  }
  beam(s, [-0.74, 0.33, 1.1], [0.74, 0.33, 1.1], 0.02, 0.02, 0x4d5054);
  // rudder and tail skid
  block(s, [-0.018, y - 0.32, -4.25], [0.018, y + 0.42, -3.72], { ...plain('gun', 0xffffff), team: true });
  beam(s, [0, y - 0.1, -2.7], [0, 0.03, -3.0], 0.02, 0.02, ASH);
  // three cylinders in a fan, and the propeller
  s.tube([{ at: [0, y, 1.5], r: [0.01, 0.01] }, { at: [0, y, 1.5], r: [0.15, 0.15] }, { at: [0, y, 1.82], r: [0.12, 0.12] }, { at: [0, y, 1.92], r: [0.035, 0.035] }], { ...plain('gun', 0x565c61), sides: 10 });
  for (const lean of [-0.95, 0, 0.95]) {
    const [dx, dy] = [Math.sin(lean), Math.cos(lean)];
    s.tube([0.1, 0.17, 0.18, 0.24, 0.25, 0.31, 0.32, 0.4, 0.41].map((k, i): Ring => ({ at: [dx * k, y + dy * k, 1.66], r: i === 8 ? [0.01, 0.01] : i % 2 ? [0.075, 0.075] : [0.06, 0.06] })), { ...plain('gun', 0x7b8287), sides: 8 });
  }
  for (const side of [-1, 1]) s.tube([{ at: [0, y, 1.95], r: [0.05, 0.03] }, { at: [0, y + side * 0.35, 1.95], r: [0.075, 0.022] }, { at: [0, y + side * 0.8, 1.95], r: [0.095, 0.016] }, { at: [0, y + side * 1.02, 1.95], r: [0.05, 0.01] }, { at: [0, y + side * 1.04, 1.95], r: [0.004, 0.004] }], { ...plain('arm', 0x7d4a25), sides: 6 });
}

/** A cigar of cotton over a frame of aluminium, with fins at the back and two open gondolas that carry engines. */
function airship(s: Sculptor): void {
  const y = 3.4;
  const [SKIN, SHADE] = [0xd8d0ba, 0xc2b99f];
  const shape: [number, number][] = [[7.9, 0.02], [7.75, 0.3], [7.3, 0.62], [6.6, 0.92], [5.6, 1.16], [4.4, 1.28], [3, 1.32], [1.5, 1.32], [0, 1.32], [-1.5, 1.32], [-3, 1.3], [-4.4, 1.2], [-5.6, 1.0], [-6.8, 0.68], [-7.6, 0.38], [-8, 0.06], [-8.02, 0.01]];
  s.tube(shape.map(([z, r]): Ring => ({ at: [0, y, z], r: [r, r] })), { ...plain('gun', 0), colour: (angle, ring) => (Math.round((angle * 16) / (2 * Math.PI)) % 2 ? SKIN : ring % 2 ? SHADE : 0xccc4ac), sides: 16 });
  // two bands in the colour of the side
  for (const [from, to, r] of [[4.3, 3.5, 1.325], [-3.1, -3.7, 1.305]] as const) s.tube([{ at: [0, y, from], r: [r, r] }, { at: [0, y, to], r: [r + 0.01, r + 0.01] }], { ...plain('gun', 0xffffff), team: true, sides: 16 });
  // fins with rudders
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const at = (out: number, z: number, thick: number): P3 => [dx * out + (dx ? 0 : thick), y + dy * out + (dx ? thick : 0), z];
    for (const thick of [-0.03, 0.03]) {
      const fin: [P3, P3, P3, P3] = [at(0.85, -5.3, thick), at(1.65, -6.5, thick), at(1.65, -7.5, thick), at(0.35, -7.5, thick)];
      for (const corners of [fin, [fin[1], fin[0], fin[3], fin[2]] as [P3, P3, P3, P3]]) s.face(corners, plain('gun', SHADE));
    }
    const rudder: [P3, P3, P3, P3] = [at(0.4, -7.52, 0), at(1.65, -7.52, 0), at(1.5, -8.15, 0), at(0.4, -8.15, 0)];
    for (const corners of [rudder, [rudder[1], rudder[0], rudder[3], rudder[2]] as [P3, P3, P3, P3]]) s.face(corners, { ...plain('gun', 0xffffff), team: true });
  }
  // the walk between the gondolas, and those with their struts
  beam(s, [0, y - 1.36, 3.4], [0, y - 1.36, -4.2], 0.13, 0.09, 0x8f876f);
  for (const z of [2.75, -3.25]) {
    const ribs: [number, number, number][] = [[-1.05, 0.1, 0.16], [-0.85, 0.34, 0.04], [0, 0.4, 0], [0.85, 0.34, 0.04], [1.1, 0.08, 0.2]];
    const outer = { ...plain('gun', 0x7c5a36) };
    for (let i = 0; i + 1 < ribs.length; i++) {
      const [[z0, w0, k0], [z1, w1, k1]] = [ribs[i]!, ribs[i + 1]!];
      for (const side of [-1, 1]) {
        const wall: [P3, P3, P3, P3] = [[side * w0 * 0.75, k0, z + z0], [side * w1 * 0.75, k1, z + z1], [side * w1, 0.78, z + z1], [side * w0, 0.78, z + z0]];
        for (const corners of [wall, [wall[1], wall[0], wall[3], wall[2]] as [P3, P3, P3, P3]]) s.face(corners, outer);
      }
      const floor: [P3, P3, P3, P3] = [[-w0 * 0.75, k0, z + z0], [-w1 * 0.75, k1, z + z1], [w1 * 0.75, k1, z + z1], [w0 * 0.75, k0, z + z0]];
      for (const lift of [0, 0.24]) for (const corners of [floor, [floor[1], floor[0], floor[3], floor[2]] as [P3, P3, P3, P3]]) s.face(corners.map(([px, py, pz]): P3 => [px, py + lift, pz]) as [P3, P3, P3, P3], outer);
    }
    for (const side of [-1, 1]) for (const along of [-0.7, 0.7]) {
      beam(s, [side * 0.34, 0.76, z + along], [side * 0.55, y - 1.15, z + along], 0.02, 0.02, 0x9aa0a3);
      beam(s, [side * 0.34, 0.76, z + along], [side * 0.5, y - 1.18, z - along], 0.006, 0.006, 0x55504a);
    }
    // the engine with its pipe, and the shaft to the propeller
    block(s, [-0.16, 0.3, z - 0.75], [0.16, 0.86, z - 0.25], plain('gun', 0x4f565b));
    for (const along of [-0.62, -0.5, -0.38]) block(s, [-0.07, 0.86, z + along - 0.04], [0.07, 0.98, z + along + 0.04], plain('gun', 0x8b9195));
    beam(s, [0, 0.75, z - 0.7], [0, 0.75, z - 1.13], 0.02, 0.02, 0x3d4246);
    for (const side of [-1, 1]) s.tube([{ at: [0, 0.75, z - 1.13], r: [0.05, 0.03] }, { at: [0, 0.75 + side * 0.3, z - 1.13], r: [0.08, 0.02] }, { at: [0, 0.75 + side * 0.66, z - 1.13], r: [0.075, 0.014] }, { at: [0, 0.75 + side * 0.7, z - 1.13], r: [0.004, 0.004] }], { ...plain(z > 0 ? 'front' : 'back', 0x7d4a25), sides: 6 });
  }
}

/** The cart with the winch, the rope, the basket and the envelope; `kite` is the long one with a sack of wind at its back that stands quietly in a breeze. */
function balloon(s: Sculptor, kite: boolean): void {
  for (const [on, z] of [['front', 0.8], ['back', -0.8]] as const) {
    beam(s, [-0.62, 0.4, z], [0.62, 0.4, z], 0.035, 0.035, WOOD, on);
    for (const x of [-0.56, 0.56]) {
      const rim = (i: number): P3 => [x, 0.4 + Math.cos((i * Math.PI) / 6) * 0.36, z + Math.sin((i * Math.PI) / 6) * 0.36];
      for (let i = 0; i < 12; i++) beam(s, rim(i), rim(i + 1), 0.03, 0.03, 0x4a4037, on);
      for (let i = 0; i < 6; i++) beam(s, rim(i), rim(i + 6), 0.016, 0.016, 0x7d5732, on);
    }
  }
  block(s, [-0.46, 0.6, -1.25], [0.46, 0.68, 1.25], plain('gun', 0x6d5a3c));
  for (const side of [-1, 1]) block(s, [side * 0.46 - 0.02, 0.6, -1.25], [side * 0.46 + 0.02, 0.8, 1.25], { ...plain('gun', 0xffffff), team: true });
  // winch, its crank, and bags of sand
  for (const side of [-1, 1]) block(s, [side * 0.3 - 0.03, 0.68, -0.6], [side * 0.3 + 0.03, 1.12, -0.1], plain('gun', 0x4f565b));
  s.tube([-0.27, -0.27, -0.22, -0.22, 0.22, 0.22, 0.27, 0.27].map((x, i): Ring => ({ at: [x, 0.95, -0.35], r: [0, 7].includes(i) ? [0.01, 0.01] : [1, 6].includes(i) || [2, 5].includes(i) ? [0.2, 0.2] : [0.13, 0.13] })), { ...plain('gun', 0xa58a58), sides: 10 });
  beam(s, [0.3, 0.95, -0.35], [0.5, 0.95, -0.35], 0.018, 0.018, 0x3d4246);
  beam(s, [0.5, 0.95, -0.35], [0.5, 1.2, -0.35], 0.018, 0.018, 0x3d4246);
  for (const [x, z] of [[-0.25, 0.5], [0.05, 0.55], [0.28, 0.45], [-0.1, 0.9], [0.2, 0.92]] as const) s.tube([{ at: [x, 0.68, z], r: [0.1, 0.08] }, { at: [x, 0.8, z], r: [0.12, 0.1] }, { at: [x, 0.92, z], r: [0.03, 0.03] }], { ...plain('gun', 0xb9a57c), sides: 7 });
  for (const x of [-0.36, 0.36]) beam(s, [x, 0.66, 1.25], [x, 1.05, 2.75], 0.026, 0.035, WOOD);
  // the rope and everything on it
  const z = -0.35;
  const on = (colour: number) => plain('arm', colour);
  beam(s, [0, 0.95, z], [0, BASKET, z], 0.012, 0.012, 0x6b5a3a, 'arm');
  const wicker = (_: number, ring: number) => (ring % 2 ? 0x8d6536 : 0xa87b45);
  s.tube([[0, 0.02], [0, 0.4], [0.16, 0.42], [0.32, 0.43], [0.48, 0.44], [0.64, 0.45], [0.82, 0.47], [0.86, 0.47], [0.86, 0.4], [0.1, 0.36], [0.1, 0.01]].map(([up, r]): Ring => ({ at: [0, BASKET - 0.06 + up!, z], r: [r!, r! * 0.85] })), { ...on(0), colour: wicker, sides: 12 });
  const [low, middle, wide] = [BASKET + 2.5, BASKET + 4.55, 2.05];
  for (let i = 0; i < 8; i++) {
    const [dx, dz] = [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)];
    beam(s, [dx * 0.44, BASKET + 0.8, z + dz * 0.38], [dx * 0.3, low - 0.2, z + dz * 0.3], 0.01, 0.01, 0x6b5a3a, 'arm');
    beam(s, [dx * 0.3, low - 0.2, z + dz * 0.3], [dx * wide * (kite ? 0.62 : 0.93), middle - 0.5, z + dz * wide * 0.93], 0.009, 0.009, 0x6b5a3a, 'arm');
  }
  const [PALE, DARK] = [0xe2cf9c, 0xc9b27a];
  const gores = (angle: number) => (Math.round((angle * 16) / (2 * Math.PI)) % 2 ? PALE : DARK);
  if (kite) {
    // the long one points its nose into the wind and up
    const [ay, az] = [0.34, 0.94];
    const along = (k: number): P3 => [0, middle + k * ay, z + k * az];
    s.tube([[-3.1, 0.02], [-3, 0.6], [-2.6, 1.1], [-1.8, 1.4], [0, 1.45], [1.8, 1.4], [2.6, 1.1], [3, 0.6], [3.1, 0.02]].map(([k, r]): Ring => ({ at: along(k!), r: [r!, r!] })), { ...on(0), colour: gores, sides: 16 });
    s.tube([{ at: along(0.35), r: [1.465, 1.465] }, { at: along(-0.35), r: [1.465, 1.465] }], { ...on(0xffffff), team: true, sides: 16 });
    // the steering sack
    s.tube([[0, middle - 1.75, z - 0.9, 0.08], [0, middle - 2, z - 1.7, 0.5], [0, middle - 1.75, z - 2.7, 0.62], [0, middle - 1.05, z - 3.35, 0.55], [0, middle - 0.75, z - 3.45, 0.05]].map(([x, py, pz, r]): Ring => ({ at: [x!, py!, pz!], r: [r!, r!] })), { ...on(0xb8a26c), sides: 10 });
    return;
  }
  const rings: Ring[] = [{ at: [0, low - 0.45, z], r: [0.12, 0.12] }, { at: [0, low - 0.1, z], r: [0.2, 0.2] }];
  for (let i = 1; i <= 11; i++) {
    const angle = (i / 12) * Math.PI;
    // drawn out towards the neck like a pear
    rings.push({ at: [0, middle - Math.cos(angle) * wide * (angle < Math.PI / 2 ? 1.02 : 1), z], r: [Math.sin(angle) * wide, Math.sin(angle) * wide] });
  }
  rings.push({ at: [0, middle + wide, z], r: [0.01, 0.01] });
  s.tube(rings, { ...on(0), colour: gores, sides: 16 });
  s.tube([-0.22, 0.22].map((k): Ring => ({ at: [0, middle + k, z], r: [wide * 1.005, wide * 1.005] })), { ...on(0xffffff), team: true, sides: 16 });
}

const aircraft = (civ: string): [string, FigureSpec][] => [
  [`monoplane_${civ}`, { fighting: 'cannon', machine: 'plane', sculpt: (s) => { aviator(s); monoplane(s); } }],
  [`airship_${civ}`, { fighting: 'cannon', machine: 'airship', sculpt: (s) => { crewOf(s, civ); airship(s); } }],
  [`balloon_${civ}`, { fighting: 'cannon', machine: 'balloon', sculpt: (s) => { crewOf(s, civ); horse(s, 0x6f4a2c, 0x2b1a10); balloon(s, civ === 'habsburg' || civ === 'sweden'); } }],
];

type Instrument = 'pipes' | 'drum' | 'davul' | 'trumpet' | 'horn' | 'carnyx';
/** A bag under the left arm, its pipes over the shoulder, and the one with the holes before the body. */
function bagpipe(s: Sculptor): void {
  const dark = { on: 'gear', prop: true, fabric: 'plain', colour: 0x2f2018, sides: 6 } as const;
  const ivory = { ...dark, colour: 0xe9dfc4 };
  s.tube([{ at: [0.15, 1.13, 0.27], r: [0.02, 0.02] }, { at: [0.17, 1.17, 0.21], r: [0.075, 0.07] }, { at: [0.2, 1.21, 0.1], r: [0.105, 0.1] }, { at: [0.225, 1.23, -0.02], r: [0.085, 0.08] }, { at: [0.23, 1.24, -0.1], r: [0.015, 0.015] }], { ...team(), on: 'gear', prop: true, sides: 10 });
  // into the mouth
  s.tube([{ at: [0.17, 1.25, 0.17], r: [0.014, 0.014] }, { at: [0.02, 1.575, 0.135], r: [0.009, 0.009] }], dark);
  s.tube([{ at: [0.15, 1.14, 0.25], r: [0.013, 0.013] }, { at: [0.02, 1.12, 0.29], r: [0.013, 0.013] }, { at: [0, 0.9, 0.34], r: [0.017, 0.017] }, { at: [0, 0.87, 0.345], r: [0.027, 0.027] }], dark);
  for (const [x, top, z] of [[0.3, 2.02, -0.2], [0.22, 1.84, -0.13]] as const) {
    const from: P3 = [0.19, 1.29, 0.1];
    const along = (k: number): P3 => [from[0] + (x - from[0]) * k, from[1] + (top - from[1]) * k, from[2] + (z - from[2]) * k];
    s.tube([{ at: along(0), r: [0.014, 0.014] }, { at: along(0.5), r: [0.016, 0.016] }, { at: along(0.52), r: [0.022, 0.022] }, { at: along(0.93), r: [0.02, 0.02] }, { at: along(1), r: [0.028, 0.028] }], dark);
    for (const k of [0.5, 0.95]) s.tube([{ at: along(k), r: [0.027, 0.027] }, { at: along(k + 0.03), r: [0.027, 0.027] }], ivory);
  }
}

/** Hung from the neck, a little tilted; the large one of the Ottomans lies crosswise. */
function drum(s: Sculptor, large: boolean): void {
  const at = (x: number, y: number, z: number): P3 => [x, y, z];
  const skin = { on: 'gear', prop: true, fabric: 'plain', colour: 0xece0c4, sides: 14 } as const;
  const [low, high, r] = large ? [at(0.0, 0.78, 0.36), at(0.05, 1.1, 0.33), 0.25] : [at(0.02, 0.8, 0.31), at(0.05, 1.09, 0.29), 0.175];
  const mix = (k: number): P3 => [low[0] + (high[0] - low[0]) * k, low[1] + (high[1] - low[1]) * k, low[2] + (high[2] - low[2]) * k];
  s.tube([{ at: mix(0.02), r: [r, r] }, { at: mix(0.98), r: [r, r] }], { ...team(), on: 'gear', prop: true, sides: 14 });
  for (const [a, b] of [[0, 0.13], [0.87, 1]] as const) s.tube([{ at: mix(a), r: [r + 0.012, r + 0.012] }, { at: mix(b), r: [r + 0.012, r + 0.012] }], { ...skin, colour: large ? 0x8a4a2a : WOOD });
  for (const k of [-0.005, 1.005]) s.tube([{ at: mix(k), r: [r * 0.97, r * 0.97] }, { at: mix(k + (k > 0.5 ? 0.012 : -0.012)), r: [0.004, 0.004] }], skin);
  // the cords that stretch it, up and down
  for (let i = 0; i < 12; i++) {
    const rim = (n: number, k: number): P3 => { const c = mix(k), a = (n * Math.PI) / 6; return [c[0] + Math.sin(a) * (r + 0.006), c[1], c[2] + Math.cos(a) * (r + 0.006)]; };
    s.bar(rim(i, i % 2 ? 0.12 : 0.88), rim(i + 1, i % 2 ? 0.88 : 0.12), 0.007, 0.007, { ...skin, colour: 0xf4ecd8 });
  }
  const strap = { on: 'chest', fabric: 'plain', colour: large ? 0x7a3b22 : 0xf0e6d0 } as const;
  s.bar([-0.1, 1.45, 0.09], [0.0, 1.12, 0.17], 0.035, 0.01, strap);
  s.bar([0.11, 1.45, 0.09], [0.08, 1.12, 0.17], 0.035, 0.01, strap);
  for (const [bone, x] of [['handR', -0.23], ['handL', 0.23]] as const) {
    const stick = { on: bone, prop: true, fabric: 'plain', colour: WOOD, sides: 5 } as const;
    s.tube([{ at: [x, 0.86, -0.05], r: [0.009, 0.009] }, { at: [x * 0.86, 0.8, 0.22], r: [0.008, 0.008] }, { at: [x * 0.85, 0.795, 0.245], r: [large ? 0.03 : 0.015, large ? 0.03 : 0.015] }, { at: [x * 0.84, 0.79, 0.265], r: [0.004, 0.004] }], stick);
  }
}

/** Long and straight, with a cloth in the colour of the side. */
function trumpet(s: Sculptor): void {
  const brass = { on: 'gear', prop: true, fabric: 'steel', colour: 0xe0b23c, sides: 8 } as const;
  const [from, to]: P3[] = [[0, 1.585, 0.135], [0, 1.68, 1.02]];
  const along = (k: number): P3 => [0, from![1] + (to![1] - from![1]) * k, from![2] + (to![2] - from![2]) * k];
  s.tube([{ at: along(0), r: [0.02, 0.02] }, { at: along(0.03), r: [0.01, 0.01] }, { at: along(0.8), r: [0.014, 0.014] }, { at: along(0.93), r: [0.035, 0.035] }, { at: along(1), r: [0.07, 0.07] }], brass);
  for (const k of [0.3, 0.62]) s.tube([{ at: along(k), r: [0.022, 0.022] }, { at: along(k + 0.03), r: [0.022, 0.022] }], brass);
  const cloth = { ...team(), on: 'gear', prop: true } as const;
  s.bar([0, along(0.5)[1] - 0.02, along(0.5)[2]], [0, along(0.5)[1] - 0.36, along(0.5)[2]], 0.012, 0.3, cloth);
  s.bar([0, along(0.5)[1] - 0.355, along(0.5)[2]], [0, along(0.5)[1] - 0.39, along(0.5)[2]], 0.014, 0.3, { ...cloth, team: false, colour: 0xe0b23c });
}

/** From an ox, bound with bronze. */
function blowingHorn(s: Sculptor): void {
  const skin = { on: 'gear', prop: true, fabric: 'plain', sides: 8 } as const;
  const rings: Ring[] = [[0, 1.58, 0.135, 0.014], [0, 1.545, 0.24, 0.02], [0, 1.54, 0.36, 0.031], [0, 1.585, 0.47, 0.044], [0, 1.68, 0.55, 0.058]].map(([x, y, z, r]) => ({ at: [x!, y!, z!] as P3, r: [r!, r!] as [number, number] }));
  s.tube(rings, { ...skin, colour: (_, k) => (k < 2 ? 0x3a2c20 : k < 3 ? 0x8f7550 : 0xd8c69c) });
  s.tube([{ at: [0, 1.665, 0.538], r: [0.062, 0.062] }, { at: [0, 1.7, 0.565], r: [0.067, 0.067] }], { ...skin, fabric: 'steel', colour: BRONZE });
  s.tube([{ at: [0, 1.543, 0.33], r: [0.034, 0.034] }, { at: [0, 1.544, 0.36], r: [0.036, 0.036] }], { ...skin, fabric: 'steel', colour: BRONZE });
}

/** The war horn of the Celts: it rises high above the ranks and ends in the head of a boar. One was found at Deskford in Scotland. */
function carnyx(s: Sculptor): void {
  const bronze = { on: 'gear', prop: true, fabric: 'steel', colour: 0xc8964a, sides: 8 } as const;
  s.tube([{ at: [0, 1.582, 0.135], r: [0.016, 0.016] }, { at: [0, 1.545, 0.26], r: [0.014, 0.014] }, { at: [0, 1.55, 0.4], r: [0.017, 0.017] }, { at: [0, 1.66, 0.49], r: [0.02, 0.02] }, { at: [0, 2.3, 0.52], r: [0.027, 0.027] }, { at: [0, 2.43, 0.56], r: [0.034, 0.034] }], bronze);
  s.tube([{ at: [0, 2.4, 0.5], r: [0.04, 0.05] }, { at: [0, 2.47, 0.58], r: [0.062, 0.066] }, { at: [0, 2.47, 0.7], r: [0.046, 0.045] }, { at: [0, 2.46, 0.81], r: [0.034, 0.03] }, { at: [0, 2.46, 0.83], r: [0.026, 0.024] }], bronze);
  s.tube([{ at: [0, 2.41, 0.6], r: [0.036, 0.018] }, { at: [0, 2.35, 0.76], r: [0.02, 0.012] }], bronze);
  for (const x of [-1, 1]) {
    s.tube([{ at: [x * 0.045, 2.5, 0.54], r: [0.024, 0.012] }, { at: [x * 0.085, 2.6, 0.5], r: [0.004, 0.004] }], bronze);
    s.bar([x * 0.048, 2.495, 0.63], [x * 0.052, 2.495, 0.645], 0.018, 0.018, { ...bronze, fabric: 'plain', colour: 0xa8281e });
  }
  for (let i = 0; i < 5; i++) s.bar([0, 2.5 - i * 0.045, 0.52 - i * 0.012], [0, 2.56 - i * 0.045, 0.46 - i * 0.012], 0.01, 0.035, bronze);
}

const PLAYS: Record<Instrument, [Fighting, (s: Sculptor) => void]> = {
  pipes: ['pipes', bagpipe], drum: ['drum', (s) => drum(s, false)], davul: ['drum', (s) => drum(s, true)], trumpet: ['trumpet', trumpet], horn: ['trumpet', blowingHorn], carnyx: ['carnyx', carnyx],
};
/** In a coat of the side's colour, so that his own men find him. */
const musician = (instrument: Instrument, wears: (s: Sculptor) => void): FigureSpec => ({ fighting: PLAYS[instrument][0], sculpt: (s) => { wears(s); PLAYS[instrument][1](s); } });
const tabard = (hose: number, hair: number, beard: boolean, hat: (s: Sculptor) => void, sleeves: Skin = team(0xd4d4d4)) => (s: Sculptor): void => {
  legs(s, hose, 0x3f2c1c);
  trunk(s, team(), 1.06);
  skirt(s, team(0xe8e8e8), 0.3, 1.1);
  belt(s);
  arms(s, sleeves, sleeves, 1.08);
  head(s, hair, beard);
  hat(s);
};
/** Bare legs, a saffron shirt and the mantle over the shoulder. */
const gael = (hair: number, hat: (s: Sculptor) => void) => (s: Sculptor): void => {
  legs(s, 0xc99a76, 0x4a3220);
  trunk(s, cloth(SAFFRON), 1.06);
  skirt(s, team(), 0.42, 1.14);
  belt(s);
  s.tube([{ at: [0, 1.36, 0], r: [0.212, 0.143] }, { at: [0, 1.44, 0], r: [0.2, 0.135] }, { at: [0, 1.49, -0.01], r: [0.12, 0.1] }], { ...team(), on: 'chest', sides: 12 });
  arms(s, cloth(SAFFRON), { fabric: 'plain', colour: SKIN }, 1.1);
  head(s, hair, false);
  hat(s);
};
const MUSICIANS: Record<string, FigureSpec> = {
  england: musician('trumpet', tabard(0x8a3a30, HAIR[1]!, false, (s) => beret(s, cloth(0x2c2a30)))),
  france: musician('trumpet', tabard(0xd8d0bc, HAIR[0]!, false, (s) => beret(s, team(0xc8c8c8)))),
  poland: musician('trumpet', tabard(0x7c3a34, 0x9a7440, false, (s) => hood(s, cloth(0xb5a27c)))),
  swiss: musician('drum', (s) => { legs(s, 0xb8b0a0, 0x3f2c1c); breeches(s, team(0xe0e0e0)); trunk(s, team(), 1.08); cross(s, 0.146); belt(s); arms(s, team(0xe4e4e4), cloth(LINEN), 1.16); head(s, HAIR[2]!, false); beret(s, cloth(0x8c2a22)); }),
  habsburg: musician('drum', (s) => { legs(s, 0xd8d0bc, 0x3f2c1c); breeches(s, team()); trunk(s, team(0xd4d4d4), 1.1); belt(s); arms(s, team(), cloth(0xe9c04a), 1.22); head(s, HAIR[1]!, true); beret(s, cloth(0x2f3a34)); }),
  hussites: musician('drum', (s) => { legs(s, 0x5f5344, LEATHER); trunk(s, team(), 1.08); skirt(s, team(0xe4e4e4), 0.32, 1.08); belt(s); arms(s, team(), cloth(LINEN), 1.1); head(s, HAIR[0]!, true); hood(s, cloth(0x6b5a3c)); }),
  sweden: musician('drum', (s) => { legs(s, 0xb5a27c, 0x3f2c1c); trunk(s, team(), 1.08); skirt(s, team(), 0.26, 1.08); belt(s); arms(s, team(), cloth(YELLOW), 1.1); head(s, FLAX, false); plumedHat(s, 0x5a4a3a); }),
  ottomans: musician('davul', (s) => { legs(s, 0xcbbf9f, 0x8c3a22); breeches(s, cloth(0xcbbf9f)); kaftan(s, team(), 0.4); arms(s, team(), cloth(LINEN), 1.1); head(s, HAIR[2]!, true); turban(s, cloth(0xefe8d8)); }),
  scots: musician('pipes', gael(0x8a4a22, (s) => flatCap(s, cloth(0x2f3f5c), cloth(0x24304a)))),
  irish: musician('pipes', gael(0x6b3a1e, () => {})),
  picts: musician('carnyx', (s) => { legs(s, 0x5f5140, 0x3f2c1c); trunk(s, painted, 1.06); skirt(s, team(), 0.34, 1.08); belt(s); s.bar([-0.13, 1.42, 0.125], [0.12, 1.1, 0.15], 0.09, 0.014, { ...team(), on: 'chest' }); arms(s, painted, { fabric: 'plain', colour: SKIN }, 1.1); torque(s); head(s, 0x8a4a22, false); }),
  vikings: musician('horn', (s) => { legs(s, 0x6b5a45, 0x3f2c1c); trunk(s, team(), 1.08); skirt(s, team(0xe0e0e0), 0.34, 1.08); belt(s); arms(s, team(), cloth(0x7d6a4c), 1.08); head(s, 0xa86a2e, true); }),
  saxons: musician('horn', (s) => { legs(s, 0x7c7a4a, 0x3f2c1c); trunk(s, team(), 1.06); skirt(s, team(0xe0e0e0), 0.36, 1.1); belt(s); arms(s, team(0xd8d8d8), cloth(LINEN), 1.06); head(s, HAIR[1]!, false); hood(s, cloth(0x6d6238)); }),
};

export const OWN_FIGURES: Record<string, FigureSpec> = {
  ...Object.fromEntries(Object.entries(MUSICIANS).map(([civ, spec]) => [`musician_${civ}`, spec])),
  woman_england: countrywoman({ gown: 0x66774f, apron: 0xddd3bb, head: 'straw' }),
  woman_france: countrywoman({ gown: 0x55698a, apron: 0xddd3bb, head: 'veil' }),
  woman_habsburg: countrywoman({ gown: 0x7c4638, apron: 0xd6ccb4, head: 'veil' }),
  woman_swiss: countrywoman({ gown: 0x4f5b4a, apron: 0xddd3bb, head: 'braids', hair: 0x7a5230 }),
  woman_hussites: countrywoman({ gown: 0x6d5a46, apron: 0xcfc3a6, head: 'kerchief' }),
  woman_poland: countrywoman({ gown: 0x8a4434, apron: 0xe2d9c2, head: 'braids', hair: 0x9a7440 }),
  woman_sweden: countrywoman({ gown: 0x546a80, apron: 0xddd3bb, head: 'kerchief', hair: 0xb08d55 }),
  woman_scots: countrywoman({ gown: 0x6a5a4c, apron: 0xbfb294, head: 'veil', shawl: 0x5a6b4c }),
  woman_irish: countrywoman({ gown: 0x5c7048, head: 'loose', hair: 0x8a4726, shawl: 0x7a4a36 }),
  woman_ottomans: countrywoman({ gown: 0x8c5a44, apron: 0xc9a86a, head: 'veil', hair: HAIR[2]! }),
  woman_picts: countrywoman({ gown: 0x746040, head: 'loose', hair: 0x7c4224, shawl: 0x4f6470 }),
  woman_vikings: countrywoman({ gown: 0x46606e, head: 'braids', hair: 0xb48f56, brooches: true }),
  woman_saxons: countrywoman({ gown: 0x86693c, head: 'veil', hair: HAIR[1]! }),
  hero_sweden: gustavus(),
  ...Object.fromEntries(Object.entries(GENERALS).map(([civ, spec]) => [`general_${civ}`, spec])),
  marshal_france: napoleon(),
  marshal_england: wellington(),
  marshal_habsburg: archduke(),
  marshal_sweden: charles(),
  marshal_swiss: dufour(),
  citizen_sweden: citizen(0x6d7d8a, true),
  ...Object.fromEntries(Object.entries({ england: 0x5c6b3a, france: 0x5d6a74, swiss: 0x7a5a3c, habsburg: 0x6b6248, vikings: 0x6a5a48, saxons: 0x71713f, picts: 0x4f6350, scots: 0x59683f, irish: 0x4d6b45, sweden: 0x64705c, poland: 0x77604a, hussites: 0x6d6a55, ottomans: 0x8a6a4a }).map(([civ, coat]) => [`scout_${civ}`, scout(coat)])),
  monk_england: monk('black'), monk_france: monk('white'), monk_swiss: monk('black'), monk_habsburg: monk('brown'), monk_scots: monk('white'), monk_sweden: monk('grey'),
  monk_poland: monk('white'), monk_saxons: monk('brown'), monk_hussites: monk('preacher'), monk_ottomans: monk('dervish'),
  ...Object.fromEntries(Object.entries({ england: 0x86704e, france: 0x7d6650, swiss: 0x8a7448, habsburg: 0x7a6a50, vikings: 0x84694a, saxons: 0x8a7a4c, picts: 0x7c7252, scots: 0x74754f, irish: 0x7f7a4c, sweden: 0x74767a, poland: 0x8f6c4a, hussites: 0x7b6c54, ottomans: 0x9a7c56 }).map(([civ, coat]) => [`spy_${civ}`, spy(coat, civ === 'ottomans')])),
  druid_picts: druid(),
  druid_irish: druid(),
  bannerman_old: bannerman('old'),
  bannerman_late: bannerman('late'),
  bannerman_new: bannerman('new'),
  ...Object.fromEntries(Object.entries(INFANTRY).map(([civ, dress]): [string, FigureSpec] => [`bannerman_${civ}`, { fighting: 'pike', sculpt: (s) => dress(s) }])),
  bannerman_east: bannerman('east'),
  pikeman_sweden: swedishPikeman(),
  infantry_sweden: dalkarl(),
  archer_sweden: crossbowman(),
  cavalry_sweden: knight(0x7a5a3a, 0x2a1a10, false),
  gunner_sweden: swedishMusketeer(),
  cavalier_sweden: hakkapelit(),
  cannon_sweden: leatherGun(false),
  organ_gun_sweden: organGun(true),
  mortar_sweden: mortar(true),
  line_sweden: caroline(),
  hussar_sweden: dragoon(),
  fieldgun_sweden: leatherGun(true),
  horsegun_sweden: horseGun(leatherGun(true), 0x6a4a30, 0x20150d),
  liner_sweden: boat('warship', liner, navy),
  vasa_sweden: boat('warship', vasa),
  ram_sweden: engine('ram', ram, true),
  catapult_sweden: engine('thrower', catapult, true),
  siege_tower_sweden: engine('tower', siegeTower, true),
  hero_poland: jagiello(),
  citizen_poland: citizen(0x9a8560, true),
  pikeman_poland: polishSpearman(),
  infantry_poland: polishFootman(),
  archer_poland: crossbowman(),
  cavalry_poland: polishKnight(),
  horsearcher_poland: lithuanian(),
  gunner_poland: haiduk(),
  cavalier_poland: wingedHussar(),
  cannon_poland: cannon(true),
  organ_gun_poland: organGun(true),
  mortar_poland: mortar(true),
  ram_poland: engine('ram', ram, true),
  catapult_poland: engine('thrower', catapult, true),
  siege_tower_poland: engine('tower', siegeTower, true),
  hero_hussites: zizka(),
  citizen_hussites: citizen(0x7c6a4c, false),
  pikeman_hussites: hussiteSpearman(),
  infantry_hussites: flailman(),
  archer_hussites: hussiteCrossbowman(),
  gunner_hussites: handGunner(),
  wagon_hussites: warWagon(),
  cannon_hussites: cannon(false),
  organ_gun_hussites: organGun(false),
  ram_hussites: engine('ram', ram, false),
  catapult_hussites: engine('thrower', catapult, false),
  siege_tower_hussites: engine('tower', siegeTower, false),
  hero_ottomans: suleyman(),
  citizen_ottomans: ottomanPeasant(),
  infantry_ottomans: azab(),
  archer_ottomans: ottomanArcher(),
  cavalry_ottomans: sipahi(),
  horsearcher_ottomans: akinci(),
  guard_ottomans: janissary(),
  cannon_ottomans: cannon(false),
  organ_gun_ottomans: organGun(false),
  mortar_ottomans: mortar(false),
  galley_ottomans: boat('galley', galley, levend),
  ram_ottomans: engine('ram', ram, false),
  catapult_ottomans: engine('thrower', catapult, false),
  siege_tower_ottomans: engine('tower', siegeTower, false),
  hero_irish: brian(),
  citizen_irish: citizen(0x7a7048, false),
  pikeman_irish: irishSpearman(),
  infantry_irish: irishAxeman(),
  archer_irish: kern(),
  guard_irish: irishGuard(),
  transport_irish: boat('cog', (s) => longship(s, 0.86, false, false), rower),
  warship_irish: boat('warship', (s) => longship(s, 0.98, false, true), rower),
  hero_scots: bruce(),
  wallace_scots: wallace(),
  citizen_scots: citizen(0x7d7466, false),
  pikeman_scots: scotsSpearman(),
  infantry_scots: highlander(),
  archer_scots: hunter(quilted, 0x9c5426),
  cavalry_scots: hobelar(),
  gunner_scots: gunner(true),
  guard_scots: claymore(),
  cannon_scots: cannon(true),
  organ_gun_scots: organGun(true),
  mortar_scots: mortar(true),
  ram_scots: engine('ram', ram, true),
  catapult_scots: engine('thrower', catapult, true),
  siege_tower_scots: engine('tower', siegeTower, true),
  hero_england: king(),
  hero_france: maid(),
  citizen_england: citizen(0x8a6a45, true),
  citizen_france: citizen(0x9a8f7c, false),
  archer_england: archer(),
  archer_france: crossbowman(),
  infantry_england: swordsman(false),
  infantry_france: swordsman(true),
  cavalry_england: knight(0x6a3f22, 0x2b1a10, false),
  cavalry_france: knight(0xb9b2a6, 0x6e675d, true),
  line_england: lineSoldier(false),
  line_france: lineSoldier(true),
  crossbow_england: paviseman(0x8a7355, 0x574a44, HAIR[1]!, 0xf0ead8, 0xc9a23c),
  crossbow_france: paviseman(0xb5aa8c, 0x4a4650, HAIR[2]!, 0xe6c04a, 0xe6c04a),
  crossbow_swiss: paviseman(0x9a8a6a, 0x6a4a3a, HAIR[0]!, 0xf0ead8, 0xf0ead8),
  crossbow_habsburg: paviseman(0x7d6f58, 0x3f3a36, HAIR[1]!, 0xf0ead8, 0x2a2624),
  crossbow_poland: paviseman(0xa89066, 0x5a4a3c, HAIR[2]!, 0xf0ead8, 0xc9a23c),
  crossbow_scots: paviseman(0x8c8468, 0x4a5240, HAIR[2]!, 0xf0ead8, 0xf0ead8),
  crossbow_hussites: paviseman(0xb9a077, 0x4f4a40, HAIR[1]!, 0x2f2a26, 0xe6b93c),
  grenadier_england: grenadier((s) => { uniform(s, team(), 0xd9b44a, 0x9b9a96, 0x2b2827); head(s, HAIR[1]!, false); }, (s) => mitre(s, 0x9c2f28, 0xe0b23c)),
  grenadier_france: grenadier((s) => { uniform(s, team(), 0xb93a30, 0xefe9dc, 0x1f1c1b); head(s, HAIR[2]!, true); }, bearskin),
  grenadier_sweden: grenadier((s) => carolineCoat(s), (s) => mitre(s, YELLOW, YELLOW)),
  grenadier_habsburg: grenadier((s) => { whiteCoat(s); head(s, HAIR[1]!, true); }, bearskin),
  dragoon_england: mountedMusket(0x5a3a22, 0x1c130d, (s) => { uniform(s, team(), 0xe4ddcc, 0xc9b88c, 0x1f1c1b, 0.24); head(s, HAIR[1]!, false); }, (s) => tricorne(s)),
  dragoon_france: mountedMusket(0x8a5a34, 0x2b1a10, (s) => { uniform(s, team(), 0xb93a30, 0xd9cba4, 0x1f1c1b, 0.24); head(s, HAIR[0]!, true); }, (s) => tricorne(s, 0xe0b23c)),
  dragoon_sweden: mountedMusket(0x6a4a30, 0x20150d, (s) => carolineCoat(s), (s) => tricorne(s, YELLOW)),
  dragoon_habsburg: mountedMusket(0x3d2a1e, 0x140e0a, (s) => { whiteCoat(s); head(s, HAIR[2]!, true); }, (s) => tricorne(s)),
  dragoon_poland: mountedMusket(0x9a7048, 0x3a2414, (s) => { uniform(s, team(), 0xe4ddcc, 0x8a6a42, 0x2a1d14, 0.24); sash(s, cloth(0xd9b44a)); head(s, HAIR[2]!, true); }, (s) => tricorne(s, 0xe0b23c)),
  rifleman_england: greenJacket(),
  guard_france: oldGuard(),
  hussar_england: lightRider(false),
  hussar_france: lightRider(true),
  fieldgun_england: lightGun(false),
  horsegun_england: horseGun(lightGun(false), 0x5a3a22, 0x1c130d),
  fieldgun_france: lightGun(true),
  horsegun_france: horseGun(lightGun(true), 0x8a5a34, 0x2b1a10),
  line_habsburg: austrian(),
  rifleman_habsburg: tyrolean(),
  hussar_habsburg: lightRider(true, true),
  fieldgun_habsburg: lightGun(true, true),
  horsegun_habsburg: horseGun(lightGun(true, true), 0x3d2a1e, 0x140e0a),
  liner_england: boat('warship', liner, navy),
  liner_france: boat('warship', liner, navy),
  liner_habsburg: boat('warship', liner, navy),
  line_swiss: militiaman(),
  rifleman_swiss: swissMarksman(),
  grenadier_swiss: grenadier((s) => { militia(s); head(s, HAIR[2]!, true); }, bearskin),
  fieldgun_swiss: lightGun(true, true, swissGunner),
  horsegun_swiss: horseGun(lightGun(true, true, swissGunner), 0x6b4a30, 0x20150d),
  liner_swiss: boat('warship', liner, navy),
  ...Object.fromEntries(Object.entries({ england: 0x8a7d52, france: 0x7f8d94, habsburg: 0x6d7a5a, sweden: 0x5f7276, swiss: 0x6f7a72 }).flatMap(([civ, paint]) => [
    [`fusilier_${civ}`, fusilier(civ)], [`cyclist_${civ}`, cyclist(civ)], [`maxim_${civ}`, maxim(civ, paint)], [`quickgun_${civ}`, quickGun(civ, paint)], [`skygun_${civ}`, skyGun(civ, paint)], [`howitzer_${civ}`, howitzer(civ, paint)], [`ambulance_${civ}`, ambulance(civ)], [`searchlight_${civ}`, searchlight(civ, paint)], [`armoured_car_${civ}`, carOf(civ, paint)], [`cruiser_${civ}`, boat('warship', cruiser, () => {})], [`minelayer_${civ}`, boat('warship', minelayer, bluejacket)], [`torpedo_boat_${civ}`, boat('warship', torpedoBoat, bluejacket)], [`submarine_${civ}`, boat('warship', submarine, () => {})], ...aircraft(civ),
  ])),
  gunner_england: gunner(false),
  gunner_france: gunner(true),
  cavalier_england: cavalier(0x3d2a1e, 0x1c130d, false),
  cavalier_france: cavalier(0x8a5a34, 0xd9c49a, true),
  cannon_england: cannon(false),
  organ_gun_england: organGun(false),
  mortar_england: mortar(false),
  cannon_france: cannon(true),
  organ_gun_france: organGun(true),
  mortar_france: mortar(true),
  ram_england: engine('ram', ram, false),
  ram_france: engine('ram', ram, true),
  catapult_england: engine('thrower', catapult, false),
  catapult_france: engine('thrower', catapult, true),
  trebuchet_england: engine('trebuchet', trebuchet, false),
  ballista_france: engine('ballista', ballista, true),
  siege_tower_england: engine('tower', siegeTower, false),
  siege_tower_france: engine('tower', siegeTower, true),
  ...Object.fromEntries(['england', 'france', 'swiss', 'habsburg', 'scots', 'ottomans', 'hussites', 'poland', 'sweden'].map((civ) => [`fishing_boat_${civ}`, boat('boat', fishingBoat, fisherman)])),
  ...Object.fromEntries(['england', 'france', 'swiss', 'habsburg', 'scots', 'ottomans', 'hussites', 'poland', 'sweden'].flatMap((civ) => [[`transport_${civ}`, boat('cog', cog)], [`warship_${civ}`, boat('warship', warship)], [`carrack_${civ}`, boat('warship', carrack)], [`fireship_${civ}`, boat('cog', fireship)]])),
  hero_swiss: winkelried(),
  tell_swiss: tell(),
  bubenberg_swiss: bubenberg(),
  royaume_swiss: countrywoman({ gown: 0x7a2f2a, apron: 0xe9e2d0, hair: 0x8a8378, head: 'veil', pot: true }),
  citizen_swiss: herdsman(),
  pikeman_swiss: pikeman(),
  infantry_swiss: halberdier(),
  archer_swiss: swissCrossbowman(),
  guard_swiss: guard(),
  gunner_swiss: gunner(true),
  cannon_swiss: cannon(true),
  organ_gun_swiss: organGun(true),
  hero_habsburg: leopold(),
  citizen_habsburg: citizen(0x8a7350, false),
  infantry_habsburg: footman(),
  footknight_habsburg: footKnight(),
  archer_habsburg: habsburgCrossbowman(),
  cavalry_habsburg: habsburgKnight(),
  gunner_habsburg: gunner(false),
  guard_habsburg: lansquenet(),
  cavalier_habsburg: cavalier(0x2f2622, 0x14100d, false),
  cannon_habsburg: cannon(false),
  organ_gun_habsburg: organGun(false),
  mortar_habsburg: mortar(false),
  ram_habsburg: engine('ram', ram, false),
  catapult_habsburg: engine('thrower', catapult, false),
  siege_tower_habsburg: engine('tower', siegeTower, false),
  ram_swiss: engine('ram', ram, true),
  catapult_swiss: engine('thrower', catapult, true),
  siege_tower_swiss: engine('tower', siegeTower, true),
  ...Object.fromEntries(['vikings', 'saxons', 'picts', 'irish'].flatMap((civ) => [[`fishing_boat_${civ}`, boat('boat', fishingBoat, fisherman)], [`ram_${civ}`, engine('ram', ram, true)], [`catapult_${civ}`, engine('thrower', catapult, true)], [`siege_tower_${civ}`, engine('tower', siegeTower, true)]])),
  transport_vikings: boat('cog', (s) => longship(s, 0.88, false, true), rower),
  warship_vikings: boat('warship', (s) => longship(s, 1.06, true, true), rower),
  transport_saxons: boat('cog', cog),
  warship_saxons: boat('warship', (s) => longship(s, 1, false, true), rower),
  transport_picts: boat('cog', (s) => longship(s, 0.86, false, false), rower),
  warship_picts: boat('warship', (s) => longship(s, 0.98, false, true), rower),
  hero_picts: eoganan(),
  citizen_picts: citizen(0x6f6a44, false),
  pikeman_picts: pictSpearman(),
  infantry_picts: pictWarrior(),
  archer_picts: pictCrossbowman(),
  slinger_picts: slinger((s) => {
    legs(s, 0x6b5a45, SKIN);
    trunk(s, painted, 1.02);
    skirt(s, team(), 0.3, 1.06);
    belt(s);
    arms(s, painted, painted, 1.04);
    torque(s);
    head(s, 0x9c5426, true);
  }),
  slinger_irish: slinger((s) => {
    legs(s, SKIN, SKIN);
    trunk(s, cloth(0xc79a3c), 1.05);
    skirt(s, team(), 0.36, 1.1);
    belt(s);
    arms(s, cloth(0xc79a3c), { fabric: 'plain', colour: SKIN }, 1.06);
    head(s, 0x8a4a22, false);
  }),
  slinger_saxons: slinger((s) => {
    legs(s, 0x7a6a50, 0xb8a684);
    trunk(s, cloth(0x9a8a62), 1.03);
    skirt(s, cloth(0x8c7d58), 0.3, 1.06);
    belt(s);
    arms(s, cloth(0x9a8a62), { fabric: 'plain', colour: SKIN }, 1.02);
    head(s, HAIR[1]!, false);
    hood(s, team(0xe0e0e0));
  }),
  cavalry_picts: pictRider(),
  hero_vikings: harald(),
  citizen_vikings: citizen(0x7a6a52, false),
  infantry_vikings: raider(),
  shieldmaid_vikings: shieldmaid(),
  berserker_vikings: berserker(),
  archer_vikings: hunter(cloth(0x5f5140), 0xa86a2e),
  hero_saxons: alfred(),
  citizen_saxons: citizen(0x9a865c, true),
  pikeman_saxons: fyrd(),
  infantry_saxons: housecarl(),
  archer_saxons: hunter(cloth(0x7c7a4a), HAIR[1]!),
};
