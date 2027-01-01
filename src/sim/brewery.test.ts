import { expect, test } from 'vitest';
import { BREWERY, SCALE, TICKS_PER_SECOND } from './rules';
import { Opponent } from './opponent';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land: Terrain = { halfSize: at(30), circles: [], deposits: [], boxes: [] };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };
function start() {
  const sim = new Sim(land);
  const house = sim.addBuilding('england', 'brewery', 0, 0, 0);
  Object.assign(sim.stock.england, { food: 1000, wood: 0, gold: 0, stone: 0 });
  const serve = (owner: 'england' | 'france' = 'england') => {
    sim.issue({ type: 'serve', owner, building: house.id });
    sim.tick();
    return sim.takeEvents().flatMap((e) => (e.type === 'served' ? ['served'] : e.type === 'refused' ? [e.reason] : []));
  };
  return { sim, house, serve };
}

test('a round costs food once and cheers up the soldiers close by, nobody else', () => {
  const { sim, serve } = start();
  const near = sim.addUnit('england', 'infantry', at(3), 0);
  const far = sim.addUnit('england', 'infantry', at(BREWERY.reach + 4), 0);
  const citizen = sim.addUnit('england', 'citizen', at(-3), 0);
  const guest = sim.addUnit('france', 'infantry', at(-20), at(20));
  expect(serve()).toEqual(['served']);
  expect(sim.stock.england.food).toBe(1000 - BREWERY.food);
  expect([near, far, citizen, guest].map((u) => sim.isMerry(u))).toEqual([true, false, false, false]);
  run(sim, BREWERY.seconds + 1);
  expect(sim.isMerry(near)).toBe(false);
});

test('merry soldiers strike more often and get well slowly', () => {
  const strikes = (merry: boolean) => {
    const { sim, serve } = start();
    const man = sim.addUnit('england', 'infantry', at(3), 0);
    man.health = 20;
    if (merry) serve();
    run(sim, 10);
    const healed = man.health - 20;
    man.health = 1e6;
    const foe = sim.addUnit('france', 'infantry', at(3.5), 0);
    foe.health = 1e6;
    sim.issue({ type: 'attack', owner: 'england', units: [man.id], target: foe.id });
    run(sim, 50);
    return { healed, done: 1e6 - foe.health };
  };
  const [usual, merry] = [strikes(false), strikes(true)];
  expect(usual.healed).toBe(0);
  expect(merry.healed).toBeGreaterThan(2);
  expect(merry.healed).toBeLessThan(15);
  expect(merry.done / usual.done).toBeGreaterThan(1.05);
  expect(merry.done / usual.done).toBeLessThan(1.3);
});

test('the next round takes a while; without guests, money or a house of one\'s own there is none, and it costs nothing', () => {
  const { sim, house, serve } = start();
  expect(serve()).toEqual(['sober']);
  sim.addUnit('england', 'infantry', at(3), 0);
  expect(serve('france')).toEqual([]);
  sim.stock.england.food = BREWERY.food - 1;
  expect(serve()).toEqual(['resources']);
  sim.stock.england.food = 1000;
  expect(serve()).toEqual(['served']);
  expect(serve()).toEqual(['brewing']);
  expect(sim.brewsFor(house)).toBeGreaterThan(BREWERY.wait - 3);
  expect(sim.stock.england.food).toBe(1000 - BREWERY.food);
  run(sim, BREWERY.wait);
  expect(serve()).toEqual(['served']);
});

test('it goes on in the same way after loading', () => {
  const { sim, serve } = start();
  const man = sim.addUnit('england', 'infantry', at(3), 0);
  serve();
  const loaded = Sim.restore(land, structuredClone(sim.save()));
  expect(loaded.isMerry(loaded.units.get(man.id)!)).toBe(true);
  for (const s of [sim, loaded]) run(s, 30);
  expect(loaded.checksum()).toBe(sim.checksum());
});

test('the computer has a round poured when several of its men fight close by, and keeps enough food', () => {
  const pour = (men: number, food: number) => {
    const { sim } = start();
    sim.addBuilding('england', 'town_center', 0, at(6), 0);
    sim.addBuilding('france', 'town_center', at(25), at(-25), 0);
    for (let i = 0; i < men; i++) sim.addUnit('england', 'infantry', at(4), at(i * 0.4 - 1));
    for (let i = 0; i < men; i++) sim.addUnit('france', 'infantry', at(6), at(i * 0.4 - 1)).health = 1e5;
    sim.stock.england.food = food;
    const computer = new Opponent('england', 'normal');
    let served = 0;
    for (let i = 0; i < 100; i++) { computer.think(sim); sim.tick(); served += sim.takeEvents().filter((e) => e.type === 'served').length; }
    return served;
  };
  expect(pour(7, 2000)).toBe(1);
  expect(pour(2, 2000)).toBe(0);
});
