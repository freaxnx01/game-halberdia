import type { Builder, Surface } from './builder';
import { turned } from './models';
import { chimney, doorAt, eachWall, gableBoards, gabledVolume, windowAt, type HouseShape } from './parts';

/** Where weapons are made. On ground of 2.5 by 2.5, the open side with the forge looks to +z. */
const PI = Math.PI;

/** A block of wood with the anvil on it, and a hammer lying there. */
function anvil(b: Builder, x: number, z: number): void {
  b.at(x, 0, z, 0.35, () => {
    turned(b, 'timber', [0, 0, 0], [[0, 0.1], [0.19, 0.095], [0.191, 0]], false, 10);
    b.box('slate', 0, 0.19, 0, 0.13, 0.03, 0.09, 0.8);
    b.box('slate', 0, 0.22, 0, 0.07, 0.05, 0.05, 0.8);
    b.box('slate', 0.01, 0.27, 0, 0.22, 0.045, 0.08, 1.05);
    b.beam('slate', [-0.09, 0.295, 0], [-0.19, 0.305, 0], 0.03, 1);
    b.beam('planks', [0.0, 0.33, -0.02], [0.17, 0.33, 0.06], 0.016);
    b.box('pitch', -0.01, 0.315, -0.025, 0.045, 0.035, 0.07, 1.4);
  });
}

/** A walled hearth with glowing coals below a hood, and the bellows beside it. */
function forge(b: Builder, x: number, z: number): void {
  b.at(x, 0, z, 0, () => {
    b.box('stone', 0, 0, 0, 0.56, 0.3, 0.4);
    b.box('stone', 0, 0.3, -0.17, 0.56, 0.12, 0.06, 0.85);
    b.box('pitch', 0, 0.3, 0.02, 0.42, 0.012, 0.28);
    for (let i = 0; i < 16; i++) b.at(-0.17 + b.random() * 0.34, 0, -0.08 + b.random() * 0.2, b.random() * 3, () => b.box(i % 3 ? 'ember' : 'pitch', 0, 0.31, 0, 0.05, 0.03 + b.random() * 0.02, 0.05));
    // a blade in the fire
    b.beam('ember', [0.02, 0.35, 0.02], [0.12, 0.35, 0.2], 0.018);
    b.beam('pitch', [0.12, 0.35, 0.2], [0.22, 0.35, 0.38], 0.016, 2);
    // the bellows
    b.at(-0.44, 0, 0, 0, () => {
      for (const side of [-1, 1]) b.beam('timber', [0, 0, side * 0.1], [0, 0.34, side * 0.07], 0.03);
      b.beam('planks', [-0.2, 0.3, 0], [0.14, 0.34, 0], 0.13);
      b.beam('bark', [-0.16, 0.38, 0], [0.12, 0.37, 0], 0.1, 0.9);
      b.beam('planks', [-0.22, 0.47, 0], [0.12, 0.41, 0], 0.11);
    });
  });
}

/** Swords and spears that are ready, in a tub. */
function tub(b: Builder, x: number, z: number): void {
  turned(b, 'planks', [x, 0, z], [[0, 0.1], [0.2, 0.12], [0.201, 0.105], [0.14, 0]], false, 12);
  for (const y of [0.04, 0.15]) turned(b, 'pitch', [x, 0, z], [[y, 0.112 + y * 0.05], [y + 0.02, 0.115 + y * 0.05]], false, 12);
  for (let i = 0; i < 5; i++) {
    const turn = i * 1.26;
    const [lx, lz] = [Math.cos(turn), Math.sin(turn)];
    if (i % 2) { b.beam('planks', [x + lx * 0.03, 0.1, z + lz * 0.03], [x + lx * 0.14, 0.72, z + lz * 0.1], 0.016); b.beam('stone', [x + lx * 0.14, 0.72, z + lz * 0.1], [x + lx * 0.16, 0.84, z + lz * 0.115], 0.026, 1.6); } else {
      b.beam('stone', [x + lx * 0.03, 0.1, z + lz * 0.03], [x + lx * 0.09, 0.4, z + lz * 0.07], 0.022, 1.6);
      b.at(x + lx * 0.092, 0, z + lz * 0.072, -turn, () => { b.box('bronze', 0, 0.4, 0, 0.1, 0.016, 0.022); b.box('bark', 0, 0.416, 0, 0.018, 0.07, 0.018); });
    }
  }
}

function smithy(b: Builder, walls: Surface, cover: Surface, timbered = false): void {
  turned(b, 'earth', [0, 0, 0.4], [[0, 1.1], [0.012, 1.05]], false, 20);
  // the house behind
  const shape: HouseShape = { length: 2.0, depth: 0.85, wall: 0.7, roof: 0.52, cover, walls, timbered, overhang: 0.07 };
  b.at(0, 0, -0.68, 0, () => {
    b.box('stone', 0, 0, 0, shape.length + 0.05, 0.09, shape.depth + 0.05);
    gabledVolume(b, shape);
    gableBoards(b, shape);
    chimney(b, 0.66, 0.24, 1.55);
    eachWall(b, shape.length, shape.depth, (width, side) => {
      if (side === 'front') doorAt(b, -0.7, 0.3, 0.46);
      else for (const x of side === 'back' ? [-0.6, 0, 0.6] : [0]) windowAt(b, x * Math.min(1, width), 0.32, 0.15, 0.2, side === 'back' ? 'planks' : 'team');
    });
  });
  // a short roof on posts for whoever waits; the fire is in front of it, where one sees it
  for (const x of [-0.9, 0.08]) {
    b.beam('timber', [x, 0, 0.16], [x, 0.56, 0.16], 0.055);
    b.beam('timber', [x, 0.38, 0.16], [x + (x < -0.5 ? 0.16 : -0.16), 0.56, 0.16], 0.032);
  }
  b.beam('timber', [-0.95, 0.56, 0.16], [0.13, 0.56, 0.16], 0.05);
  b.quad(cover, [[-1.0, 0.585, 0.26], [0.18, 0.585, 0.26], [0.18, 0.74, -0.27], [-1.0, 0.74, -0.27]]);
  b.quad('planks', [[0.18, 0.565, 0.26], [-1.0, 0.565, 0.26], [-1.0, 0.72, -0.27], [0.18, 0.72, -0.27]], { shade: 0.55 });
  b.beam('team', [-1.01, 0.575, 0.27], [0.19, 0.575, 0.27], 0.032);
  forge(b, 0.66, 0.24);
  anvil(b, 0.36, 0.72);
  tub(b, 0.96, 0.7);
  // water to cool the iron
  b.at(-0.08, 0, 0.56, 0.2, () => { b.box('planks', 0, 0, 0, 0.18, 0.15, 0.34, 0.9); b.box('pool', 0, 0.151, 0, 0.13, 0.004, 0.29); });
  // shields and horseshoes on the wall, a wheel that wants a tyre
  for (const [i, x] of [-0.66, -0.4, -0.14].entries()) b.at(x, 0, 0.19, 0, () => { turned(b, i === 1 ? 'planks' : 'team', [0, 0.4, 0], [[0, 0.1], [0.018, 0.094], [0.03, 0.03]], true, 14); turned(b, 'bronze', [0, 0.4, 0.028], [[0, 0.03], [0.018, 0.018], [0.024, 0]], true, 8); });
  b.at(-0.88, 0, 0.42, 0.5, () => {
    for (let i = 0; i < 12; i++) {
      const spot = (k: number, r: number): [number, number, number] => [Math.cos((k * PI) / 6) * r, 0.2 + Math.sin((k * PI) / 6) * r, -0.04 * Math.sin((k * PI) / 6)];
      b.beam('pitch', spot(i, 0.2), spot(i + 1, 0.2), 0.03, 1.4);
      if (i % 2) b.beam('planks', spot(0, 0), spot(i, 0.19), 0.018);
    }
  });
  for (let i = 0; i < 11; i++) b.at(-0.72 + (i % 4) * 0.11, 0, 0.78 + Math.floor(i / 4) * 0.09, b.random() * 3, () => b.box(i % 4 ? 'pitch' : 'stone', 0, 0, 0, 0.1, 0.05 + b.random() * 0.05, 0.09, 1.2));
}

export const SMITHY_MODELS: Record<string, (b: Builder) => void> = {
  smithy: (b) => smithy(b, 'plaster', 'tile', true),
  smithy_stone: (b) => smithy(b, 'ashlar', 'slate'),
  smithy_red: (b) => smithy(b, 'falu', 'shingle'),
  smithy_ochre: (b) => smithy(b, 'ochre', 'tile'),
  smithy_hall: (b) => smithy(b, 'planks', 'shingle'),
  smithy_thatch: (b) => smithy(b, 'stone', 'thatch'),
};
export const SMITHIES: Record<string, string> = {
  england: 'smithy', france: 'smithy_stone', swiss: 'smithy', habsburg: 'smithy_ochre', scots: 'smithy_stone', sweden: 'smithy_red', poland: 'smithy', hussites: 'smithy',
  ottomans: 'smithy_ochre', vikings: 'smithy_hall', saxons: 'smithy_thatch', picts: 'smithy_thatch', irish: 'smithy_thatch',
};
