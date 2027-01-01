import { beforeEach, expect, test } from 'vitest';
import { RESEARCH, SCALE } from './rules';
import { Sim } from './sim';

const terrain = { halfSize: 40 * SCALE, circles: [], boxes: [], deposits: [] };
let sim: Sim;
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const plan = (...kinds: string[]) => sim.issue({ type: 'agenda', owner: 'england', kinds });
const give = (n: number) => Object.assign(sim.stock.england, { food: n, wood: n, gold: n, stone: n });
beforeEach(() => {
  sim = new Sim(terrain);
  sim.addBuilding('england', 'town_center', -10 * SCALE, 0, 0);
  sim.addBuilding('england', 'barracks', 0, 0, 0);
  give(0);
});

test('one after the other, in the wanted order, as soon as it can be paid', () => {
  plan('padding', 'blades', 'steel');
  run(5);
  expect(sim.agenda.england).toEqual(['padding', 'blades', 'steel']);
  give(5000);
  run(2);
  expect([sim.progress('england', 'padding'), sim.progress('england', 'blades')]).toEqual(['running', 'open']);
  run(RESEARCH.padding!.seconds + RESEARCH.blades!.seconds + RESEARCH.steel!.seconds + 6);
  expect(sim.techs.england).toEqual(['padding', 'blades', 'steel']);
  expect(sim.agenda.england).toEqual([]);
});

test('two buildings work at the same time', () => {
  give(5000);
  plan('blades', 'masonry');
  run(3);
  expect(['blades', 'masonry'].map((k) => sim.progress('england', k))).toEqual(['running', 'running']);
});

test('it saves for the first one instead of taking a cheaper one', () => {
  plan('steel', 'gunpowder', 'padding');
  sim.techs.england.push('blades');
  give(180);
  run(3);
  expect(sim.agenda.england).toEqual(['steel', 'gunpowder', 'padding']);
});

test('what has no building yet does not hold up the others', () => {
  give(5000);
  plan('axes', 'blades');
  run(2);
  expect(sim.agenda.england).toEqual(['axes']);
});

test('nonsense is left out, and the list is saved', () => {
  plan('blades', 'blades', 'nothing', 'archer');
  run(1);
  expect(sim.agenda.england).toEqual(['blades']);
  const again = Sim.restore(terrain, structuredClone(sim.save()));
  expect(again.agenda.england).toEqual(['blades']);
  expect(again.checksum()).toBe(sim.checksum());
});
