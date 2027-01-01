import { expect, test } from 'vitest';
import { AMBUSH, FIGHTERS, HERO_REST, LAST_AGE, SCALE, TICKS_PER_SECOND, TRAINING, periodOf, type Civ } from './rules';
import { damageOf, Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
/** Eóganán far away with one man beside him, who is put to the middle afterwards. */
const hidden = (kind = 'infantry') => {
  const sim = new Sim(empty);
  const hero = add(sim, 'picts', 'hero', -20);
  const man = add(sim, 'picts', kind, -19);
  sim.issue({ type: 'special', owner: 'picts', hero: hero.id, x: hero.x, z: hero.z });
  run(sim, 1);
  [man.x, man.z] = [0, 0];
  return { sim, man, hero };
};

test('the Picts live in the time of the vikings and have light riders, but no gunpowder', () => {
  expect(periodOf('picts')).toBe(periodOf('vikings'));
  expect(LAST_AGE.picts).toBe(1);
  expect(TRAINING.picts.cavalry!.building).toBe('stable');
  expect(FIGHTERS.picts.cavalry!.health).toBeLessThan(FIGHTERS.england.cavalry!.health);
});

test('nobody sees who lies in ambush, until he strikes', () => {
  const { sim, man } = hidden();
  man.hold = true;
  const foe = add(sim, 'vikings', 'infantry', 3);
  expect(sim.isUnseen(man)).toBe(true);
  sim.issue({ type: 'attack', owner: 'vikings', units: [foe.id], target: man.id });
  run(sim, 30);
  expect([foe.foe, foe.x]).toEqual([null, at(3)]);
  sim.issue({ type: 'attack', owner: 'picts', units: [man.id], target: foe.id });
  run(sim, 60);
  expect(sim.isUnseen(man)).toBe(false);
  expect(foe.foe).toBe(man.id);
});

test('the first blow out of the ambush hits harder, the next one as usual', () => {
  const { sim, man } = hidden();
  const foe = add(sim, 'vikings', 'infantry', 0.5);
  foe.open = 1e6; // he does not strike back
  sim.issue({ type: 'attack', owner: 'picts', units: [man.id], target: foe.id });
  const usual = damageOf(FIGHTERS.picts.infantry!, FIGHTERS.vikings.infantry!);
  const wounds: number[] = [];
  for (let i = 0, before = foe.health; i < 60 && wounds.length < 2; i++) {
    foe.open = 0;
    foe.struck = sim.time; // always just about to
    sim.tick();
    if (foe.health < before) wounds.push(before - foe.health);
    before = foe.health;
  }
  expect(wounds).toEqual([Math.floor((usual * AMBUSH.damage) / 100), usual]);
});

test('towers and those already chasing lose sight of them, and the ambush ends by itself', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'picts', 'hero', 0);
  const man = add(sim, 'picts', 'citizen', 1);
  const foe = add(sim, 'vikings', 'infantry', 6);
  sim.issue({ type: 'attack', owner: 'vikings', units: [foe.id], target: hero.id });
  run(sim, 3);
  expect(foe.foe).toBe(hero.id);
  hero.hold = true;
  sim.issue({ type: 'special', owner: 'picts', hero: hero.id, x: hero.x, z: hero.z });
  run(sim, 2);
  expect(foe.foe).not.toBe(hero.id);
  expect(sim.isUnseen(man)).toBe(false); // citizens do not know how
  const { sim: other, man: waiting } = hidden('archer');
  const tower = other.addBuilding('vikings', 'tower', at(2), 0, 0);
  waiting.hold = true;
  waiting.open = 1e6;
  run(other, AMBUSH.ticks - 5);
  expect(waiting.health).toBe(FIGHTERS.picts.archer!.health);
  expect(tower.struck).toBeLessThan(0); // it has never shot
  run(other, 40);
  expect(other.isUnseen(waiting)).toBe(false);
  expect(waiting.health).toBeLessThan(FIGHTERS.picts.archer!.health);
  expect(AMBUSH.ticks).toBeLessThan(HERO_REST * TICKS_PER_SECOND);
});

test('a saved game keeps the ambush', () => {
  const { sim, man } = hidden();
  const again = Sim.restore(empty, structuredClone(sim.save()));
  expect(again.isUnseen(again.units.get(man.id)!)).toBe(true);
  run(sim, 200);
  run(again, 200);
  expect(again.checksum()).toBe(sim.checksum());
});
