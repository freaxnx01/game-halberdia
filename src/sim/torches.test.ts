import { expect, test } from 'vitest';
import { SCALE } from './rules';
import { carriesTorch, Sim } from './sim';
import { NIGHT } from './weather';

const at = (n: number) => Math.round(n * SCALE);
/** An archer of England far from soldiers of France, who come with torches at night. */
function start(terrain: { dark?: boolean; rocks?: { x: number; z: number; r: number }[] }, away: number, kind = 'infantry') {
  const sim = new Sim({ halfSize: at(32), circles: [], deposits: [], boxes: [], ...terrain });
  sim.addUnit('england', 'archer', 0, 0);
  const men = [0, 1, 2].map((i) => sim.addUnit('france', kind, at(away), at(i * 3 - 3)));
  for (let i = 0; i < 12; i++) sim.tick();
  return { sim, seen: men.map((u) => sim.sight.england.sees(u.x, u.z)), lit: men.map(carriesTorch) };
}
const FAR = NIGHT.torch - 2;

test('one of three soldiers has a torch, citizens and siege engines have none', () => {
  expect(start({ dark: true }, 20).lit.filter(Boolean)).toHaveLength(1);
  expect(start({ dark: true }, 20, 'citizen').lit).toEqual([false, false, false]);
  expect(start({ dark: true }, 20, 'ram').lit).toEqual([false, false, false]);
});

test('at night a torch is seen from afar, but only those around it', () => {
  const { seen, lit } = start({ dark: true }, FAR);
  expect(seen).toEqual(lit);
});

test('not by day, not from still further away, and not through a mountain', () => {
  expect(start({}, FAR).seen).toEqual([false, false, false]);
  expect(start({ dark: true }, NIGHT.torch + 4).seen).toEqual([false, false, false]);
  expect(start({ dark: true, rocks: [{ x: at(FAR / 2), z: 0, r: at(4.5) }] }, FAR).seen).toEqual([false, false, false]);
});

test('whoever puts the torches out comes unseen, but sees less far, until the morning', () => {
  const { sim } = start({ dark: true }, FAR);
  const men = [...sim.units.values()].filter((u) => u.owner === 'france');
  const reach = () => { let n = 0; for (const cell of sim.sight.france.seen) n += cell; return n; };
  const before = reach();
  sim.issue({ type: 'torches', owner: 'france', units: men.map((u) => u.id), out: true });
  for (let i = 0; i < 12; i++) sim.tick();
  expect(men.map((u) => sim.sight.england.sees(u.x, u.z))).toEqual([false, false, false]);
  expect(reach()).toBeLessThan(before);
  sim.issue({ type: 'torches', owner: 'france', units: men.map((u) => u.id), out: false });
  for (let i = 0; i < 12; i++) sim.tick();
  expect(men.some((u) => sim.sight.england.sees(u.x, u.z))).toBe(true);
  expect(reach()).toBe(before);
});

test('by day all torches are lit again for the next night', () => {
  const { sim } = start({}, 20);
  const men = [...sim.units.values()].filter((u) => u.owner === 'france');
  sim.issue({ type: 'torches', owner: 'france', units: men.map((u) => u.id), out: true });
  for (let i = 0; i < 12; i++) sim.tick();
  expect(men.some((u) => u.dimmed)).toBe(false);
});
