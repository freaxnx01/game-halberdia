import type { Builder, Surface } from './builder';
import { hipRoof, turned, wheel } from './models';
import { attic, block, grandDoor, mansard, paradeGround, ridingGround, sash, stack, type Manner } from './modern';
import { eachWall, flag, quoins } from './parts';

/**
 * The towns of about 1890: brick with bay windows and gables in England, tall stone houses with iron balconies in Paris, plaster and
 * copper domes along the Ringstrasse in Vienna, brick and green copper in Stockholm,
 * sandstone, red tiles and green domes in Bern.
 */
type P3 = [number, number, number];
interface Style extends Manner { roof: Surface; /** Domes and spires. */ crown: Surface; bays?: true; balconies?: true; turrets?: true; gables?: true }
const VICTORIAN: Style = { walls: 'brick', french: false, roof: 'slate', crown: 'slate', bays: true, gables: true };
const HAUSSMANN: Style = { walls: 'ashlar', french: true, roof: 'slate', crown: 'slate', balconies: true };
const RINGSTRASSE: Style = { walls: 'ochre', french: true, roof: 'tile', crown: 'verdigris', turrets: true };
const JUGEND: Style = { walls: 'brick', french: false, roof: 'verdigris', crown: 'verdigris', turrets: true, gables: true };
const FEDERAL: Style = { walls: 'ashlar', french: false, roof: 'tile', crown: 'verdigris', turrets: true, gables: true, balconies: true };

const TRIM: Surface = 'plaster';

/** Slender strips of stone up the corners, where the big stones would leave no wall. */
function edges(b: Builder, width: number, depth: number, from: number, to: number): void {
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.box('ashlar', x * (width / 2 - 0.014), from, z * (depth / 2 - 0.014), 0.04, to - from, 0.04, 1.08);
}

/** Iron railing on a slab of stone. */
function balcony(b: Builder, x: number, y: number, width: number, out = 0.075): void {
  b.box('ashlar', x, y - 0.02, out / 2, width, 0.022, out, 1.1);
  for (const up of [0.03, 0.095]) {
    b.beam('pitch', [x - width / 2, y + up, out], [x + width / 2, y + up, out], 0.01, 1.4);
    for (const side of [-1, 1]) b.beam('pitch', [x + side * width / 2, y + up, 0], [x + side * width / 2, y + up, out], 0.01, 1.4);
  }
  const bars = Math.round(width / 0.04);
  for (let i = 0; i <= bars; i++) b.beam('pitch', [x - width / 2 + (width * i) / bars, y, out], [x - width / 2 + (width * i) / bars, y + 0.095, out], 0.006, 1.4);
}

/** Three sides of windows that stand out of the wall, through `floors`. */
function bay(b: Builder, x: number, { walls, roof }: Style, floors: number[], top: number): void {
  const [half, inner, out] = [0.14, 0.085, 0.09];
  const side = (from: P3, to: P3) => b.quad(walls, [from, to, [to[0], top, to[2]], [from[0], top, from[2]]]);
  side([x - half, 0, 0], [x - inner, 0, out]);
  side([x - inner, 0, out], [x + inner, 0, out]);
  side([x + inner, 0, out], [x + half, 0, 0]);
  for (const y of floors) {
    b.at(x, 0, out, 0, () => sash(b, 0, y, 0.1, 0.17));
    for (const turn of [-1, 1]) b.at(x + turn * (half + inner) / 2, 0, out / 2, turn * Math.atan2(out, half - inner), () => sash(b, 0, y, 0.045, 0.17));
  }
  // a little roof of its own
  const [w, d] = [half + 0.025, out + 0.03];
  const edge: P3[] = [[x - w, top, 0], [x - inner - 0.01, top, d], [x + inner + 0.01, top, d], [x + w, top, 0]];
  for (let i = 0; i < 3; i++) b.triangle(roof, [edge[i]!, edge[i + 1]!, [x, top + 0.13, 0]]);
  for (let i = 0; i < 3; i++) b.beam(TRIM, edge[i]!, edge[i + 1]!, 0.022, 1.15);
}

/** A gable over the front wall, with the roof behind it. */
function gable(b: Builder, x: number, width: number, y: number, z: number, { walls, roof }: Style, deep = 0.34): void {
  const [half, rise] = [width / 2, width * 0.62];
  b.triangle(walls, [[x - half, y, z], [x + half, y, z], [x, y + rise, z]]);
  for (const side of [-1, 1]) {
    const slope: [P3, P3, P3, P3] = [[x + side * (half + 0.02), y - 0.02, z + 0.02], [x + side * (half + 0.02), y - 0.02, z - deep], [x, y + rise + 0.02, z - deep], [x, y + rise + 0.02, z + 0.02]];
    b.quad(roof, side > 0 ? slope : [slope[1], slope[0], slope[3], slope[2]]);
    b.beam(TRIM, [x + side * half, y, z + 0.012], [x, y + rise + 0.012, z + 0.012], 0.03, 1.15);
  }
  b.at(0, 0, z, 0, () => sash(b, x, y + 0.04, 0.07, 0.12));
  turned(b, 'ashlar', [x, y + rise + 0.015, z + 0.01], [[0, 0.022], [0.03, 0.016], [0.05, 0.026], [0.08, 0.004]], false, 6);
}

/** A cap that swells and runs out into a gilded tip. */
function onion(b: Builder, surface: Surface, x: number, y: number, z: number, r: number, high = 2.3): void {
  turned(b, surface, [x, y, z], [[0, r * 1.12], [r * 0.12, r * 1.08], [r * 0.5, r * 1.02], [r * 0.95, r * 0.78], [r * 1.25, r * 0.44], [r * 1.5, r * 0.22], [r * high, 0.012]], false, 14);
  turned(b, 'ore', [x, y + r * high - 0.01, z], [[0, 0.012], [0.025, 0.02], [0.05, 0.008], [0.1, 0.003]], false, 7);
}

/** A round tower that grows out of the corner of a house. */
function turret(b: Builder, x: number, z: number, from: number, to: number, r: number, { walls, crown }: Style): void {
  turned(b, 'ashlar', [x, from - 0.12, z], [[0, r * 0.25], [0.12, r * 1.05]], false, 14);
  turned(b, walls, [x, from, z], [[0, r], [to - from, r]], false, 14);
  turned(b, TRIM, [x, to, z], [[0, r * 1.1], [0.03, r * 1.14], [0.035, r]], false, 14);
  for (let y = from + 0.07; y + 0.18 < to; y += 0.3) for (const turn of [-0.25, 0.75, 1.75]) b.at(x, 0, z, turn * Math.PI / 2 + Math.PI / 8, () => b.at(0, 0, r * 0.975, 0, () => sash(b, 0, y, r * 0.55, 0.15)));
  onion(b, crown, x, to + 0.03, z, r);
}

/** A house with flats on three floors. */
function tenement(b: Builder, length: number, depth: number, style: Style): void {
  const wall = 0.94;
  const levels = [0.12, 0.42, 0.7];
  const eaves = block(b, length, depth, wall, style, 3);
  const wide = length > 1;
  eachWall(b, length, depth, (width, side) => {
    if (side === 'back') return;
    if (side !== 'front') { for (const k of [-0.22, 0.22]) for (const y of levels) sash(b, k * width, y, 0.08, 0.16); return; }
    grandDoor(b, 0, 0.13, 0.25);
    const axes = wide ? [-0.4, -0.2, 0, 0.2, 0.4] : [-0.32, 0, 0.32];
    const inBay = (k: number) => style.bays && Math.abs(k) > 0.25;
    for (const k of axes) for (const [i, y] of levels.entries()) if ((k || i) && !(inBay(k) && i < 2)) sash(b, k * width, y, 0.08, i === 2 ? 0.14 : 0.18, i > 0 && !style.balconies && !style.bays);
    if (style.bays) for (const x of [-0.36, 0.36]) bay(b, x * width, style, levels.slice(0, 2), 0.65);
    if (style.balconies) {
      balcony(b, 0, 0.4, width * 0.96);
      for (const k of axes) balcony(b, k * width, 0.69, 0.13, 0.05);
      // awnings in the colour of the side over the shops
      for (const x of [-0.3, 0.3]) b.quad('team', [[x * width - 0.14, 0.27, 0.13], [x * width + 0.14, 0.27, 0.13], [x * width + 0.13, 0.35, 0.01], [x * width - 0.13, 0.35, 0.01]]);
    }
  });
  if (style.french) for (const k of wide ? [-0.34, 0, 0.34] : [-0.24, 0.24]) attic(b, k * length, eaves + 0.05, depth / 2 - 0.05);
  if (style.gables) for (const x of wide ? [-0.3, 0.3] : [0]) gable(b, x * length, 0.34, eaves - 0.01, depth / 2 + 0.03, style, 0.4);
  if (style.turrets) turret(b, -length / 2 + 0.03, depth / 2 - 0.03, 0.42, eaves + 0.16, 0.12, style);
  for (const side of style.turrets ? [1] : [-1, 1]) {
    const x = side * length * 0.36;
    stack(b, style.walls, x, -0.1, eaves + 0.02, eaves + (style.french ? 0.5 : 0.44));
    b.hearth(x, eaves + 0.58, -0.1);
  }
}

/** Clocks on all four sides, belfry and a spire. */
function clockTower(b: Builder, y: number, half: number, to: number, style: Style): void {
  const { walls, crown } = style;
  b.box(walls, 0, 0, 0, half * 2, to, half * 2);
  edges(b, half * 2, half * 2, y, to);
  b.box(TRIM, 0, to, 0, half * 2.3, 0.035, half * 2.3, 1.12);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    turned(b, 'pitch', [0, to - 0.17, half], [[0, 0.105], [0.012, 0.105]], true, 16);
    turned(b, TRIM, [0, to - 0.17, half + 0.012], [[0, 0.09], [0.006, 0.09]], true, 16);
    b.beam('pitch', [0, to - 0.17, half + 0.022], [0, to - 0.1, half + 0.022], 0.01);
    b.beam('pitch', [0, to - 0.17, half + 0.022], [0.045, to - 0.19, half + 0.022], 0.012);
    for (const x of [-0.05, 0.05]) b.box('dark', x, to - 0.5, half - 0.004, 0.045, 0.18, 0.016);
    // the belfry is open
    for (const x of [-1, 1]) b.box('ashlar', x * half * 0.8, to + 0.035, half * 0.8, 0.05, 0.2, 0.05, 1.1);
  });
  turned(b, 'bronze', [0, to + 0.08, 0], [[0, 0.08], [0.03, 0.066], [0.1, 0.045], [0.13, 0.01]], false, 10);
  b.box(TRIM, 0, to + 0.235, 0, half * 2.1, 0.03, half * 2.1, 1.12);
  const top = to + 0.265;
  if (style.turrets) onion(b, crown, 0, top, 0, half * 1.02, 2.6);
  else {
    hipRoof(b, half * 2.2, half * 2.2, top, 0.5, crown);
    turned(b, 'ore', [0, top + 0.48, 0], [[0, 0.014], [0.03, 0.024], [0.06, 0.009], [0.13, 0.003]], false, 7);
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) turned(b, 'ashlar', [x * half, to + 0.035, z * half], [[0, 0.03], [0.09, 0.026], [0.18, 0.004]], false, 6);
}

/** Town hall: two pavilions at the ends, a tower with a clock in the middle. */
function rathaus(b: Builder, style: Style): void {
  const [length, depth, wall] = [1.96, 0.8, 0.98];
  const levels = [0.12, 0.43, 0.72];
  b.box('stone', 0, 0, 0.1, 2.36, 0.035, 1.6);
  b.at(0, 0.02, -0.18, 0, () => {
    const eaves = block(b, length, depth, wall, style, 3);
    eachWall(b, length, depth, (width, side) => {
      if (side === 'back') return;
      const at = side === 'front' ? [-0.48, -0.33, 0.33, 0.48] : [-0.26 * width, 0, 0.26 * width];
      for (const x of at) for (const y of levels) sash(b, x, y, 0.085, y > 0.7 ? 0.15 : 0.19);
      if (side === 'front' && style.balconies) balcony(b, 0, 0.41, 1.2);
    });
    // pavilions
    for (const side of [-1, 1]) b.at(side * 0.8, 0, depth / 2 - 0.02, 0, () => {
      b.box(style.walls, 0, 0, 0, 0.42, wall + 0.1, 0.3);
      edges(b, 0.42, 0.3, 0.06, wall + 0.1);
      b.box(TRIM, 0, wall + 0.1, 0, 0.48, 0.045, 0.36, 1.12);
      b.at(0, 0, 0.15, 0, () => { for (const x of [-0.1, 0.1]) for (const y of levels) sash(b, x, y, 0.08, 0.19); });
      if (style.gables) gable(b, 0, 0.42, wall + 0.14, 0.165, style, 0.5);
      else {
        mansard(b, 0.48, 0.36, wall + 0.145, 0.32, style.french && style.crown === 'verdigris' ? 'verdigris' : style.roof);
        attic(b, 0, wall + 0.2, 0.11);
      }
    });
    if (style.french) for (const x of [-0.45, 0.45]) attic(b, x, eaves + 0.05, depth / 2 - 0.05);
    for (const x of [-0.62, 0.62]) stack(b, style.walls, x, -0.18, eaves + 0.05, eaves + 0.5);
    b.at(0, 0, depth / 2 - 0.02, 0, () => {
      clockTower(b, 0.06, 0.2, 1.62, style);
      b.at(0, 0, 0.2, 0, () => {
        grandDoor(b, 0, 0.18, 0.32);
        sash(b, 0, 0.5, 0.12, 0.24);
        balcony(b, 0, 0.48, 0.3);
        b.box('team', 0, 0.8, 0.006, 0.2, 0.26, 0.012);
        b.box('bronze', 0, 1.06, 0.01, 0.23, 0.02, 0.02);
      });
    });
  });
  for (let i = 0; i < 3; i++) b.box('ashlar', 0, 0, 0.6 - i * 0.05, 0.6 - i * 0.05, 0.03 + i * 0.02, 0.2, 1.1);
  // lamps of iron and two flags
  for (const side of [-1, 1]) {
    b.beam('pitch', [side * 0.42, 0, 0.8], [side * 0.42, 0.42, 0.8], 0.02, 1.5);
    b.box('plaster', side * 0.42, 0.42, 0.8, 0.05, 0.08, 0.05, 1.25);
    b.box('pitch', side * 0.42, 0.5, 0.8, 0.07, 0.02, 0.07, 1.4);
    flag(b, side * 0.98, 0.03, 0.72, 1.1);
  }
}

/** Barracks of three floors with a crenellated gateway. */
function caserne(b: Builder, style: Style): void {
  const [length, depth, wall] = [1.98, 0.56, 0.92];
  const levels = [0.12, 0.42, 0.69];
  b.at(0, 0, -0.7, 0, () => {
    const eaves = block(b, length, depth, wall, style, 3);
    eachWall(b, length, depth, (_, side) => {
      if (side === 'back') return;
      const at = side === 'front' ? [-0.62, -0.47, -0.32, 0.32, 0.47, 0.62] : [-0.12, 0.12];
      for (const x of at) for (const y of levels) sash(b, x, y, 0.07, 0.16);
    });
    if (style.french) for (const x of [-0.55, -0.3, 0.3, 0.55]) attic(b, x, eaves + 0.05, depth / 2 - 0.05);
    // square towers at the ends and beside the gate
    for (const [x, w, high] of (style.french ? [[-0.88, 0.28, 1.42], [0.88, 0.28, 1.42], [0, 0.46, 1.46]] : [[-0.88, 0.28, 1.16], [0.88, 0.28, 1.16], [0, 0.46, 1.24]]) as [number, number, number][]) b.at(x, 0, 0.07, 0, () => {
      const d = depth + 0.06;
      b.box(style.walls, 0, 0, 0, w, high, d);
      edges(b, w, d, 0.06, high);
      b.box('ashlar', 0, high, 0, w + 0.06, 0.03, d + 0.06, 0.9);
      if (x) b.at(Math.sign(x) * w / 2, 0, 0, Math.sign(x) * Math.PI / 2, () => { for (const k of [-0.16, 0.16]) for (const y of levels) sash(b, k, y, 0.07, 0.16); });
      const teeth = Math.round(w / 0.09);
      for (let i = 0; i < teeth; i += 2) for (const z of [-1, 1]) b.box(style.walls, -w / 2 + (w * (i + 0.5)) / teeth, high + 0.03, z * (d / 2), w / teeth, 0.07, 0.05, 1.05);
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) b.box(style.walls, side * (w / 2), high + 0.03, -d / 2 + 0.09 + i * 0.15, 0.05, 0.07, 0.08, 1.05);
      if (x) b.at(0, 0, d / 2, 0, () => { for (const y of [...levels, 0.95]) sash(b, 0, y, 0.08, 0.15); });
      else b.at(0, 0, d / 2, 0, () => {
        b.box('ashlar', 0, 0, 0.004, 0.3, 0.44, 0.02, 1.1);
        b.box('dark', 0, 0, 0.012, 0.22, 0.38, 0.016);
        b.box('team', 0, 0.98, 0.006, 0.26, 0.14, 0.012);
        for (const k of [-0.13, 0, 0.13]) sash(b, k, 0.58, 0.07, 0.22);
      });
    });
    for (const x of [-0.45, 0.45]) stack(b, style.walls, x, -0.08, eaves + 0.05, eaves + 0.42);
    flag(b, 0, style.french ? 1.49 : 1.27, 0.1, 0.7);
  });
  paradeGround(b, style);
}

/** Riding school: a long hall below a roof of glass and iron, with stables beside it. */
function manege(b: Builder, style: Style): void {
  const [length, depth, wall] = [1.42, 0.7, 0.62];
  b.at(-0.28, 0, -0.64, 0, () => {
    b.box('stone', 0, 0, 0, length + 0.05, 0.06, depth + 0.05);
    b.box(style.walls, 0, 0.05, 0, length, wall - 0.05, depth);
    quoins(b, length, depth, 0.06, wall);
    b.box(TRIM, 0, wall, 0, length + 0.06, 0.035, depth + 0.06, 1.12);
    // barrel roof along x: metal below, a strip of glass on top
    const steps = 10;
    const at = (i: number): [number, number] => { const a = (i * Math.PI) / steps; return [Math.cos(a) * (depth / 2 + 0.04), wall + 0.035 + Math.sin(a) * 0.3]; };
    const x = length / 2 + 0.03;
    for (let i = 0; i < steps; i++) {
      const [[za, ya], [zb, yb]] = [at(i), at(i + 1)];
      const glass = i > 2 && i < 7;
      b.quad(glass ? 'dark' : style.roof, [[-x, ya, za], [x, ya, za], [x, yb, zb], [-x, yb, zb]], { shade: glass ? 1.5 : 1 });
      for (const end of [-1, 1]) {
        const face: [P3, P3, P3] = [[end * (x - 0.03), wall, 0], [end * (x - 0.03), ya, za], [end * (x - 0.03), yb, zb]];
        b.triangle(style.walls, end > 0 ? [face[0], face[2], face[1]] : face);
      }
      if (glass) for (let k = 0; k <= 10; k++) b.beam(TRIM, [-x + (2 * x * k) / 10, ya + 0.004, za], [-x + (2 * x * k) / 10, yb + 0.004, zb], 0.012, 1.1);
    }
    eachWall(b, length, depth, (_, side) => {
      if (side === 'front') for (const k of [-0.54, -0.27, 0, 0.27, 0.54]) { b.box('ashlar', k, 0.11, 0.001, 0.17, 0.42, 0.016, 1.1); sash(b, k, 0.14, 0.12, 0.34); }
      if (side === 'left') {
        b.box('ashlar', 0, 0, 0.004, 0.34, 0.5, 0.02, 1.1);
        b.box('team', 0, 0, 0.014, 0.27, 0.45, 0.02);
        turned(b, TRIM, [0, wall + 0.16, 0], [[0, 0.09], [0.012, 0.09]], true, 16);
      }
      if (side === 'right') for (const k of [-0.18, 0.18]) sash(b, k, 0.16, 0.1, 0.3);
    });
  });
  // the stables, one floor and a loft for the hay
  b.at(0.74, 0, -0.56, 0, () => {
    const eaves = block(b, 0.58, 0.88, 0.5, style, 1);
    eachWall(b, 0.58, 0.88, (_, side) => {
      if (side === 'front') { b.box('dark', 0, 0, 0.008, 0.2, 0.38, 0.016); b.box('team', 0, 0.01, 0.018, 0.19, 0.18, 0.02); }
      if (side === 'right') for (const k of [-0.28, 0, 0.28]) sash(b, k, 0.2, 0.09, 0.16);
    });
    if (style.gables) gable(b, 0, 0.36, eaves - 0.01, 0.47, style, 0.4);
    else attic(b, 0, eaves + 0.05, 0.39);
    if (style.turrets) onion(b, style.crown, 0, eaves + 0.34, 0, 0.09);
  });
  ridingGround(b);
}

/** Arsenal: a hall below saw-toothed roofs, a chimney, a crane on rails, and shells in rows. */
function arsenal(b: Builder, style: Style): void {
  const [length, depth, wall] = [1.66, 0.84, 0.56];
  b.at(0.22, 0, -0.6, 0, () => {
    b.box('stone', 0, 0, 0, length + 0.05, 0.06, depth + 0.05);
    b.box(style.walls, 0, 0.05, 0, length, wall - 0.05, depth);
    quoins(b, length, depth, 0.06, wall);
    b.box(TRIM, 0, wall, 0, length + 0.05, 0.03, depth + 0.05, 1.12);
    const teeth = 4;
    const w = length / teeth;
    for (let i = 0; i < teeth; i++) {
      const [x0, x1, y, top, z] = [-length / 2 + i * w, -length / 2 + (i + 1) * w, wall + 0.03, wall + 0.29, depth / 2];
      // glass to one side, metal to the other
      b.quad('dark', [[x0, y, -z], [x0, y, z], [x0 + 0.05, top, z], [x0 + 0.05, top, -z]], { shade: 1.5 });
      for (let k = 0; k <= 6; k++) b.beam(TRIM, [x0 - 0.004, y, -z + (2 * z * k) / 6], [x0 + 0.038, top - 0.03, -z + (2 * z * k) / 6], 0.014, 1.1);
      b.quad(style.roof, [[x0 + 0.05, top, z + 0.02], [x1, y, z + 0.02], [x1, y, -z - 0.02], [x0 + 0.05, top, -z - 0.02]]);
      b.triangle(style.walls, [[x0, y, z], [x1, y, z], [x0 + 0.05, top, z]]);
      b.triangle(style.walls, [[x1, y, -z], [x0, y, -z], [x0 + 0.05, top, -z]]);
      b.beam(TRIM, [x0 + 0.05, top, z + 0.01], [x1, y, z + 0.01], 0.024, 1.1);
    }
    eachWall(b, length, depth, (_, side) => {
      if (side === 'front') {
        b.box('ashlar', -0.5, 0, 0.004, 0.44, 0.48, 0.02, 1.1);
        b.box('dark', -0.5, 0, 0.014, 0.36, 0.43, 0.014);
        b.box('ember', -0.5, 0.04, 0.022, 0.12, 0.08, 0.01);
        b.box('team', -0.5, 0.36, 0.024, 0.36, 0.07, 0.012);
        for (const x of [-0.06, 0.18, 0.42, 0.66]) sash(b, x, 0.14, 0.14, 0.3);
      } else if (side === 'right') for (const k of [-0.25, 0, 0.25]) sash(b, k, 0.14, 0.13, 0.3);
    });
  });
  b.at(-0.88, 0, -0.78, 0, () => {
    b.box(style.walls, 0, 0, 0, 0.36, 0.4, 0.4);
    b.box('ashlar', 0, 0.4, 0, 0.41, 0.035, 0.45);
    turned(b, 'brick', [0, 0.43, 0], [[0, 0.13], [0.1, 0.12], [1.4, 0.085], [1.42, 0.115], [1.5, 0.115], [1.51, 0.085]], false, 14);
    b.box('pitch', 0, 1.935, 0, 0.1, 0.008, 0.1);
    b.hearth(0, 1.96, 0);
  });
  // the crane
  for (const x of [-0.62, 0.3]) for (const z of [0.28, 0.72]) b.beam('pitch', [x, 0, z], [x, 0.72, z === 0.28 ? 0.38 : 0.62], 0.032, 1.6);
  for (const x of [-0.62, 0.3]) b.beam('pitch', [x, 0.72, 0.34], [x, 0.72, 0.66], 0.036, 1.6);
  for (const z of [0.44, 0.56]) b.beam('team', [-0.72, 0.75, z], [0.4, 0.75, z], 0.036);
  b.box('pitch', -0.2, 0.75, 0.5, 0.14, 0.07, 0.17, 1.7);
  b.beam('pitch', [-0.2, 0.75, 0.5], [-0.2, 0.46, 0.5], 0.01, 1.3);
  // a gun hangs below it, another one stands ready
  turned(b, 'bronze', [-0.2, 0.43, 0.2], [[0, 0.05], [0.12, 0.05], [0.16, 0.034], [0.58, 0.024], [0.6, 0.03], [0.62, 0.028]], true, 10);
  b.at(0.72, 0, 0.36, 0.2, () => {
    for (const side of [-1, 1]) b.at(side * 0.13, 0.17, 0, 0, () => b.at(0, -0.17, 0, 0, () => wheel(b, 0.17)));
    b.beam('timber', [-0.15, 0.17, 0], [0.15, 0.17, 0], 0.03);
    b.beam('team', [0, 0.18, 0.05], [0, 0.03, -0.42], 0.05);
    for (const side of [-1, 1]) b.box('team', side * 0.065, 0.12, 0.05, 0.1, 0.22, 0.014);
    turned(b, 'pitch', [0, 0.235, -0.15], [[0, 0.036], [0.16, 0.036], [0.2, 0.024], [0.56, 0.018], [0.57, 0.014]], true, 10);
  });
  // shells in rows, crates
  for (let i = 0; i < 7; i++) for (let k = 0; k < 2; k++) turned(b, k ? 'bronze' : 'pitch', [0.52 + i * 0.075, 0, 0.88 + k * 0.08], [[0, 0.026], [0.09, 0.026], [0.13, 0.017], [0.16, 0.003]], false, 7);
  for (const [x, z, y] of [[-0.86, 0.36, 0], [-0.84, 0.62, 0], [-0.86, 0.48, 0.13]] as const) {
    b.box('planks', x, y, z, 0.26, 0.13, 0.18, 1.1);
    for (const k of [-0.08, 0.08]) b.box('timber', x + k, y, z, 0.024, 0.134, 0.186, 1.1);
  }
  flag(b, 0.94, 0, 1.02, 0.8);
}

const STYLES: Record<string, Style> = { victorian: VICTORIAN, haussmann: HAUSSMANN, ringstrasse: RINGSTRASSE, jugend: JUGEND, federal: FEDERAL };
export const GILDED: [civ: string, style: string][] = [['england', 'victorian'], ['france', 'haussmann'], ['habsburg', 'ringstrasse'], ['sweden', 'jugend'], ['swiss', 'federal']];
export const GILDED_MODELS: Record<string, (b: Builder) => void> = Object.fromEntries(Object.entries(STYLES).flatMap(([name, style]): [string, (b: Builder) => void][] => [
  [`house_${name}`, (b) => tenement(b, 0.94, 0.74, style)], [`house_wide_${name}`, (b) => tenement(b, 1.2, 0.76, style)],
  [`hall_${name}`, (b) => rathaus(b, style)], [`barracks_${name}`, (b) => caserne(b, style)], [`stable_${name}`, (b) => manege(b, style)], [`workshop_${name}`, (b) => arsenal(b, style)],
]));
