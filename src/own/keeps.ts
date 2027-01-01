import { archway } from './arches';
import type { Builder, Surface } from './builder';
import { battlements, hipRoof, turned } from './models';
import { chimney, doorAt, eachWall, flag, gabledVolume, windowAt } from './parts';

/** Castles of the Middle Ages on ground of 4 by 4: a ring wall with four round towers, a gatehouse, and the keep behind them. */
interface Style { walls: Surface; keep: Surface; cover: Surface; plaster: Surface; /** Pointed roofs on the towers, or open platforms. */ roofs: boolean }
const PI = Math.PI;
/** The middle of the ring wall, and its height. */
const [RING, WALL] = [1.58, 0.92];

function slit(b: Builder, x: number, y: number, z: number): void {
  b.box('ashlar', x, y - 0.03, z, 0.11, 0.21, 0.014);
  b.box('dark', x, y, z + 0.003, 0.045, 0.15, 0.014);
}

/** Merlons around a round platform. */
function crown(b: Builder, walls: Surface, r: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) b.at(0, 0, 0, (i * 2 * PI) / count, () => b.box(walls, 0, y, r - 0.04, ((2 * PI * r) / count) * 0.56, 0.14, 0.08, 1.05));
}

function roundTower(b: Builder, { walls, cover, roofs }: Style, high: number, r = 0.36): void {
  turned(b, walls, [0, 0, 0], [[-0.05, r + 0.09], [0.22, r + 0.02], [high - 0.12, r], [high, r + 0.07], [high + 0.1, r + 0.07]], false, 18);
  turned(b, 'ashlar', [0, high - 0.1, 0], [[0, r + 0.03], [0.035, r + 0.06], [0.05, r + 0.03]], false, 18);
  for (let i = 0; i < 6; i++) b.at(0, 0, 0, (i * PI) / 3 + 0.3, () => slit(b, 0, 0.42 + (i % 3) * 0.26, r + 0.006));
  if (roofs) turned(b, cover, [0, high + 0.1, 0], [[-0.02, r + 0.14], [0.16, r + 0.02], [0.72, 0.03], [0.78, 0]], false, 18);
  else {
    turned(b, 'stone', [0, high + 0.06, 0], [[0, r], [0.02, 0]], false, 18);
    crown(b, walls, r + 0.07, high + 0.1, 9);
  }
}

function castle(b: Builder, style: Style): void {
  const { walls, keep, cover, plaster } = style;
  b.box('earth', 0, 0, 0, 2 * RING, 0.015, 2 * RING, 1.05);
  // the ring wall; in front the gatehouse stands in it
  for (const [turn, open] of [[0, true], [PI / 2, false], [PI, false], [-PI / 2, false]] as const) b.at(0, 0, 0, turn, () => {
    for (const [x, length] of open ? [[-0.97, 1.0], [0.97, 1.0]] as const : [[0, 2 * RING]] as const) {
      b.box(walls, x, 0, RING, length, WALL, 0.24);
      b.box('stone', x, 0, RING, length, 0.12, 0.31, 0.9);
      b.at(x, 0, RING, 0, () => battlements(b, length, WALL, 0.08, open ? 5 : 15));
    }
    if (!open) for (const x of [-0.7, 0, 0.7]) slit(b, x, 0.5, RING + 0.124);
  });
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.at(x * RING, 0, z * RING, 0, () => roundTower(b, style, z > 0 ? 1.28 : 1.42));
  // the gatehouse, with the colours of the side to both sides of the arch
  b.at(0, 0, RING + 0.02, 0, () => {
    const [half, wide, deep, crownAt, high] = [0.24, 0.48, 0.27, 0.62, 1.32];
    for (const s of [-1, 1]) b.box(walls, s * ((half + wide) / 2), 0, 0, wide - half, crownAt, deep * 2, 1.03);
    b.box(walls, 0, crownAt, 0, wide * 2, high - crownAt, deep * 2, 1.04);
    archway(b, { half, spring: 0.3, crown: crownAt }, deep, walls);
    b.box('ashlar', 0, high, 0, wide * 2 + 0.08, 0.05, deep * 2 + 0.08);
    for (const turn of [0, PI]) b.at(0, 0, 0, turn, () => battlements(b, wide * 2 + 0.06, high + 0.05, deep, 5));
    for (const x of [-0.36, 0.36]) b.box('team', x, 0.6, deep + 0.008, 0.14, 0.42, 0.012, 1.1);
    slit(b, 0, 0.95, deep + 0.005);
    // the ramp, trodden and with worn planks
    b.box('planks', 0, 0, deep + 0.17, half * 2, 0.025, 0.36, 0.8);
  });
  // the keep: buttresses at its corners, few windows, and all of them high up
  b.at(-0.38, 0, -0.62, 0, () => {
    const [half, high] = [0.62, 2.25];
    b.box(keep, 0, 0, 0, half * 2 + 0.12, 0.2, half * 2 + 0.12, 0.92);
    b.box(keep, 0, 0.2, 0, half * 2, high - 0.2, half * 2, 1.04);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.box('ashlar', x * (half - 0.07), 0, z * (half - 0.07), 0.2, high + 0.3, 0.2, 1.02);
    b.box('ashlar', 0, 1.18, 0, half * 2 + 0.04, 0.04, half * 2 + 0.04);
    b.box('ashlar', 0, high, 0, half * 2 + 0.1, 0.06, half * 2 + 0.1);
    eachWall(b, half * 2, half * 2, (width, side) => {
      battlements(b, width - 0.3, high + 0.06, 0.02, 4);
      for (const x of [-0.24, 0.24]) windowAt(b, x, 1.55, 0.13, 0.27, null);
      slit(b, 0, 0.75, 0.006);
      // one goes in on the first floor, over a stair of wood
      if (side !== 'front') return;
      b.at(0.28, 0.42, 0, 0, () => doorAt(b, 0, 0.2, 0.34));
      for (let i = 0; i < 7; i++) b.box('planks', 0.28 - 0.1 - i * 0.085, 0.4 - i * 0.056, 0.12, 0.09, 0.025, 0.2);
      b.box('planks', 0.28, 0.4, 0.12, 0.26, 0.03, 0.22);
      for (const x of [0.17, 0.39]) b.beam('timber', [x, 0, 0.2], [x, 0.4, 0.2], 0.035);
    });
    if (style.roofs) hipRoof(b, half * 2 - 0.16, half * 2 - 0.16, high + 0.06, 0.62, cover);
    else b.box('stone', 0, high + 0.05, 0, half * 2 - 0.1, 0.03, half * 2 - 0.1, 0.85);
    flag(b, 0, high + (style.roofs ? 0.62 : 0.06), 0, 0.62);
  });
  // the hall with its big windows, and a stable at the wall
  b.at(0.92, 0, -0.42, PI / 2, () => {
    gabledVolume(b, { length: 1.5, depth: 0.62, wall: 0.62, roof: 0.42, cover, walls: plaster, overhang: 0.05 });
    eachWall(b, 1.5, 0.62, (_, side) => {
      if (side !== 'back') return;
      for (const x of [-0.5, -0.2, 0.42]) windowAt(b, x, 0.2, 0.12, 0.28, 'team');
      doorAt(b, 0.12, 0.19, 0.34);
    });
    chimney(b, 0.4, 0.1, 1.1);
  });
  b.at(-1.14, 0, 0.72, PI / 2, () => {
    for (const x of [-0.36, 0, 0.36]) b.beam('timber', [x, 0, 0.16], [x, 0.36, 0.16], 0.04);
    b.quad(cover, [[-0.44, 0.33, 0.24], [0.44, 0.33, 0.24], [0.44, 0.55, -0.26], [-0.44, 0.55, -0.26]]);
    b.box('straw', 0.1, 0, -0.04, 0.5, 0.1, 0.24);
  });
  // the well
  b.at(0.42, 0, 0.72, 0, () => {
    turned(b, 'stone', [0, 0, 0], [[0, 0.16], [0.19, 0.15], [0.2, 0.1], [0.1, 0.095]], false, 12);
    for (const x of [-0.14, 0.14]) b.beam('timber', [x, 0.1, 0], [x, 0.44, 0], 0.03);
    b.beam('timber', [-0.17, 0.44, 0], [0.17, 0.44, 0], 0.035);
  });
}

const STYLES: Record<string, Style> = {
  england: { walls: 'stone', keep: 'ashlar', cover: 'slate', plaster: 'stone', roofs: false },
  france: { walls: 'ashlar', keep: 'ashlar', cover: 'slate', plaster: 'ashlar', roofs: true },
  swiss: { walls: 'stone', keep: 'plaster', cover: 'tile', plaster: 'plaster', roofs: true },
  habsburg: { walls: 'stone', keep: 'stone', cover: 'tile', plaster: 'ochre', roofs: true },
  scots: { walls: 'stone', keep: 'stone', cover: 'slate', plaster: 'stone', roofs: false },
  ottomans: { walls: 'ashlar', keep: 'ashlar', cover: 'slate', plaster: 'ochre', roofs: false },
  hussites: { walls: 'stone', keep: 'stone', cover: 'slate', plaster: 'plaster', roofs: true },
  poland: { walls: 'brick', keep: 'brick', cover: 'tile', plaster: 'brick', roofs: true },
  sweden: { walls: 'stone', keep: 'plaster', cover: 'slate', plaster: 'plaster', roofs: true },
};
export const KEEP_MODELS: Record<string, (b: Builder) => void> = Object.fromEntries(Object.entries(STYLES).map(([civ, style]) => [`keep_${civ}`, (b: Builder) => castle(b, style)]));
/** Who builds castles; in the viking age nobody does. */
export const KEEPS: Record<string, string> = Object.fromEntries(Object.keys(STYLES).map((civ) => [civ, `keep_${civ}`]));
