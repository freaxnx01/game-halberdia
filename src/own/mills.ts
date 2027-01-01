import type { Builder, Surface } from './builder';
import { turned } from './models';
import { chimney, doorAt, eachWall, gabledVolume, quoins, timberFrame, windowAt, type HouseShape } from './parts';

/** Where the sails or the wheel sit; they turn around the z axis there. */
export const HUBS: Record<string, { part: string; at: [number, number, number]; /** Turn of its axis around y. */ turn: number; speed: number }> = {
  post: { part: 'mill_sails', at: [0, 1.36, 0.6], turn: 0, speed: -0.75 },
  tower: { part: 'mill_sails', at: [0, 1.52, 0.56], turn: 0, speed: -0.75 },
  water: { part: 'mill_wheel', at: [0.72, 0.36, 0], turn: Math.PI / 2, speed: 0.9 },
};
/** Which hub fits to the name of a mill model. */
export const hubOf = (file: string) => HUBS[file.includes('watermill') ? 'water' : file.includes('mill_tower') ? 'tower' : 'post']!;

/** A flight of steps with side beams, going down to +z or -z. */
function steps(b: Builder, x: number, high: number, from: number, to: number): void {
  const count = 7;
  for (const side of [-0.12, 0.12]) b.beam('timber', [x + side, high, from], [x + side, 0, to], 0.035);
  for (let i = 1; i < count; i++) {
    const t = i / count;
    b.box('planks', x, high * (1 - t), from + (to - from) * t, 0.24, 0.02, 0.07, 0.95);
  }
}

/** The whole house stands on one post, so that the miller can turn it into the wind. */
function postMill(b: Builder, walls: Surface, cover: Surface): void {
  // cross beams on low piers, with struts up to the post
  for (const turn of [Math.PI / 4, -Math.PI / 4]) b.at(0, 0, 0, turn, () => {
    for (const side of [-1, 1]) {
      b.box('stone', side * 0.52, 0, 0, 0.17, 0.12, 0.17, 0.95);
      b.beam('timber', [side * 0.5, 0.2, 0], [side * 0.07, 0.62, 0], 0.07);
    }
    b.beam('timber', [-0.62, 0.15, 0], [0.62, 0.15, 0], 0.085);
  });
  b.box('timber', 0, 0.12, 0, 0.14, 0.62, 0.14, 0.9);
  // the body, longer from front to back, under a roof with the ridge in the same direction
  b.at(0, 0.62, 0, Math.PI / 2, () => {
    const shape: HouseShape = { length: 0.92, depth: 0.72, wall: 0.78, roof: 0.34, cover, walls, overhang: 0.05 };
    b.box('timber', 0, -0.05, 0, 0.98, 0.06, 0.78, 0.85);
    gabledVolume(b, shape);
    eachWall(b, 0.92, 0.72, (width, wall) => {
      for (const x of [-width / 2 + 0.02, width / 2 - 0.02]) b.beam('timber', [x, 0, 0.012], [x, 0.78, 0.012], 0.045);
      for (const y of [0.02, 0.4, 0.76]) b.beam('timber', [-width / 2, y, 0.012], [width / 2, y, 0.012], 0.03);
      if (wall === 'front' || wall === 'back') windowAt(b, 0.08, 0.5, 0.12, 0.13, null);
      if (wall === 'right') {
        // way in at the back
        b.quad('dark', [[-0.1, 0.03, 0.02], [0.1, 0.03, 0.02], [0.1, 0.38, 0.02], [-0.1, 0.38, 0.02]]);
        b.at(0.1, 0, 0.025, -0.7, () => b.box('team', 0.09, 0.03, 0, 0.18, 0.34, 0.016));
      }
    });
  });
  b.box('timber', 0, 1.33, 0.5, 0.09, 0.07, 0.16, 0.9);
  steps(b, 0, 0.62, -0.5, -0.9);
  b.beam('timber', [0.2, 0.62, -0.46], [0.2, 0.1, -0.98], 0.05); // the beam to push it round
  sacks(b, 0.52, -0.62);
}

/** Only the cap turns: a round tower of stone. */
function towerMill(b: Builder, walls: Surface, cover: Surface): void {
  turned(b, 'stone', [0, 0, 0], [[0, 0.6], [0.14, 0.585]], false, 18);
  turned(b, walls, [0, 0, 0], [[0.12, 0.555], [0.7, 0.475], [1.3, 0.395]], false, 18);
  turned(b, 'timber', [0, 1.28, 0], [[0, 0.44], [0.06, 0.44]], false, 18);
  turned(b, cover, [0, 1.33, 0], [[0, 0.46], [0.2, 0.36], [0.4, 0.2], [0.5, 0.03]], false, 18);
  b.box('timber', 0, 1.46, 0.42, 0.2, 0.13, 0.18, 0.95);
  // a gallery of planks to reach the sails from
  turned(b, 'planks', [0, 0.56, 0], [[0, 0.7], [0.03, 0.7]], false, 18);
  for (let i = 0; i < 18; i++) b.at(0, 0, 0, (i * Math.PI) / 9, () => {
    b.beam('timber', [0, 0.58, 0.68], [0, 0.76, 0.68], 0.018);
    b.beam('timber', [-0.12, 0.75, 0.68], [0.12, 0.75, 0.68], 0.018);
    if (i % 2) b.beam('timber', [0, 0.57, 0.66], [0, 0.34, 0.52], 0.035);
  });
  b.at(0, 0, 0.545, 0, () => {
    doorAt(b, 0, 0.22, 0.4);
    b.box('team', 0, 0.44, 0.02, 0.32, 0.05, 0.03, 1.1);
  });
  for (const turn of [1.2, -1.2, Math.PI]) b.at(0, 0, 0, turn, () => b.at(0, 0, 0.44, 0, () => windowAt(b, 0, 0.9, 0.1, 0.15, null)));
  sacks(b, 0.72, 0.62);
}

/** A house at a ditch in which the wheel turns. */
function waterMill(b: Builder, walls: Surface, cover: Surface, style: 'framed' | 'stone' | 'wooden'): void {
  // the ditch, lined with stones or boards
  const lining: Surface = style === 'wooden' ? 'planks' : 'stone';
  b.box('earth', 0.72, 0, 0, 0.4, 0.02, 1.96, 0.6);
  b.box('stream', 0.72, 0.02, 0, 0.32, 0.04, 1.94);
  for (const x of [0.52, 0.92]) for (let i = 0; i < 6; i++) b.box(lining, x, 0, -0.8 + i * 0.32, 0.09, 0.12 + b.random() * 0.03, 0.31, 0.9 + b.random() * 0.2);
  const low = style === 'wooden';
  const shape: HouseShape = { length: 1.4, depth: 1.1, wall: low ? 0.46 : 0.7, roof: low ? 0.52 : 0.58, base: 0.1, cover, walls, overhang: 0.08 };
  b.at(-0.12, 0, 0, Math.PI / 2, () => {
    b.box('stone', 0, 0, 0, 1.46, 0.12, 1.16, 0.95);
    gabledVolume(b, shape);
    if (style === 'stone') quoins(b, 1.4, 1.1, 0.1, 0.1 + shape.wall);
    eachWall(b, 1.4, 1.1, (width, wall) => {
      if (style !== 'stone') timberFrame(b, width, 0.1, 0.1 + shape.wall, wall === 'left' || wall === 'right' ? 3 : 4);
      if (wall === 'back') { // away from the wheel
        doorAt(b, -0.1, 0.24, 0.42);
        b.box('team', -0.1, 0.55, 0.03, 0.34, 0.05, 0.03, 1.1);
        windowAt(b, 0.4, 0.3, 0.13, 0.15, style === 'wooden' ? null : 'team');
      } else if (wall !== 'front') for (const x of [-0.28, 0.28]) windowAt(b, x, 0.3, 0.12, 0.15, style === 'wooden' ? null : 'team');
    });
  });
  if (style !== 'wooden') chimney(b, -0.3, -0.42, 1.3);
  // the outer bearing of the axle
  for (const z of [-0.13, 0.13]) b.beam('timber', [0.93, 0, z], [0.93, 0.36, 0], 0.05);
  b.box('timber', 0.93, 0.32, 0, 0.09, 0.07, 0.16);
  millstone(b, -0.86, 0.5);
  sacks(b, -0.86, -0.1);
}

function millstone(b: Builder, x: number, z: number): void {
  turned(b, 'ashlar', [x, 0, z], [[0, 0.13], [0.06, 0.13]], false, 14);
  turned(b, 'dark', [x, 0.06, z], [[0, 0.03], [0.003, 0.03]], false, 8);
}

/** Flour, tied up at the top. */
function sacks(b: Builder, x: number, z: number): void {
  for (const [dx, dz, size] of [[0, 0, 1], [0.12, 0.05, 0.9], [0.04, 0.13, 0.85]] as const) {
    turned(b, 'stem', [x + dx, 0, z + dz], [[0, 0.05 * size], [0.05 * size, 0.066 * size], [0.12 * size, 0.055 * size], [0.15 * size, 0.018 * size], [0.18 * size, 0.034 * size]], false, 9);
  }
}

/** Four sails with their lattice, half covered with cloth, around the middle. */
function sails(b: Builder): void {
  turned(b, 'timber', [0, 0, 0], [[-0.14, 0.055], [0.05, 0.055], [0.07, 0.03]], true, 10);
  for (let i = 0; i < 4; i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 2 + 0.4), Math.sin((i * Math.PI) / 2 + 0.4)];
    /** Along the arm, across it; the sails are a little twisted, that is how the wind turns them. */
    const p = (along: number, across: number): [number, number, number] => [c * along - s * across, s * along + c * across, 0.02 + across * 0.28];
    b.beam('timber', p(0, 0), p(1.02, 0), 0.036);
    b.beam('timber', p(0.24, 0.25), p(1.0, 0.25), 0.016);
    for (let k = 0; k <= 7; k++) b.beam('timber', p(0.24 + k * 0.1086, -0.03), p(0.24 + k * 0.1086, 0.25), 0.014);
    const cloth = [p(0.27, 0.015), p(0.98, 0.015), p(0.98, 0.2), p(0.27, 0.235)] as const;
    const lift = (q: readonly [number, number, number], z: number): [number, number, number] => [q[0], q[1], q[2] + z];
    b.quad('cloth', [lift(cloth[0], 0.013), lift(cloth[1], 0.013), lift(cloth[2], 0.013), lift(cloth[3], 0.013)]);
    b.quad('cloth', [lift(cloth[1], 0.009), lift(cloth[0], 0.009), lift(cloth[3], 0.009), lift(cloth[2], 0.009)], { shade: 0.8 });
  }
}

/** Two rings with paddles between them, around the middle. */
function wheel(b: Builder): void {
  const count = 14;
  const at = (i: number, r: number, z: number): [number, number, number] => [Math.cos((i * 2 * Math.PI) / count) * r, Math.sin((i * 2 * Math.PI) / count) * r, z];
  turned(b, 'timber', [0, 0, 0], [[-0.24, 0.035], [0.24, 0.035]], true, 8);
  for (const z of [-0.1, 0.1]) {
    for (let i = 0; i < count; i++) b.beam('timber', at(i, 0.29, z), at(i + 1, 0.29, z), 0.035);
    for (let i = 0; i < 3; i++) b.beam('timber', at((i * count) / 6, 0.28, z), at((i * count) / 6 + count / 2, 0.28, z), 0.026);
  }
  for (let i = 0; i < count; i++) {
    const [p, q, r, s] = [at(i, 0.24, 0.1), at(i, 0.35, 0.1), at(i, 0.35, -0.1), at(i, 0.24, -0.1)];
    b.quad('planks', [p, q, r, s], { shade: 0.95 });
    b.quad('planks', [s, r, q, p], { shade: 0.75 });
  }
}

export const MILL_MODELS: Record<string, (b: Builder) => void> = {
  mill_post: (b) => postMill(b, 'planks', 'shingle'),
  mill_post_red: (b) => postMill(b, 'falu', 'shingle'),
  mill_tower: (b) => towerMill(b, 'plaster', 'shingle'),
  mill_tower_stone: (b) => towerMill(b, 'stone', 'thatch'),
  mill_tower_brick: (b) => towerMill(b, 'brick', 'shingle'),
  watermill: (b) => waterMill(b, 'plaster', 'thatch', 'framed'),
  watermill_tile: (b) => waterMill(b, 'plaster', 'tile', 'framed'),
  watermill_stone: (b) => waterMill(b, 'stone', 'slate', 'stone'),
  watermill_red: (b) => waterMill(b, 'falu', 'shingle', 'framed'),
  watermill_wood: (b) => waterMill(b, 'planks', 'turf', 'wooden'),
  watermill_thatch: (b) => waterMill(b, 'planks', 'thatch', 'wooden'),
};
/** What turns, with its middle at 0. */
export const MILL_PARTS: Record<string, (b: Builder) => void> = { mill_sails: sails, mill_wheel: wheel };

/** The mills of each side: in the wind, and at the water. */
export const MILLS: Record<string, { wind: string; water: string; modern?: string }> = {
  england: { wind: 'mill_post', water: 'watermill', modern: 'mill_tower_brick' },
  france: { wind: 'mill_tower_stone', water: 'watermill_stone', modern: 'mill_tower' },
  swiss: { wind: 'mill_tower_stone', water: 'watermill_tile' },
  habsburg: { wind: 'mill_post', water: 'watermill_tile', modern: 'mill_tower' },
  sweden: { wind: 'mill_post_red', water: 'watermill_red' },
  scots: { wind: 'mill_tower_stone', water: 'watermill_stone' },
  poland: { wind: 'mill_post', water: 'watermill_thatch' },
  hussites: { wind: 'mill_post', water: 'watermill_tile' },
  ottomans: { wind: 'mill_tower', water: 'watermill_tile' },
  vikings: { wind: 'mill_post', water: 'watermill_wood' },
  saxons: { wind: 'mill_post', water: 'watermill_thatch' },
  picts: { wind: 'mill_post', water: 'watermill_wood' },
  irish: { wind: 'mill_post', water: 'watermill_thatch' },
};
