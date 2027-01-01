import { beforeEach, describe, expect, test } from 'vitest';
import { AMOUNTS, SCALE, SPECIES, speciesOf } from './rules';
import { Sim, type SimUnit } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
const beast = (key: string, x: number, z: number) => ({ key, resource: 'food' as const, source: 'hunt' as const, x: at(x), z: at(z), r: at(0.2), amount: speciesOf(key).food });
const find = (key: string) => [...sim.deposits.values()].find((d) => d.key === key)!;
const run = (seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); each(); } };
const hunters = (count: number): SimUnit[] => Array.from({ length: count }, (_, i) => sim.addUnit('england', 'citizen', at(3), at(i * 0.6 - 1)));
const hunt = (units: SimUnit[], key: string) => sim.issue({ type: 'gather', owner: 'england', units: units.map((u) => u.id), deposit: find(key).id });
beforeEach(() => {
  sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [beast('sheep:0', 5, 0), beast('sheep:1', 5.6, 0.6), beast('boar:0', 8, 0), beast('deer:0', 9, 1.5)] });
  sim.addBuilding('england', 'settlement', 0, 0, 0);
});

test('every kind has its own meat and health, and planted ones too', () => {
  expect(speciesOf('deer:3').food).toBe(AMOUNTS.hunt);
  expect([find('sheep:0').animal!.health, find('boar:0').animal!.health]).toEqual([SPECIES.sheep!.health, SPECIES.boar!.health]);
  expect(speciesOf('roe:1').food).toBeLessThan(AMOUNTS.hunt);
  expect(speciesOf('roe:1').run).toBeGreaterThan(SPECIES.deer!.run);
  const id = sim.plant('boar', 'hunt', at(-8), at(8), at(0.2))!;
  const made = [...sim.deposits.values()].find((d) => d.key.startsWith('boar:+'))!;
  expect(id).toBeTruthy();
  expect([made.left, made.animal!.health]).toEqual([400, SPECIES.boar!.health]);
});

test('sheep stay where they are when one of them is taken', () => {
  const other = find('sheep:1');
  hunt(hunters(1), 'sheep:0');
  run(12);
  expect(find('sheep:0')?.animal ?? null).toBeNull();
  expect(Math.hypot(other.x - at(5.6), other.z - at(0.6))).toBeLessThan(at(2.5));
  run(40);
  expect(sim.stock.england.food).toBeGreaterThan(0);
});

describe('soldiers and a boar', () => {
  const soldiers = (kind: string, count: number, x = 3) => Array.from({ length: count }, (_, i) => sim.addUnit('england', kind, at(x), at(i * 0.6 - 1)));
  const stalk = (units: SimUnit[], key: string) => sim.issue({ type: 'stalk', owner: 'england', units: units.map((u) => u.id), deposit: find(key).id });

  for (const kind of ['infantry', 'archer']) test(`three ${kind} kill it, and citizens get the meat`, () => {
    const men = soldiers(kind, 3);
    stalk(men, 'boar:0');
    run(40);
    expect(find('boar:0').animal).toBeNull();
    expect(sim.units.size).toBe(3);
    for (const u of men) expect([u.state, u.gather, u.prey]).toEqual(['idle', null, undefined]);
    hunt(hunters(1), 'boar:0');
    run(60);
    expect(sim.stock.england.food).toBeGreaterThan(400);
  });

  test('come to help when it bites a citizen next to them', () => {
    soldiers('infantry', 3, 6);
    const [man] = hunters(1);
    hunt([man!], 'boar:0');
    run(60);
    expect(find('boar:0')?.animal ?? null).toBeNull();
    expect(sim.units.has(man!.id)).toBe(true);
  });

  test('leave it when an enemy comes, and nobody takes citizens or deer for this', () => {
    const men = soldiers('infantry', 3);
    stalk(men, 'boar:0');
    run(1);
    const foe = sim.addUnit('france', 'infantry', at(4), at(1));
    run(3);
    expect(men.some((u) => u.foe === foe.id)).toBe(true);
    const [man] = hunters(1);
    stalk([man!], 'boar:0');
    sim.tick();
    expect(man!.prey).toBeUndefined();
  });
});

describe('a boar', () => {
  test('leaves people alone who leave it alone', () => {
    const near = sim.addUnit('england', 'citizen', at(8), at(1.2));
    run(40);
    expect(sim.units.get(near.id)!.health).toBe(near.health);
    expect(find('boar:0').animal!.angry).toBeUndefined();
  });

  test('is too much for one citizen', () => {
    const [man] = hunters(1);
    hunt([man!], 'boar:0');
    run(60);
    expect(sim.units.has(man!.id)).toBe(false);
    expect(find('boar:0').animal).not.toBeNull();
  });

  test('is a feast for five', () => {
    hunt(hunters(5), 'boar:0');
    let angry = false;
    run(40, () => { angry ||= find('boar:0')?.animal?.angry !== undefined; });
    expect(angry).toBe(true);
    expect(find('boar:0').animal).toBeNull();
    expect(sim.units.size).toBeGreaterThanOrEqual(4);
  });

  test('goes home when the hunter runs far enough, also after loading', () => {
    const [man] = hunters(1);
    hunt([man!], 'boar:0');
    run(30, () => {
      if (find('boar:0').animal!.angry !== undefined && man!.target === null) sim.issue({ type: 'move', owner: 'england', units: [man!.id], targets: [[at(4), at(-25)]] });
    });
    sim = Sim.restore({ halfSize: at(32), circles: [], boxes: [], deposits: [] }, sim.save());
    run(40);
    const { animal, x, z } = find('boar:0');
    expect(sim.units.has(man!.id)).toBe(true);
    expect(animal!.angry).toBeUndefined();
    expect(Math.hypot(x - at(8), z)).toBeLessThan(at(3));
  });

  test('nobody looking for the next animal picks it', () => {
    const [man] = hunters(1);
    for (const key of ['sheep:1', 'deer:0']) sim.deposits.delete(find(key).id);
    hunt([man!], 'sheep:0');
    run(200);
    expect(sim.units.has(man!.id)).toBe(true);
    expect(find('boar:0').animal!.health).toBe(SPECIES.boar!.health);
  });
});
