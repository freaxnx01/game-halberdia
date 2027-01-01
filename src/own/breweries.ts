import type { Builder, Surface } from './builder';
import { turned } from './models';
import { chimney, doorAt, eachWall, gableBoards, gabledVolume, pyramidRoof, windowAt, type HouseShape } from './parts';

/** Where beer, mead, wine or coffee is poured. On ground of 2.5 by 2.5, the door looks to +z. */
const PI = Math.PI;

/** A cask, upright or lying along z, with its hoops. */
function cask(b: Builder, x: number, y: number, z: number, size = 1, lying = false): void {
  const [long, r] = [0.24 * size, 0.1 * size];
  const at: [number, number, number] = lying ? [x, y + r, z - long / 2] : [x, y, z];
  turned(b, 'planks', at, [[0, r * 0.8], [long * 0.25, r * 0.96], [long * 0.5, r], [long * 0.75, r * 0.96], [long, r * 0.8], [long + 0.001, 0]], lying, 12);
  for (const t of [0.14, 0.34, 0.66, 0.86]) turned(b, 'pitch', at, [[long * (t - 0.03), r * 1.0], [long * (t + 0.03), r * 1.02]], lying, 12);
}
/** Three casks on the ground and one or two on top. */
function pile(b: Builder, x: number, z: number, wide = 3): void {
  for (let i = 0; i < wide; i++) cask(b, x + i * 0.205, 0.02, z, 1, true);
  for (let i = 0; i < wide - 1; i++) cask(b, x + 0.1 + i * 0.205, 0.195, z, 1, true);
  for (const dx of [-0.11, (wide - 1) * 0.205 + 0.11]) b.box('timber', x + dx, 0, z, 0.04, 0.05, 0.22);
}

/** A table with benches, and jugs on it. */
function table(b: Builder, x: number, z: number, turn: number, jug: Surface = 'tile'): void {
  b.at(x, 0, z, turn, () => {
    for (const end of [-0.2, 0.2]) for (const side of [-1, 1]) b.beam('timber', [end, 0, side * 0.08], [end, 0.19, -side * 0.04], 0.024);
    b.box('planks', 0, 0.19, 0, 0.56, 0.024, 0.2, 1.1);
    for (const side of [-1, 1]) {
      b.box('planks', 0, 0.1, side * 0.19, 0.54, 0.02, 0.09, 0.9);
      for (const end of [-0.2, 0.2]) b.box('timber', end, 0, side * 0.19, 0.03, 0.1, 0.07);
    }
    for (const [i, jx, jz] of [[0, -0.18, 0.04], [1, 0.02, -0.05], [2, 0.17, 0.05], [3, -0.06, 0.06]] as const) {
      turned(b, i === 1 ? jug : 'planks', [jx, 0.214, jz], i === 1 ? [[0, 0.02], [0.035, 0.036], [0.075, 0.02], [0.09, 0.026]] : [[0, 0.018], [0.045, 0.016]], false, 8);
      if (i !== 1) turned(b, 'cloth', [jx, 0.259, jz], [[0, 0.017], [0.008, 0.013], [0.012, 0]], false, 8);
    }
  });
}

/** A sign on an iron arm: a mug, a bunch of grapes or a horn. */
function sign(b: Builder, x: number, y: number, z: number): void {
  b.beam('pitch', [x, y, z], [x, y, z + 0.24], 0.016);
  b.beam('pitch', [x, y - 0.1, z], [x, y, z + 0.13], 0.01);
  b.box('team', x, y - 0.17, z + 0.17, 0.018, 0.15, 0.13, 1.1);
  b.box('ore', x, y - 0.14, z + 0.165, 0.026, 0.085, 0.06);
  b.box('cloth', x, y - 0.055, z + 0.165, 0.028, 0.02, 0.066);
}

function yard(b: Builder): void {
  turned(b, 'earth', [0, 0, 0.35], [[0, 1.12], [0.012, 1.08]], false, 20);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) {
    const [x, z] = [-0.84 + i * 0.21 + (k % 2) * 0.09, 0.2 + k * 0.18];
    if (Math.hypot(x, z - 0.35) > 0.95 || b.random() < 0.3) continue;
    b.at(x, 0, z, (b.random() - 0.5) * 0.3, () => b.box('stone', 0, 0, 0, 0.16 + b.random() * 0.04, 0.018, 0.14 + b.random() * 0.03, 0.75 + b.random() * 0.25));
  }
}

/** The copper on its hearth, under a lean-to: here one sees what the house is for. */
function kettle(b: Builder, x: number, z: number, cover: Surface): void {
  b.at(x, 0, z, 0, () => {
    turned(b, 'stone', [0, 0, 0], [[0, 0.24], [0.2, 0.22], [0.201, 0]], false, 12);
    b.box('dark', 0, 0.03, 0.222, 0.13, 0.1, 0.012);
    turned(b, 'bronze', [0, 0.18, 0], [[0, 0.19], [0.12, 0.22], [0.2, 0.2], [0.27, 0.12], [0.33, 0.05], [0.42, 0.04], [0.43, 0]], false, 16);
    for (const px of [-0.33, 0.33]) b.beam('timber', [px, 0, 0.3], [px, 0.68, 0.3], 0.04);
    b.beam('timber', [-0.36, 0.68, 0.3], [0.36, 0.68, 0.3], 0.036);
    // both sides, one sees below it
    b.quad(cover, [[-0.42, 0.66, 0.38], [0.42, 0.66, 0.38], [0.42, 0.9, -0.28], [-0.42, 0.9, -0.28]]);
    b.quad(cover, [[0.42, 0.63, 0.38], [-0.42, 0.63, 0.38], [-0.42, 0.87, -0.28], [0.42, 0.87, -0.28]], { shade: 0.5 });
  });
}

function brewery(b: Builder, walls: Surface, cover: Surface, timbered: boolean): void {
  yard(b);
  const shape: HouseShape = { length: 1.95, depth: 0.95, wall: 0.78, roof: 0.62, cover, walls, timbered, overhang: 0.07 };
  b.at(0, 0, -0.55, 0, () => {
    b.box('stone', 0, 0, 0, shape.length + 0.05, 0.09, shape.depth + 0.05);
    gabledVolume(b, shape);
    gableBoards(b, shape);
    // the chimney of the brewhouse is the highest thing for a long way
    chimney(b, 0.62, -0.12, 1.78);
    eachWall(b, shape.length, shape.depth, (width, side) => {
      if (side === 'front') {
        doorAt(b, -0.22, 0.3, 0.46);
        for (const x of [-0.72, 0.22]) windowAt(b, x, 0.26, 0.17, 0.2, 'team');
        for (const x of [-0.72, -0.22, 0.22, 0.72]) windowAt(b, x, 0.56, 0.12, 0.13, null);
        sign(b, 0.02, 0.62, 0.01);
      } else for (const x of side === 'back' ? [-0.6, 0, 0.6] : [-0.2, 0.2]) windowAt(b, x * Math.min(1, width), 0.34, 0.15, 0.2, 'planks');
    });
    // sacks of malt go up here
    b.at(shape.length / 2, 0, 0, PI / 2, () => { b.box('planks', 0, 0.86, 0.004, 0.2, 0.24, 0.02, 0.7); b.beam('timber', [0, 1.2, 0], [0, 1.2, 0.24], 0.035); });
  });
  kettle(b, 0.72, 0.24, cover);
  pile(b, -1.02, 0.12);
  cask(b, 1.08, 0, 0.72);
  cask(b, 0.9, 0, 0.86, 0.85);
  table(b, -0.62, 0.72, 0.1);
  table(b, 0.24, 0.86, -0.12);
}

/** Vines on a trellis, a press with its great screw, and wine in casks. */
function winery(b: Builder, walls: Surface, cover: Surface): void {
  yard(b);
  const shape: HouseShape = { length: 1.9, depth: 0.95, wall: 0.7, roof: 0.5, cover, walls, overhang: 0.07 };
  b.at(0, 0, -0.55, 0, () => {
    b.box('stone', 0, 0, 0, shape.length + 0.05, 0.09, shape.depth + 0.05);
    gabledVolume(b, shape);
    gableBoards(b, shape);
    chimney(b, -0.6, -0.1, 1.42);
    eachWall(b, shape.length, shape.depth, (width, side) => {
      if (side === 'front') {
        doorAt(b, 0, 0.36, 0.48);
        for (const x of [-0.6, 0.6]) windowAt(b, x, 0.28, 0.17, 0.22, 'team');
        sign(b, 0.27, 0.62, 0.01);
      } else for (const x of side === 'back' ? [-0.55, 0.55] : [-0.2, 0.2]) windowAt(b, x * Math.min(1, width), 0.32, 0.15, 0.2, 'planks');
    });
  });
  // an arbour over the tables
  for (const x of [-1.0, -0.5, 0]) for (const z of [0.3, 0.95]) b.beam('timber', [x, 0, z], [x, 0.66, z], 0.03);
  for (const z of [0.3, 0.52, 0.74, 0.95]) b.beam('timber', [-1.08, 0.67, z], [0.08, 0.67, z], 0.022);
  for (let i = 0; i < 260; i++) {
    const [x, z, turn] = [-1.08 + b.random() * 1.16, 0.24 + b.random() * 0.78, b.random() * 6.3];
    const [size, tilt, y] = [0.035 + b.random() * 0.03, (b.random() - 0.5) * 0.05, 0.675 + b.random() * 0.06];
    // a leaf from above, and from below
    b.at(x, 0, z, turn, () => {
      b.quad('green', [[-size, y - tilt, size], [size, y + tilt, size], [size * 0.8, y + tilt, -size], [-size * 0.8, y - tilt, -size]], { shade: 0.65 + b.random() * 0.6 });
      b.quad('green', [[size, y + tilt - 0.002, size], [-size, y - tilt - 0.002, size], [-size * 0.8, y - tilt - 0.002, -size], [size * 0.8, y + tilt - 0.002, -size]], { shade: 0.4 });
    });
    if (i % 20 === 0) for (let k = 0; k < 5; k++) turned(b, 'berry', [x + ((k % 2) - 0.5) * 0.024, 0.62 - k * 0.014, z + ((k % 3) - 1) * 0.012], [[0, 0.004], [0.01, 0.014], [0.024, 0.004]], false, 6);
  }
  table(b, -0.52, 0.62, 0);
  b.at(0.62, 0, 0.42, 0.2, () => {
    b.box('timber', 0, 0, 0, 0.6, 0.1, 0.44);
    turned(b, 'planks', [0, 0.1, 0], [[0, 0.17], [0.24, 0.17], [0.241, 0]], false, 14);
    for (const y of [0.14, 0.27]) turned(b, 'pitch', [0, y, 0], [[0, 0.174], [0.02, 0.174]], false, 14);
    for (const x of [-0.25, 0.25]) b.box('timber', x, 0.1, 0, 0.06, 0.62, 0.08);
    b.box('timber', 0, 0.62, 0, 0.6, 0.1, 0.1, 1.1);
    turned(b, 'planks', [0, 0.34, 0], [[0, 0.03], [0.46, 0.03], [0.461, 0]], false, 8);
    b.beam('timber', [-0.24, 0.48, 0.05], [0.24, 0.48, -0.05], 0.03);
  });
  pile(b, 0.32, 0.95);
  cask(b, 1.08, 0, 0.72);
}

/** A long hall of boards under a steep roof, with horns over the door and mead in the open. */
function meadHall(b: Builder, cover: Surface): void {
  yard(b);
  const shape: HouseShape = { length: 2.1, depth: 1.05, wall: 0.46, roof: 0.82, cover, walls: 'planks', base: 0.08, overhang: 0.12 };
  b.at(0, 0, -0.5, 0, () => {
    b.box('stone', 0, 0, 0, shape.length + 0.08, 0.08, shape.depth + 0.08);
    gabledVolume(b, shape);
    gableBoards(b, shape);
    // the smoke leaves through a small roof on the ridge
    b.box('timber', 0.3, 1.32, 0, 0.32, 0.12, 0.2, 0.8);
    b.at(0.3, 0, 0, 0, () => pyramidRoof(b, cover, 0.17, 1.44, 0.14));
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) b.beam('timber', [-0.96 + i * 0.32, 0.03, side * 0.7], [-0.96 + i * 0.32, 0.5, side * 0.53], 0.045, 1.2);
    b.at(0, 0, shape.depth / 2, 0, () => {
      doorAt(b, -0.16, 0.32, 0.46);
      windowAt(b, 0.5, 0.26, 0.13, 0.14, null);
    });
    // drinking horns on the gable, where one sees them from afar
    b.at(shape.length / 2, 0, 0, PI / 2, () => {
      turned(b, 'team', [0, 0.78, 0.004], [[0, 0.12], [0.02, 0.115], [0.03, 0.03]], true, 14);
      for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
        const at = (t: number): [number, number, number] => [side * (0.05 + 0.22 * t), 0.76 + 0.2 * t * t, 0.045];
        b.beam('stem', at(k / 4), at((k + 1) / 4), 0.042 - k * 0.009);
      }
    });
  });
  // honey comes from straw hives on a board
  b.at(0.86, 0, 0.3, 0.1, () => {
    for (const x of [-0.24, 0.24]) b.box('timber', x, 0, 0, 0.05, 0.16, 0.14);
    b.box('planks', 0, 0.16, 0, 0.62, 0.025, 0.2);
    for (const x of [-0.18, 0.02, 0.21]) { turned(b, 'straw', [x, 0.185, 0], [[0, 0.085], [0.06, 0.088], [0.12, 0.06], [0.155, 0.02], [0.16, 0]], false, 10); b.box('pitch', x, 0.195, 0.086, 0.03, 0.02, 0.006); }
  });
  b.at(0.62, 0, 0.8, 0, () => {
    for (let i = 0; i < 3; i++) b.at(0, 0, 0, (i * 2 * PI) / 3, () => b.beam('pitch', [0.2, 0, 0], [0, 0.55, 0], 0.02));
    turned(b, 'bronze', [0, 0.16, 0], [[0, 0.06], [0.05, 0.13], [0.14, 0.14], [0.141, 0]], false, 12);
    for (let i = 0; i < 5; i++) b.at(0, 0, 0, i * 1.26, () => b.beam('bark', [0.02, 0.05, 0], [0.16, 0.015, 0], 0.03));
  });
  pile(b, -1.06, 0.26, 3);
  table(b, -0.55, 0.82, 0.08, 'bronze');
}

/** Low tables under an awning; coffee came to Istanbul in the middle of the 16th century. */
function coffeeHouse(b: Builder): void {
  yard(b);
  const shape: HouseShape = { length: 1.9, depth: 0.95, wall: 0.72, roof: 0.36, cover: 'tile', walls: 'plaster', overhang: 0.16 };
  b.at(0, 0, -0.55, 0, () => {
    b.box('ashlar', 0, 0, 0, shape.length + 0.06, 0.09, shape.depth + 0.06);
    gabledVolume(b, shape);
    gableBoards(b, shape);
    chimney(b, 0.6, -0.1, 1.3);
    eachWall(b, shape.length, shape.depth, (width, side) => {
      if (side === 'front') { doorAt(b, 0, 0.32, 0.48); for (const x of [-0.72, -0.4, 0.4, 0.72]) windowAt(b, x, 0.28, 0.18, 0.28, null); }
      else for (const x of [-0.25, 0.25]) windowAt(b, x * Math.min(1.6, width), 0.3, 0.15, 0.24, null);
    });
  });
  for (const x of [-0.95, -0.3, 0.35]) b.beam('timber', [x, 0, 0.62], [x, 0.56, 0.62], 0.03);
  for (let i = 0; i < 9; i++) {
    const [x0, x1, colour] = [-1.0 + i * 0.156, -0.844 + i * 0.156, (i % 2 ? 'cloth' : 'team') as Surface];
    b.quad(colour, [[x0, 0.55, 0.68], [x1, 0.55, 0.68], [x1, 0.7, -0.06], [x0, 0.7, -0.06]], { shade: 0.85 });
    b.quad(colour, [[x1, 0.54, 0.68], [x0, 0.54, 0.68], [x0, 0.69, -0.06], [x1, 0.69, -0.06]], { shade: 0.55 });
  }
  const low = (x: number, z: number) => {
    b.box('carrot', x, 0.013, z, 0.56, 0.008, 0.42, 0.5);
    b.box('team', x, 0.02, z, 0.46, 0.006, 0.32, 0.8);
    turned(b, 'timber', [x, 0, z], [[0, 0.05], [0.13, 0.05]], false, 6);
    turned(b, 'bronze', [x, 0.13, z], [[0, 0.13], [0.015, 0.14], [0.016, 0]], false, 14);
    turned(b, 'bronze', [x + 0.03, 0.146, z], [[0, 0.03], [0.05, 0.024], [0.075, 0.034], [0.09, 0.004]], false, 8);
    for (let i = 0; i < 3; i++) turned(b, 'cloth', [x + Math.cos(i * 2.1 + 1) * 0.085, 0.146, z + Math.sin(i * 2.1 + 1) * 0.085], [[0, 0.01], [0.022, 0.017]], false, 7);
    for (const turn of [0.6, 2.7, 4.8]) b.at(x + Math.cos(turn) * 0.24, 0.02, z + Math.sin(turn) * 0.24, turn, () => turned(b, turn > 2.6 && turn < 3 ? 'berry' : 'ochre', [0, 0, 0], [[0, 0.07], [0.03, 0.085], [0.055, 0.06], [0.06, 0]], false, 8));
  };
  low(-0.62, 0.3);
  low(0.02, 0.34);
  low(-0.35, 0.9);
  // the brazier with the long-handled pots
  b.at(0.82, 0, 0.42, 0, () => {
    b.box('stone', 0, 0, 0, 0.42, 0.24, 0.3);
    b.box('ember', 0, 0.24, 0, 0.32, 0.008, 0.2);
    for (const x of [-0.1, 0.08]) { turned(b, 'bronze', [x, 0.25, 0], [[0, 0.045], [0.05, 0.036], [0.08, 0.05]], false, 10); b.beam('timber', [x, 0.31, 0.04], [x + 0.02, 0.35, 0.24], 0.014); }
  });
  for (const [x, z] of [[0.7, 0.86], [0.92, 0.8]] as const) turned(b, 'crop', [x, 0, z], [[0, 0.075], [0.06, 0.088], [0.13, 0.07], [0.165, 0.022], [0.2, 0.042], [0.201, 0]], false, 9);
}

export const BREWERY_MODELS: Record<string, (b: Builder) => void> = {
  brewery: (b) => brewery(b, 'plaster', 'tile', true),
  brewery_brick: (b) => brewery(b, 'brick', 'slate', false),
  brewery_stone: (b) => brewery(b, 'ashlar', 'slate', false),
  brewery_red: (b) => brewery(b, 'falu', 'shingle', false),
  winery: (b) => winery(b, 'ashlar', 'tile'),
  winery_ochre: (b) => winery(b, 'ochre', 'shingle'),
  mead_hall: (b) => meadHall(b, 'shingle'),
  ale_hall: (b) => meadHall(b, 'thatch'),
  coffee_house: (b) => coffeeHouse(b),
};
/** Where the smoke comes out. */
export const BREWERY_SMOKE: Record<string, [number, number, number]> = {
  brewery: [0.62, 1.84, -0.67], brewery_stone: [0.62, 1.84, -0.67], brewery_red: [0.62, 1.84, -0.67], winery: [-0.6, 1.48, -0.65], winery_ochre: [-0.6, 1.48, -0.65], mead_hall: [0.3, 1.5, -0.5], ale_hall: [0.3, 1.5, -0.5], coffee_house: [0.6, 1.36, -0.65],
};
/** Of each side; `modern`: in the third age. */
export const BREWERIES: Record<string, [name: string, modern?: string]> = {
  england: ['brewery', 'brewery_brick'], france: ['winery'], swiss: ['brewery'], habsburg: ['winery_ochre'], scots: ['brewery_stone'], sweden: ['brewery_red'], poland: ['brewery'], hussites: ['brewery'],
  ottomans: ['coffee_house'], vikings: ['mead_hall'], saxons: ['ale_hall'], picts: ['ale_hall'], irish: ['ale_hall'],
};

/** Where the tables stand, as the models have them. */
const TABLES: Record<string, [x: number, z: number, turn: number][]> = { brewery: [[-0.62, 0.72, 0.1], [0.24, 0.86, -0.12]], winery: [[-0.52, 0.62, 0]], mead_hall: [[-0.55, 0.82, 0.08]] };
const LOW: [number, number][] = [[-0.62, 0.3], [0.02, 0.34], [-0.35, 0.9]];
const seatsOf = (name: string): [x: number, z: number, toX: number, toZ: number][] => {
  if (name === 'coffee_house') return LOW.flatMap(([x, z]) => [0.6, 2.7, 4.8].map((turn): [number, number, number, number] => [x + Math.cos(turn) * 0.24, z + Math.sin(turn) * 0.24, x, z]));
  const kind = name.startsWith('winery') ? 'winery' : name.endsWith('hall') ? 'mead_hall' : 'brewery';
  return TABLES[kind]!.flatMap(([x, z, turn]) => [-1, 1].flatMap((side) => [-0.15, 0.15].map((along): [number, number, number, number] => {
    const at = (dx: number, dz: number): [number, number] => [x + dx * Math.cos(turn) + dz * Math.sin(turn), z - dx * Math.sin(turn) + dz * Math.cos(turn)];
    return [...at(along, side * 0.2), ...at(along, 0)];
  })));
};
/** Seats before the brewery of each side, and what one looks at from there. */
export const BREWERY_SEATS: Record<string, ReturnType<typeof seatsOf>> = Object.fromEntries(Object.entries(BREWERIES).map(([civ, [name]]) => [civ, seatsOf(name)]));
