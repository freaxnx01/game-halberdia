import type { Builder, Surface } from './builder';
import { turned } from './models';
import { chimney, doorAt, eachWall, gabledVolume, pyramidRoof, timberFrame, windowAt } from './parts';

/** Where the tower stands on its ground; beside it is the hut of the keeper. */
const [TX, TZ] = [-0.38, 0.3];

/** An iron basket with logs, its bottom at height y. */
function basket(b: Builder, x: number, y: number, z: number, size = 1): void {
  turned(b, 'pitch', [x, y, z], [[0, 0.1 * size], [0.03, 0.13 * size]], false, 10);
  for (let i = 0; i < 10; i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5)];
    b.beam('pitch', [x + c * 0.12 * size, y + 0.02, z + s * 0.12 * size], [x + c * 0.18 * size, y + 0.2 * size, z + s * 0.18 * size], 0.014);
    b.beam('pitch', [x + c * 0.17 * size, y + 0.17 * size, z + s * 0.17 * size], [x + Math.cos(((i + 1) * Math.PI) / 5) * 0.17 * size, y + 0.17 * size, z + Math.sin(((i + 1) * Math.PI) / 5) * 0.17 * size], 0.014);
  }
  for (const [turn, up] of [[0.3, 0.05], [1.5, 0.09], [2.6, 0.13]] as const) {
    const [c, s] = [Math.cos(turn) * 0.15 * size, Math.sin(turn) * 0.15 * size];
    b.beam('bark', [x - c, y + up * size, z - s], [x + c, y + (up + 0.05) * size, z + s], 0.05 * size);
  }
}

/** Small and low, with firewood beside it. */
function hut(b: Builder, walls: Surface, cover: Surface, framed = false): void {
  b.at(0.5, 0, -0.5, 0, () => {
    b.box('stone', 0, 0, 0, 0.92, 0.06, 0.72, 0.9);
    gabledVolume(b, { length: 0.86, depth: 0.66, wall: 0.4, roof: 0.36, base: 0.05, cover, walls, overhang: 0.06 });
    eachWall(b, 0.86, 0.66, (width, wall) => {
      if (framed) timberFrame(b, width, 0.05, 0.45, 3);
      if (wall === 'front') {
        doorAt(b, -0.16, 0.2, 0.33);
        windowAt(b, 0.2, 0.18, 0.11, 0.12, 'team');
      } else if (wall !== 'back') windowAt(b, 0, 0.2, 0.1, 0.12, null);
    });
    if (walls !== 'planks') chimney(b, 0.24, -0.1, 0.86);
  });
  logs(b, 0.62, 0.3);
}

function logs(b: Builder, x: number, z: number): void {
  for (const [row, count] of [[0, 4], [1, 3], [2, 2]] as const) for (let i = 0; i < count; i++) {
    const [y, dz] = [0.045 + row * 0.075, (i - (count - 1) / 2) * 0.09];
    b.beam('bark', [x - 0.2, y, z + dz], [x + 0.2 + b.random() * 0.04, y, z + dz], 0.08);
  }
}

/** Slits up the wall, wherever it is `r` thick at height y. */
function slits(b: Builder, places: [y: number, r: number, turn: number][]): void {
  for (const [y, r, turn] of places) b.at(TX, 0, TZ, turn, () => {
    b.box('ashlar', 0, y - 0.03, r, 0.13, 0.22, 0.03, 0.95);
    b.box('dark', 0, y, r + 0.012, 0.06, 0.16, 0.012);
  });
}
function entrance(b: Builder, r: number): void {
  b.at(TX, 0, TZ, 0, () => b.at(0, 0, r, 0, () => {
    doorAt(b, 0, 0.2, 0.38);
    b.box('team', 0, 0.44, 0.03, 0.28, 0.05, 0.03, 1.1);
  }));
}

/** A platform with a rail around it, the rail `r` from the middle. */
function gallery(b: Builder, y: number, r: number, sides: number, surface: Surface = 'timber'): void {
  turned(b, surface, [TX, y - 0.09, TZ], [[0, r - 0.09], [0.06, r + 0.03], [0.1, r + 0.03]], false, sides);
  for (let i = 0; i < 12; i++) {
    const p = (k: number, up: number): [number, number, number] => [TX + Math.cos((k * Math.PI) / 6) * r, y + up, TZ + Math.sin((k * Math.PI) / 6) * r];
    b.beam('timber', p(i, 0), p(i, 0.16), 0.02);
    for (const up of [0.09, 0.16]) b.beam('timber', p(i, up), p(i + 1, up), 0.016);
  }
}

/** A room of glass with a cap, its floor at height y. */
function lantern(b: Builder, y: number, r: number, cap: Surface): void {
  turned(b, 'ashlar', [TX, y, TZ], [[0, r], [0.08, r]], false, 8);
  turned(b, 'dark', [TX, y + 0.08, TZ], [[0, r * 0.93], [0.34, r * 0.93]], false, 8);
  for (let i = 0; i < 8; i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 4) * r * 0.96, Math.sin((i * Math.PI) / 4) * r * 0.96];
    b.beam('timber', [TX + c, y + 0.06, TZ + s], [TX + c, y + 0.43, TZ + s], 0.03);
  }
  turned(b, cap, [TX, y + 0.42, TZ], [[0, r * 1.25], [0.06, r * 1.15], [0.17, r * 0.72], [0.24, 0.05]], false, 16);
  turned(b, 'bronze', [TX, y + 0.65, TZ], [[0, 0.02], [0.04, 0.05], [0.08, 0.04], [0.11, 0.01]], false, 8);
}

/** Of stone, round or with corners, and an open fire on top. */
function fireTower(b: Builder, walls: Surface, sides: number, cover: Surface, framed = false): void {
  turned(b, 'stone', [TX, 0, TZ], [[0, 0.56], [0.14, 0.53]], false, sides);
  turned(b, walls, [TX, 0, TZ], [[0.12, 0.48], [1.1, 0.43], [2.1, 0.38]], false, sides);
  turned(b, 'ashlar', [TX, 1.06, TZ], [[0, 0.45], [0.07, 0.45]], false, sides);
  // a parapet around the platform
  turned(b, 'ashlar', [TX, 2.04, TZ], [[0, 0.39], [0.1, 0.47], [0.16, 0.47]], false, sides);
  for (let i = 0; i < 8; i++) b.at(TX, 0, TZ, (i * Math.PI) / 4 + Math.PI / 8, () => b.box(walls, 0, 2.2, 0.41, 0.2, 0.13, 0.09));
  basket(b, TX, 2.2, TZ, 1.35);
  entrance(b, sides === 8 ? 0.46 : 0.49);
  slits(b, [[0.72, 0.43, 0], [1.4, 0.4, 0], [0.9, 0.43, Math.PI / 2], [1.6, 0.39, Math.PI / 2], [1.2, 0.41, -Math.PI / 2], [1.2, 0.41, Math.PI]]);
  hut(b, framed ? 'plaster' : walls, cover, framed);
}

/** A square tower with a steep roof of tiles, and the light in the windows below it. */
function roofTower(b: Builder): void {
  b.at(TX, 0, TZ, 0, () => {
    b.box('stone', 0, 0, 0, 0.92, 0.16, 0.92, 0.9);
    b.box('plaster', 0, 0.14, 0, 0.8, 1.72, 0.8);
    for (const y of [0.98, 1.8]) b.box('ashlar', 0, y, 0, 0.86, 0.06, 0.86);
    for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) b.box('timber', x, 1.86, z, 0.09, 0.42, 0.09);
    b.box('dark', 0, 1.88, 0, 0.62, 0.36, 0.62);
    for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) b.at(0, 0, 0, turn, () => {
      b.box('timber', 0, 1.98, 0.37, 0.7, 0.035, 0.035);
      for (const x of [-0.12, 0.12]) b.box('timber', x, 1.86, 0.37, 0.03, 0.4, 0.03);
      if (turn) windowAt(b, 0, 1.25, 0.12, 0.17, 'team');
    });
    pyramidRoof(b, 'tile', 0.52, 2.26, 0.72);
  });
  entrance(b, 0.4);
  slits(b, [[1.25, 0.4, 0], [0.55, 0.4, Math.PI / 2]]);
  hut(b, 'plaster', 'tile', true);
}

/** Broad at its foot like an oak, with a lamp behind glass. */
function lampTower(b: Builder, walls: Surface, stripes: Surface | null, cap: Surface): void {
  const rings: [number, number][] = [[0.1, 0.56], [0.35, 0.47], [0.75, 0.4], [1.25, 0.345], [1.8, 0.31], [2.35, 0.29]];
  turned(b, 'stone', [TX, 0, TZ], [[0, 0.62], [0.12, 0.6]], false, 20);
  rings.slice(1).forEach((ring, i) => turned(b, stripes && i % 2 ? stripes : walls, [TX, 0, TZ], [rings[i]!, ring], false, 20));
  gallery(b, 2.36, 0.42, 20, 'ashlar');
  lantern(b, 2.36, 0.25, cap);
  entrance(b, 0.5);
  slits(b, [[0.95, 0.37, 0], [1.75, 0.31, 0], [1.3, 0.335, Math.PI / 2], [1.3, 0.335, -Math.PI / 2]]);
  hut(b, walls === 'ashlar' ? 'ashlar' : 'plaster', 'slate');
}

/** White, slender, with a gallery and a pointed cap of lead. */
function minaret(b: Builder): void {
  turned(b, 'ashlar', [TX, 0, TZ], [[0, 0.55], [0.5, 0.5]], false, 8);
  turned(b, 'plaster', [TX, 0, TZ], [[0.48, 0.42], [2.0, 0.34]], false, 16);
  for (const y of [0.5, 1.25]) turned(b, 'ashlar', [TX, y, TZ], [[0, y < 1 ? 0.47 : 0.41], [0.06, y < 1 ? 0.47 : 0.41]], false, 16);
  gallery(b, 2.06, 0.46, 16, 'ashlar');
  lantern(b, 2.06, 0.27, 'verdigris');
  turned(b, 'verdigris', [TX, 2.55, TZ], [[0, 0.26], [0.5, 0.02]], false, 16);
  entrance(b, 0.48);
  slits(b, [[0.85, 0.405, 0], [1.6, 0.36, 0], [1.1, 0.395, Math.PI / 2]]);
  hut(b, 'plaster', 'tile');
}

/** Four long legs with a platform for the fire, as watchmen on the coast had them. */
function beacon(b: Builder): void {
  const leg = (sx: number, sz: number, y: number): [number, number, number] => [TX + sx * (0.52 - y * 0.13), y, TZ + sz * (0.52 - y * 0.13)];
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const;
  corners.forEach(([sx, sz], i) => {
    const [nx, nz] = corners[(i + 1) % 4]!;
    b.beam('bark', leg(sx, sz, 0), leg(sx, sz, 1.95), 0.09);
    for (const y of [0.65, 1.3]) b.beam('timber', leg(sx, sz, y), leg(nx, nz, y), 0.055);
    b.beam('timber', leg(sx, sz, 0.05), leg(nx, nz, 0.65), 0.04);
    b.beam('timber', leg(nx, nz, 0.65), leg(sx, sz, 1.3), 0.04);
    // rail
    const rail = (kx: number, kz: number, y: number): [number, number, number] => [TX + kx * 0.38, y, TZ + kz * 0.38];
    b.beam('timber', rail(sx, sz, 1.95), rail(sx, sz, 2.22), 0.045);
    b.beam('timber', rail(sx, sz, 2.18), rail(nx, nz, 2.18), 0.03);
  });
  for (let i = 0; i < 6; i++) b.box('planks', TX - 0.35 + i * 0.14, 1.93, TZ, 0.13, 0.04, 0.84, 0.9 + b.random() * 0.2);
  // stones under the fire, so that the boards do not burn
  turned(b, 'stone', [TX, 1.96, TZ], [[0, 0.24], [0.08, 0.22]], false, 9);
  basket(b, TX, 2.04, TZ, 1.25);
  // ladder
  for (const x of [-0.1, 0.1]) b.beam('timber', [TX + x, 0, TZ + 0.66], [TX + x, 2.02, TZ + 0.38], 0.03);
  for (let i = 1; i < 11; i++) b.beam('timber', [TX - 0.1, i * 0.184, TZ + 0.66 - i * 0.026], [TX + 0.1, i * 0.184, TZ + 0.66 - i * 0.026], 0.022);
  b.box('team', TX, 1.72, TZ + 0.345, 0.3, 0.2, 0.02, 1.1);
  hut(b, 'planks', 'turf');
}

/** What the Romans left: corners of brick bands, crumbled above, with a new fire on it. */
function romanTower(b: Builder): void {
  const steps = [[0, 0.62, 0.72], [0.7, 0.54, 0.6], [1.28, 0.46, 0.5]] as const;
  for (const [y, r, high] of steps) {
    turned(b, 'stone', [TX, y, TZ], [[0, r], [high, r - 0.02]], false, 8);
    for (const up of [0.2, 0.44]) turned(b, 'brick', [TX, y + up, TZ], [[0, r + 0.004], [0.045, r + 0.004]], false, 8);
  }
  for (let i = 0; i < 8; i++) b.at(TX, 0, TZ, (i * Math.PI) / 4, () => b.box('stone', 0, 1.76, 0.36, 0.22, 0.05 + 0.17 * b.random(), 0.12, 0.9 + b.random() * 0.2));
  turned(b, 'planks', [TX, 1.76, TZ], [[0, 0.33], [0.05, 0.33]], false, 8);
  basket(b, TX, 1.82, TZ, 1.4);
  entrance(b, 0.58);
  slits(b, [[0.9, 0.5, 0], [0.95, 0.5, Math.PI / 2], [1.4, 0.42, 0]]);
  for (const [x, z, size] of [[-0.8, -0.55, 0.16], [-0.55, -0.72, 0.11], [0.3, 0.82, 0.13]] as const) b.at(x, 0, z, x * 5, () => b.box('stone', 0, 0, 0, size, size * 0.7, size * 1.2));
  hut(b, 'planks', 'thatch');
}

/** Thick, in two steps, whitewashed like the hut beside it. */
function monksTower(b: Builder): void {
  turned(b, 'stone', [TX, 0, TZ], [[0, 0.62], [1.3, 0.55]], false, 18);
  turned(b, 'ashlar', [TX, 1.26, TZ], [[0, 0.58], [0.07, 0.6], [0.2, 0.6]], false, 18);
  turned(b, 'stone', [TX, 1.4, TZ], [[0, 0.36], [0.6, 0.34]], false, 16);
  turned(b, 'ashlar', [TX, 1.98, TZ], [[0, 0.38], [0.06, 0.38]], false, 16);
  basket(b, TX, 2.04, TZ, 1.35);
  entrance(b, 0.6);
  slits(b, [[0.75, 0.57, 0], [0.8, 0.57, Math.PI / 2], [1.6, 0.35, 0]]);
  hut(b, 'stone', 'thatch');
}

/** A long lever on a forked post lifts the basket into the air. */
function lever(b: Builder): void {
  turned(b, 'stone', [TX, 0, TZ], [[0, 0.5], [0.12, 0.44]], false, 12);
  for (const x of [-0.09, 0.09]) b.beam('timber', [TX + x, 0.05, TZ], [TX + x, 1.45, TZ], 0.1);
  for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) b.at(TX, 0, TZ, turn, () => b.beam('timber', [0.06, 0.8, 0], [0.42, 0.08, 0], 0.06));
  b.beam('pitch', [TX - 0.17, 1.36, TZ], [TX + 0.17, 1.36, TZ], 0.05);
  const [tip, end]: [number, number, number][] = [[TX, 2.42, TZ - 0.62], [TX, 0.62, TZ + 0.46]];
  b.beam('bark', tip!, end!, 0.09);
  // a stone as counterweight
  b.beam('pitch', end!, [TX, 0.42, TZ + 0.46], 0.02);
  b.box('stone', TX, 0.22, TZ + 0.46, 0.24, 0.2, 0.2);
  b.beam('pitch', tip!, [TX, 2.2, TZ - 0.62], 0.02);
  basket(b, TX, 1.98, TZ - 0.62, 1.2);
  for (const side of [-0.15, 0.15]) b.beam('pitch', [TX, 2.4, TZ - 0.62], [TX + side, 2.18, TZ - 0.62], 0.014);
  b.at(TX + 0.24, 0, TZ, 0, () => { b.box('timber', 0, 0, 0, 0.03, 1.1, 0.03); b.box('team', 0.12, 0.84, 0, 0.22, 0.2, 0.012, 1.1); });
  hut(b, 'falu', 'shingle');
}

export const LIGHTHOUSE_MODELS: Record<string, (b: Builder) => void> = {
  lighthouse_octagon: (b) => fireTower(b, 'ashlar', 8, 'thatch', true),
  lighthouse_round: (b) => fireTower(b, 'stone', 18, 'slate'),
  lighthouse_brick: (b) => fireTower(b, 'brick', 8, 'tile'),
  lighthouse_roof: roofTower,
  lighthouse_minaret: minaret,
  lighthouse_lever: lever,
  lighthouse_beacon: beacon,
  lighthouse_roman: romanTower,
  lighthouse_monks: monksTower,
  lighthouse_striped: (b) => lampTower(b, 'plaster', 'falu', 'slate'),
  lighthouse_white: (b) => lampTower(b, 'plaster', null, 'verdigris'),
  lighthouse_ashlar: (b) => lampTower(b, 'ashlar', null, 'slate'),
};

/** Where it shines from; `open`: a fire, otherwise a lamp behind glass. */
export const LIGHTS: Record<string, { at: [number, number, number]; open: boolean }> = {
  ...Object.fromEntries(([['octagon', 2.42], ['round', 2.42], ['brick', 2.42], ['beacon', 2.24], ['roman', 2.04], ['monks', 2.26]] as const).map(([name, y]) => [`lighthouse_${name}`, { at: [TX, y, TZ], open: true }])),
  lighthouse_lever: { at: [TX, 2.18, TZ - 0.62], open: true },
  ...Object.fromEntries(([['roof', 2.06], ['minaret', 2.3], ['striped', 2.6], ['white', 2.6], ['ashlar', 2.6]] as const).map(([name, y]) => [`lighthouse_${name}`, { at: [TX, y, TZ], open: false }])),
};

/** That of each side, and the one of the third age. */
export const LIGHTHOUSES: Record<string, [early: string, modern?: string]> = {
  england: ['lighthouse_octagon', 'lighthouse_striped'], france: ['lighthouse_round', 'lighthouse_ashlar'], habsburg: ['lighthouse_roof', 'lighthouse_white'], sweden: ['lighthouse_lever', 'lighthouse_white'],
  swiss: ['lighthouse_roof', 'lighthouse_white'], hussites: ['lighthouse_roof'], scots: ['lighthouse_round'], poland: ['lighthouse_brick'], ottomans: ['lighthouse_minaret'],
  vikings: ['lighthouse_beacon'], picts: ['lighthouse_beacon'], saxons: ['lighthouse_roman'], irish: ['lighthouse_monks'],
};
