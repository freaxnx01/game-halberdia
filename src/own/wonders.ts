import { battlements, cross, crossedGables, dome, highCross, lancet, minaret, slenderTower, symbolStone, turned } from './models';
import type { Builder, Surface } from './builder';
import { archedDoor, eachWall, flag, gabledVolume, pyramidRoof, quoins, steppedGables, stoneWindow, type HouseShape } from './parts';

/** The great buildings, one for each side. Their front looks to +z, the choir to -z. */

type P3 = [number, number, number];
/** Which surface and shade a tile of the roof has, `u` along the ridge and `v` from the eaves up. */
type Pattern = (u: number, v: number) => [Surface, number];
interface Minster {
  walls: Surface;
  cover: Surface;
  /** Half width and height of the high nave, and of the aisles beside it. */
  nave: [half: number, wall: number, roof: number];
  aisle: [half: number, wall: number];
  /** Where the nave ends in the front, and where the round choir begins. */
  front: number;
  back: number;
  transept?: { z: number; half: number };
  buttresses?: boolean;
  pattern?: Pattern;
}

/** A small tower of stone that ends in a point. */
function pinnacle(b: Builder, x: number, y: number, z: number, height: number, half = 0.045, surface: Surface = 'ashlar'): void {
  b.box(surface, x, y, z, half * 2, height * 0.45, half * 2, 1.06);
  turned(b, surface, [x, y + height * 0.45, z], [[0, half * 1.35], [height * 0.55, 0.004]], false, 4);
}

/** Eight sides coming to a point, with a gilded ball. */
function needle(b: Builder, surface: Surface, x: number, y: number, z: number, r: number, height: number, sides = 8): void {
  turned(b, surface, [x, y, z], [[0, r], [height, 0.012]], false, sides);
  turned(b, 'ore', [x, y + height - 0.02, z], [[0, 0.016], [0.035, 0.028], [0.07, 0.01], [0.17, 0.003]], false, 8);
}

/** The great round window: tracery of light stone before coloured glass. */
function rose(b: Builder, y: number, r: number): void {
  turned(b, 'ashlar', [0, y, 0], [[0, r * 1.18], [0.03, r * 1.18], [0.031, r]], true, 24);
  turned(b, 'dark', [0, y, 0.026], [[0, r], [0.008, r], [0.009, 0.004]], true, 24);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    turned(b, i % 2 ? 'team' : 'berry', [c * r * 0.68, y + s * r * 0.68, 0.034], [[0, r * 0.19], [0.006, r * 0.19]], true, 8);
    b.beam('ashlar', [Math.cos(a + 0.39) * r * 0.2, y + Math.sin(a + 0.39) * r * 0.2, 0.04], [Math.cos(a + 0.39) * r, y + Math.sin(a + 0.39) * r, 0.04], 0.018, 1.15);
  }
  turned(b, 'ore', [0, y, 0.034], [[0, r * 0.22], [0.012, r * 0.22]], true, 12);
}

/** Door under pointed arches that step back into the wall. */
function portal(b: Builder, x: number, width: number, height: number): void {
  for (const [k, z, surface, shade] of [[1.5, 0.004, 'ashlar', 1.15], [1.25, 0.012, 'ashlar', 0.8], [1, 0.02, 'planks', 0.6]] as const) {
    const [w, h] = [(width * k) / 2, height * (0.88 + k * 0.12)];
    b.quad(surface, [[x - w, 0, z], [x + w, 0, z], [x + w, h * 0.62, z], [x - w, h * 0.62, z]], { shade });
    b.triangle(surface, [[x - w, h * 0.62, z], [x + w, h * 0.62, z], [x, h, z]], shade);
  }
  b.beam('timber', [x, 0, 0.022], [x, height * 0.7, 0.022], 0.012, 0.7);
}

/** One storey of a tower with a pair of tall windows on every side; stands at the origin. */
function storey(b: Builder, walls: Surface, half: number, y: number, height: number, windows = 2, solid = false): void {
  b.box(walls, 0, y, 0, half * 2, height, half * 2);
  b.box('ashlar', 0, y + height - 0.03, 0, half * 2 + 0.06, 0.035, half * 2 + 0.06, 1.1);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.box(walls === 'brick' ? 'ashlar' : walls, x * half * 0.94, y, z * half * 0.94, half * 0.3, height, half * 0.3, 1.05);
  if (solid) return;
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, half, 0, () => {
    for (let k = 0; k < windows; k++) lancet(b, (k - (windows - 1) / 2) * half * 0.72, y + height * 0.16, half * (windows > 1 ? 0.36 : 0.5), height * 0.66);
  }));
}

function parapet(b: Builder, half: number, y: number, points = 0.34): void {
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    b.box('ashlar', 0, y, half, half * 2 + 0.06, 0.07, 0.05, 1.1);
    for (const x of [-0.5, 0, 0.5]) b.box('ashlar', x * half, y + 0.07, half, half * 0.26, 0.05, 0.05, 1.1);
    pinnacle(b, half, y, half, points, 0.05);
  });
  b.box('slate', 0, y, 0, half * 2 - 0.03, 0.02, half * 2 - 0.03, 0.7);
}

/** Two slopes with the ridge along z, made of tiles so that they can have a pattern. */
function longRoof(b: Builder, half: number, from: number, to: number, y: number, rise: number, cover: Surface, pattern?: Pattern): void {
  const [columns, rows] = pattern ? [Math.round((to - from) / 0.075), 17] : [1, 1];
  const over = half + 0.05;
  for (const side of [1, -1]) for (let i = 0; i < columns; i++) for (let k = 0; k < rows; k++) {
    const z = (t: number) => from + ((to - from) * t) / columns;
    const at = (t: number): [number, number] => [side * over * (1 - t / rows), y - 0.04 + ((rise + 0.04) * t) / rows];
    const [[x0, y0], [x1, y1]] = [at(k), at(k + 1)];
    const [a, c] = side > 0 ? [z(i + 1), z(i)] : [z(i), z(i + 1)];
    const [surface, shade] = pattern?.(i, k) ?? [cover, side > 0 ? 1 : 0.94];
    b.quad(surface, [[x0, y0, a], [x0, y0, c], [x1, y1, c], [x1, y1, a]], { shade });
  }
  b.beam(cover, [0, y + rise + 0.005, from], [0, y + rise + 0.005, to], 0.04, 1.15);
}

/** Nave with aisles, flying buttresses, transept and round choir. */
function minster(b: Builder, { walls, cover, nave: [half, wall, roof], aisle: [wide, low], front, back, transept, buttresses, pattern }: Minster): void {
  const [middle, length] = [(front + back) / 2, front - back];
  b.box('stone', 0, 0, middle - 0.35, wide * 2 + 0.5, 0.05, length + 1.3, 0.9);
  b.box(walls, 0, 0.05, middle, half * 2, wall - 0.05, length);
  b.box(walls, 0, 0.05, middle, wide * 2, low - 0.05, length);
  longRoof(b, half, back, front, wall, roof, cover, pattern);
  for (const end of [front, back]) b.triangle(walls, end === front ? [[-half, wall, end], [half, wall, end], [0, wall + roof, end]] : [[half, wall, end], [-half, wall, end], [0, wall + roof, end]]);
  for (const side of [1, -1]) {
    const lean: P3[] = [[side * (wide + 0.05), low - 0.02, front], [side * (wide + 0.05), low - 0.02, back], [side * half, low + 0.28, back], [side * half, low + 0.28, front]];
    b.quad(cover, (side > 0 ? lean : lean.reverse()) as [P3, P3, P3, P3], { shade: 0.95 });
  }
  const bays = Math.max(3, Math.round(length / 0.42));
  for (const side of [1, -1]) for (let i = 0; i < bays; i++) {
    const along = (t: number) => (t - (bays - 1) / 2) * (length / bays);
    b.at(side * wide, 0, middle, side * (Math.PI / 2), () => lancet(b, along(i), 0.2, 0.15, low - 0.34));
    b.at(side * half, 0, middle, side * (Math.PI / 2), () => lancet(b, along(i), low + 0.32, 0.13, wall - low - 0.4));
    const z = middle + along(i) + length / bays / 2;
    if (i === bays - 1) continue;
    b.box(walls, side * (wide + 0.05), 0, z, 0.13, low + 0.12, 0.09, 0.96);
    if (!buttresses) continue;
    b.box(walls, side * (wide + 0.05), low + 0.12, z, 0.1, 0.16, 0.08);
    pinnacle(b, side * (wide + 0.05), low + 0.28, z, 0.26, 0.036);
    b.beam('ashlar', [side * (wide + 0.03), low + 0.22, z], [side * half, wall - 0.14, z], 0.045, 1.05);
  }
  // choir with a lower passage around it
  turned(b, walls, [0, 0, back], [[0, wide], [low, wide]], false, 18);
  turned(b, cover, [0, 0, back], [[low - 0.02, wide + 0.05], [low, wide + 0.05], [low + 0.28, half]], false, 18);
  turned(b, walls, [0, 0, back], [[low, half], [wall, half]], false, 18);
  turned(b, cover, [0, 0, back], [[wall - 0.03, half + 0.05], [wall, half + 0.05], [wall + roof, 0.02]], false, 18);
  for (let i = 0; i < 5; i++) b.at(0, 0, back, Math.PI / 2 + ((i + 0.5) * Math.PI) / 5, () => {
    b.at(0, 0, wide - 0.012, 0, () => lancet(b, 0, 0.2, 0.15, low - 0.34));
    b.at(0, 0, half - 0.008, 0, () => lancet(b, 0, low + 0.32, 0.13, wall - low - 0.4));
  });
  if (transept) {
    for (const side of [1, -1]) b.at(side * (transept.half / 2), 0, transept.z, side * (Math.PI / 2), () => {
      const reach = transept.half / 2;
      b.box(walls, 0, 0.05, 0, half * 1.8, wall - 0.05, reach * 2);
      longRoof(b, half * 0.9, -reach, reach, wall, roof * 0.92, cover);
      b.triangle(walls, [[-half * 0.9, wall, reach], [half * 0.9, wall, reach], [0, wall + roof * 0.92, reach]]);
      b.at(0, 0, reach, 0, () => {
        rose(b, wall - half * 0.42, half * 0.4);
        for (const x of [-0.45, 0, 0.45]) lancet(b, x * half, 0.24, half * 0.3, wall * 0.42);
        for (const s of [-1, 1]) { b.box(walls, s * half * 0.9, 0, 0, 0.13, wall + 0.1, 0.13); pinnacle(b, s * half * 0.9, wall + 0.1, 0, 0.36, 0.05); }
      });
    });
  }
}

const GOTHIC = { nave: [0.46, 1.42, 0.62], aisle: [0.92, 0.78] } satisfies Partial<Minster>;

/** Notre-Dame de Paris: two flat towers, the gallery and the great rose between them, and a needle over the crossing. */
export function notreDame(b: Builder): void {
  const [front, half, wall] = [1.5, 0.4, 1.5];
  minster(b, { ...GOTHIC, walls: 'ashlar', cover: 'slate', front, back: -1.35, transept: { z: -0.25, half: 1.12 }, buttresses: true } as Minster);
  needle(b, 'slate', 0, 2.0, -0.25, 0.1, 1.45);
  b.box('slate', 0, 1.9, -0.25, 0.26, 0.24, 0.26);
  const z = front + 0.2;
  b.box('ashlar', 0, 0, z, 1.84, wall, 0.78);
  for (const side of [-1, 1]) b.at(side * 0.55, 0, z, 0, () => {
    storey(b, 'ashlar', half, 0, wall, 1, true);
    storey(b, 'ashlar', half, wall, 0.2, 1, true);
    storey(b, 'ashlar', half, wall + 0.2, 1.05);
    parapet(b, half, wall + 1.25, 0.2);
  });
  b.at(0, 0, z + half + 0.03, 0, () => {
    for (const [x, w] of [[-0.57, 0.24], [0, 0.29], [0.57, 0.24]] as const) portal(b, x, w, 0.52);
    // the row of kings
    b.box('dark', 0, 0.62, -0.01, 1.8, 0.13, 0.03);
    for (let i = 0; i < 19; i++) b.box('ashlar', -0.86 + i * 0.0955, 0.62, 0.008, 0.042, 0.12, 0.03, 1.15);
    b.box('ashlar', 0, 0.75, 0, 1.9, 0.035, 0.08, 1.1);
    b.at(0, 0, 0.004, 0, () => rose(b, 1.09, 0.24));
    for (const x of [-0.57, 0.57]) for (const k of [-0.09, 0.09]) lancet(b, x + k, 0.86, 0.13, 0.46);
    // open gallery between the towers
    for (let i = 0; i < 17; i++) b.beam('ashlar', [-0.84 + i * 0.105, wall, 0.01], [-0.84 + i * 0.105, wall + 0.18, 0.01], 0.022, 1.15);
    b.box('ashlar', 0, wall + 0.18, 0, 1.9, 0.035, 0.08, 1.12);
  });
  for (const x of [-0.55, 0.55]) flag(b, x, wall + 1.27, z, 0.6);
}

/** Canterbury: towers with battlements in the west, and the high one of Bell Harry over the crossing. */
export function canterbury(b: Builder): void {
  const front = 1.5;
  minster(b, { ...GOTHIC, walls: 'ashlar', cover: 'slate', front, back: -1.35, transept: { z: -0.3, half: 1.15 }, buttresses: true } as Minster);
  b.at(0, 0, -0.3, 0, () => {
    storey(b, 'ashlar', 0.42, 1.4, 0.75, 2);
    storey(b, 'ashlar', 0.41, 2.15, 1.05, 2);
    parapet(b, 0.41, 3.2, 0.56);
    flag(b, 0, 3.2, 0, 0.75);
  });
  for (const side of [-1, 1]) b.at(side * 0.64, 0, front + 0.1, 0, () => {
    storey(b, 'ashlar', 0.33, 0, 0.8, 1);
    storey(b, 'ashlar', 0.32, 0.8, 0.75, 1);
    storey(b, 'ashlar', 0.31, 1.55, 0.72, 2);
    parapet(b, 0.31, 2.27, 0.42);
  });
  b.box('ashlar', 0, 0, front + 0.02, 0.7, 1.45, 0.3);
  b.triangle('ashlar', [[-0.36, 1.45, front + 0.17], [0.36, 1.45, front + 0.17], [0, 1.98, front + 0.17]]);
  b.at(0, 0, front + 0.175, 0, () => {
    portal(b, 0, 0.26, 0.5);
    // the great west window
    for (const [x, h] of [[-0.2, 0.62], [-0.1, 0.72], [0, 0.78], [0.1, 0.72], [0.2, 0.62]] as const) lancet(b, x, 0.66, 0.075, h);
    b.box('team', 0, 0.57, 0.004, 0.62, 0.05, 0.014, 1.1);
  });
}

/** Stephansdom: a steep roof with zigzags of coloured tiles, and the south tower that all Vienna sees. */
export function stephansdom(b: Builder): void {
  const front = 1.75;
  const zigzag: Pattern = (u, v) => {
    const k = (v + Math.abs((u % 12) - 6)) % 11;
    return k < 2 ? ['plaster', 1] : k < 4 ? ['green', 0.8] : k < 6 ? ['straw', 0.95] : k < 7 ? ['pitch', 1.8] : ['tile', 0.85];
  };
  minster(b, { walls: 'ashlar', cover: 'tile', nave: [0.62, 1.12, 1.15], aisle: [0.92, 0.95], front, back: -1.25, pattern: zigzag });
  // the high tower stands at the side
  b.at(1.12, 0, -0.05, 0, () => {
    storey(b, 'ashlar', 0.42, 0, 0.95, 1);
    storey(b, 'ashlar', 0.37, 0.95, 0.85, 1);
    storey(b, 'ashlar', 0.31, 1.8, 0.8, 1);
    for (const [y, h, half] of [[0.95, 0.5, 0.42], [1.8, 0.55, 0.36], [2.6, 0.6, 0.3]] as const) for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) pinnacle(b, x * half, y, z * half, h, 0.05);
    turned(b, 'ashlar', [0, 2.58, 0], [[0, 0.27], [0.5, 0.22]], false, 8);
    for (let i = 0; i < 8; i++) pinnacle(b, Math.cos((i * Math.PI) / 4) * 0.24, 3.0, Math.sin((i * Math.PI) / 4) * 0.24, 0.3, 0.024);
    needle(b, 'ashlar', 0, 3.05, 0, 0.2, 1.5);
    b.at(0, 0, 0.42, 0, () => b.box('team', 0, 0.98, -0.02, 0.2, 0.34, 0.012));
  });
  // the tower in the north was never finished and got a little hat
  b.at(-1.1, 0, -0.05, 0, () => {
    storey(b, 'ashlar', 0.36, 0, 0.95, 1);
    storey(b, 'ashlar', 0.33, 0.95, 0.65, 1);
    turned(b, 'slate', [0, 1.6, 0], [[0, 0.3], [0.1, 0.27], [0.22, 0.1], [0.3, 0.13], [0.46, 0.01]], false, 8);
  });
  // the old front with its two towers
  b.box('stone', 0, 0, front + 0.06, 1.9, 1.12, 0.3, 1.1);
  b.triangle('ashlar', [[-0.6, 1.12, front + 0.03], [0.6, 1.12, front + 0.03], [0, 2.2, front + 0.03]]);
  for (const side of [-1, 1]) {
    turned(b, 'stone', [side * 0.72, 0, front + 0.1], [[0, 0.21], [1.95, 0.19]], false, 8);
    for (const y of [1.12, 1.5, 1.92]) turned(b, 'ashlar', [side * 0.72, y, front + 0.1], [[0, 0.215], [0.035, 0.215]], false, 8);
    needle(b, 'ashlar', side * 0.72, 1.95, front + 0.1, 0.2, 0.62);
    b.at(side * 0.72, 0, front + 0.285, 0, () => { lancet(b, 0, 1.2, 0.08, 0.24); lancet(b, 0, 1.6, 0.08, 0.24); });
  }
  b.at(0, 0, front + 0.212, 0, () => { portal(b, 0, 0.3, 0.5); lancet(b, 0, 0.62, 0.3, 0.44); });
  b.at(0, 0, front + 0.035, 0, () => { for (const x of [-0.17, 0.17]) lancet(b, x, 1.2, 0.12, 0.3); });
}

/** The minster of Berne: one tower over the front door, with an open spire. */
export function bernMinster(b: Builder): void {
  const front = 1.15;
  minster(b, { ...GOTHIC, walls: 'ashlar', cover: 'tile', front, back: -1.4, buttresses: true } as Minster);
  for (const side of [-1, 1]) b.box('ashlar', side * 0.72, 0, front + 0.24, 0.42, 1.06, 0.6);
  for (const side of [-1, 1]) pinnacle(b, side * 0.88, 1.06, front + 0.48, 0.4, 0.05);
  b.at(0, 0, front + 0.38, 0, () => {
    storey(b, 'ashlar', 0.5, 0, 1.3, 1, true);
    storey(b, 'ashlar', 0.48, 1.3, 1.0, 1);
    parapet(b, 0.48, 2.3, 0.46);
    turned(b, 'ashlar', [0, 2.3, 0], [[0, 0.4], [0.78, 0.36]], false, 8);
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, ((i + 0.5) * Math.PI) / 4, () => b.at(0, 0, 0.345, 0, () => lancet(b, 0, 2.42, 0.11, 0.5)));
    for (let i = 0; i < 8; i++) pinnacle(b, Math.cos((i * Math.PI) / 4) * 0.37, 3.04, Math.sin((i * Math.PI) / 4) * 0.37, 0.3, 0.028);
    needle(b, 'ashlar', 0, 3.08, 0, 0.33, 1.5);
    for (const [y, r] of [[3.4, 0.27], [3.75, 0.195], [4.08, 0.12]] as const) turned(b, 'ashlar', [0, y, 0], [[0, r], [0.035, r]], false, 8);
    b.at(0, 0, 0.5, 0, () => {
      portal(b, 0, 0.42, 0.78);
      // the Last Judgement over the door
      for (let i = 0; i < 7; i++) b.box(i % 2 ? 'team' : 'ore', -0.12 + i * 0.04, 0.5, 0.03, 0.024, 0.055, 0.018);
      b.at(0, 0, 0, 0, () => lancet(b, 0, 0.92, 0.26, 0.34));
    });
  });
  for (const side of [-1, 1]) b.at(side * 0.72, 0, front + 0.545, 0, () => portal(b, 0, 0.2, 0.46));
  flag(b, 1.05, 0, front + 0.8, 0.9);
}

/** Our Lady before Tyn in Prague: two dark towers bristling with small ones, and a golden Madonna between them. */
export function tyn(b: Builder): void {
  const front = 1.4;
  minster(b, { ...GOTHIC, walls: 'stone', cover: 'tile', front, back: -1.35, buttresses: true } as Minster);
  for (const side of [-1, 1]) b.at(side * 0.62, 0, front + 0.14, 0, () => {
    storey(b, 'stone', 0.36, 0, 0.95, 1);
    storey(b, 'stone', 0.35, 0.95, 0.7, 1);
    storey(b, 'stone', 0.34, 1.65, 0.75, 2);
    b.box('ashlar', 0, 2.4, 0, 0.82, 0.06, 0.82, 1.1);
    needle(b, 'slate', 0, 2.46, 0, 0.4, 1.45);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      turned(b, 'slate', [x * 0.35, 2.44, z * 0.35], [[0, 0.085], [0.16, 0.085], [0.17, 0.11], [0.55, 0.005]], false, 8);
      turned(b, 'slate', [x * 0.2, 3.0, z * 0.2], [[0, 0.055], [0.1, 0.055], [0.11, 0.075], [0.4, 0.004]], false, 8);
    }
  });
  b.box('stone', 0, 0, front + 0.16, 0.6, 1.5, 0.34);
  b.triangle('stone', [[-0.34, 1.5, front + 0.33], [0.34, 1.5, front + 0.33], [0, 2.25, front + 0.33]]);
  for (const side of [-1, 1]) b.beam('ashlar', [side * 0.35, 1.5, front + 0.33], [0, 2.27, front + 0.33], 0.045, 1.1);
  b.at(0, 0, front + 0.335, 0, () => {
    portal(b, 0, 0.27, 0.52);
    lancet(b, 0, 0.66, 0.3, 0.74);
    turned(b, 'ore', [0, 1.7, 0.012], [[0, 0.1], [0.012, 0.1]], true, 16);
    b.box('team', 0, 1.62, 0.024, 0.05, 0.15, 0.02);
  });
  pinnacle(b, 0, 2.22, front + 0.3, 0.3, 0.04);
}

/** St. Mary's in Cracow: brick, two towers of different height, and the crown on the higher one. */
export function cracow(b: Builder): void {
  const front = 1.4;
  minster(b, { walls: 'brick', cover: 'tile', nave: [0.46, 1.5, 0.66], aisle: [0.88, 0.76], front, back: -1.35 });
  b.at(-0.58, 0, front + 0.14, 0, () => {
    for (let i = 0; i < 4; i++) storey(b, 'brick', 0.36 - i * 0.008, i * 0.68, 0.68, 1);
    turned(b, 'brick', [0, 2.72, 0], [[0, 0.33], [0.5, 0.33]], false, 8);
    for (let i = 0; i < 8; i++) b.at(0, 0, 0, ((i + 0.5) * Math.PI) / 4, () => b.at(0, 0, 0.31, 0, () => lancet(b, 0, 2.8, 0.1, 0.32)));
    turned(b, 'ashlar', [0, 3.2, 0], [[0, 0.36], [0.04, 0.36]], false, 8);
    needle(b, 'slate', 0, 3.24, 0, 0.3, 1.3);
    for (let i = 0; i < 8; i++) turned(b, 'slate', [Math.cos((i * Math.PI) / 4) * 0.31, 3.22, Math.sin((i * Math.PI) / 4) * 0.31], [[0, 0.05], [0.15, 0.05], [0.16, 0.07], [0.48, 0.004]], false, 6);
    turned(b, 'ore', [0, 3.92, 0], [[0, 0.15], [0.03, 0.17], [0.09, 0.2], [0.1, 0.13]], false, 8);
    b.at(0, 0, 0.365, 0, () => b.box('team', 0, 0.1, 0, 0.12, 0.42, 0.012));
  });
  b.at(0.58, 0, front + 0.14, 0, () => {
    for (let i = 0; i < 4; i++) storey(b, 'brick', 0.37 - i * 0.008, i * 0.62, 0.62, i ? 2 : 1);
    turned(b, 'slate', [0, 2.48, 0], [[0, 0.36], [0.07, 0.36], [0.24, 0.26], [0.33, 0.11], [0.44, 0.11], [0.46, 0.15], [0.56, 0.1], [0.62, 0.012]], false, 8);
    turned(b, 'ore', [0, 3.08, 0], [[0, 0.02], [0.04, 0.032], [0.14, 0.004]], false, 8);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) turned(b, 'slate', [x * 0.29, 2.47, z * 0.29], [[0, 0.07], [0.09, 0.07], [0.17, 0.04], [0.28, 0.004]], false, 6);
  });
  b.box('brick', 0, 0, front + 0.12, 0.5, 1.5, 0.4);
  b.triangle('brick', [[-0.3, 1.5, front + 0.32], [0.3, 1.5, front + 0.32], [0, 2.1, front + 0.32]]);
  b.at(0, 0, front + 0.325, 0, () => { lancet(b, 0, 0.74, 0.28, 0.7); });
  // a porch of the baroque age? No: in this time just a pointed door
  b.at(0, 0, front + 0.33, 0, () => portal(b, 0, 0.26, 0.5));
}

/** The cathedral of Uppsala: brick, two slender towers that are as high as the church is long. */
export function uppsala(b: Builder): void {
  const front = 1.42;
  minster(b, { walls: 'brick', cover: 'slate', nave: [0.44, 1.34, 0.56], aisle: [0.84, 0.72], front, back: -1.35, transept: { z: -0.35, half: 0.98 }, buttresses: true });
  for (const side of [-1, 1]) b.at(side * 0.6, 0, front + 0.12, 0, () => {
    storey(b, 'brick', 0.35, 0, 0.86, 1);
    storey(b, 'brick', 0.335, 0.86, 0.72, 1);
    storey(b, 'brick', 0.32, 1.58, 0.6, 2);
    b.box('ashlar', 0, 2.18, 0, 0.72, 0.05, 0.72, 1.1);
    // four gables, and the spire of copper behind them
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      b.triangle('brick', [[-0.32, 2.22, 0.325], [0.32, 2.22, 0.325], [0, 2.72, 0.325]]);
      for (const s of [-1, 1]) b.beam('ashlar', [s * 0.33, 2.22, 0.33], [0, 2.74, 0.33], 0.035, 1.1);
      turned(b, 'dark', [0, 2.4, 0.328], [[0, 0.075], [0.006, 0.075], [0.007, 0.003]], true, 12);
      pinnacle(b, 0.32, 2.2, 0.32, 0.4, 0.045);
    });
    needle(b, 'verdigris', 0, 2.22, 0, 0.33, 1.95);
  });
  b.box('brick', 0, 0, front + 0.12, 0.56, 1.42, 0.34);
  b.triangle('brick', [[-0.32, 1.42, front + 0.29], [0.32, 1.42, front + 0.29], [0, 2.02, front + 0.29]]);
  for (const side of [-1, 1]) b.beam('ashlar', [side * 0.33, 1.42, front + 0.295], [0, 2.04, front + 0.295], 0.04, 1.1);
  b.at(0, 0, front + 0.295, 0, () => {
    portal(b, 0, 0.27, 0.54);
    rose(b, 1.05, 0.21);
    b.box('team', 0, 1.5, 0.006, 0.05, 0.22, 0.012);
    b.box('team', 0, 1.585, 0.006, 0.17, 0.05, 0.012);
  });
  // the little spire over the crossing
  turned(b, 'verdigris', [0, 1.8, -0.35], [[0, 0.13], [0.16, 0.13], [0.17, 0.17], [0.85, 0.01]], false, 8);
}

/** The mosque of Suleiman: a mountain of domes, a court with an arcade, and four minarets. */
export function suleymaniye(b: Builder): void {
  b.box('ashlar', 0, 0, 0, 3.7, 0.06, 4.3, 0.9);
  b.at(0, 0, -0.75, 0, () => {
    b.box('ashlar', 0, 0.06, 0, 2.3, 0.86, 2.2);
    b.box('ashlar', 0, 0.92, 0, 2.38, 0.045, 2.28, 1.1);
    b.box('ashlar', 0, 0.96, 0, 1.6, 0.52, 1.6);
    for (const x of [-0.92, 0.92]) for (const z of [-0.8, -0.27, 0.27, 0.8]) dome(b, x, 0.94, z, 0.2, 0.06);
    // half domes in front and behind carry the great one
    for (const z of [-0.78, 0.78]) dome(b, 0, 1.0, z, 0.6, 0.12);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) turned(b, 'ashlar', [x * 0.74, 1.4, z * 0.74], [[0, 0.13], [0.3, 0.13], [0.32, 0.15], [0.44, 0.02]], false, 8);
    turned(b, 'ashlar', [0, 1.46, 0], [[0, 0.8], [0.26, 0.8]], false, 24);
    for (let i = 0; i < 16; i++) b.at(0, 0, 0, ((i + 0.5) * Math.PI) / 8, () => b.box('dark', 0, 1.52, 0.8, 0.09, 0.15, 0.014));
    dome(b, 0, 1.7, 0, 0.78, 0.06);
    eachWall(b, 2.3, 2.2, (w, side) => {
      if (side === 'front') return;
      for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) { stoneWindow(b, x * w, 0.2, 0.13, 0.22, false); lancet(b, x * w, 0.56, 0.12, 0.25); }
      b.box('team', 0, 0.485, 0.004, w * 0.94, 0.035, 0.012);
    });
  });
  // the court
  b.at(0, 0, 1.2, 0, () => {
    b.box('ashlar', 0, 0.06, 0, 2.2, 0.02, 1.6, 1.15);
    for (const [x, z, w, d] of [[0, 0.82, 2.3, 0.08], [-1.11, 0, 0.08, 1.7], [1.11, 0, 0.08, 1.7]] as const) b.box('ashlar', x, 0.06, z, w, 0.52, d);
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const z = -0.64 + i * 0.32;
      dome(b, side * 0.95, 0.56, z, 0.14, 0.03);
      turned(b, 'ashlar', [side * 0.8, 0.08, z - 0.16], [[0, 0.035], [0.42, 0.028], [0.46, 0.05]], false, 8);
    }
    for (const x of [-0.64, -0.32, 0, 0.32, 0.64]) dome(b, x, 0.56, 0.66, 0.14, 0.03);
    b.box('ashlar', 0, 0.55, 0.66, 1.9, 0.03, 0.34, 1.05);
    for (const side of [-1, 1]) b.box('ashlar', side * 0.95, 0.55, 0, 0.34, 0.03, 1.66, 1.05);
    // fountain
    b.box('ashlar', 0, 0.08, 0, 0.3, 0.2, 0.3, 1.1);
    pyramidRoof(b, 'slate', 0.21, 0.3, 0.12);
    b.at(0, 0.06, 0.86, 0, () => {
      b.box('ashlar', 0, 0, 0, 0.5, 0.78, 0.08, 1.08);
      b.at(0, 0, 0.042, 0, () => archedDoor(b, 0, 0.24, 0.46));
      b.box('team', 0, 0.6, 0.046, 0.4, 0.06, 0.012);
    });
    for (const x of [-0.75, -0.45, 0.45, 0.75]) b.at(0, 0, 0.862, 0, () => stoneWindow(b, x, 0.22, 0.11, 0.18, false));
  });
  minaret(b, -1.2, 0.36, 3.6, 0.13);
  minaret(b, 1.2, 0.36, 3.6, 0.13);
  minaret(b, -1.12, 2.02, 2.7, 0.105);
  minaret(b, 1.12, 2.02, 2.7, 0.105);
}

/** Stirling Castle: on its rock, with the gatehouse in front, the great hall and the palace behind the wall. */
export function stirling(b: Builder): void {
  // the rock, in rough steps
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < 0.24) continue;
    const [w, h] = [0.42 + b.random() * 0.3, 0.32 + b.random() * 0.26];
    b.at(Math.cos(a) * 1.62, 0, Math.sin(a) * 1.72, -a + b.random() * 0.5, () => b.box('stone', 0, 0, 0, w, h, 0.42, 0.7 + b.random() * 0.2));
  }
  b.box('stone', 0, 0, 0, 2.9, 0.455, 3.16, 0.85);
  b.box('earth', 0, 0.45, 0, 2.7, 0.012, 3.0, 1.1);
  const ground = 0.46;
  b.at(0, ground, 0, 0, () => {
    // wall all around
    for (const [x, z, turn, length] of [[0, -1.55, Math.PI, 2.9], [1.42, 0, Math.PI / 2, 3.1], [-1.42, 0, -Math.PI / 2, 3.1]] as const) b.at(x, 0, z, turn, () => { b.box('stone', 0, 0, 0, length, 0.52, 0.13); battlements(b, length, 0.52, 0.03, Math.round(length / 0.24)); });
    for (const side of [-1, 1]) b.at(side * 0.98, 0, 1.55, 0, () => { b.box('stone', 0, 0, 0, 0.95, 0.52, 0.13); battlements(b, 0.95, 0.52, 0.03, 4); });
    // gatehouse between round towers
    b.box('stone', 0, 0, 1.52, 0.56, 1.0, 0.44);
    b.at(0, 0, 1.745, 0, () => { archedDoor(b, 0, 0.26, 0.46); b.box('team', 0, 0.6, 0.004, 0.22, 0.28, 0.014); battlements(b, 0.56, 1.0, -0.03, 3); });
    for (const side of [-1, 1]) {
      turned(b, 'stone', [side * 0.42, 0, 1.6], [[0, 0.23], [1.12, 0.2], [1.14, 0.24], [1.2, 0.24]], false, 14);
      needle(b, 'slate', side * 0.42, 1.2, 1.6, 0.25, 0.46, 14);
      b.at(side * 0.42, 0, 1.815, 0, () => { b.box('dark', 0, 0.4, 0, 0.03, 0.16, 0.014); b.box('dark', 0, 0.8, -0.012, 0.03, 0.14, 0.014); });
    }
    // the great hall, lime washed
    b.at(-0.55, 0, -0.45, Math.PI / 2, () => {
      const hall: HouseShape = { length: 1.8, depth: 0.82, wall: 1.05, roof: 0.56, cover: 'slate', walls: 'plaster', overhang: 0.04 };
      gabledVolume(b, hall);
      steppedGables(b, hall, 'plaster');
      quoins(b, 1.8, 0.82, 0, 1.05);
      eachWall(b, 1.8, 0.82, (w, side) => { for (const k of side === 'front' || side === 'back' ? [-0.36, -0.12, 0.12, 0.36] : [-0.2, 0.2]) { stoneWindow(b, k * w, 0.62, 0.11, 0.24, false); stoneWindow(b, k * w, 0.2, 0.09, 0.14, false); } });
      for (const x of [-0.45, 0.1, 0.55]) turned(b, 'ashlar', [x, 1.48, 0.12], [[0, 0.04], [0.3, 0.04]], false, 6);
    });
    // the palace of the Stewarts
    b.at(0.68, 0, -0.62, 0, () => {
      b.box('ashlar', 0, 0, 0, 1.1, 0.95, 1.3);
      b.box('slate', 0, 0.95, 0, 0.98, 0.03, 1.18, 0.8);
      const roof: HouseShape = { length: 0.9, depth: 1.0, wall: 0.02, roof: 0.32, base: 0.97, cover: 'slate', walls: 'ashlar', overhang: 0.02 };
      gabledVolume(b, roof);
      eachWall(b, 1.1, 1.3, (w, side) => {
        battlements(b, w, 0.95, -0.03, Math.round(w / 0.22));
        if (side === 'back' || side === 'left') return;
        for (const k of [-0.32, 0, 0.32]) { stoneWindow(b, k * w, 0.5, 0.13, 0.26, false); for (const s of [-0.5, 0.5]) turned(b, 'ashlar', [(k + s * 0.32) * w, 0.12, 0.03], [[0, 0.02], [0.34, 0.026], [0.42, 0.03], [0.44, 0.012]], false, 6); }
      });
      flag(b, 0.4, 1.0, 0.5, 0.9);
    });
    // chapel royal
    b.at(0.1, 0, -1.2, 0, () => {
      const chapel: HouseShape = { length: 0.9, depth: 0.46, wall: 0.5, roof: 0.34, cover: 'slate', walls: 'ashlar', overhang: 0.03 };
      gabledVolume(b, chapel);
    });
  });
  // the way up
  for (let i = 0; i < 5; i++) b.box('stone', 0, 0, 2.12 - i * 0.075, 0.5, 0.08 + i * 0.09, 0.09, 1.05);
}

/** A stave church like the one in Borgund: roof over roof of shingles, with dragons on the gables. */
export function staveChurch(b: Builder): void {
  b.box('stone', 0, 0, 0, 2.7, 0.1, 3.3, 0.85);
  b.at(0, 0.1, 0.12, Math.PI / 2, () => {
    // each step stands on the roof of the one below; ridge along z
    const steps: [length: number, depth: number, base: number, wall: number, roof: number][] = [
      [2.7, 1.9, 0, 0.42, 0.62], [2.15, 1.18, 0.62, 0.5, 0.44], [1.7, 0.78, 1.12, 0.56, 0.66], [0.62, 0.46, 2.1, 0.4, 0.36], [0.34, 0.26, 2.72, 0.28, 0.26],
    ];
    steps.forEach(([length, depth, base, wall, roof], i) => {
      const shape: HouseShape = { length, depth, wall, roof, base, cover: 'shingle', walls: 'planks', overhang: 0.09 };
      gabledVolume(b, shape);
      if (i === 1 || i === 2 || i === 3) crossedGables(b, shape, 0.12, true);
      eachWall(b, length, depth, (w, side) => {
        const posts = Math.max(2, Math.round(w / 0.26));
        for (let k = 0; k <= posts; k++) b.beam('timber', [-w / 2 + (w * k) / posts, base, 0.012], [-w / 2 + (w * k) / posts, base + wall, 0.012], i > 2 ? 0.028 : 0.042, 1.1);
        for (const y of [base + 0.03, base + wall - 0.03]) b.beam('timber', [-w / 2, y, 0.014], [w / 2, y, 0.014], 0.036, 1.1);
        if (i === 2 && (side === 'front' || side === 'back')) for (let k = 0; k < posts; k++) turned(b, 'dark', [-w / 2 + (w * (k + 0.5)) / posts, base + wall * 0.62, 0.006], [[0, 0.036], [0.012, 0.036]], true, 10);
      });
    });
    needle(b, 'shingle', 0, 3.2, 0, 0.13, 0.5, 4);
    // porches with their own gables: to the front and to both sides
    for (const [x, z, turn] of [[-1.42, 0, 0], [0, 1.02, Math.PI / 2], [0, -1.02, -Math.PI / 2]] as const) b.at(x, 0, z, turn, () => {
      const porch: HouseShape = { length: 0.5, depth: 0.62, wall: 0.5, roof: 0.56, cover: 'shingle', walls: 'planks', overhang: 0.08 };
      gabledVolume(b, porch);
      crossedGables(b, porch, 0.14, true);
      b.at(-0.252, 0, 0, -Math.PI / 2, () => { portal(b, 0, 0.24, 0.48); for (const s of [-1, 1]) b.box('team', s * 0.24, 0.05, 0.01, 0.07, 0.4, 0.014); });
    });
    // round choir with its own little tower
    turned(b, 'planks', [1.5, 0, 0], [[0, 0.44], [0.5, 0.44]], false, 14);
    turned(b, 'shingle', [1.5, 0.46, 0], [[0, 0.54], [0.04, 0.54], [0.4, 0.2]], false, 14);
    turned(b, 'planks', [1.5, 0.84, 0], [[0, 0.2], [0.26, 0.2]], false, 12);
    needle(b, 'shingle', 1.5, 1.08, 0, 0.28, 0.6, 12);
  });
  flag(b, 1.15, 0.1, 1.6, 1.0);
}

/** The Old Minster of Winchester: thick walls with strips of stone, small round arches, square towers with helmets. */
export function winchester(b: Builder): void {
  b.box('stone', 0, 0, 0, 2.7, 0.06, 4.1, 0.85);
  const strips = (w: number, from: number, to: number) => { const n = Math.max(2, Math.round(w / 0.24)); for (let i = 0; i <= n; i++) b.box('ashlar', -w / 2 + (w * i) / n, from, 0.004, 0.034, to - from, 0.02, 1.12); };
  const tower = (x: number, z: number, half: number, high: number, cover: Surface) => b.at(x, 0, z, 0, () => {
    b.box('plaster', 0, 0, 0, half * 2, high, half * 2);
    for (const y of [high * 0.5, high * 0.78, high - 0.04]) b.box('ashlar', 0, y, 0, half * 2 + 0.05, 0.04, half * 2 + 0.05, 1.1);
    eachWall(b, half * 2, half * 2, (w) => { strips(w, 0, high); for (const k of [-0.2, 0.2]) stoneWindow(b, k * w, high * 0.81, w * 0.17, high * 0.12, false); });
    // helmet with four gables
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.triangle('plaster', [[-half, high, half + 0.004], [half, high, half + 0.004], [0, high + half * 1.1, half + 0.004]], 0.95));
    pyramidRoof(b, cover, half + 0.05, high, half * 3.1);
    cross(b, 0, high + half * 3.05, 0);
  });
  b.at(0, 0, 0.1, Math.PI / 2, () => {
    const nave: HouseShape = { length: 3.2, depth: 0.95, wall: 0.95, roof: 0.6, cover: 'shingle', walls: 'plaster', overhang: 0.06 };
    gabledVolume(b, nave);
    eachWall(b, 3.2, 0.95, (w, side) => { if (side === 'front' || side === 'back') { strips(w, 0, 0.95); for (const k of [-0.36, -0.18, 0, 0.18, 0.36]) stoneWindow(b, k * w, 0.58, 0.09, 0.2, false); } });
    for (const side of [-1, 1]) for (const x of [-0.75, 0.35]) b.at(x, 0, side * 0.62, side > 0 ? 0 : Math.PI, () => {
      const chapel: HouseShape = { length: 0.62, depth: 0.5, wall: 0.5, roof: 0.3, cover: 'shingle', walls: 'plaster', overhang: 0.05 };
      gabledVolume(b, chapel);
      b.at(0, 0, 0.25, 0, () => { strips(0.62, 0, 0.5); stoneWindow(b, 0, 0.2, 0.09, 0.17, false); });
    });
  });
  tower(0, 1.55, 0.46, 1.9, 'shingle');
  tower(0, -0.45, 0.52, 2.15, 'shingle');
  turned(b, 'plaster', [0, 0, -1.55], [[0, 0.42], [0.72, 0.42]], false, 14);
  turned(b, 'shingle', [0, 0, -1.55], [[0.7, 0.48], [0.74, 0.48], [1.12, 0.02]], false, 14);
  b.at(0, 0, 2.012, 0, () => { archedDoor(b, 0, 0.28, 0.5); b.box('team', 0, 0.62, 0.012, 0.4, 0.09, 0.02, 1.1); });
  // the grave of Saint Swithun beside the door
  b.box('ashlar', 0.92, 0.06, 1.5, 0.24, 0.16, 0.46, 1.1);
  b.at(-0.95, 0.06, 1.55, 0.3, () => highCross(b, 0.62));
  flag(b, 1.15, 0.06, 1.9, 0.95);
}

/** The monastery of Glendalough: the slender round tower, a church all of stone, crosses and the ring wall. */
export function glendalough(b: Builder): void {
  turned(b, 'turf', [0, 0, 0], [[0, 1.86], [0.05, 1.74]], false, 30);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < 0.16) continue;
    b.at(Math.cos(a) * 1.62, 0, Math.sin(a) * 1.86, -a + Math.PI / 2, () => b.box('stone', 0, 0, 0, 0.27, 0.26 + b.random() * 0.06, 0.15, 0.85 + b.random() * 0.25));
  }
  b.at(-0.85, 0.05, -0.75, 0, () => slenderTower(b, 3.7, 0.27));
  // Saint Kevin's kitchen: a roof of stone, with its own little round tower
  b.at(0.42, 0.05, -0.35, Math.PI / 2, () => {
    const church: HouseShape = { length: 1.7, depth: 0.86, wall: 0.72, roof: 0.92, cover: 'slate', walls: 'stone', overhang: 0.03 };
    gabledVolume(b, church);
    eachWall(b, 1.7, 0.86, (w, side) => { if (side === 'front' || side === 'back') for (const k of [-0.28, 0, 0.28]) stoneWindow(b, k * w, 0.3, 0.07, 0.22, false); });
    turned(b, 'stone', [-0.62, 1.1, 0], [[0, 0.16], [0.95, 0.14]], false, 12);
    needle(b, 'stone', -0.62, 2.05, 0, 0.17, 0.4, 12);
    b.at(-0.852, 0, 0, -Math.PI / 2, () => { archedDoor(b, 0, 0.24, 0.42); b.box('team', 0, 0.52, 0.008, 0.34, 0.07, 0.014); });
  });
  // the way to the church, with high crosses
  for (let i = 0; i < 7; i++) b.box('stone', 0.42 + (b.random() - 0.5) * 0.06, 0.05, 0.72 + i * 0.17, 0.3, 0.014, 0.13, 1.1);
  for (const [x, z, h] of [[0.02, 1.0, 0.95], [0.85, 1.0, 0.78], [-0.75, 0.55, 0.7]] as const) b.at(x, 0.05, z, 0, () => highCross(b, h));
  // cells of the monks
  for (const [x, z, r] of [[-1.0, 0.95, 0.3], [-0.5, 1.35, 0.25], [1.15, 0.45, 0.24]] as const) {
    turned(b, 'stone', [x, 0.05, z], [[0, r], [r * 0.5, r * 0.96], [r, r * 0.72], [r * 1.4, r * 0.32], [r * 1.5, 0.02]], false, 12);
    b.at(x, 0.05, z + r * 0.97, 0, () => b.box('dark', 0, 0, 0, r * 0.4, r * 0.62, 0.03));
  }
  for (const [x, z] of [[1.0, -1.25], [0.75, -1.35], [-0.1, -1.4], [-0.35, -1.3]] as const) b.box('stone', x, 0.05, z, 0.12, 0.2, 0.04, 1.05);
  flag(b, 0.32, 0.05, 1.82, 0.9);
}

/** A hill with the largest picture stones of the Picts; the tall one tells of a battle, like Sueno's Stone. */
export function pictureStones(b: Builder): void {
  turned(b, 'turf', [0, 0, 0], [[0, 1.85], [0.1, 1.72], [0.2, 1.35], [0.24, 0.9]], false, 28);
  // the great stone, carved in rows
  b.at(0, 0.22, -0.1, 0, () => {
    const [w, d, high] = [0.66, 0.2, 2.7];
    for (let i = 0; i < 9; i++) b.box('ashlar', 0, i * 0.3, 0, w - i * 0.016, 0.302, d - i * 0.005, 0.92 + (i % 2) * 0.05);
    b.box('stone', 0, 0, 0, w + 0.24, 0.14, d + 0.24, 0.9);
    for (const face of [0, Math.PI]) b.at(0, 0, 0, face, () => b.at(0, 0, d / 2 + 0.002, 0, () => {
      // a cross with a ring above, warriors in rows below
      b.box('stone', 0, high * 0.58, 0, 0.1, high * 0.36, 0.022, 0.62);
      b.box('stone', 0, high * 0.77, 0, 0.42, 0.1, 0.022, 0.62);
      turned(b, 'stone', [0, high * 0.77 + 0.05, -0.012], [[0, 0.15], [0.024, 0.15]], true, 18);
      turned(b, 'team', [0, high * 0.77 + 0.05, 0.012], [[0, 0.055], [0.01, 0.055]], true, 12);
      for (let row = 0; row < 4; row++) {
        const y = 0.24 + row * 0.31;
        b.box('stone', 0, y - 0.03, 0, w - 0.1, 0.014, 0.012, 0.6);
        for (let i = 0; i < 6; i++) {
          const x = -0.23 + i * 0.092;
          b.box('stone', x, y, 0, 0.034, 0.12, 0.018, 0.58);
          b.box('stone', x, y + 0.13, 0, 0.026, 0.03, 0.018, 0.58);
          if (row % 2) b.beam('stone', [x + 0.03, y, 0.008], [x + 0.03, y + 0.19, 0.008], 0.009, 0.55);
        }
      }
    }));
  });
  // seven more around it
  for (let i = 0; i < 7; i++) {
    const a = Math.PI / 2 + ((i + 0.5) * Math.PI * 2) / 7;
    b.at(Math.cos(a) * 1.3, 0.16, Math.sin(a) * 1.3, Math.PI / 2 - a, () => symbolStone(b, 0.82 + (i % 3) * 0.14));
  }
  // fire bowls and steps
  for (const x of [-0.42, 0.42]) {
    turned(b, 'stone', [x, 0.2, 0.75], [[0, 0.1], [0.16, 0.07], [0.22, 0.13], [0.26, 0.13]], false, 10);
    turned(b, 'ember', [x, 0.44, 0.75], [[0, 0.09], [0.05, 0.06], [0.11, 0.01]], false, 7);
  }
  for (let i = 0; i < 4; i++) b.box('stone', 0, 0, 1.88 - i * 0.16, 0.5, 0.05 + i * 0.05, 0.17, 1.05);
  for (const x of [-0.36, 0.36]) flag(b, x, 0, 1.92, 0.95);
}

export const WONDER_MODELS: Record<string, (b: Builder) => void> = {
  wonder_england: canterbury, wonder_france: notreDame, wonder_swiss: bernMinster, wonder_habsburg: stephansdom, wonder_vikings: staveChurch, wonder_saxons: winchester,
  wonder_picts: pictureStones, wonder_scots: stirling, wonder_irish: glendalough, wonder_ottomans: suleymaniye, wonder_hussites: tyn, wonder_poland: cracow, wonder_sweden: uppsala,
};
