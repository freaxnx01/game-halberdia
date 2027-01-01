import type { Builder, Surface } from './builder';
import { barrel, hipRoof, turned, wheel } from './models';
import { eachWall, flag, quoins } from './parts';

/** The look of the third age: brick with white windows in England, light stone below mansard roofs in France. */
/** `french`: a steep mansard with little windows, and shutters. */
export interface Manner { walls: Surface; french: boolean; roof?: Surface }
export const GEORGIAN: Manner = { walls: 'brick', french: false };
export const EMPIRE: Manner = { walls: 'ashlar', french: true };
/** The yellow of Schönbrunn below roofs of red tiles. */
export const THERESIAN: Manner = { walls: 'ochre', french: true, roof: 'tile' };
/** Red boards and white corners below tiles, as in the towns of Sweden. */
export const CAROLINE: Manner = { walls: 'falu', french: false, roof: 'tile' };
/** White walls with shutters below a high roof of tiles, as the patricians of Bern lived. */
export const BERNESE: Manner = { walls: 'plaster', french: true, roof: 'tile' };

const TRIM: Surface = 'plaster';

/** Tall sash window with white bars and a flat arch above. */
export function sash(b: Builder, x: number, y: number, width: number, height: number, shutters = false): void {
  b.box(TRIM, x, y - 0.012, 0.004, width + 0.026, height + 0.024, 0.014, 1.15);
  b.quad('dark', [[x - width / 2, y, 0.0125], [x + width / 2, y, 0.0125], [x + width / 2, y + height, 0.0125], [x - width / 2, y + height, 0.0125]]);
  b.beam(TRIM, [x, y, 0.014], [x, y + height, 0.014], 0.008, 1.2);
  for (const k of [0.33, 0.66]) b.beam(TRIM, [x - width / 2, y + height * k, 0.014], [x + width / 2, y + height * k, 0.014], 0.008, 1.2);
  b.box('ashlar', x, y - 0.035, 0.012, width + 0.05, 0.022, 0.04, 1.1);
  b.box('ashlar', x, y + height + 0.014, 0.006, width + 0.055, 0.026, 0.022, 1.12);
  if (shutters) for (const side of [-1, 1]) b.box('team', x + side * (width * 0.5 + 0.036), y - 0.01, 0.008, 0.044, height + 0.02, 0.014);
}

/** Panelled door between half columns, with a small gable. */
export function grandDoor(b: Builder, x: number, width: number, height: number): void {
  b.box('team', x, 0, 0.006, width, height, 0.024, 0.85);
  for (const side of [-1, 1]) b.box(TRIM, x + side * (width / 2 + 0.018), 0, 0.012, 0.032, height + 0.02, 0.034, 1.15);
  b.box(TRIM, x, height + 0.015, 0.018, width + 0.1, 0.03, 0.06, 1.15);
  b.triangle(TRIM, [[x - width / 2 - 0.05, height + 0.045, 0.046], [x + width / 2 + 0.05, height + 0.045, 0.046], [x, height + 0.11, 0.046]], 1.1);
  b.box('stone', x, 0, 0.07, width + 0.1, 0.025, 0.12, 1.1);
}

/** Steep below, flat above, so that one can live under it. */
export function mansard(b: Builder, length: number, depth: number, y: number, height: number, cover: Surface = 'slate'): void {
  const [x, z, inset] = [length / 2, depth / 2, height * 0.36];
  const top = y + height;
  for (const side of [1, -1]) {
    b.quad(cover, [[-side * x, y, side * z], [side * x, y, side * z], [side * (x - inset), top, side * (z - inset)], [-side * (x - inset), top, side * (z - inset)]]);
    b.quad(cover, [[side * x, y, side * z], [side * x, y, -side * z], [side * (x - inset), top, -side * (z - inset)], [side * (x - inset), top, side * (z - inset)]], { shade: 0.94 });
  }
  b.box(cover, 0, top - 0.004, 0, length - inset * 2 + 0.03, 0.022, depth - inset * 2 + 0.03, 1.2);
  hipRoof(b, length - inset * 2, depth - inset * 2, top + 0.014, height * 0.24, cover);
}

/** Little window standing in the steep part of the roof, looking to +z. */
export function attic(b: Builder, x: number, y: number, z: number): void {
  b.box(TRIM, x, y, z, 0.13, 0.17, 0.12, 1.1);
  b.box('slate', x, y + 0.17, z, 0.17, 0.025, 0.15, 1.1);
  b.at(0, 0, z + 0.061, 0, () => b.quad('dark', [[x - 0.04, y + 0.03, 0], [x + 0.04, y + 0.03, 0], [x + 0.04, y + 0.145, 0], [x - 0.04, y + 0.145, 0]]));
}

/** Walls with corner stones, band and cornice, and the roof in the manner of the country. Returns the height of the eaves. */
export function block(b: Builder, length: number, depth: number, wall: number, { walls, french, roof = 'slate' }: Manner, floors = 2): number {
  b.box('stone', 0, 0, 0, length + 0.05, 0.06, depth + 0.05);
  b.box(walls, 0, 0.05, 0, length, wall - 0.05, depth);
  quoins(b, length, depth, 0.06, wall);
  for (let i = 1; i < floors; i++) b.box('ashlar', 0, 0.04 + ((wall - 0.04) * i) / floors, 0, length + 0.025, 0.024, depth + 0.025, 1.1);
  b.box(TRIM, 0, wall, 0, length + 0.07, 0.035, depth + 0.07, 1.1);
  b.box('ashlar', 0, wall + 0.035, 0, length + 0.12, 0.025, depth + 0.12, 1.15);
  const eaves = wall + 0.06;
  if (french) mansard(b, length + 0.06, depth + 0.06, eaves, 0.3, roof);
  else hipRoof(b, length + 0.12, depth + 0.12, eaves, depth * 0.36, roof);
  return eaves;
}

export function stack(b: Builder, walls: Surface, x: number, z: number, from: number, to: number): void {
  b.box(walls, x, from, z, 0.24, to - from, 0.13);
  b.box('ashlar', x, to, z, 0.28, 0.035, 0.17);
  for (const k of [-0.07, 0, 0.07]) b.box('tile', x + k, to + 0.035, z, 0.045, 0.07, 0.045);
}

/** A town house of three axes or more: two high floors, and rooms below the roof. */
export function townHouse(b: Builder, length: number, depth: number, manner: Manner): void {
  const eaves = block(b, length, depth, 0.68, manner);
  const axes = length > 1 ? [-0.38, -0.19, 0, 0.19, 0.38] : [-0.3, 0, 0.3];
  eachWall(b, length, depth, (width, wall) => {
    if (wall === 'front') {
      grandDoor(b, 0, 0.13, 0.25);
      for (const k of axes) {
        if (k) sash(b, k * width, 0.12, 0.085, 0.17);
        sash(b, k * width, 0.43, 0.085, 0.18, manner.french);
      }
    } else if (wall === 'right') for (const k of [-0.22, 0.22]) for (const y of [0.12, 0.43]) sash(b, k * width, y, 0.085, 0.17);
  });
  if (manner.french) for (const k of length > 1 ? [-0.3, 0, 0.3] : [-0.2, 0.2]) attic(b, k * length, eaves + 0.05, depth / 2 - 0.05);
  for (const side of [-1, 1]) stack(b, manner.walls, side * length * 0.31, -0.02, eaves + 0.05, manner.french ? 1.22 : 1.12);
}

/** Middle part with a flat gable, standing out a little to the front. */
export function pavilion(b: Builder, width: number, wall: number, z: number, { walls }: Manner, columns: number): void {
  const out = 0.24;
  b.box(columns ? 'stone' : walls, 0, 0, z + out / 2, width, columns ? 0.06 : wall, out, columns ? 1.1 : 1);
  if (columns) {
    for (let i = 0; i < columns; i++) {
      const x = -width / 2 + 0.05 + ((width - 0.1) * i) / (columns - 1);
      turned(b, 'ashlar', [x, 0.06, z + out - 0.05], [[0, 0.046], [0.03, 0.046], [0.04, 0.036], [wall * 0.6, 0.034], [wall - 0.11, 0.029], [wall - 0.09, 0.044], [wall - 0.06, 0.046]], false, 10);
    }
  }
  b.box(TRIM, 0, wall, z + out / 2 - 0.02, width + 0.06, 0.06, out + 0.1, 1.12);
  const [y, half, front, back, rise] = [wall + 0.06, width / 2 + 0.04, z + out + 0.02, z - 0.34, width * 0.23];
  b.triangle(walls, [[-half, y, front], [half, y, front], [0, y + rise, front]], 1);
  for (const side of [-1, 1]) {
    b.beam(TRIM, [side * half, y + 0.012, front], [0, y + rise + 0.012, front], 0.04, 1.15);
    const slope: [number, number, number][] = [[side * (half + 0.03), y, front + 0.02], [side * (half + 0.03), y, back], [0, y + rise + 0.02, back], [0, y + rise + 0.02, front + 0.02]];
    b.quad('slate', (side > 0 ? slope : slope.reverse()) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]);
  }
  b.at(0, y + rise * 0.36, front + 0.004, 0, () => turned(b, 'team', [0, 0, 0], [[0, 0.055], [0.012, 0.055], [0.013, 0.004]], true, 14));
}

/** Round turret with columns, a dome and a gilded tip. */
function cupola(b: Builder, y: number, r: number): void {
  b.box('ashlar', 0, y - 0.12, 0, r * 2.7, 0.2, r * 2.7);
  turned(b, TRIM, [0, y + 0.08, 0], [[0, r * 0.82], [0.24, r * 0.82]], false, 14);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.39;
    b.beam('ashlar', [Math.cos(a) * r, y + 0.08, Math.sin(a) * r], [Math.cos(a) * r, y + 0.32, Math.sin(a) * r], 0.034, 1.12);
  }
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) b.at(0, y + 0.08, 0, a, () => b.box('dark', 0, 0.05, r * 0.8, 0.075, 0.15, 0.03));
  turned(b, 'ashlar', [0, y + 0.32, 0], [[0, r * 1.14], [0.035, r * 1.18], [0.04, r]], false, 16);
  turned(b, 'slate', [0, y + 0.35, 0], Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 14) * r * 1.05, Math.max(0.012, Math.cos((i * Math.PI) / 14) * r * 1.02)] as [number, number]), false, 16);
  turned(b, 'ore', [0, y + 0.34 + r * 1.05, 0], [[0, 0.016], [0.04, 0.024], [0.07, 0.01], [0.12, 0.003]], false, 8);
}

/** Town hall: a portico with columns, two wings and a cupola over the middle. */
export function cityHall(b: Builder, manner: Manner): void {
  const [length, depth, wall] = [1.9, 0.86, 0.84];
  b.box('stone', 0, 0, 0.12, length + 0.35, 0.04, depth + 0.66);
  b.at(0, 0.03, -0.16, 0, () => {
    const eaves = block(b, length, depth, wall, manner);
    eachWall(b, length, depth, (width, side) => {
      if (side === 'front') {
        grandDoor(b, 0, 0.17, 0.33);
        for (const x of [-0.78, -0.53, 0.53, 0.78]) {
          sash(b, x, 0.14, 0.1, 0.22);
          sash(b, x, 0.53, 0.1, 0.23, true);
        }
        for (const x of [-0.19, 0.19]) sash(b, x, 0.12, 0.09, 0.22);
        for (const x of [-0.19, 0, 0.19]) sash(b, x, 0.53, 0.09, 0.23);
      } else if (side === 'right') for (const k of [-0.26, 0, 0.26]) for (const y of [0.14, 0.53]) sash(b, k * width, y, 0.1, 0.22);
    });
    pavilion(b, 0.74, wall, depth / 2, manner, 4);
    if (manner.french) for (const x of [-0.7, 0.7]) attic(b, x, eaves + 0.05, depth / 2 - 0.05);
    for (const x of [-0.72, 0.72]) stack(b, manner.walls, x, -0.05, eaves + 0.05, eaves + (manner.french ? 0.52 : 0.46));
    cupola(b, eaves + (manner.french ? 0.4 : 0.32), 0.17);
  });
  // steps up to the columns, and flags beside them
  for (let i = 0; i < 3; i++) b.box('ashlar', 0, 0, 0.62 - i * 0.04, 0.86 - i * 0.05, 0.035 + i * 0.022, 0.16, 1.1);
  for (const side of [-1, 1]) flag(b, side * 0.74, 0.04, 0.62, 1.0);
}

/** Barracks for a regiment: a long front with a gable, a parade ground with sentry box, guns and stacked muskets. */
export function regiment(b: Builder, manner: Manner): void {
  const [length, depth, wall] = [1.95, 0.62, 0.74];
  b.at(0, 0, -0.68, 0, () => {
    const eaves = block(b, length, depth, wall, manner);
    pavilion(b, 0.5, wall, depth / 2 - 0.12, manner, 0);
    b.at(0, 0, depth / 2 + 0.12, 0, () => {
      grandDoor(b, 0, 0.18, 0.3);
      for (const x of [-0.15, 0, 0.15]) sash(b, x, 0.48, 0.08, 0.18, false);
    });
    eachWall(b, length, depth, (width, side) => {
      if (side === 'front') for (const x of [-0.84, -0.63, -0.42, 0.42, 0.63, 0.84]) for (const y of [0.13, 0.48]) sash(b, x, y, 0.08, 0.17);
      if (side === 'right') for (const k of [-0.22, 0.22]) for (const y of [0.13, 0.48]) sash(b, k * width, y, 0.08, 0.17);
    });
    if (manner.french) for (const x of [-0.7, -0.42, 0.42, 0.7]) attic(b, x, eaves + 0.05, depth / 2 - 0.05);
    for (const x of [-0.55, 0.55]) stack(b, manner.walls, x, -0.05, eaves + 0.05, eaves + (manner.french ? 0.5 : 0.4));
    flag(b, 0, eaves + 0.2, 0.1, 0.6);
  });
  paradeGround(b, manner);
}

/** Low wall with stone posts around the ground in front of the barracks, a sentry box, and muskets stacked against each other. */
export function paradeGround(b: Builder, manner: Manner): void {
  const [half, front] = [1.02, 1.04];
  for (const side of [-1, 1]) {
    b.box(manner.walls, side * half, 0, 0.33, 0.07, 0.2, front + 0.32);
    b.box('ashlar', side * half, 0.2, 0.33, 0.1, 0.025, front + 0.32);
    b.box(manner.walls, side * 0.66, 0, front, 0.7, 0.2, 0.07);
    b.box('ashlar', side * 0.66, 0.2, front, 0.7, 0.025, 0.1);
    for (const x of [0.3, half]) {
      b.box('ashlar', side * x, 0, front, 0.12, 0.32, 0.12);
      b.at(side * x, 0, front, 0, () => turned(b, 'stone', [0, 0.32, 0], [[0, 0.03], [0.03, 0.055], [0.07, 0.052], [0.105, 0.02], [0.11, 0.004]], false, 10));
    }
  }
  // sentry box in stripes
  b.at(0.42, 0, 0.82, 0, () => {
    for (let i = 0; i < 5; i++) b.box(i % 2 ? TRIM : 'team', 0, i * 0.08, -0.03, 0.18, 0.08, 0.14);
    b.box('dark', 0, 0, 0.042, 0.11, 0.32, 0.006);
    b.at(0, 0, -0.03, 0, () => hipRoof(b, 0.22, 0.2, 0.4, 0.1, 'slate'));
  });
  // muskets stacked against each other
  for (const [x, z] of [[-0.62, 0.35], [-0.32, 0.35], [-0.02, 0.35]] as const) {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      b.beam('timber', [x + Math.cos(a) * 0.09, 0, z + Math.sin(a) * 0.09], [x + Math.cos(a) * 0.02, 0.2, z + Math.sin(a) * 0.02], 0.016, 1.2);
      b.beam('stone', [x + Math.cos(a) * 0.02, 0.2, z + Math.sin(a) * 0.02], [x - Math.cos(a) * 0.025, 0.34, z - Math.sin(a) * 0.025], 0.009, 1.3);
    }
  }
  b.at(0.68, 0, 0.3, 0.2, () => barrel(b, 0, 0, 0.5));
}

/** Stables of the cavalry: arched doors on both sides of a gateway with a clock. */
export function mews(b: Builder, manner: Manner): void {
  const [length, depth, wall] = [2.0, 0.6, 0.5];
  b.at(0, 0, -0.68, 0, () => {
    const eaves = block(b, length, depth, wall, manner, 1);
    eachWall(b, length, depth, (width, side) => {
      if (side === 'front') for (const x of [-0.82, -0.56, 0.56, 0.82]) {
        b.box('ashlar', x, 0, 0.006, 0.21, 0.4, 0.02, 1.1);
        b.box('dark', x, 0, 0.014, 0.16, 0.36, 0.014);
        b.box('team', x, 0.02, 0.022, 0.155, 0.17, 0.02);
      }
      if (side === 'right') for (const k of [-0.22, 0.22]) sash(b, k * width, 0.18, 0.09, 0.17);
    });
    // gateway
    b.box(manner.walls, 0, 0, 0.1, 0.56, 0.82, depth + 0.06);
    b.box(TRIM, 0, 0.82, 0.1, 0.64, 0.045, depth + 0.14, 1.12);
    b.at(0, 0, 0.1, 0, () => hipRoof(b, 0.64, depth + 0.14, 0.865, 0.2, 'slate'));
    b.at(0, 0, depth / 2 + 0.13, 0, () => {
      b.box('ashlar', 0, 0, 0.004, 0.34, 0.48, 0.02, 1.1);
      b.box('dark', 0, 0, 0.012, 0.25, 0.42, 0.016);
      turned(b, TRIM, [0, 0.66, 0], [[0, 0.085], [0.016, 0.085], [0.017, 0.004]], true, 16);
      b.beam('dark', [0, 0.66, 0.022], [0, 0.72, 0.022], 0.01);
      b.beam('dark', [0, 0.66, 0.022], [0.04, 0.645, 0.022], 0.01);
    });
    b.at(0, 0, 0.1, 0, () => cupola(b, 1.02, 0.1));
    if (manner.french) for (const x of [-0.7, 0.7]) attic(b, x, eaves + 0.05, depth / 2 - 0.05);
  });
  ridingGround(b);
}

/** Riding ground with white rails. */
export function ridingGround(b: Builder): void {
  const [x0, x1, front] = [-1.06, 1.06, 1.05];
  const rail = (from: [number, number], to: [number, number], posts: number) => {
    for (const y of [0.1, 0.2]) b.beam(TRIM, [from[0], y, from[1]], [to[0], y, to[1]], 0.02, 1.1);
    for (let i = 0; i <= posts; i++) b.box(TRIM, from[0] + ((to[0] - from[0]) * i) / posts, 0, from[1] + ((to[1] - from[1]) * i) / posts, 0.036, 0.25, 0.036, 1.1);
  };
  rail([x0, -0.25], [x0, front], 5);
  rail([x1, -0.25], [x1, front], 5);
  rail([x0, front], [-0.24, front], 3);
  rail([0.24, front], [x1, front], 3);
  // a hurdle to jump over, a trough, hay
  for (const x of [-0.25, 0.25]) b.box(TRIM, x, 0, 0.42, 0.04, 0.24, 0.04, 1.1);
  for (const y of [0.1, 0.18]) b.beam('team', [-0.25, y, 0.42], [0.25, y, 0.42], 0.024);
  b.box('ashlar', -0.72, 0, 0.12, 0.4, 0.12, 0.16);
  b.box('pitch', -0.72, 0.121, 0.12, 0.34, 0.004, 0.1);
  b.box('thatch', 0.76, 0, 0.1, 0.3, 0.17, 0.2);
  flag(b, x1 - 0.08, 0, front, 0.72);
}

/** Gun foundry: a hall with tall windows, a high round chimney, and finished guns in the yard. */
export function foundry(b: Builder, manner: Manner): void {
  const [length, depth, wall] = [1.5, 0.74, 0.62];
  b.at(0.2, 0, -0.62, 0, () => {
    block(b, length, depth, wall, manner, 1);
    eachWall(b, length, depth, (width, side) => {
      if (side === 'front') {
        b.box('ashlar', -0.32, 0, 0.006, 0.42, 0.46, 0.02, 1.1);
        b.box('dark', -0.32, 0, 0.014, 0.34, 0.41, 0.014);
        b.box('ember', -0.32, 0.04, 0.02, 0.12, 0.1, 0.012);
        for (const x of [0.08, 0.32, 0.56]) sash(b, x, 0.17, 0.12, 0.32);
      }
      if (side === 'right') for (const k of [-0.22, 0.22]) sash(b, k * width, 0.17, 0.12, 0.32);
    });
    // roof light for the smoke
    const roof = wall + (manner.french ? 0.38 : 0.25);
    b.box(TRIM, 0, roof, 0, 0.7, 0.16, 0.18, 1.05);
    hipRoof(b, 0.8, 0.28, roof + 0.16, 0.09, 'slate');
  });
  b.at(-0.82, 0, -0.76, 0, () => {
    b.box(manner.walls, 0, 0, 0, 0.42, 0.36, 0.42);
    b.box('ashlar', 0, 0.36, 0, 0.47, 0.04, 0.47);
    turned(b, 'brick', [0, 0.4, 0], [[0, 0.15], [0.7, 0.122], [1.18, 0.106], [1.2, 0.135], [1.28, 0.135], [1.29, 0.105]], false, 14);
    b.box('pitch', 0, 1.685, 0, 0.13, 0.008, 0.13);
  });
  // field guns on their carriages, ready to go
  for (const [x, z] of [[-0.62, 0.3], [-0.12, 0.38]] as const) b.at(x, 0, z, 0.15, () => {
    for (const side of [-1, 1]) b.at(side * 0.13, 0.17, 0, 0, () => b.at(0, -0.17, 0, 0, () => wheel(b, 0.17)));
    b.beam('timber', [-0.15, 0.17, 0], [0.15, 0.17, 0], 0.04);
    b.beam('team', [0, 0.18, 0.05], [0, 0.03, -0.42], 0.06);
    turned(b, 'bronze', [0, 0.235, -0.18], [[0, 0.02], [0.02, 0.05], [0.3, 0.042], [0.52, 0.032], [0.54, 0.042], [0.57, 0.04]], true, 10);
  });
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 3 - layer; i++) for (let k = 0; k < 3 - layer; k++) {
    turned(b, 'pitch', [0.66 + (i - (2 - layer) / 2) * 0.1, layer * 0.078, 0.42 + (k - (2 - layer) / 2) * 0.1], [[0, 0.02], [0.025, 0.045], [0.05, 0.052], [0.075, 0.045], [0.1, 0.02], [0.102, 0.002]], false, 8);
  }
  for (let i = 0; i < 4; i++) b.box('timber', 0.4, 0.03 + (i % 2) * 0.055, 0.86 + (i - 1.5) * 0.06, 0.62, 0.05, 0.055, 0.95 + i * 0.05);
  flag(b, 0.98, 0, 0.98, 0.72);
}
