import type { Builder, Surface } from './builder';

export interface HouseShape {
  /** Along the ridge (x), across it (z), wall height, roof height above the walls. */
  length: number; depth: number; wall: number; roof: number;
  cover: Surface;
  /** Height at which the walls start (upper storeys). */
  base?: number;
  walls?: Surface;
  timbered?: boolean;
  overhang?: number;
}

/** Thatch and turf lie thick and uneven. */
const isSoft = (cover: Surface) => cover === 'thatch' || cover === 'turf';

/** Straight gable roof with a real thickness, ridge along x. */
export function gableRoof(b: Builder, s: HouseShape): void {
  const base = s.base ?? 0;
  const over = s.overhang ?? 0.09;
  const thick = isSoft(s.cover) ? 0.075 : 0.03;
  const eave = s.depth / 2 + over;
  const half = s.length / 2 + over * 0.8;
  const top = base + s.wall + s.roof + thick;
  const slope = s.roof / (s.depth / 2);
  const low = top - slope * eave;
  const repeat = isSoft(s.cover) ? 1.1 : 0.8;
  const run = Math.hypot(eave, top - low);
  const columns = 6;
  // the ridge sags a little and the cover is uneven, so it does not look machine-made
  const uneven = isSoft(s.cover) ? 0.014 : 0.005;
  const sag = (l: number) => -Math.cos((l / half) * (Math.PI / 2)) * uneven * 1.6;
  const bumps = Array.from({ length: (columns + 1) * 2 }, () => (b.random() - 0.5) * 2 * uneven);
  const u0 = b.random();
  const length = Math.hypot(slope, 1);
  for (const side of [1, -1]) {
    for (let i = 0; i < columns; i++) {
      const at = (k: number) => (-half + (2 * half * k) / columns) * side;
      const [l0, l1] = [at(i), at(i + 1)];
      const e0 = low + bumps[side === 1 ? i : 2 * columns + 1 - i]!;
      const e1 = low + bumps[side === 1 ? i + 1 : 2 * columns - i]!;
      const v = isSoft(s.cover) ? 0.98 : run / repeat; // the thatch picture is one roof high
      const u = [u0 + l0 / repeat, u0 + l1 / repeat];
      b.quad(s.cover, [[l0, e0, side * eave], [l1, e1, side * eave], [l1, top + sag(l1), 0], [l0, top + sag(l0), 0]],
        { uv: [u[0]!, 0.01, u[1]!, 0.01, u[1]!, v, u[0]!, v], normal: [0, 1 / length, (side * slope) / length] });
      b.quad(s.cover, [[l0, e0 - thick, side * (eave - 0.02)], [l1, e1 - thick, side * (eave - 0.02)], [l1, e1, side * eave], [l0, e0, side * eave]], { shade: 0.62 });
    }
    // underside and gable edges
    b.quad(s.cover, [[half * side, low - thick, side * (eave - 0.02)], [-half * side, low - thick, side * (eave - 0.02)], [-half * side, top - thick, 0], [half * side, top - thick, 0]], { shade: 0.4 });
    for (const end of [1, -1]) {
      const a: [number, number, number] = [end * half, low - thick, side * eave];
      const c: [number, number, number] = [end * half, top, 0];
      const lower: [number, number, number] = [end * half, top - thick * 1.6, 0];
      const outer: [number, number, number] = [end * half, low, side * eave];
      b.quad(s.cover, end * side === 1 ? [a, lower, c, outer] : [lower, a, outer, c], { shade: 0.75 });
    }
  }
  if (isSoft(s.cover)) {
    b.box(s.cover, 0, top - 0.035, 0, half * 2 + 0.01, 0.05, 0.13, 0.86);
  } else {
    b.box('timber', 0, top - 0.012, 0, half * 2, 0.025, 0.04, 0.9);
  }
}

/** Team-coloured boards along both gable edges. */
export function gableBoards(b: Builder, s: HouseShape): void {
  const base = s.base ?? 0;
  const over = s.overhang ?? 0.09;
  const thick = isSoft(s.cover) ? 0.075 : 0.03;
  const x = s.length / 2 + over * 0.8 + 0.012;
  const slope = s.roof / (s.depth / 2);
  const top = base + s.wall + s.roof + thick - 0.03;
  const reach = s.depth / 2 + over;
  for (const end of [1, -1]) {
    for (const side of [1, -1]) b.beam('team', [end * x, top - slope * reach, side * reach], [end * x, top + 0.01, 0], 0.036);
  }
}

/** Posts, rails and braces on one wall; the wall lies in the plane z = 0 facing +z. */
export function timberFrame(b: Builder, length: number, y0: number, y1: number, bays: number): void {
  const w = 0.036;
  const h = length / 2;
  const z = 0.004;
  for (const y of [y0 + w / 2, (y0 + y1) / 2 + 0.03, y1 - w / 2]) b.beam('timber', [-h, y, z], [h, y, z], w);
  for (let i = 0; i <= bays; i++) {
    const x = -h + (length * i) / bays;
    b.beam('timber', [x, y0, z + 0.002], [x, y1, z + 0.002], w * 1.1);
  }
  const bay = length / bays;
  b.beam('timber', [-h, y1 - 0.04, z], [-h + bay * 0.85, y0 + 0.02, z], w * 0.85);
  b.beam('timber', [h, y1 - 0.04, z], [h - bay * 0.85, y0 + 0.02, z], w * 0.85);
}

/** Runs `draw` once per side wall with the wall plane at z = 0. */
export function eachWall(b: Builder, length: number, depth: number, draw: (width: number, wall: 'front' | 'right' | 'back' | 'left') => void): void {
  b.at(0, 0, depth / 2, 0, () => draw(length, 'front'));
  b.at(length / 2, 0, 0, Math.PI / 2, () => draw(depth, 'right'));
  b.at(0, 0, -depth / 2, Math.PI, () => draw(length, 'back'));
  b.at(-length / 2, 0, 0, -Math.PI / 2, () => draw(depth, 'left'));
}

/** Walls, gables and roof of one gabled volume, ridge along x. */
export function gabledVolume(b: Builder, s: HouseShape): void {
  const base = s.base ?? 0;
  const walls = s.walls ?? 'plaster';
  const top = base + s.wall;
  b.box(walls, 0, base, 0, s.length, s.wall, s.depth);
  for (const end of [1, -1]) {
    const x = (end * s.length) / 2;
    b.triangle(walls, [[x, top, end * (s.depth / 2)], [x, top, -end * (s.depth / 2)], [x, top + s.roof, 0]], 0.92);
    if (s.timbered) {
      const out = x + end * 0.004;
      b.beam('timber', [out, top, 0], [out, top + s.roof * 0.95, 0], 0.036);
      b.beam('timber', [out, top + s.roof * 0.45, -s.depth * 0.26], [out, top + s.roof * 0.45, s.depth * 0.26], 0.032);
    }
  }
  if (s.timbered) {
    eachWall(b, s.length, s.depth, (width) => timberFrame(b, width, base, top, Math.max(2, Math.round(width / 0.26))));
  }
  gableRoof(b, s);
}

/** Window in the wall plane z = 0, with shutters. */
export function windowAt(b: Builder, x: number, y: number, width: number, height: number, shutters: Surface | null = 'planks'): void {
  const z = 0.014;
  b.quad('dark', [[x - width / 2, y, z], [x + width / 2, y, z], [x + width / 2, y + height, z], [x - width / 2, y + height, z]]);
  b.beam('timber', [x, y, z], [x, y + height, z], 0.012, 1.3);
  b.beam('timber', [x - width / 2, y + height / 2, z], [x + width / 2, y + height / 2, z], 0.012, 1.3);
  for (const e of [y, y + height]) b.beam('timber', [x - width / 2 - 0.012, e, z], [x + width / 2 + 0.012, e, z], 0.022);
  if (!shutters) return;
  for (const side of [-1, 1]) b.box(shutters, x + side * width * 0.82, y, z, width * 0.52, height, 0.014);
}

export function doorAt(b: Builder, x: number, width: number, height: number): void {
  b.box('planks', x, 0, 0.004, width, height, 0.028, 0.62);
  for (const side of [-1, 1]) b.beam('timber', [x + (side * width) / 2, 0, 0.014], [x + (side * width) / 2, height, 0.014], 0.034);
  b.beam('timber', [x - width / 2 - 0.02, height, 0.014], [x + width / 2 + 0.02, height, 0.014], 0.036);
  b.box('stone', x, 0, 0.05, width + 0.08, 0.03, 0.09);
}

export function chimney(b: Builder, x: number, z: number, height: number): void {
  b.box('stone', x, 0, z, 0.15, height, 0.15);
  b.box('stone', x, height, z, 0.19, 0.035, 0.19, 0.85);
  b.box('dark', x, height + 0.036, z, 0.09, 0.004, 0.09);
  b.hearth(x, height + 0.06, z);
}

/** Four-sided roof coming to a point. */
export function pyramidRoof(b: Builder, cover: Surface, half: number, y: number, height: number): void {
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      b.triangle(cover, [[-half, y, half], [half, y, half], [0, y + height, 0]]);
      b.quad('timber', [[-half, y - 0.03, half - 0.015], [half, y - 0.03, half - 0.015], [half, y, half], [-half, y, half]], { shade: 0.7 });
      b.triangle(cover, [[half, y - 0.02, half], [-half, y - 0.02, half], [0, y - 0.02, 0]], 0.4);
      b.beam('team', [half, y, half], [0, y + height, 0], 0.03);
    });
  }
}

/** So many strips make a cloth that can wave. */
const PIECES = 6;
export function flag(b: Builder, x: number, y: number, z: number, height: number): void {
  b.beam('timber', [x, y, z], [x, y + height, z], 0.018);
  const h = Math.min(0.24, height - 0.1);
  const w = h * 1.5;
  // two layers, because one side of a flat surface has no light
  for (let i = 0; i < PIECES; i++) {
    const wave = (k: number) => Math.sin((k * 6.6) / PIECES) * 0.022;
    const [x0, x1, z0, z1] = [x + (w * i) / PIECES, x + (w * (i + 1)) / PIECES, z + wave(i), z + wave(i + 1)];
    const t = y + height - 0.01;
    const [u0, u1] = [i / PIECES, (i + 1) / PIECES];
    b.quad('banner', [[x0, t - h, z0], [x1, t - h, z1], [x1, t, z1], [x0, t, z0]], { shade: 1.1, uv: [u0, 0, u1, 0, u1, 1, u0, 1] });
    b.quad('banner', [[x1, t - h, z1], [x0, t - h, z0], [x0, t, z0], [x1, t, z1]], { shade: 1.1, uv: [u1, 0, u0, 0, u0, 1, u1, 1] });
  }
}

/** Gable walls that rise above the roof in steps, with light stone on top. */
export function steppedGables(b: Builder, s: HouseShape, surface: Surface): void {
  const top = (s.base ?? 0) + s.wall;
  const steps = 5;
  const rise = (s.roof + 0.1) / steps;
  const x = s.length / 2 + (s.overhang ?? 0.09) * 0.4;
  for (const end of [1, -1]) {
    for (let k = 0; k < steps; k++) {
      const width = (s.depth + 0.12) * (1 - k / steps);
      b.box(surface, end * x, top + k * rise, 0, 0.11, rise, width);
      b.box('ashlar', end * x, top + (k + 1) * rise, 0, 0.135, 0.022, width + 0.03, 1.05);
    }
  }
}

/** Corner stones, long and short ones in turn. */
export function quoins(b: Builder, length: number, depth: number, y0: number, y1: number): void {
  const rows = Math.max(2, Math.round((y1 - y0) / 0.09));
  const h = (y1 - y0) / rows;
  for (let i = 0; i < rows; i++) {
    const [a, c] = i % 2 ? [0.13, 0.08] : [0.08, 0.13];
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      b.box('ashlar', sx * (length / 2 - a / 2 + 0.012), y0 + i * h, sz * (depth / 2 - c / 2 + 0.012), a, h * 0.9, c, 1.04);
    }
  }
}

/** Window with a frame of light stone; the shutters show the team colour. */
export function stoneWindow(b: Builder, x: number, y: number, width: number, height: number, shutters = true): void {
  b.box('ashlar', x, y - 0.03, 0.008, width + 0.05, 0.025, 0.05, 1.1);
  b.box('ashlar', x, y + height + 0.004, 0.006, width + 0.05, 0.028, 0.035, 1.1);
  windowAt(b, x, y, width, height, shutters ? 'team' : null);
}

/** Window with its own little gable, sitting on the roof side that looks along +z. */
export function dormer(b: Builder, x: number, y: number, z: number, cover: Surface, walls: Surface): void {
  b.at(x, 0, z, -Math.PI / 2, () => {
    const shape: HouseShape = { length: 0.34, depth: 0.2, wall: 0.2, roof: 0.13, cover, walls, base: y, overhang: 0.04 };
    gabledVolume(b, shape);
    gableBoards(b, shape);
  });
  b.at(x, 0, z + 0.17, 0, () => windowAt(b, 0, y + 0.05, 0.09, 0.12, null));
}

/** Small window at the bottom of a funnel in a thick wall. `framed`: with scratched ornaments around it. */
export function funnelWindow(b: Builder, x: number, y: number, width: number, height: number, framed: boolean): void {
  const [w, h, z] = [width / 2, height / 2, 0.006];
  const c = y + h;
  const [ow, oh] = [w * 1.75, h * 1.7];
  // painted in light and shade, because the wall is one flat box
  b.quad('plaster', [[x - ow, c - oh, z], [x + ow, c - oh, z], [x + w, c - h, z], [x - w, c - h, z]], { shade: 1.12 });
  b.quad('plaster', [[x + ow, c - oh, z], [x + ow, c + oh, z], [x + w, c + h, z], [x + w, c - h, z]], { shade: 0.85 });
  b.quad('plaster', [[x + ow, c + oh, z], [x - ow, c + oh, z], [x - w, c + h, z], [x + w, c + h, z]], { shade: 0.45 });
  b.quad('plaster', [[x - ow, c + oh, z], [x - ow, c - oh, z], [x - w, c - h, z], [x - w, c + h, z]], { shade: 0.6 });
  b.quad('dark', [[x - w, c - h, z], [x + w, c - h, z], [x + w, c + h, z], [x - w, c + h, z]]);
  b.beam('timber', [x, c - h, z], [x, c + h, z], 0.012, 1.3);
  if (!framed) return;
  for (const side of [-1, 1]) {
    b.box('stone', x, c + side * (oh + 0.016) - 0.009, 0.004, ow * 2 + 0.05, 0.018, 0.008, 0.62);
    b.box('stone', x + side * (ow + 0.016), c - oh, 0.004, 0.018, oh * 2, 0.008, 0.62);
  }
  b.triangle('stone', [[x - ow * 0.7, c + oh + 0.03, 0.008], [x + ow * 0.7, c + oh + 0.03, 0.008], [x, c + oh + 0.08, 0.008]], 0.62);
}

/** Scratched into the plaster (Sgraffito): grey corners and a band under the roof, with teeth when it is a rich house. */
export function bands(b: Builder, width: number, y0: number, y1: number, rich: boolean): void {
  const grey = 0.62;
  for (const side of [-1, 1]) {
    for (let i = 0, y = y0; y < y1 - 0.05; i++, y += 0.095) {
      const w = i % 2 ? 0.05 : 0.085;
      b.box('stone', side * (width / 2 - w / 2), y, 0.003, w, 0.075, 0.006, grey);
    }
  }
  b.box('stone', 0, y1 - 0.055, 0.003, width, 0.022, 0.006, grey);
  if (!rich) return;
  const teeth = Math.round(width / 0.09);
  for (let i = 0; i < teeth; i++) {
    const x = -width / 2 + (width * (i + 0.5)) / teeth;
    b.triangle('stone', [[x - 0.035, y1 - 0.06, 0.007], [x, y1 - 0.115, 0.007], [x + 0.035, y1 - 0.06, 0.007]], grey);
  }
}

/** The great round door of carved wood in a frame of light stone. */
export function archedDoor(b: Builder, x: number, width: number, height: number): void {
  const r = width / 2;
  const spring = height - r;
  const half = (surface: Surface, radius: number, z: number, shade: number) => {
    b.quad(surface, [[x - radius, 0, z], [x + radius, 0, z], [x + radius, spring, z], [x - radius, spring, z]], { shade });
    const steps = 10;
    const at = (i: number): [number, number, number] => [x + Math.cos((i * Math.PI) / steps) * radius, spring + Math.sin((i * Math.PI) / steps) * radius, z];
    for (let i = 0; i < steps; i++) b.triangle(surface, [[x, spring, z], at(i), at(i + 1)], shade);
  };
  half('ashlar', r + 0.045, 0.01, 1.1);
  half('planks', r, 0.016, 0.72);
  b.beam('timber', [x, 0, 0.018], [x, height - 0.01, 0.018], 0.018, 0.8);
  b.beam('timber', [x - r, spring, 0.018], [x + r, spring, 0.018], 0.024, 0.9);
  // carved panels
  for (const side of [-1, 1]) for (const y of [0.03, 0.03 + spring * 0.52]) b.box('planks', x + side * r * 0.5, y, 0.02, r * 0.66, spring * 0.38, 0.008, 1.05);
  b.box('stone', x, 0, 0.06, width + 0.12, 0.03, 0.11);
}

/** Bay window with its own little roof. */
export function oriel(b: Builder, x: number, y: number, width: number, height: number): void {
  const out = 0.11;
  const [x0, x1] = [x - width / 2, x + width / 2];
  b.box('plaster', x, y, out / 2, width, height, out, 1.05);
  // tapers down to the wall
  b.quad('plaster', [[x0 + 0.04, y - 0.09, 0.004], [x1 - 0.04, y - 0.09, 0.004], [x1, y, out], [x0, y, out]], { shade: 0.6 });
  b.triangle('plaster', [[x1 - 0.04, y - 0.09, 0.004], [x1, y, 0.004], [x1, y, out]], 0.7);
  b.triangle('plaster', [[x0 + 0.04, y - 0.09, 0.004], [x0, y, out], [x0, y, 0.004]], 0.7);
  b.quad('shingle', [[x0 - 0.03, y + height, out + 0.04], [x1 + 0.03, y + height, out + 0.04], [x1 + 0.03, y + height + 0.09, 0], [x0 - 0.03, y + height + 0.09, 0]]);
  b.triangle('shingle', [[x1 + 0.03, y + height, out + 0.04], [x1 + 0.03, y + height, 0], [x1 + 0.03, y + height + 0.09, 0]], 0.8);
  b.triangle('shingle', [[x0 - 0.03, y + height, out + 0.04], [x0 - 0.03, y + height + 0.09, 0], [x0 - 0.03, y + height, 0]], 0.8);
  b.at(0, 0, out, 0, () => {
    for (const side of [-1, 1]) windowAt(b, x + side * width * 0.23, y + height * 0.28, width * 0.27, height * 0.5, null);
    b.box('team', x, y + 0.012, 0.006, width * 0.9, 0.03, 0.01, 1.1);
  });
}

/** Stones that hold the shingles down in the wind; for a roof with its ridge along x. */
export function roofStones(b: Builder, s: HouseShape): void {
  const slope = s.roof / (s.depth / 2);
  const top = (s.base ?? 0) + s.wall + s.roof + 0.03;
  for (const side of [-1, 1]) {
    for (const share of [0.45, 0.88]) {
      const z = (s.depth / 2) * share;
      const y = top - slope * z;
      b.beam('timber', [-s.length / 2 - 0.04, y + 0.012, side * z], [s.length / 2 + 0.04, y + 0.012, side * z], 0.022, 1.3);
      for (let i = 0; i < 4; i++) b.at((-0.38 + i * 0.25 + (b.random() - 0.5) * 0.08) * s.length, y - 0.012, side * z, b.random() * 3, () => b.box('stone', 0, 0, 0, 0.075, 0.055, 0.06, 1.1));
    }
  }
}
