import { expect, test } from 'vitest';
import { longOf, spotOn } from './rails';
import { FUSE_SECONDS, GRID, RAIL, SCALE, TICKS_PER_SECOND } from './rules';
import { Sim, type Terrain } from './sim';

const S = SCALE;
const empty: Terrain = { halfSize: 32 * S, circles: [], boxes: [], deposits: [], from: 4 };
function railway() {
  const sim = new Sim(empty);
  const a = sim.addBuilding('england', 'station', -14 * S, 0, 0);
  sim.addBuilding('england', 'station', 14 * S, 0, 0);
  const wait = (seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };
  wait(3);
  const line = sim.lineOf(a)!.line;
  const middle = Math.floor(longOf(line.way) / 2);
  return { sim, a, line, wait, middle, spot: spotOn(line.way, middle) };
}
/** Kegs on the rails, or so far beside them. */
function blow({ sim, spot }: ReturnType<typeof railway>, aside = 0) {
  const [x, z] = [Math.round(spot[0] / GRID) * GRID, Math.round((spot[1] + aside) / GRID) * GRID];
  expect(sim.canPlace('france', 'powder', x, z, 0)).toBe(true);
  sim.addBuilding('france', 'powder', x, z, 0).fuse = sim.time + 1;
}

test('kegs may stand on rails, houses may not', () => {
  const { sim, spot: [x, z] } = railway();
  const at = [Math.round(x / S) * S, Math.round(z / S) * S] as const;
  expect(sim.canPlace('france', 'powder', ...at, 0)).toBe(true);
  expect(sim.canPlace('france', 'house', ...at, 0)).toBe(false);
});

test('a blast breaks the rails, and no train gets over the gap or brings gold', () => {
  const all = railway();
  const { sim, line, wait, middle } = all;
  blow(all);
  sim.takeEvents();
  sim.tick(); sim.tick(); sim.tick();
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'rails', down: true, owner: 'england' }));
  expect(line.broken).toHaveLength(1);
  expect(Math.abs(line.broken![0]!.at - middle)).toBeLessThan(S);
  const { gold } = sim.stock.england;
  wait(60);
  expect(sim.stock.england.gold).toBe(gold);
  expect(line.at).toBeLessThan(middle);
});

test('a train on its way stops in front of the gap', () => {
  const all = railway();
  const { sim, line, wait, middle } = all;
  while (line.wait) sim.tick();
  wait(1);
  blow(all);
  wait(40);
  expect(line.held).toBeGreaterThan(50);
  expect(line.at).toBeLessThanOrEqual(middle - RAIL.gap);
});

test('citizens beside the gap lay new rails, soldiers and strangers do not', () => {
  const all = railway();
  const { sim, line, wait, spot: [x, z] } = all;
  blow(all);
  wait(1);
  sim.addUnit('england', 'line', x, z + S);
  sim.addUnit('france', 'citizen', x, z - S);
  wait(40);
  expect(line.broken).toHaveLength(1);
  const man = sim.addUnit('england', 'citizen', x, z + S);
  wait(1);
  expect(sim.railsAt(man)).not.toBeNull();
  sim.takeEvents();
  wait(RAIL.mend + 1);
  expect(line.broken).toBeUndefined();
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'rails', down: false }));
  expect(sim.railsAt(man)).toBeNull();
  const { gold } = sim.stock.england;
  wait(40);
  expect(sim.stock.england.gold).toBeGreaterThan(gold);
});

test('a blast far beside the rails does nothing to them, and the gap is kept with the game', () => {
  const far = railway();
  blow(far, 4 * S);
  far.wait(FUSE_SECONDS);
  expect(far.line.broken).toBeUndefined();
  const all = railway();
  const whole = all.sim.checksum();
  blow(all);
  all.wait(1);
  expect(all.sim.checksum()).not.toBe(whole);
  const again = Sim.restore(empty, JSON.parse(JSON.stringify(all.sim.save())));
  expect(again.checksum()).toBe(all.sim.checksum());
  expect(again.lineOf(again.buildings.get(all.a.id)!)!.line.broken).toEqual(all.line.broken);
});
