import type { Builder, Surface } from './builder';
import { turned } from './models';
import { block, sash, type Manner } from './modern';
import { flag } from './parts';

/** Airfields of about 1910, on ground of 5 by 4: a meadow, a shed for the machines and a sack that shows the wind. */
type P3 = [number, number, number];

/** A long shed under a round roof, open at the front, with sliding doors pushed aside. */
function shed(b: Builder, walls: Surface, roof: Surface): void {
  const [length, depth, wall, rise] = [2.9, 1.7, 0.62, 0.62];
  const [x, z] = [length / 2, depth / 2];
  b.box('earth', 0, 0, 0, length, 0.016, depth, 0.8);
  for (const side of [-1, 1]) b.box(walls, side * x, 0, 0, 0.05, wall, depth);
  // arches of timber, and the roof over them
  const steps = 12;
  const at = (i: number, out = 0): [number, number] => { const a = Math.PI * (1 - i / steps); return [Math.cos(a) * (x + 0.04 + out), wall + Math.sin(a) * (rise + out)]; };
  for (let i = 0; i < steps; i++) {
    const [[xa, ya], [xb, yb]] = [at(i), at(i + 1)];
    b.quad(roof, [[xa, ya, z + 0.08], [xb, yb, z + 0.08], [xb, yb, -z - 0.04], [xa, ya, -z - 0.04]]);
    b.quad('planks', [[xa, ya - 0.015, -z - 0.04], [xb, yb - 0.015, -z - 0.04], [xb, yb - 0.015, z + 0.08], [xa, ya - 0.015, z + 0.08]], { shade: 0.6 });
    // the back wall up to the roof
    b.quad(walls, [[xb, 0, -z], [xa, 0, -z], [xa, ya, -z], [xb, yb, -z]]);
    b.quad(walls, [[xa, 0, -z + 0.02], [xb, 0, -z + 0.02], [xb, yb, -z + 0.02], [xa, ya, -z + 0.02]], { shade: 0.55 });
    for (const along of [z + 0.05, 0.28, -0.3]) b.beam('timber', [xa * 0.985, ya - 0.03, along], [xb * 0.985, yb - 0.03, along], 0.045, 1.1);
  }
  // a gable over the door carries the colour of the side
  for (let i = 3; i < 9; i++) {
    const [[xa, ya], [xb, yb]] = [at(i), at(i + 1)];
    const low = wall + rise * 0.6;
    b.quad('team', [[xa, low, z + 0.045], [xb, low, z + 0.045], [xb, yb - 0.02, z + 0.045], [xa, ya - 0.02, z + 0.045]]);
    b.quad('planks', [[xb, low, z + 0.035], [xa, low, z + 0.035], [xa, ya - 0.02, z + 0.035], [xb, yb - 0.02, z + 0.035]], { shade: 0.7 });
  }
  b.beam('timber', [-x * 0.8, wall + rise * 0.59, z + 0.05], [x * 0.8, wall + rise * 0.59, z + 0.05], 0.04, 1.1);
  for (const side of [-1, 1]) {
    b.beam('timber', [side * x, 0, z + 0.03], [side * x, wall + 0.02, z + 0.03], 0.07);
    // door leaves pushed outwards, braced with a cross
    b.box('planks', side * (x + 0.2), 0.02, z + 0.1, 0.44, 0.82, 0.03, 1.05);
    for (const up of [0.08, 0.76]) b.box('timber', side * (x + 0.2), up, z + 0.12, 0.44, 0.04, 0.012, 1.2);
    b.beam('timber', [side * (x + 0.02), 0.1, z + 0.12], [side * (x + 0.38), 0.78, z + 0.12], 0.028, 1.2);
    for (const along of [-0.45, 0.1, 0.55]) b.at(side * (x + 0.026), 0, along, side * Math.PI / 2, () => sash(b, 0, 0.24, 0.13, 0.22));
  }
  // workbench and spare propellers at the back
  b.box('timber', -0.75, 0.22, -z + 0.16, 0.9, 0.025, 0.2, 1.1);
  for (const k of [-1.15, -0.35]) b.box('timber', k, 0, -z + 0.16, 0.03, 0.22, 0.16);
  for (const k of [0.35, 0.75]) b.beam('timber', [k - 0.05, 0.05, -z + 0.06], [k + 0.05, 0.72, -z + 0.06], 0.045, 1.4);
}

/** Cloth on a ring, blown out by the wind, in stripes. */
function windsock(b: Builder, x: number, z: number): void {
  b.beam('timber', [x, 0, z], [x, 1.55, z], 0.034);
  const rings: [along: number, r: number, sinks: number][] = [[0.03, 0.085, 0], [0.17, 0.078, 0.01], [0.31, 0.068, 0.035], [0.45, 0.058, 0.075], [0.58, 0.046, 0.125]];
  const sides = 8;
  const at = ([along, r, sinks]: [number, number, number], i: number): P3 => { const a = (i * 2 * Math.PI) / sides; return [x + along, 1.48 - sinks + Math.cos(a) * r, z + Math.sin(a) * r]; };
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < sides; i++) {
    const [p, q, r, s] = [at(rings[k]!, i), at(rings[k]!, i + 1), at(rings[k + 1]!, i + 1), at(rings[k + 1]!, i)];
    const cloth: Surface = k % 2 ? 'plaster' : 'team';
    b.quad(cloth, [p, s, r, q]);
    b.quad(cloth, [p, q, r, s], { shade: 0.7 });
  }
}

function airfield(b: Builder, manner: Manner, roof: Surface): void {
  b.at(0.55, 0, -0.75, 0, () => shed(b, manner.walls, roof));
  // the hut of the weatherman and the telephone
  b.at(-1.85, 0, -1.1, 0, () => {
    block(b, 0.8, 0.8, 0.5, manner, 1);
    b.at(0, 0, 0.4, 0, () => {
      b.box('timber', -0.16, 0.06, 0.004, 0.18, 0.34, 0.02, 1.1);
      sash(b, 0.18, 0.18, 0.13, 0.22);
    });
    b.at(-0.4, 0, 0, -Math.PI / 2, () => sash(b, 0, 0.18, 0.13, 0.22));
  });
  windsock(b, -2.2, 0.45);
  // cans of petrol, bottles of gas, a barrel and a ladder
  for (const [x, z] of [[-1.3, -0.35], [-1.16, -0.4], [-1.24, -0.22]] as const) turned(b, 'cap', [x, 0, z], [[0, 0.055], [0.14, 0.055], [0.15, 0.03], [0.18, 0.02]], true, 8);
  for (let i = 0; i < 5; i++) turned(b, 'pitch', [-1.75 + i * 0.09, 0, -0.42], [[0, 0.036], [0.34, 0.036], [0.39, 0.014], [0.42, 0.014]], false, 7);
  turned(b, 'timber', [2.28, 0, 0.05], [[0, 0.09], [0.1, 0.11], [0.2, 0.09]], true, 9);
  for (const k of [2.3, 2.42]) b.beam('timber', [k, 0, -0.2], [k, 0.95, -0.62], 0.022, 1.3);
  for (let i = 1; i < 7; i++) b.beam('timber', [2.3, i * 0.135, -0.2 - i * 0.06], [2.42, i * 0.135, -0.2 - i * 0.06], 0.016, 1.3);
  // white stones mark the edge of the strip
  for (let i = 0; i < 8; i++) for (const z of [0.42, 1.62]) b.box('plaster', -2.0 + i * 0.6, 0, z, 0.1, 0.02, 0.05, 1.15);
  flag(b, 2.3, 0, 1.72, 1.3);
}

export const AIRFIELD_MODELS: Record<string, (b: Builder) => void> = {
  airfield_brick: (b) => airfield(b, { walls: 'brick', french: false }, 'slate'),
  airfield_stone: (b) => airfield(b, { walls: 'plaster', french: true }, 'verdigris'),
  airfield_ochre: (b) => airfield(b, { walls: 'ochre', french: false, roof: 'tile' }, 'shingle'),
  airfield_red: (b) => airfield(b, { walls: 'falu', french: false, roof: 'tile' }, 'slate'),
  airfield_wood: (b) => airfield(b, { walls: 'planks', french: false, roof: 'shingle' }, 'shingle'),
};
export const AIRFIELDS: Record<string, string> = { england: 'airfield_brick', france: 'airfield_stone', habsburg: 'airfield_ochre', sweden: 'airfield_red', swiss: 'airfield_wood' };
