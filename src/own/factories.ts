import type { Builder, Surface } from './builder';
import { hipRoof, keg, turned, wheel } from './models';
import { sash } from './modern';
import { archedDoor, eachWall, flag, gabledVolume } from './parts';

/** Spinning mills and ironworks of the first age of steam, on ground of 4 by 3. */
const PI = Math.PI;
/** Where the smoke comes out. */
export const STACK: [x: number, y: number, z: number] = [-1.55, 2.62, 0.35];

interface Works { walls: Surface; trim: Surface; roof: Surface }

function stack(b: Builder, walls: Surface): void {
  const [x, top, z] = STACK;
  b.box('ashlar', x, 0, z, 0.5, 0.08, 0.5, 0.95);
  b.box(walls, x, 0.08, z, 0.42, 0.52, 0.42);
  b.box('ashlar', x, 0.6, z, 0.47, 0.05, 0.47, 1.1);
  turned(b, walls, [x, 0.65, z], [[0, 0.175], [top - 0.85, 0.105]], false, 8);
  turned(b, 'ashlar', [x, top - 0.2, z], [[0, 0.11], [0.03, 0.135], [0.07, 0.135], [0.09, 0.115]], false, 8);
  turned(b, walls, [x, top - 0.12, z], [[0, 0.112], [0.12, 0.118]], false, 8);
  turned(b, 'dark', [x, top - 0.015, z], [[0, 0.09], [0.012, 0.09]], false, 8);
}

/** The house of the engine: behind a tall arch one sees the flywheel. */
function engineHouse(b: Builder, { walls, trim, roof }: Works): void {
  const [w, d, h] = [0.92, 0.86, 0.86];
  b.box('stone', 0, 0, 0, w + 0.05, 0.07, d + 0.05);
  b.box(walls, 0, 0.06, 0, w, h - 0.06, d);
  b.box(trim, 0, h, 0, w + 0.08, 0.05, d + 0.08, 1.12);
  hipRoof(b, w + 0.12, d + 0.12, h + 0.05, 0.3, roof);
  b.at(0, 0, d / 2 + 0.002, 0, () => {
    const [r, y] = [0.27, 0.42];
    const ring = (k: number, z: number): [number, number, number][] => Array.from({ length: 21 }, (_, i) => [Math.cos((i * PI) / 10) * r * k, y + Math.sin((i * PI) / 10) * r * k, z]);
    const hole = ring(1.12, 0.006), rim = ring(0.92, 0.03), edge = ring(1.18, 0.012);
    for (let i = 0; i < 20; i++) {
      b.triangle('dark', [[0, y, 0.006], hole[i]!, hole[i + 1]!]);
      b.beam('pitch', rim[i]!, rim[i + 1]!, 0.036, 1.7);
      b.beam(trim, edge[i]!, edge[i + 1]!, 0.045, 1.15);
    }
    for (let i = 0; i < 3; i++) b.beam('pitch', rim[(i * 20) / 6 | 0]!, rim[((i * 20) / 6 | 0) + 10]!, 0.024, 1.7);
    turned(b, 'bronze', [0, y, 0.035], [[-0.03, 0.045], [0.03, 0.045]], true, 10);
  });
  // steam pipe over to the great hall
  b.beam('pitch', [0.2, h + 0.18, -0.2], [0.2, h + 0.42, -0.2], 0.05, 1.8);
  b.beam('pitch', [0.2, h + 0.4, -0.2], [0.2, h + 0.4, -0.95], 0.05, 1.8);
}

function works(b: Builder, style: Works): void {
  const { walls, trim, roof } = style;
  const [length, depth, wall] = [3.5, 1.15, 1.28];
  b.box('earth', 0, 0, 0.75, 3.7, 0.014, 1.35, 0.9);
  b.at(0.1, 0, -0.75, 0, () => {
    b.box('stone', 0, 0, 0, length + 0.05, 0.08, depth + 0.05);
    gabledVolume(b, { length, depth, wall, roof: 0.42, cover: roof, walls, overhang: 0.05 });
    for (const y of [0.45, 0.86]) b.box(trim, 0, y, 0, length + 0.022, 0.025, depth + 0.022, 1.1);
    eachWall(b, length, depth, (width, side) => {
      const count = Math.round(width / 0.3);
      for (let floor = 0; floor < 3; floor++) for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 0.3;
        // the gate in the middle, the engine house in front of the left end
        if (side === 'front' && ((floor === 0 && Math.abs(x - 0.45) < 0.32) || (floor < 2 && x < -0.95))) continue;
        sash(b, x, 0.13 + floor * 0.41, 0.15, 0.24);
      }
      if (side === 'front') b.at(0.45, 0, 0.004, 0, () => archedDoor(b, 0, 0.36, 0.38));
      // a hoist below the gable
      if (side === 'right') { b.beam('timber', [0, wall + 0.2, 0], [0, wall + 0.2, 0.3], 0.045); b.beam('pitch', [0, wall + 0.18, 0.26], [0, 0.95, 0.26], 0.01); b.box('planks', 0, 0.82, 0.26, 0.15, 0.13, 0.15); }
    });
    // the bell that begins the day
    b.at(0.45, wall + 0.36, 0, 0, () => {
      b.box('plaster', 0, 0, 0, 0.26, 0.2, 0.26);
      for (const x of [-0.1, 0.1]) for (const z of [-0.1, 0.1]) b.box('plaster', x, 0.2, z, 0.045, 0.2, 0.045, 1.1);
      turned(b, 'bronze', [0, 0.24, 0], [[0, 0.07], [0.03, 0.055], [0.1, 0.04], [0.12, 0.01]], false, 10);
      hipRoof(b, 0.32, 0.32, 0.4, 0.16, roof);
    });
  });
  b.at(-1.05, 0, 0.35, 0, () => b.at(0.14, 0, -0.05, 0, () => engineHouse(b, style)));
  stack(b, walls);
  // coal, and a truck on rails that brings it
  for (let i = 0; i < 46; i++) {
    const [turn, far] = [b.random() * 2 * PI, Math.sqrt(b.random()) * 0.33];
    const size = 0.05 + b.random() * 0.07;
    b.at(-1.4 + Math.cos(turn) * far * 1.25, 0, 1.12 + Math.sin(turn) * far * 0.8, turn, () => b.box('pitch', 0, 0, 0, size * 1.2, Math.max(0.02, (0.34 - far) * 0.75) + size * 0.5, size, 1 + b.random() * 1.2));
  }
  for (const z of [1.05, 1.27]) b.beam('pitch', [-0.95, 0.03, z], [1.85, 0.03, z], 0.022, 2);
  for (let i = 0; i < 12; i++) b.box('timber', -0.85 + i * 0.24, 0.008, 1.16, 0.07, 0.016, 0.34);
  b.at(-0.35, 0.03, 1.16, 0, () => {
    for (const z of [-0.11, 0.11]) for (const x of [-0.11, 0.11]) b.at(x, -0.01, z, 0, () => wheel(b, 0.05));
    b.box('planks', 0, 0.09, 0, 0.42, 0.15, 0.22, 0.85);
    b.box('pitch', 0, 0.2, 0, 0.36, 0.075, 0.17, 1.5);
  });
  // goods that are ready to go
  for (const [x, z, y] of [[1.25, 0.35, 0], [1.5, 0.3, 0], [1.37, 0.32, 0.2], [1.62, 0.56, 0]] as const) b.at(x, y, z, x * 3, () => {
    b.box('planks', 0, 0, 0, 0.22, 0.2, 0.2, 1.05);
    for (const k of [-0.07, 0.07]) b.box('timber', k, 0, 0, 0.02, 0.204, 0.206);
  });
  for (const [x, z] of [[0.95, 0.55], [1.12, 0.62], [1.0, 0.74]] as const) keg(b, [x, 0, z], 0.22);
  flag(b, -0.12, 0, 0.6, 1.35);
}

export const FACTORY_MODELS: Record<string, (b: Builder) => void> = {
  factory_brick: (b) => works(b, { walls: 'brick', trim: 'ashlar', roof: 'slate' }),
  factory_stone: (b) => works(b, { walls: 'ashlar', trim: 'brick', roof: 'tile' }),
  factory_ochre: (b) => works(b, { walls: 'ochre', trim: 'ashlar', roof: 'tile' }),
  factory_red: (b) => works(b, { walls: 'brick', trim: 'plaster', roof: 'tile' }),
  factory_white: (b) => works(b, { walls: 'plaster', trim: 'brick', roof: 'tile' }),
};
export const FACTORIES: Record<string, string> = { england: 'factory_brick', france: 'factory_stone', habsburg: 'factory_ochre', sweden: 'factory_red', swiss: 'factory_white' };
