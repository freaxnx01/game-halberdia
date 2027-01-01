import type { Builder, Surface } from './builder';
import { turned, wheel } from './models';

/** Where the citizens put down what they have gathered: tents that are up in an hour and gone as quickly. Ground of 2 by 1.5, open to +z. */
type P3 = [number, number, number];

/** Cloth over a frame, seen from both sides. `at`: from 0 to 1 along and up; it hangs through a little by itself. */
function sheet(b: Builder, surface: Surface, at: (u: number, v: number) => P3, across: number, up: number, shade = 1): void {
  const pieces = (n: number) => Array.from({ length: n }, (_, i) => [i / n, (i + 1) / n] as const);
  // sewn together from strips, and none of them is quite as white as the next; undyed linen, not a bed sheet
  const tone = surface === 'cloth' ? 0.62 : 1;
  for (const [i, [u0, u1]] of pieces(across).entries()) for (const [v0, v1] of pieces(up)) {
    const own = shade * tone * (surface === 'cloth' ? 0.93 + ((i * 7) % 5) * 0.03 : 1);
    const [p, q, r, s] = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
    b.quad(surface, [p, q, r, s], { shade: own });
    b.quad(surface, [q, p, s, r], { shade: own * 0.72 });
  }
}

/** A ridge tent along x, its long side to the front tied up as a roof on two poles. */
function tent(b: Builder, long: number, deep: number, high: number): void {
  const [x, eaves] = [long / 2, high * 0.36];
  // between the poles the ridge sinks, and between ridge and pegs the cloth does
  const ridge = (u: number) => high - Math.sin(u * Math.PI) * 0.035;
  const hang = (u: number, v: number) => Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.03;
  sheet(b, 'cloth', (u, v) => [x - u * long, eaves + (ridge(u) - eaves) * v - hang(u, v), -deep / 2 + (deep / 2) * v], 5, 3, 0.86);
  sheet(b, 'cloth', (u, v) => [x - u * long, eaves * v, -deep / 2 - 0.1 * (1 - v)], 5, 1, 0.8);
  // the front, lifted
  const lip = high * 0.66;
  sheet(b, 'cloth', (u, v) => [-x + u * long, lip + (ridge(u) - lip) * v - hang(u, v), deep * 0.62 * (1 - v)], 5, 3, 1);
  sheet(b, 'team', (u, v) => [-x + u * long, lip - 0.085 * (1 - v) - (Math.round(u * 10) % 2 ? 0.03 : 0) * (1 - v), deep * 0.62 + 0.004], 10, 1, 1);
  for (const side of [-1, 1]) {
    // the gable, open to the front
    sheet(b, 'cloth', (u, v) => {
      const z = -deep / 2 + (deep / 2) * u;
      return [side * (x - 0.004) + side * 0.05 * (1 - v) * (1 - u), (eaves + (high - eaves) * u) * v, z - 0.1 * (1 - v) * (1 - u)];
    }, 3, 2, 0.9);
    b.beam('timber', [side * x, 0, 0], [side * x, high + 0.07, 0], 0.034);
    b.beam('timber', [side * (x - 0.02), 0, deep * 0.62], [side * (x - 0.02), lip + 0.05, deep * 0.62], 0.03);
    // ropes and pegs
    for (const [from, to] of [[[side * x, high, 0], [side * (x + 0.3), 0, -0.04]], [[side * (x - 0.02), lip, deep * 0.62], [side * (x + 0.16), 0, deep * 0.62 + 0.2]], [[side * x, eaves, -deep / 2], [side * (x + 0.14), 0, -deep / 2 - 0.16]]] as [P3, P3][]) {
      b.beam('straw', from, to, 0.008, 0.85);
      b.beam('timber', [to[0], 0, to[2]], [to[0] + side * 0.02, 0.05, to[2]], 0.022);
    }
  }
  b.beam('timber', [-x - 0.06, high + 0.012, 0], [x + 0.06, high + 0.012, 0], 0.026);
}

const sack = (b: Builder, x: number, z: number, size = 1, y = 0) =>
  turned(b, 'stem', [x, y, z], [[0, 0.055 * size], [0.05 * size, 0.075 * size], [0.13 * size, 0.062 * size], [0.16 * size, 0.02 * size], [0.19 * size, 0.038 * size]], false, 9);
/** Heaped with something. */
function basket(b: Builder, x: number, z: number, what: Surface, size = 1, y = 0): void {
  turned(b, 'straw', [x, y, z], [[0, 0.07 * size], [0.1 * size, 0.1 * size]], false, 10);
  for (const [dx, dz, up] of [[0, 0, 0.115], [0.045, 0.02, 0.1], [-0.04, 0.035, 0.1], [0, -0.05, 0.1], [-0.045, -0.02, 0.098], [0.02, 0.055, 0.097]] as const)
    turned(b, what, [x + dx * size, y + up * size - 0.03, z + dz * size], [[0, 0.02 * size], [0.022, 0.032 * size], [0.044, 0.018 * size]], false, 6);
}
/** Trunks between two posts. */
function trunks(b: Builder, x: number, z: number, long: number): void {
  for (const [i, row] of [4, 3, 2].entries()) for (let k = 0; k < row; k++) {
    const [dz, y] = [(k - (row - 1) / 2) * 0.112, 0.056 + i * 0.096];
    b.at(x - long / 2 + (b.random() - 0.5) * 0.05, y, z + dz, Math.PI / 2, () => {
      turned(b, 'bark', [0, 0, 0], [[0, 0.054], [long, 0.05]], true, 8);
      for (const end of [-0.002, long + 0.001]) turned(b, 'planks', [0, 0, end], [[0, 0.044], [0.002, 0.044]], true, 8);
    });
  }
  for (const side of [-1, 1]) for (const end of [-0.3, 0.3]) b.beam('timber', [x + end * long, 0, z + side * 0.25], [x + end * long, 0.3, z + side * 0.27], 0.026);
}
/** With shafts in front, ready to leave. */
function handcart(b: Builder, load: () => void): void {
  for (const side of [-1, 1]) {
    b.at(0, 0, side * 0.2, 0, () => wheel(b, 0.15));
    b.beam('timber', [-0.34, 0.2, side * 0.13], [0.62, 0.08, side * 0.12], 0.028);
    b.beam('timber', [-0.3, 0.32, side * 0.15], [0.26, 0.27, side * 0.15], 0.02);
    for (const x of [-0.28, 0, 0.24]) b.beam('timber', [x, 0.18 - x * 0.1, side * 0.14], [x, 0.31 - x * 0.09, side * 0.155], 0.018);
  }
  b.beam('timber', [0, 0.17, -0.2], [0, 0.17, 0.2], 0.03);
  b.quad('planks', [[-0.32, 0.215, 0.14], [0.28, 0.15, 0.14], [0.28, 0.15, -0.14], [-0.32, 0.215, -0.14]]);
  b.quad('planks', [[-0.32, 0.2, -0.14], [0.28, 0.135, -0.14], [0.28, 0.135, 0.14], [-0.32, 0.2, 0.14]], { shade: 0.6 });
  load();
}
function stones(b: Builder, x: number, z: number, what: Surface): void {
  for (const [dx, dz, y, size] of [[0, 0, 0, 0.13], [0.13, 0.03, 0, 0.11], [-0.11, 0.06, 0, 0.1], [0.04, 0.12, 0, 0.1], [0.05, 0.04, 0.09, 0.1]] as const)
    b.at(x + dx, y, z + dz, dx * 9 + 0.4, () => b.box(what, 0, 0, 0, size, size * 0.72, size * 0.85, 0.95 + dx));
}

export const CAMP_MODELS: Record<string, (b: Builder) => void> = {
  camp: (b) => {
    b.at(-0.28, 0, -0.22, 0, () => {
      tent(b, 1.05, 0.8, 0.72);
      for (const [x, z, size] of [[-0.36, -0.18, 1.1], [-0.2, -0.22, 1], [-0.3, -0.02, 0.95], [0.02, -0.24, 1.05]] as const) sack(b, x, z, size);
      basket(b, 0.28, -0.16, 'berry');
      basket(b, 0.32, 0.12, 'straw', 0.95);
    });
    trunks(b, -0.42, 0.5, 0.62);
    b.at(0.52, 0, 0.42, -0.5, () => handcart(b, () => { sack(b, -0.18, 0, 1, 0.2); sack(b, 0, 0.03, 0.95, 0.18); basket(b, 0.16, 0, 'berry', 0.85, 0.165); }));
    stones(b, 0.68, -0.4, 'stone');
  },
  camp_stores: (b) => {
    b.at(0.3, 0, -0.24, 0, () => {
      tent(b, 0.95, 0.76, 0.68);
      for (const [x, z, size] of [[0.3, -0.18, 1.1], [0.14, -0.22, 1]] as const) sack(b, x, z, size);
      b.box('planks', -0.22, 0, -0.12, 0.26, 0.17, 0.2, 0.95);
      b.box('planks', -0.2, 0.17, -0.12, 0.2, 0.13, 0.16, 1.05);
      basket(b, 0.22, 0.12, 'berry');
    });
    trunks(b, 0.38, 0.5, 0.6);
    b.at(-0.52, 0, 0.34, 0.45, () => handcart(b, () => { b.at(-0.03, 0.17, 0, 0, () => stones(b, 0, -0.04, 'stone')); }));
    stones(b, -0.62, -0.38, 'stone');
    basket(b, -0.32, -0.3, 'straw', 1.05);
  },
};
