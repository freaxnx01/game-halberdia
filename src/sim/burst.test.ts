import { expect, test } from 'vitest';
import { BURST, FIGHTERS, SCALE, TICKS_PER_SECOND, burstsAt } from './rules';
import { startUnits, terrainFor, villagePlacements, CIVS } from '../layout';
import { Opponent } from './opponent';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };

/** A gun that shoots at a tower of iron until its barrel gives way. */
function scene() {
  const sim = new Sim(field);
  const gun = sim.addUnit('england', 'cannon', 0, 0);
  const helper = sim.addUnit('england', 'infantry', at(0.6), 0);
  const far = sim.addUnit('england', 'infantry', at(-3), at(-3));
  helper.hold = far.hold = true;
  const target = sim.addBuilding('france', 'house', at(6), 0, 0);
  const run = (seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };
  const shoot = () => {
    sim.issue({ type: 'attack', owner: 'england', units: [gun.id], target: target.id });
    for (let i = 0; i < 120_000 && !gun.split; i++) { target.damage = 0; sim.tick(); }
  };
  return { sim, gun, helper, far, target, run, shoot };
}

test('now and then, and not too often', () => {
  let bursts = 0;
  for (let id = 1; id <= 40; id++) for (let shot = 0; shot < 1000; shot++) if (burstsAt(id, 13 + shot * 40)) bursts++;
  expect(bursts / 40_000).toBeGreaterThan(0.5 / BURST.one);
  expect(bursts / 40_000).toBeLessThan(2 / BURST.one);
});

test('the barrel bursts: the gun stays but does not shoot, and who stands beside it is hurt a little', () => {
  const { sim, gun, helper, far, target, shoot, run } = scene();
  shoot();
  expect(gun.split).toBe(BURST.seconds * TICKS_PER_SECOND);
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'split', owner: 'england', unit: gun.id }));
  const { health } = FIGHTERS.england.infantry!;
  expect(helper.health).toBeLessThan(health);
  expect(helper.health).toBeGreaterThan(health / 2);
  expect(far.health).toBe(health);
  expect(gun.health).toBeGreaterThan(0);
  run(2);
  target.damage = 0;
  sim.issue({ type: 'attack', owner: 'england', units: [gun.id], target: target.id });
  run(20);
  expect(target.damage).toBe(0);
  expect(sim.canAttack(gun, target)).toBe(false);
});

test('nobody dies of it', () => {
  const { gun, helper, shoot } = scene();
  helper.health = gun.health = 1;
  shoot();
  expect([helper.health, gun.health]).toEqual([1, 1]);
});

test('citizens mend it for some gold, and it shoots again', () => {
  const { sim, gun, target, shoot, run } = scene();
  shoot();
  const smith = sim.addUnit('england', 'citizen', at(-4), 0);
  const { gold } = sim.stock.england;
  sim.issue({ type: 'fix', owner: 'england', units: [smith.id], target: gun.id });
  run(3);
  expect(gun.split).toBeDefined();
  run(20);
  expect(gun.split).toBeUndefined();
  expect(smith.fixes).toBeUndefined();
  expect(sim.stock.england.gold).toBe(gold - BURST.gold);
  target.damage = 0;
  sim.issue({ type: 'attack', owner: 'england', units: [gun.id], target: target.id });
  run(10);
  expect(target.damage).toBeGreaterThan(0);
});

test('not without gold, not for others, and not when nothing is broken', () => {
  const { sim, gun, shoot, run } = scene();
  const smith = sim.addUnit('england', 'citizen', at(-1), 0);
  sim.issue({ type: 'fix', owner: 'england', units: [smith.id], target: gun.id });
  sim.tick();
  expect(smith.fixes).toBeUndefined();
  shoot();
  sim.stock.england.gold = BURST.gold - 1;
  sim.takeEvents();
  sim.issue({ type: 'fix', owner: 'england', units: [smith.id], target: gun.id });
  run(20);
  expect(gun.split).toBeDefined();
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'resources' });
  const french = sim.addUnit('france', 'citizen', at(1), at(1));
  sim.issue({ type: 'fix', owner: 'france', units: [french.id], target: gun.id });
  sim.tick();
  expect(french.fixes).toBeUndefined();
});

test('the computer brings its burst gun home and has it mended', { timeout: 600_000 }, () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  const player = new Opponent('france', 'normal');
  sim.stock.france.gold = 500;
  const gun = sim.addUnit('france', 'cannon', 0, 0);
  gun.split = BURST.seconds * TICKS_PER_SECOND;
  for (let i = 0; i < 3 * 600 && gun.split; i++) { player.think(sim); sim.tick(); }
  expect(gun.split).toBeUndefined();
});
