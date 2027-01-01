import type { Civ } from '../sim/rules';
import type { Builder, Surface } from './builder';
import { archway } from './arches';
import { battlements, hipRoof, turned } from './models';

/** What a town is proud of, after what still stands in Rheinfelden, Basel or Bern: gate towers, fountains with a painted figure, statues. */
const PI = Math.PI;

export interface TowerStyle { walls: Surface; corners: Surface; cover: Surface }
/** Tall tower over the way through the wall, passage along x; it takes the place of a gate. */
function townGate(b: Builder, { walls, corners, cover }: TowerStyle): void {
  b.at(0, 0, 0, PI / 2, () => {
    const [half, crown, wide, deep, high] = [0.36, 0.72, 0.74, 0.56, 2.7];
    // short pieces of wall to both sides
    for (const s of [-1, 1]) {
      b.box('stone', s * 0.87, 0, 0, 0.26, 0.98, 0.36);
      b.at(s * 0.87, 0, 0, 0, () => { for (const turn of [0, PI]) b.at(0, 0, 0, turn, () => battlements(b, 0.26, 0.98, 0.145, 1)); });
      b.box(walls, s * ((half + wide) / 2), 0, 0, wide - half, crown, deep * 2, 1.02);
      b.box('stone', s * ((half + wide) / 2 + 0.01), 0, 0, wide - half + 0.04, 0.12, deep * 2 + 0.05, 0.9);
    }
    b.box(walls, 0, crown, 0, wide * 2, high - crown, deep * 2, 1.04);
    archway(b, { half, spring: 0.38, crown }, deep, walls);
    // corner stones, long and short in turn
    const rows = 19;
    const h = (high - 0.12) / rows;
    for (let i = 0; i < rows; i++) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const [a, c] = i % 2 ? [0.25, 0.14] : [0.14, 0.25];
      b.box(corners, sx * (wide - a / 2 + 0.012), 0.12 + i * h, sz * (deep - c / 2 + 0.012), a, h, c, 0.96 + b.random() * 0.1);
    }
    b.box(corners, 0, high - 0.06, 0, wide * 2 + 0.05, 0.07, deep * 2 + 0.05);
    const slit = (x: number, y: number, z: number) => {
      b.box(corners, x, y - 0.035, z, 0.13, 0.23, 0.014);
      b.box('dark', x, y, z + 0.002, 0.06, 0.16, 0.014);
    };
    for (const turn of [0, PI]) b.at(0, 0, 0, turn, () => {
      for (const x of [-0.44, 0.44]) slit(x, high - 0.3, deep);
      slit(0.3, 1.85, deep);
      slit(-0.02, 1.26, deep);
      // irons that hold the beams inside
      for (const [x, y] of [[-0.3, 1.62], [0.08, 1.68]] as const) {
        b.beam('pitch', [x - 0.03, y - 0.06, deep + 0.008], [x + 0.012, y, deep + 0.008], 0.012);
        b.beam('pitch', [x - 0.012, y, deep + 0.008], [x + 0.03, y + 0.06, deep + 0.008], 0.012);
      }
      b.box('team', 0, 0.86, deep + 0.006, 0.2, 0.24, 0.012, 1.1);
    });
    for (const turn of [PI / 2, -PI / 2]) b.at(0, 0, 0, turn, () => { slit(0, high - 0.3, wide); slit(0, 1.6, wide); });
    hipRoof(b, wide * 2 + 0.2, deep * 2 + 0.2, high + 0.02, 0.72, cover);
    // a stork has built on the ridge
    turned(b, 'timber', [0.02, high + 0.71, 0], [[0, 0.07], [0.05, 0.13], [0.09, 0.14], [0.07, 0.09]], false, 9);
  });
}

/** Paved round place; the stones lie in rings, some a little higher. */
function paving(b: Builder, r: number, from = 0.62): void {
  turned(b, 'stone', [0, 0, 0], [[-0.05, r], [0.012, r - 0.02]], false, 28);
  for (let ring = from; ring < r - 0.03; ring += 0.105) {
    const count = Math.max(4, Math.round((ring * 2 * PI) / 0.135));
    for (let i = 0; i < count; i++) b.at(0, 0, 0, ((i + b.random() * 0.2) * 2 * PI) / count, () => b.box('ashlar', 0, 0, ring, 0.118, 0.02 + b.random() * 0.006, 0.088, 0.62 + b.random() * 0.3));
  }
}

/** Eight-sided trough around (0, 0), `x` and `z` half its size. */
function trough(b: Builder, x: number, z: number, high: number, cut: number): void {
  const rim = (dx: number, dz: number, c: number): [number, number][] => [[dx, -dz + c], [dx, dz - c], [dx - c, dz], [-dx + c, dz], [-dx, dz - c], [-dx, -dz + c], [-dx + c, -dz], [dx - c, -dz]];
  const [foot, outer, inner] = [rim(x - 0.045, z - 0.045, cut - 0.02), rim(x, z, cut), rim(x - 0.07, z - 0.07, cut - 0.03)];
  const water = high - 0.045;
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8;
    const p = (list: [number, number][], k: number, y: number): [number, number, number] => [list[k]![0], y, list[k]![1]];
    b.quad('ashlar', [p(foot, n, 0), p(foot, i, 0), p(outer, i, high - 0.06), p(outer, n, high - 0.06)], { shade: 0.92 });
    b.quad('ashlar', [p(outer, n, high - 0.06), p(outer, i, high - 0.06), p(outer, i, high), p(outer, n, high)], { shade: 1.08 });
    b.quad('ashlar', [p(outer, n, high), p(outer, i, high), p(inner, i, high), p(inner, n, high)], { shade: 1.12, normal: [0, 1, 0] });
    b.quad('ashlar', [p(inner, i, water - 0.02), p(inner, n, water - 0.02), p(inner, n, high), p(inner, i, high)], { shade: 0.7 });
    b.triangle('stream', [[0, water, 0], p(inner, n, water), p(inner, i, water)], 0.8);
  }
}

/** Where the figure of the fountain stands. */
export const FOUNTAIN_TOP = 0.86;
/** A big trough, a column in it, and on top a painted man with the banner of the town. The figure itself comes from the soldiers, see FIGURES. */
function fountain(b: Builder): void {
  paving(b, 1.12);
  trough(b, 0.5, 0.42, 0.21, 0.17);
  turned(b, 'ashlar', [0, 0, 0], [[0, 0.17], [0.24, 0.17], [0.27, 0.14], [0.3, 0.125], [0.5, 0.115], [0.52, 0.15], [0.55, 0.15]], false, 8);
  // painted: red shaft with green leaves, gilded rings
  turned(b, 'berry', [0, 0.55, 0], [[0, 0.115], [0.03, 0.09], [0.16, 0.075]], false, 12);
  for (let i = 0; i < 6; i++) b.at(0, 0, 0, (i * PI) / 3, () => b.beam('green', [0, 0.56, 0.1], [0.012, 0.67, 0.088], 0.024));
  turned(b, 'straw', [0, 0.71, 0], [[0, 0.085], [0.018, 0.085]], false, 12);
  turned(b, 'berry', [0, 0.728, 0], [[0, 0.08], [0.07, 0.13], [0.09, 0.135]], false, 8);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, PI / 4 + (i * PI) / 2, () => b.box('straw', 0, 0.75, 0.115, 0.05, 0.045, 0.03));
  b.box('ashlar', 0, 0.818, 0, 0.27, 0.042, 0.27, 1.05);
  // four pipes, the water falls into the trough
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * PI) / 2, () => {
    turned(b, 'pitch', [0, 0.4, 0.115], [[0, 0.03], [0.02, 0.022]], true, 8);
    b.beam('pitch', [0, 0.4, 0.12], [0, 0.405, 0.24], 0.016);
    let from: [number, number, number] = [0, 0.4, 0.24];
    for (const [y, z] of [[0.385, 0.262], [0.34, 0.284], [0.265, 0.3], [0.17, 0.31]] as const) { b.beam('stream', from, [0, y, z], 0.013, 1.5); from = [0, y, z]; }
  });
  // a lion sits behind the man
  b.at(-0.075, 0.86, -0.075, PI / 4, () => {
    turned(b, 'straw', [0, 0, 0], [[0, 0.05], [0.05, 0.048], [0.1, 0.034]], false, 9);
    turned(b, 'crop', [0, 0.085, 0.015], [[0, 0.03], [0.025, 0.05], [0.055, 0.046], [0.075, 0.02]], false, 9);
    b.box('straw', 0, 0.105, 0.06, 0.03, 0.03, 0.035);
  });
}

/** A plinth with steps; the hero of the people stands on it. */
function plinth(b: Builder, wide: number, deep: number, high: number): void {
  b.box('ashlar', 0, 0, 0, wide + 0.2, 0.05, deep + 0.2, 0.82);
  b.box('ashlar', 0, 0.05, 0, wide + 0.1, 0.05, deep + 0.1, 0.92);
  b.box('ashlar', 0, 0.1, 0, wide, high - 0.15, deep, 1.02);
  b.box('ashlar', 0, high - 0.05, 0, wide + 0.05, 0.05, deep + 0.05, 1.12);
  for (const turn of [0, PI]) b.at(0, 0, 0, turn, () => b.box('stone', 0, 0.15, deep / 2 + 0.004, wide * 0.64, high * 0.36, 0.008, 1.1));
}

/** Oil lamp on an iron post; its glass shines as the windows do. */
function lantern(b: Builder): void {
  turned(b, 'ashlar', [0, 0, 0], [[0, 0.075], [0.06, 0.07], [0.08, 0.045]], false, 8);
  b.beam('pitch', [0, 0.06, 0], [0, 0.62, 0], 0.03);
  for (const s of [-1, 1]) b.beam('pitch', [0, 0.52, 0], [s * 0.05, 0.6, 0], 0.012);
  b.box('pitch', 0, 0.615, 0, 0.1, 0.015, 0.1);
  turned(b, 'dark', [0, 0.63, 0], [[0, 0.045], [0.12, 0.062]], false, 4);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * PI) / 2, () => b.beam('pitch', [0.046, 0.63, 0], [0.064, 0.75, 0], 0.01));
  turned(b, 'pitch', [0, 0.75, 0], [[0, 0.085], [0.05, 0.035], [0.075, 0.03], [0.09, 0.012]], false, 8);
}

/** A small door with a pointed arch in one piece of wall, passage along x; as high and thick as the wall beside it. */
function postern(b: Builder): void {
  b.at(0, 0, 0, PI / 2, () => {
    const [half, crown, deep, high] = [0.21, 0.7, 0.2, 0.92];
    for (const s of [-1, 1]) b.box('stone', s * ((half + 0.5) / 2), 0, 0, 0.5 - half, high, deep * 2);
    b.box('stone', 0, crown, 0, half * 2, high - crown, deep * 2);
    archway(b, { half, spring: 0.38, crown }, deep, 'stone');
    for (const turn of [0, PI]) b.at(0, 0, 0, turn, () => {
      battlements(b, 1, high, deep - 0.035, 4);
      // a lamp beside it
      b.beam('pitch', [0.36, 0.72, deep], [0.36, 0.72, deep + 0.11], 0.014);
      b.box('dark', 0.36, 0.6, deep + 0.1, 0.05, 0.075, 0.05);
      turned(b, 'pitch', [0.36, 0.675, deep + 0.1], [[0, 0.04], [0.04, 0.012]], false, 6);
      b.at(-half - 0.02, 0, deep + 0.03, -2.8, () => b.box('planks', 0.1, 0.02, 0, 0.2, 0.55, 0.025, 0.7));
    });
    b.box('planks', 0, high, 0, 1, 0.012, 0.24, 0.8);
  });
}
/** Closes it when enemies are near. */
function posternGrille(b: Builder): void {
  for (let i = -2; i <= 2; i++) b.box('pitch', 0, 0, i * 0.085, 0.025, 0.66 - Math.abs(i) * 0.07, 0.022);
  for (const y of [0.12, 0.3, 0.46]) b.box('pitch', 0, y, 0, 0.03, 0.022, 0.42);
}

const MOUNTED: Civ[] = ['england', 'france', 'poland'];
export const TOWN_GATES: Partial<Record<Civ, TowerStyle>> = {
  swiss: { walls: 'plaster', corners: 'redstone', cover: 'tile' }, habsburg: { walls: 'plaster', corners: 'redstone', cover: 'tile' },
  england: { walls: 'stone', corners: 'ashlar', cover: 'tile' }, france: { walls: 'ashlar', corners: 'ashlar', cover: 'slate' }, scots: { walls: 'stone', corners: 'ashlar', cover: 'slate' },
  sweden: { walls: 'plaster', corners: 'ashlar', cover: 'verdigris' }, poland: { walls: 'brick', corners: 'ashlar', cover: 'tile' }, hussites: { walls: 'stone', corners: 'ashlar', cover: 'slate' }, ottomans: { walls: 'ochre', corners: 'ashlar', cover: 'tile' },
};
export const CITY_MODELS: Record<string, (b: Builder) => void> = {
  ...Object.fromEntries(Object.entries(TOWN_GATES).map(([civ, style]) => [`towngate_${civ}`, (b: Builder) => townGate(b, style)])),
  lantern, postern, postern_grille: posternGrille, paving: (b) => paving(b, 1.05, 0.095),
};
export interface Standing { figure: string; y: number; scale: number; painted: boolean; turn: number }
/** Models that carry one of our soldiers, painted or of bronze. */
export const FIGURES: Record<string, Standing> = {};
for (const civ of ['england', 'france', 'swiss', 'habsburg', 'vikings', 'saxons', 'picts', 'scots', 'irish', 'ottomans', 'hussites', 'poland', 'sweden'] as Civ[]) {
  const guard = ['france', 'habsburg', 'irish', 'ottomans', 'scots', 'swiss'].includes(civ) ? 'guard' : 'infantry';
  CITY_MODELS[`fountain_${civ}`] = fountain;
  FIGURES[`fountain_${civ}`] = { figure: `${guard}_${civ}`, y: FOUNTAIN_TOP, scale: 0.3, painted: true, turn: 0 };
  CITY_MODELS[`statue_${civ}`] = (b) => plinth(b, MOUNTED.includes(civ) ? 0.34 : 0.32, 0.34, 0.46);
  FIGURES[`statue_${civ}`] = { figure: `hero_${civ}`, y: 0.46, scale: 0.44, painted: false, turn: 0 };
}
