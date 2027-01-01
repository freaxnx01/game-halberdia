import { expect, test } from 'vitest';
import { ALL_CIVS, BANNER, BUILDINGS, FIGHTERS, HERO_HEAL, LAST_AGE, PERIODS, RAGE, SCALE, SPEEDS, TRAINING, periodOf, type Civ } from './rules';
import { damageOf, Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };

test('every side belongs to one period, and everything it trains can fight and walk', () => {
  expect(Object.values(PERIODS).flatMap((p) => p.civs).sort()).toEqual([...ALL_CIVS].sort());
  expect(periodOf('vikings')).toBe(periodOf('saxons'));
  expect(periodOf('vikings')).not.toBe(periodOf('england'));
  for (const civ of ALL_CIVS) for (const kind of Object.keys(TRAINING[civ])) {
    expect([civ, kind, FIGHTERS[civ][kind] !== undefined, (SPEEDS[civ][kind] ?? 0) > 0]).toEqual([civ, kind, true, true]);
  }
});

test('nobody in the age of the vikings finds gunpowder', () => {
  const sim = new Sim(empty);
  for (const civ of ['vikings', 'saxons'] as const) {
    const centre = sim.addBuilding(civ, 'town_center', at(civ === 'vikings' ? -8 : 8), 0, 0);
    sim.addBuilding(civ, 'barracks', at(civ === 'vikings' ? -8 : 8), at(6), 0);
    Object.assign(sim.stock[civ], { food: 5000, gold: 5000 });
    expect(LAST_AGE[civ]).toBe(1);
    expect(sim.canResearch(civ, 'gunpowder')).toBe(false);
    sim.issue({ type: 'train', owner: civ, building: centre.id, kind: 'gunpowder', count: 1 });
    run(sim, 2);
    expect(centre.queue).toEqual([]);
    for (const kind of ['gunner', 'cannon', 'cavalry']) expect(TRAINING[civ][kind]).toBeUndefined();
    expect(BUILDINGS[civ].wall.cost.wood).toBeGreaterThan(0); // palisades
    expect(BUILDINGS[civ].wall.cost.stone).toBeUndefined();
  }
  expect(sim.canResearch('england', 'gunpowder')).toBe(true);
});

test('the rage of Harald: his warriors strike harder for a while, and take more themselves', () => {
  const blow = (rage: boolean): [number, number] => {
    const sim = new Sim(empty);
    const hero = add(sim, 'vikings', 'hero', -20);
    const man = add(sim, 'vikings', 'infantry', -19);
    if (rage) sim.issue({ type: 'special', owner: 'vikings', hero: hero.id, x: hero.x, z: hero.z });
    run(sim, 1);
    [man.x, man.z] = [0, 0];
    const foe = add(sim, 'saxons', 'infantry', 0.5);
    const [mine, theirs] = [man.health, foe.health];
    sim.issue({ type: 'attack', owner: 'vikings', units: [man.id], target: foe.id });
    sim.issue({ type: 'attack', owner: 'saxons', units: [foe.id], target: man.id });
    run(sim, 10);
    return [mine - man.health, theirs - foe.health];
  };
  const [calm, wild] = [blow(false), blow(true)];
  expect(calm[1]).toBeGreaterThan(0);
  expect(wild[1]).toBe(Math.floor((calm[1] * RAGE.damage) / 100));
  expect(wild[0]).toBe(Math.floor((calm[0] * RAGE.taken) / 100));
});

test('near Alfred wounds heal, and his shield wall lets little through', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'saxons', 'hero', 0);
  const man = add(sim, 'saxons', 'pikeman', 1);
  man.health -= 100;
  const hurt = man.health;
  run(sim, 20);
  expect(man.health).toBe(hurt + 2 * HERO_HEAL);
  sim.issue({ type: 'special', owner: 'saxons', hero: hero.id, x: hero.x, z: hero.z });
  run(sim, 1);
  expect(man.shield).toBeGreaterThan(sim.time);
  expect(man.shield).toBeLessThanOrEqual(sim.time + BANNER.ticks);
});

test('a berserker is fast and strong but has no armour', () => {
  const { berserker, infantry } = FIGHTERS.vikings;
  expect(berserker!.attack).toBeGreaterThan(infantry!.attack * 1.4);
  expect(berserker!.health).toBeLessThan(infantry!.health);
  expect(SPEEDS.vikings.berserker).toBeGreaterThan(SPEEDS.vikings.infantry!);
  expect(SPEEDS.vikings.transport).toBeGreaterThan(SPEEDS.saxons.transport!);
});

test('shield maidens catch arrows and stand firm together', () => {
  const { shieldmaid, infantry, berserker, archer } = FIGHTERS.vikings;
  expect(shieldmaid!.armour.arrow).toBeGreaterThan(infantry!.armour.arrow);
  expect(shieldmaid!.attack).toBeLessThan(infantry!.attack);
  expect(damageOf(archer!, shieldmaid!)).toBeLessThan(damageOf(archer!, berserker!) / 1.4);
  const lost = (many: number) => {
    const sim = new Sim({ halfSize: 16 * SCALE, circles: [], deposits: [], boxes: [] });
    const maids = Array.from({ length: many }, (_, i) => sim.addUnit('vikings', 'shieldmaid', Math.round((i % 3) * 0.5 * SCALE), Math.round(Math.floor(i / 3) * 0.5 * SCALE)));
    const foe = sim.addUnit('saxons', 'infantry', Math.round(-0.5 * SCALE), 0);
    sim.issue({ type: 'attack', owner: 'saxons', units: [foe.id], target: maids[0]!.id });
    const before = maids[0]!.health;
    for (let i = 0; i < 100 && maids[0]!.health === before; i++) sim.tick();
    return before - maids[0]!.health;
  };
  expect(lost(6)).toBeLessThan(lost(2));
});
