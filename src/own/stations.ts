import type { Builder, Surface } from './builder';
import { turned } from './models';
import { block, grandDoor, sash, type Manner } from './modern';
import { chimney, eachWall, flag } from './parts';

/** Railway stations and trains of about 1870 to 1900, on ground of 4 by 3. */
const PI = Math.PI;
/** Where the rails lie in front of the platform, and how far apart they are. */
export const TRACK_Z = 0.98;
export const GAUGE = 0.17;

type P3 = [number, number, number];

/** Rails along x on sleepers and gravel. */
export function rails(b: Builder, from: number, to: number, z: number): void {
  b.box('stone', (from + to) / 2, 0, z, to - from, 0.022, 0.62, 0.72);
  const count = Math.round((to - from) / 0.2);
  for (let i = 0; i < count; i++) b.box('timber', from + (i + 0.5) * ((to - from) / count), 0.02, z, 0.075, 0.022, 0.5, 0.8);
  for (const side of [-1, 1]) b.beam('pitch', [from, 0.056, z + side * GAUGE], [to, 0.056, z + side * GAUGE], 0.026, 2.6);
}

/** A clock on a bracket. */
function clock(b: Builder, x: number, y: number, z: number, r: number): void {
  turned(b, 'pitch', [x, y, z], [[0, r * 1.14], [0.03, r * 1.14]], true, 14);
  turned(b, 'plaster', [x, y, z + 0.026], [[0, r], [0.008, r]], true, 14);
  b.beam('pitch', [x, y, z + 0.038], [x, y + r * 0.78, z + 0.038], 0.012);
  b.beam('pitch', [x, y, z + 0.038], [x + r * 0.5, y - r * 0.2, z + 0.038], 0.014);
}

/** A platform roof on iron columns, its edge cut like lace. */
function canopy(b: Builder, length: number, z: number, y: number, cover: Surface): void {
  const depth = 0.62;
  const roof: [P3, P3, P3, P3] = [[-length / 2, y - 0.05, z + depth / 2], [length / 2, y - 0.05, z + depth / 2], [length / 2, y + 0.08, z - depth / 2], [-length / 2, y + 0.08, z - depth / 2]];
  b.quad(cover, roof, { shade: 0.95 });
  b.quad('planks', [roof[3], roof[2], roof[1], roof[0]], { shade: 0.7 });
  const teeth = Math.round(length / 0.09);
  for (let i = 0; i < teeth; i++) {
    const x = -length / 2 + ((i + 0.5) * length) / teeth;
    const w = length / teeth / 2;
    b.triangle('team', [[x - w, y - 0.05, z + depth / 2 + 0.004], [x, y - 0.13, z + depth / 2 + 0.004], [x + w, y - 0.05, z + depth / 2 + 0.004]]);
  }
  b.beam('pitch', [-length / 2, y - 0.045, z + depth / 2], [length / 2, y - 0.045, z + depth / 2], 0.03, 1.8);
  const posts = Math.round(length / 0.62);
  for (let i = 0; i <= posts; i++) {
    const x = -length / 2 + 0.08 + (i * (length - 0.16)) / posts;
    turned(b, 'pitch', [x, 0.1, z + depth / 2 - 0.09], [[0, 0.034], [0.05, 0.03], [0.07, 0.018], [y - 0.24, 0.016], [y - 0.2, 0.03], [y - 0.16, 0.016]], false, 7);
    for (const side of [-1, 1]) b.beam('pitch', [x, y - 0.18, z + depth / 2 - 0.09], [x + side * 0.12, y - 0.06, z + depth / 2 - 0.09], 0.014, 1.8);
  }
}

/** A post with a red arm that shows whether the way is free. */
function semaphore(b: Builder, x: number, z: number): void {
  b.beam('timber', [x, 0, z], [x, 1.15, z], 0.045, 0.9);
  b.box('pitch', x, 1.15, z, 0.07, 0.03, 0.07);
  b.beam('cap', [x, 1.06, z + 0.03], [x + 0.32, 1.13, z + 0.03], 0.05, 1.1);
  b.box('bronze', x - 0.03, 0.98, z + 0.04, 0.05, 0.07, 0.04);
}

/** Wires on a pole: messages arrive before the train does. */
function telegraph(b: Builder, x: number, z: number): void {
  b.beam('timber', [x, 0, z], [x, 1.32, z], 0.05, 0.8);
  for (const y of [1.1, 1.22]) {
    b.beam('timber', [x - 0.16, y, z], [x + 0.16, y, z], 0.026, 0.9);
    for (const k of [-0.13, 0.13]) b.box('plaster', x + k, y + 0.014, z, 0.024, 0.04, 0.024, 1.15);
  }
}

function station(b: Builder, manner: Manner): void {
  const roof = manner.roof ?? 'slate';
  b.box('earth', 0, 0, -0.1, 3.9, 0.012, 2.7, 0.92);
  // the house: a high middle with the hall, lower wings on both sides
  b.at(0, 0, -0.72, 0, () => {
    for (const side of [-1, 1]) b.at(side * 1.12, 0, 0.04, 0, () => {
      block(b, 1.1, 0.78, 0.56, { ...manner, french: false }, 1);
      eachWall(b, 1.1, 0.78, (width, wall) => {
        const many = wall === 'front' || wall === 'back' ? [-0.33, 0, 0.33] : [-0.18, 0.18];
        for (const k of many) sash(b, k * (width / (width > 1 ? 1.1 : 0.78)), 0.14, 0.11, 0.26);
      });
    });
    const eaves = block(b, 1.16, 0.96, 0.96, manner);
    eachWall(b, 1.16, 0.96, (width, wall) => {
      if (wall === 'front' || wall === 'back') {
        grandDoor(b, 0, 0.2, 0.36);
        for (const k of [-0.33, 0.33]) sash(b, k, 0.14, 0.13, 0.32);
        for (const k of [-0.33, 0.33]) sash(b, k, 0.6, 0.12, 0.22);
      } else for (const k of [-0.24, 0.24]) sash(b, k * width, 0.6, 0.11, 0.22);
    });
    clock(b, 0, 0.72, 0.485, 0.105);
    // a little tower for the bell
    b.box('timber', 0, eaves + 0.2, 0, 0.24, 0.2, 0.24, 1.1);
    for (const x of [-0.09, 0.09]) for (const z of [-0.09, 0.09]) b.beam('timber', [x, eaves + 0.4, z], [x, eaves + 0.6, z], 0.03, 1.2);
    turned(b, 'bronze', [0, eaves + 0.43, 0], [[0, 0.06], [0.03, 0.048], [0.1, 0.034], [0.12, 0.01]], false, 9);
    turned(b, roof, [0, eaves + 0.6, 0], [[0, 0.2], [0.2, 0.012]], false, 4);
    for (const side of [-1, 1]) chimney(b, side * 1.28, -0.1, 1.08);
  });
  // platform
  b.box('ashlar', 0, 0, 0.27, 3.7, 0.1, 0.74, 0.9);
  b.box('ashlar', 0, 0.1, 0.62, 3.72, 0.016, 0.06, 1.2);
  b.at(0, 0, 0, 0, () => canopy(b, 3.0, 0.2, 0.62, roof === 'tile' ? 'verdigris' : 'slate'));
  // what waits there: a bench, trunks and sacks of mail
  for (const x of [-0.95, 0.95]) {
    b.box('planks', x, 0.18, 0.02, 0.42, 0.02, 0.11, 1.1);
    b.box('planks', x, 0.23, -0.04, 0.42, 0.09, 0.016, 1.1);
    for (const k of [-0.17, 0.17]) b.box('pitch', x + k, 0.1, 0.02, 0.02, 0.09, 0.1);
  }
  for (const [x, z, w, h] of [[0.5, 0.42, 0.17, 0.1], [0.51, 0.42, 0.12, 0.17], [0.66, 0.46, 0.11, 0.13], [-0.52, 0.45, 0.2, 0.12]] as const) {
    b.box('timber', x, 0.1, z, w, h, 0.1, 1.2);
    b.box('bronze', x, 0.1 + h * 0.45, z + 0.051, 0.025, 0.025, 0.006);
  }
  for (const [x, z, r] of [[-0.72, 0.42, 0.055], [-0.8, 0.5, 0.05], [-1.35, 0.44, 0.06]] as const) turned(b, 'cloth', [x, 0.1, z], [[0, r * 0.8], [0.04, r], [0.1, r * 0.8], [0.12, r * 0.3], [0.145, r * 0.45]], false, 7);
  rails(b, -2, 2, TRACK_Z);
  semaphore(b, -1.86, 0.5);
  telegraph(b, 1.88, 0.42);
  // the water crane, for thirsty engines
  turned(b, 'pitch', [1.62, 0.1, 0.52], [[0, 0.06], [0.05, 0.045], [0.6, 0.04], [0.66, 0.055], [0.7, 0.02]], false, 8);
  b.beam('pitch', [1.62, 0.74, 0.52], [1.62, 0.74, 0.86], 0.04, 1.8);
  b.beam('cloth', [1.62, 0.74, 0.85], [1.62, 0.56, 0.85], 0.045, 0.7);
  flag(b, -1.72, 0, -0.95, 1.5);
}

/** A wheel of iron with spokes; it stands on the rail. */
function iron(b: Builder, x: number, z: number, r: number, spokes: number): void {
  const y = 0.07 + r;
  const sides = 14;
  const at = (i: number, k: number): P3 => [x + Math.cos((i * 2 * PI) / sides) * r * k, y + Math.sin((i * 2 * PI) / sides) * r * k, z];
  for (let i = 0; i < sides; i++) b.beam('pitch', at(i, 0.93), at(i + 1, 0.93), 0.028, 1.9);
  for (let i = 0; i < spokes; i++) b.beam('cap', at((i * sides) / spokes, 0.05), at((i * sides) / spokes, 0.9), 0.02, 0.9);
  turned(b, 'pitch', [x, y, z - 0.02], [[0, 0.03], [0.04, 0.03]], true, 8);
}

/** Along x: like `turned`, but lying in the direction of travel. */
const lying = (b: Builder, surface: Surface, [x, y, z]: P3, rings: [number, number][], sides = 14): void => b.at(x, y, z, PI / 2, () => turned(b, surface, [0, 0, 0], rings, true, sides));

/** An express engine of the 1890s that looks along +x: two tall driving wheels on each side, a brass dome, and the cab in the colour of the side. */
function engine(b: Builder): void {
  b.box('pitch', 0, 0.23, 0, 1.36, 0.06, 0.3, 1.5);
  b.box('cap', 0.7, 0.2, 0, 0.05, 0.11, 0.44, 0.95);
  for (const z of [-0.13, 0.13]) lying(b, 'pitch', [0.72, 0.255, z], [[0, 0.022], [0.06, 0.022], [0.061, 0.045], [0.08, 0.045]], 8);
  for (const side of [-1, 1]) {
    const z = side * (GAUGE + 0.01);
    for (const x of [-0.42, -0.02]) iron(b, x, z, 0.17, 8);
    for (const x of [0.36, 0.6]) iron(b, x, z, 0.085, 6);
    b.beam('bronze', [-0.42, 0.18, side * 0.215], [-0.02, 0.18, side * 0.215], 0.024, 1.3);
    b.beam('bronze', [-0.02, 0.18, side * 0.225], [0.4, 0.22, side * 0.225], 0.02, 1.1);
    lying(b, 'pitch', [0.36, 0.23, side * 0.215], [[0, 0.055], [0.2, 0.055]], 10);
    // foot board and wheel covers
    b.box('pitch', 0.08, 0.32, side * 0.215, 1.18, 0.018, 0.11, 1.9);
    b.box('team', -0.22, 0.335, side * 0.235, 0.78, 0.085, 0.02);
    b.beam('bronze', [-0.26, 0.6, side * 0.165], [0.6, 0.6, side * 0.165], 0.012, 1.4);
  }
  // boiler with brass hoops, smokebox and its door
  lying(b, 'pitch', [-0.32, 0.5, 0], [[0, 0.158], [0.82, 0.158]], 16);
  for (const x of [-0.1, 0.16, 0.42]) lying(b, 'bronze', [x, 0.5, 0], [[0, 0.162], [0.016, 0.162]], 16);
  lying(b, 'pitch', [0.48, 0.5, 0], [[0, 0.17], [0.2, 0.17], [0.215, 0.14], [0.23, 0.05], [0.24, 0.01]], 16);
  // funnel, dome and safety valve
  turned(b, 'pitch', [0.58, 0.64, 0], [[0, 0.075], [0.04, 0.056], [0.21, 0.05], [0.23, 0.074], [0.262, 0.074]], false, 12);
  turned(b, 'dark', [0.58, 0.9, 0], [[0, 0.05], [0.006, 0.05]], false, 10);
  turned(b, 'ore', [0.18, 0.63, 0], [[0, 0.085], [0.03, 0.068], [0.09, 0.066], [0.125, 0.045], [0.14, 0.01]], false, 12);
  turned(b, 'ore', [-0.16, 0.63, 0], [[0, 0.04], [0.08, 0.03], [0.1, 0.012]], false, 8);
  b.hearth(0.58, 0.92, 0);
  // the cab
  for (const side of [-1, 1]) {
    b.box('team', -0.5, 0.33, side * 0.19, 0.36, 0.22, 0.02);
    for (const x of [-0.67, -0.33]) b.box('team', x, 0.55, side * 0.19, 0.035, 0.24, 0.02);
  }
  b.box('team', -0.33, 0.33, 0, 0.022, 0.46, 0.38);
  for (const z of [-0.12, 0.12]) b.box('dark', -0.316, 0.65, z, 0.004, 0.09, 0.07);
  const arch = Array.from({ length: 7 }, (_, i): [number, number] => [((i - 3) / 3) * 0.235, 0.79 + 0.055 * (1 - ((i - 3) / 3) ** 2)]);
  for (let i = 0; i < 6; i++) {
    const [[za, ya], [zb, yb]] = [arch[i]!, arch[i + 1]!];
    b.quad('pitch', [[-0.72, yb, zb], [-0.72, ya, za], [-0.27, ya, za], [-0.27, yb, zb]], { shade: 1.6 });
    b.quad('pitch', [[-0.27, yb, zb], [-0.27, ya, za], [-0.72, ya, za], [-0.72, yb, zb]], { shade: 0.8 });
  }
  b.box('ember', -0.345, 0.4, 0, 0.004, 0.06, 0.1);
  // lamps
  b.box('ore', 0.71, 0.34, 0, 0.05, 0.07, 0.05);
}

/** Coal and water, right behind the engine. */
function tender(b: Builder): void {
  b.box('pitch', 0, 0.2, 0, 0.62, 0.05, 0.32, 1.5);
  for (const side of [-1, 1]) {
    for (const x of [-0.2, 0, 0.2]) iron(b, x, side * (GAUGE + 0.01), 0.085, 6);
    b.box('team', 0, 0.25, side * 0.2, 0.6, 0.24, 0.02);
    b.beam('bronze', [-0.29, 0.47, side * 0.212], [0.29, 0.47, side * 0.212], 0.012, 1.4);
  }
  for (const x of [-0.29, 0.29]) b.box('team', x, 0.25, 0, 0.02, x < 0 ? 0.24 : 0.14, 0.4);
  b.box('pitch', 0, 0.25, 0, 0.56, 0.14, 0.38);
  for (let i = 0; i < 34; i++) {
    const [x, z] = [(b.random() - 0.5) * 0.5, (b.random() - 0.5) * 0.32];
    const size = 0.04 + b.random() * 0.05;
    b.at(x, 0.36, z, b.random() * 3, () => b.box('pitch', 0, 0, 0, size, 0.03 + 0.12 * (1 - Math.abs(x) * 3) * b.random() + 0.03, size, 1 + b.random()));
  }
}

/** Long, with many windows and a rounded roof. */
function carriage(b: Builder): void {
  const [length, half] = [1.24, 0.2];
  b.box('pitch', 0, 0.2, 0, length, 0.04, 0.3, 1.5);
  for (const side of [-1, 1]) for (const x of [-0.47, -0.29, 0.29, 0.47]) iron(b, x, side * (GAUGE + 0.005), 0.075, 6);
  b.box('team', 0, 0.24, 0, length, 0.2, half * 2);
  b.box('planks', 0, 0.44, 0, length, 0.19, half * 2 - 0.004, 1.15);
  for (const side of [-1, 1]) b.at(0, 0, 0, side > 0 ? 0 : PI, () => {
    b.beam('bronze', [-length / 2, 0.44, half + 0.004], [length / 2, 0.44, half + 0.004], 0.012, 1.3);
    for (let i = 0; i < 8; i++) {
      const x = -0.525 + i * 0.15;
      b.quad('dark', [[x - 0.05, 0.465, half + 0.004], [x + 0.05, 0.465, half + 0.004], [x + 0.05, 0.595, half + 0.004], [x - 0.05, 0.595, half + 0.004]]);
    }
    for (const x of [-0.45, 0, 0.45]) b.box('timber', x - 0.075, 0.25, half, 0.008, 0.36, 0.012, 1.3);
    b.box('timber', 0, 0.2, half + 0.03, length * 0.92, 0.014, 0.05, 1.1);
  });
  for (const x of [-1, 1]) lying(b, 'pitch', [x > 0 ? length / 2 : -length / 2 - 0.05, 0.225, 0], [[0, 0.02], [0.05, 0.03]], 8);
  const arch = Array.from({ length: 9 }, (_, i): [number, number] => [((i - 4) / 4) * (half + 0.03), 0.63 + 0.085 * (1 - ((i - 4) / 4) ** 2)]);
  const end = length / 2 + 0.03;
  for (let i = 0; i < 8; i++) {
    const [[za, ya], [zb, yb]] = [arch[i]!, arch[i + 1]!];
    b.quad('slate', [[-end, yb, zb], [-end, ya, za], [end, ya, za], [end, yb, zb]], { shade: 0.95 });
    b.triangle('planks', [[end - 0.03, 0.62, 0], [end - 0.03, yb, zb], [end - 0.03, ya, za]].reverse() as [P3, P3, P3], 1.1);
    b.triangle('planks', [[-end + 0.03, 0.62, 0], [-end + 0.03, yb, zb], [-end + 0.03, ya, za]], 1.1);
  }
  for (const x of [-0.35, 0.05, 0.4]) turned(b, 'pitch', [x, 0.7, 0], [[0, 0.02], [0.04, 0.02], [0.045, 0.034], [0.06, 0.012]], false, 7);
}

/** Open wagon with crates, sacks and barrels under a cloth. */
function truck(b: Builder): void {
  b.box('pitch', 0, 0.2, 0, 0.84, 0.04, 0.3, 1.5);
  for (const side of [-1, 1]) {
    for (const x of [-0.26, 0.26]) iron(b, x, side * (GAUGE + 0.005), 0.08, 6);
    b.box('planks', 0, 0.24, side * 0.2, 0.84, 0.15, 0.02);
    for (const x of [-0.4, -0.14, 0.14, 0.4]) b.box('pitch', x, 0.22, side * 0.213, 0.024, 0.18, 0.012, 1.5);
  }
  for (const x of [-0.42, 0.42]) b.box('planks', x, 0.24, 0, 0.02, 0.15, 0.4);
  b.box('planks', 0, 0.23, 0, 0.82, 0.014, 0.38, 0.8);
  for (const [x, z, w, h] of [[-0.28, 0.07, 0.19, 0.2], [-0.27, -0.1, 0.16, 0.16], [-0.05, 0.02, 0.2, 0.25], [0.12, -0.09, 0.13, 0.17]] as const) b.at(x, 0.245, z, x, () => {
    b.box('planks', 0, 0, 0, w, h, w * 0.9, 1.1);
    b.box('timber', 0, h * 0.4, 0, w + 0.006, 0.02, w * 0.9 + 0.006);
  });
  for (const [x, z] of [[0.28, 0.09], [0.29, -0.08], [0.15, 0.1]] as const) turned(b, 'cloth', [x, 0.245, z], [[0, 0.055], [0.05, 0.075], [0.13, 0.06], [0.155, 0.02], [0.18, 0.03]], false, 7);
}

/** A flat wagon of steel on two bogies, with railings, boxes for shells and arms that prop it up. */
function gunwagon(b: Builder): void {
  b.box('pitch', 0, 0.19, 0, 0.92, 0.05, 0.3, 1.5);
  for (const side of [-1, 1]) for (const x of [-0.36, -0.2, 0.2, 0.36]) iron(b, x, side * (GAUGE + 0.005), 0.065, 5);
  b.box('planks', 0, 0.24, 0, 0.94, 0.018, 0.42, 0.8);
  for (const side of [-1, 1]) {
    b.box('steel', 0, 0.2, side * 0.212, 0.94, 0.045, 0.012, 1.2);
    for (const x of [-0.46, -0.3]) b.box('steel', x, 0.258, side * 0.2, 0.01, 0.12, 0.01);
    b.box('steel', -0.38, 0.375, side * 0.2, 0.17, 0.01, 0.01);
    b.box('steel', side * 0.3, 0.1, side * 0.23, 0.05, 0.13, 0.03, 1.2);
  }
  for (const x of [-0.41, -0.33]) b.box('timber', x, 0.258, -0.08, 0.065, 0.07, 0.15);
  for (let i = 0; i < 4; i++) turned(b, 'pitch', [-0.42 + i * 0.045, 0.258, 0.1], [[0, 0.016], [0.07, 0.016], [0.1, 0.002]], true, 7);
}

/** The gun on its turntable; it looks along +x. */
function railgun(b: Builder): void {
  turned(b, 'steel', [0, 0, 0], [[0, 0.19], [0.03, 0.19], [0.035, 0.13], [0.075, 0.13]], true, 16);
  for (const side of [-1, 1]) b.beam('steel', [-0.12, 0.05, side * 0.07], [0.04, 0.23, side * 0.07], 0.05, 1.2);
  const up = 0.36;
  const at = (d: number, off = 0): P3 => [0.02 + Math.cos(up) * d - Math.sin(up) * off, 0.23 + Math.sin(up) * d + Math.cos(up) * off, 0];
  b.beam('pitch', at(-0.24), at(-0.04), 0.1, 1.5);
  b.beam('pitch', at(-0.05), at(0.3), 0.078, 1.5);
  b.beam('pitch', at(0.28), at(0.72), 0.052, 1.5);
  b.beam('pitch', at(0.7), at(0.75), 0.066, 1.5);
  b.beam('steel', at(-0.1, -0.06), at(0.3, -0.06), 0.05, 1.2);
  // a shield with a slit, and the colour of the side on it
  for (const side of [-1, 1]) b.box('steel', 0.12, 0.08, side * 0.115, 0.018, 0.28, 0.13, 1.2);
  b.box('team', 0.131, 0.12, 0.115, 0.004, 0.09, 0.09);
  b.box('team', 0.131, 0.12, -0.115, 0.004, 0.09, 0.09);
}

const GREY_STONE: Manner = { walls: 'ashlar', french: true };
export const STATION_MODELS: Record<string, (b: Builder) => void> = {
  station_brick: (b) => station(b, { walls: 'brick', french: false }),
  station_stone: (b) => station(b, GREY_STONE),
  station_ochre: (b) => station(b, { walls: 'ochre', french: false, roof: 'tile' }),
  station_red: (b) => station(b, { walls: 'falu', french: false, roof: 'tile' }),
  station_white: (b) => station(b, { walls: 'plaster', french: false, roof: 'tile' }),
  engine, tender, carriage, truck, gunwagon, railgun,
};
export const STATIONS: Record<string, string> = { england: 'station_brick', france: 'station_stone', habsburg: 'station_ochre', sweden: 'station_red', swiss: 'station_white' };
/** Which cars there are, and how far their middle is behind the front of the train. */
export const TRAIN: [name: string, behind: number][] = [['engine', 0.82], ['tender', 1.86], ['carriage', 2.86], ['truck', 3.98]];
