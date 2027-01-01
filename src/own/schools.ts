import type { Builder, Surface } from './builder';
import { dome, symbolStone, turned } from './models';
import { block, CAROLINE, EMPIRE, GEORGIAN, grandDoor, type Manner, pavilion, sash, BERNESE, THERESIAN } from './modern';
import { archedDoor, chimney, doorAt, eachWall, flag, gabledVolume, type HouseShape, stoneWindow, windowAt } from './parts';

/** Universities; in the viking age the schools of monasteries and skalds. On ground of 3 by 2.5. */
const PI = Math.PI;

/** Flagstones, with grass between them at the rim. */
function court(b: Builder, x: number, z: number, length: number, depth: number): void {
  b.box('stone', x, 0, z, length, 0.018, depth, 0.95);
  for (let i = 0; i < 26; i++) b.at(x + (b.random() - 0.5) * (length - 0.2), 0, z + (b.random() - 0.5) * (depth - 0.2), b.random() * 0.5, () =>
    b.box('ashlar', 0, 0, 0, 0.13 + b.random() * 0.12, 0.026, 0.11 + b.random() * 0.08, 0.72 + b.random() * 0.25));
}

/** A desk with an open book, and benches in front of it. */
function lesson(b: Builder, benches: number): void {
  b.box('timber', 0, 0, 0, 0.05, 0.24, 0.05);
  b.box('planks', 0, 0, 0, 0.17, 0.025, 0.14, 0.8);
  b.quad('planks', [[-0.12, 0.235, 0.075], [0.12, 0.235, 0.075], [0.12, 0.305, -0.075], [-0.12, 0.305, -0.075]], { shade: 0.85 });
  for (const side of [-1, 1]) b.quad('plaster', [[side < 0 ? -0.095 : 0.004, 0.246, 0.058], [side < 0 ? -0.004 : 0.095, 0.246, 0.058], [side < 0 ? -0.004 : 0.095, 0.302, -0.052], [side < 0 ? -0.095 : 0.004, 0.302, -0.052]], { shade: 1.15 });
  for (let i = 0; i < benches; i++) {
    const z = -0.3 - i * 0.24;
    b.box('planks', 0, 0.1, z, 0.62, 0.025, 0.1);
    for (const x of [-0.25, 0.25]) b.box('timber', x, 0, z, 0.035, 0.1, 0.08);
  }
}

/** Round arches on columns along x, their feet at z = 0. */
function arcade(b: Builder, length: number, count: number, height: number, stone: Surface): void {
  const span = length / count;
  const [r, spring] = [span / 2 - 0.035, height - span / 2 - 0.01];
  for (let i = 0; i <= count; i++) {
    const x = -length / 2 + i * span;
    b.box(stone, x, 0, 0, 0.1, 0.05, 0.1, 1.05);
    turned(b, stone, [x, 0.05, 0], [[0, 0.034], [spring - 0.09, 0.03]], false, 8);
    b.box(stone, x, spring - 0.04, 0, 0.09, 0.04, 0.09, 1.1);
    if (i === count) break;
    const middle = x + span / 2;
    const at = (k: number): [number, number] => [middle - Math.cos((k * PI) / 8) * r, spring + Math.sin((k * PI) / 8) * r];
    for (let k = 0; k < 8; k++) {
      const [[ax, ay], [bx, by]] = [at(k), at(k + 1)];
      for (const [z, flip] of [[0.035, false], [-0.035, true]] as const) {
        const face: [number, number, number][] = [[ax, ay, z], [bx, by, z], [bx, height, z], [ax, height, z]];
        b.quad(stone, (flip ? [face[1], face[0], face[3], face[2]] : face) as [typeof face[0], typeof face[0], typeof face[0], typeof face[0]], { shade: 1.02 });
      }
      b.beam(stone, [ax, ay, 0], [bx, by, 0], 0.07, 0.8);
    }
    b.box(stone, x + 0.0175, spring, 0, 0.035, height - spring, 0.07);
    b.box(stone, x + span - 0.0175, spring, 0, 0.035, height - spring, 0.07);
  }
  b.box(stone, 0, height, 0, length + 0.08, 0.04, 0.1, 1.1);
}

/** Two wings around a court with a cloister, and a stair tower where they meet, as in Oxford, Prague or Paris. */
function college(b: Builder, walls: Surface, cover: Surface, stone: Surface): void {
  court(b, 0.32, 0.42, 2.1, 1.5);
  const wing = (length: number, windows: number, gate: boolean) => {
    const shape: HouseShape = { length, depth: 0.68, wall: 0.86, roof: 0.46, cover, walls, overhang: 0.05 };
    gabledVolume(b, shape);
    b.box(stone, 0, 0, 0, length + 0.03, 0.07, 0.71, 0.95);
    b.box(stone, 0, 0.46, 0, length + 0.025, 0.028, 0.705, 1.08);
    eachWall(b, length, 0.68, (width, side) => {
      if (side === 'back') return;
      const count = side === 'front' ? windows : 2;
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5) / count - 0.5) * (width - 0.16);
        stoneWindow(b, x, 0.57, 0.1, 0.19, false);
        if (side !== 'front') stoneWindow(b, x, 0.2, 0.1, 0.17, false);
      }
      if (side === 'front' && gate) archedDoor(b, 0, 0.24, 0.38);
    });
  };
  b.at(0.18, 0, -0.78, 0, () => {
    wing(2.3, 7, true);
    // the walk along the court, under a roof that leans on the wall
    b.at(0.12, 0, 0.62, 0, () => arcade(b, 1.96, 7, 0.4, stone));
    b.quad(cover, [[-0.92, 0.45, 0.69], [1.15, 0.45, 0.69], [1.15, 0.56, 0.34], [-0.92, 0.56, 0.34]], { shade: 1 });
    for (const x of [-0.5, 0.62]) chimney(b, x, -0.12, 1.42);
  });
  b.at(-1.08, 0, 0.36, PI / 2, () => {
    wing(1.6, 5, false);
    b.at(0, 0, 0.34, 0, () => { for (const x of [-0.55, -0.2, 0.55]) stoneWindow(b, x, 0.2, 0.1, 0.17, false); archedDoor(b, 0.2, 0.2, 0.33); });
  });
  // the tower with the stairs, a clock and the bell for the lectures
  const [tx, tz] = [-0.88, -0.6];
  turned(b, walls, [tx, 0, tz], [[0, 0.3], [0.08, 0.28], [1.5, 0.27]], false, 8);
  for (const y of [0.5, 1.02, 1.5]) turned(b, stone, [tx, y, tz], [[0, 0.3], [0.035, 0.31], [0.06, 0.29]], false, 8);
  turned(b, cover, [tx, 1.55, tz], [[0, 0.35], [0.12, 0.25], [0.74, 0.012]], false, 8);
  turned(b, 'ore', [tx, 2.27, tz], [[0, 0.014], [0.03, 0.026], [0.06, 0.012], [0.14, 0.003]], false, 8);
  for (const turn of [PI / 8 + PI / 8, 0]) b.at(tx, 0, tz, turn, () => {
    for (const y of [0.68, 1.16]) { b.box('ashlar', 0, y - 0.02, 0.255, 0.12, 0.25, 0.03, 1.1); b.box('dark', 0, y, 0.262, 0.07, 0.19, 0.03); }
  });
  b.at(0.62, 0.02, 0.86, 0, () => lesson(b, 3));
  // the well
  turned(b, stone, [-0.36, 0.02, 0.82], [[0, 0.17], [0.17, 0.16], [0.19, 0.18], [0.21, 0.18]], false, 12);
  turned(b, 'dark', [-0.36, 0.2, 0.82], [[0.012, 0.12], [0.014, 0.12]], false, 12);
  for (const side of [-1, 1]) b.beam('timber', [-0.36 + side * 0.16, 0.2, 0.82], [-0.36 + side * 0.16, 0.5, 0.82], 0.03);
  b.beam('timber', [-0.55, 0.47, 0.82], [-0.17, 0.47, 0.82], 0.035);
  b.beam('bark', [-0.36, 0.26, 0.82], [-0.36, 0.46, 0.82], 0.01);
  flag(b, 1.2, 0.02, 1.0, 0.95);
}

/** Pupils' cells under small domes around a court, and the great lecture hall. */
function madrasa(b: Builder): void {
  court(b, 0, 0.3, 2.5, 1.7);
  b.at(0, 0, -0.7, 0, () => {
    b.box('ashlar', 0, 0, 0, 2.5, 0.56, 0.62);
    b.box('ashlar', 0, 0.56, 0, 2.56, 0.04, 0.68, 1.1);
    b.box('ashlar', 0, 0, 0.02, 0.92, 0.84, 0.78, 1.03);
    b.box('ashlar', 0, 0.84, 0.02, 0.98, 0.04, 0.84, 1.12);
    dome(b, 0, 0.88, 0, 0.38, 0.1);
    for (const x of [-1.02, -0.68, 0.68, 1.02]) { dome(b, x, 0.6, 0, 0.145, 0.03); b.box('ashlar', x, 0.6, -0.22, 0.09, 0.3, 0.09); }
    b.at(0, 0, 0.41, 0, () => { archedDoor(b, 0, 0.3, 0.5); for (const x of [-0.31, 0.31]) stoneWindow(b, x, 0.2, 0.1, 0.18, false); });
    b.at(0, 0, 0.31, 0, () => { for (const x of [-1.06, -0.84, -0.62, 0.62, 0.84, 1.06]) stoneWindow(b, x, 0.18, 0.08, 0.16, false); });
    b.at(0, 0, 0.6, 0, () => arcade(b, 2.46, 9, 0.42, 'ashlar'));
    b.box('ashlar', 0, 0.43, 0.45, 2.52, 0.03, 0.34, 1.05);
    for (const x of [-1.09, -0.82, -0.55, 0.55, 0.82, 1.09]) dome(b, x, 0.46, 0.46, 0.1, 0.015);
  });
  for (const side of [-1, 1]) b.at(side * 1.08, 0, 0.42, (-side * PI) / 2, () => {
    b.box('ashlar', 0, 0, 0, 1.1, 0.46, 0.4);
    b.box('ashlar', 0, 0.46, 0, 1.15, 0.035, 0.45, 1.1);
    for (const x of [-0.36, 0, 0.36]) dome(b, x, 0.49, 0, 0.14, 0.025);
    b.at(0, 0, 0.2, 0, () => { for (const x of [-0.36, 0, 0.36]) archedDoor(b, x, 0.15, 0.27); });
  });
  // the well for washing, under a little roof
  turned(b, 'ashlar', [0, 0.02, 0.55], [[0, 0.24], [0.15, 0.24], [0.16, 0.19]], false, 8);
  turned(b, 'stream', [0, 0.02, 0.55], [[0.13, 0.18], [0.14, 0.18]], false, 8);
  for (let i = 0; i < 8; i += 2) b.beam('timber', [Math.cos((i * PI) / 4) * 0.21, 0.15, 0.55 + Math.sin((i * PI) / 4) * 0.21], [Math.cos((i * PI) / 4) * 0.21, 0.5, 0.55 + Math.sin((i * PI) / 4) * 0.21], 0.025);
  turned(b, 'slate', [0, 0.5, 0.55], [[0, 0.3], [0.05, 0.27], [0.24, 0.012]], false, 8);
  flag(b, 0.62, 0.02, 0.98, 0.9);
}

/** A long front with columns and an observatory on the roof. */
function academy(b: Builder, manner: Manner): void {
  court(b, 0, 0.62, 2.7, 1.0);
  const [length, depth, wall] = [2.7, 0.8, 0.86];
  b.at(0, 0, -0.5, 0, () => {
    const eaves = block(b, length, depth, wall, manner);
    eachWall(b, length, depth, (width, side) => {
      if (side === 'front') {
        for (const x of [-1.2, -0.96, -0.72, -0.48, 0.48, 0.72, 0.96, 1.2]) for (const y of [0.15, 0.54]) sash(b, x, y, 0.1, 0.22);
        grandDoor(b, 0, 0.19, 0.36);
        for (const x of [-0.2, 0, 0.2]) sash(b, x, 0.55, 0.09, 0.22);
      } else if (side === 'right') for (const k of [-0.24, 0.24]) for (const y of [0.15, 0.54]) sash(b, k * width, y, 0.1, 0.22);
    });
    pavilion(b, 0.82, wall, depth / 2, manner, 6);
    // from here they look at the stars
    b.box(manner.walls, 0, eaves, -0.08, 0.66, 0.42, 0.62);
    dome(b, 0, eaves + 0.42, -0.08, 0.3, 0.14);
  });
  // the great scholar on a pedestal, and a globe of rings
  b.box('ashlar', -0.8, 0.02, 0.72, 0.24, 0.26, 0.24, 1.05);
  turned(b, 'verdigris', [-0.8, 0.28, 0.72], [[0, 0.07], [0.1, 0.055], [0.2, 0.065], [0.26, 0.03], [0.28, 0.036], [0.34, 0.034], [0.37, 0.004]], false, 10);
  turned(b, 'ashlar', [0.8, 0.02, 0.72], [[0, 0.1], [0.04, 0.05], [0.24, 0.04], [0.26, 0.08], [0.28, 0.08]], false, 10);
  for (const tilt of [0, 1.1, 2.1]) for (let i = 0; i < 14; i++) {
    const at = (k: number): [number, number, number] => { const a = (k * PI) / 7; return [0.8 + Math.cos(a) * 0.15 * Math.cos(tilt), 0.46 + Math.sin(a) * 0.15, 0.72 + Math.cos(a) * 0.15 * Math.sin(tilt)]; };
    b.beam('ore', at(i), at(i + 1), 0.014);
  }
  for (const side of [-1, 1]) flag(b, side * 1.25, 0.02, 0.98, 0.95);
}

/** A hall where one learns to read, tell and count; lessons are outside, beside a carved stone. */
function hallOfSkalds(b: Builder, walls: Surface, cover: Surface, stone: 'cross' | 'runes'): void {
  turned(b, 'earth', [0.1, 0, 0.4], [[0, 1.15], [0.014, 1.1]], false, 20);
  b.at(0, 0, -0.62, 0, () => {
    const shape: HouseShape = { length: 2.3, depth: 0.86, wall: 0.46, roof: 0.62, cover, walls, overhang: 0.1 };
    b.box('stone', 0, 0, 0, 2.36, 0.07, 0.92, 0.9);
    gabledVolume(b, shape);
    eachWall(b, 2.3, 0.86, (width, side) => {
      if (side === 'front') {
        doorAt(b, -0.1, 0.22, 0.36);
        b.box('team', -0.1, 0.4, 0.02, 0.3, 0.04, 0.03, 1.1);
        for (const x of [-0.85, -0.5, 0.35, 0.7]) windowAt(b, x, 0.2, 0.1, 0.13, 'team');
      } else if (side !== 'back') windowAt(b, 0, 0.55, 0.12, 0.14, null);
      for (const x of [-width / 2 + 0.03, width / 2 - 0.03]) b.beam('timber', [x, 0.04, 0.01], [x, 0.46, 0.01], 0.05);
    });
  });
  // a small roof on four posts keeps the books dry
  b.at(0.72, 0, 0.42, 0, () => {
    for (const x of [-0.36, 0.36]) for (const z of [-0.26, 0.26]) b.beam('timber', [x, 0, z], [x, 0.5, z], 0.04);
    b.at(0, 0.5, 0, 0, () => {
      for (const side of [1, -1]) b.quad(cover, side > 0 ? [[-0.46, 0, 0.36], [0.46, 0, 0.36], [0.46, 0.26, 0], [-0.46, 0.26, 0]] : [[0.46, 0, -0.36], [-0.46, 0, -0.36], [-0.46, 0.26, 0], [0.46, 0.26, 0]]);
      for (const side of [1, -1]) b.quad('timber', side > 0 ? [[-0.46, -0.03, 0.36], [-0.46, 0.23, 0], [0.46, 0.23, 0], [0.46, -0.03, 0.36]] : [[0.46, -0.03, -0.36], [0.46, 0.23, 0], [-0.46, 0.23, 0], [-0.46, -0.03, -0.36]], { shade: 0.7 });
    });
    b.box('planks', 0, 0.2, 0, 0.5, 0.025, 0.26);
    for (const x of [-0.2, 0.2]) b.box('timber', x, 0, 0, 0.04, 0.2, 0.22);
    for (const [x, turn] of [[-0.12, 0.2], [0.13, -0.3]] as const) b.at(x, 0.225, 0, turn, () => { b.box('bark', 0, 0, 0, 0.17, 0.014, 0.13); b.box('plaster', 0, 0.014, 0, 0.15, 0.014, 0.115, 1.15); });
  });
  b.at(-0.15, 0, 0.62, 0, () => lesson(b, 2));
  b.at(-0.98, 0, 0.55, 0.25, () => (stone === 'runes' ? symbolStone(b, 0.78) : carvedCross(b)));
  flag(b, 1.25, 0, 0.98, 0.85);
}
function carvedCross(b: Builder): void {
  b.box('stone', 0, 0, 0, 0.34, 0.1, 0.26, 0.9);
  b.box('ashlar', 0, 0.1, 0, 0.12, 0.72, 0.1, 1.12);
  b.box('ashlar', 0, 0.56, 0, 0.4, 0.1, 0.09, 1.12);
}

export const SCHOOL_MODELS: Record<string, (b: Builder) => void> = {
  school_ashlar: (b) => college(b, 'ashlar', 'slate', 'stone'),
  school_stone: (b) => college(b, 'stone', 'slate', 'ashlar'),
  school_brick: (b) => college(b, 'brick', 'tile', 'ashlar'),
  school_plaster: (b) => college(b, 'plaster', 'tile', 'ashlar'),
  school_ochre: (b) => college(b, 'ochre', 'shingle', 'ashlar'),
  school_madrasa: madrasa,
  school_georgian: (b) => academy(b, GEORGIAN),
  school_empire: (b) => academy(b, EMPIRE),
  school_theresian: (b) => academy(b, THERESIAN),
  school_bernese: (b) => academy(b, BERNESE),
  school_caroline: (b) => academy(b, CAROLINE),
  school_skalds: (b) => hallOfSkalds(b, 'planks', 'turf', 'runes'),
  school_picts: (b) => hallOfSkalds(b, 'stone', 'thatch', 'runes'),
  school_saxons: (b) => hallOfSkalds(b, 'plaster', 'thatch', 'cross'),
  school_monks: (b) => hallOfSkalds(b, 'stone', 'shingle', 'cross'),
};
/** Of each side, and what it becomes in the age of revolutions. */
export const SCHOOLS: Record<string, [early: string, modern?: string]> = {
  england: ['school_stone', 'school_georgian'], france: ['school_ashlar', 'school_empire'], habsburg: ['school_plaster', 'school_theresian'], sweden: ['school_brick', 'school_caroline'],
  swiss: ['school_plaster', 'school_bernese'], scots: ['school_stone'], poland: ['school_brick'], hussites: ['school_ochre'], ottomans: ['school_madrasa'],
  vikings: ['school_skalds'], picts: ['school_picts'], saxons: ['school_saxons'], irish: ['school_monks'],
};
