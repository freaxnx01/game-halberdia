import { expect, test } from 'vitest';
import { longOf, onRails, spotOn, type Line } from './rails';
import { RAIL, SCALE, TICKS_PER_SECOND } from './rules';
import { Sim, type Terrain } from './sim';

const S = SCALE;
const empty: Terrain = { halfSize: 32 * S, circles: [], boxes: [], deposits: [], from: 4 };
function valley(far = 24) {
  const sim = new Sim(empty);
  const [a, b] = [sim.addBuilding('england', 'station', -far / 2 * S, 0, 0), sim.addBuilding('england', 'station', far / 2 * S, 4 * S, 1)];
  return { sim, a, b, wait: (seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); } };
}

test('two stations are joined, and every arrival brings gold', () => {
  const { sim, a, b, wait } = valley();
  wait(3);
  expect(sim.lineOf(a)).toEqual(sim.lineOf(b));
  const { line } = sim.lineOf(a)!;
  expect(longOf(line.way)).toBeGreaterThan(20 * S);
  const before = sim.stock.england.gold;
  wait(60);
  expect(sim.stock.england.gold).toBeGreaterThan(before + 40);
  expect(sim.stock.england.gold).toBeLessThan(before + 140);
  // nobody builds on the rails, but beside them
  const [x, z] = line.way[Math.floor(line.way.length / 2)]!;
  expect(sim.canPlace('france', 'house', Math.round(x / S) * S, Math.round(z / S) * S, 0)).toBe(false);
});

test('soldiers get in on one side and out on the other, sooner than on foot', () => {
  const { sim, a, b, wait } = valley(36);
  wait(3);
  const [near, far] = [a, b];
  const men = Array.from({ length: 5 }, (_, i) => sim.addUnit('england', 'fusilier', near.x + (i - 2) * S, near.z + 3 * S));
  sim.issue({ type: 'board', owner: 'england', units: men.map((u) => u.id), ship: near.id });
  wait(45);
  expect(men.every((u) => sim.units.has(u.id))).toBe(true);
  for (const u of men) expect(Math.hypot(u.x - far.x, u.z - far.z)).toBeLessThan(5 * S);
});

test('when a station falls everybody gets off, and the line is gone', () => {
  const { sim, a, b, wait } = valley();
  wait(3);
  const man = sim.addUnit('england', 'line', a.x, a.z + 3 * S);
  sim.issue({ type: 'board', owner: 'england', units: [man.id], ship: a.id });
  for (let i = 0; i < 600 && !man.rides; i++) sim.tick();
  expect(man.rides).toBe(true);
  sim.takeAway(b);
  expect([sim.units.has(man.id), man.rides, sim.lineOf(a)]).toEqual([true, undefined, null]);
});

test('no line where they stand too close, and never more than four', () => {
  const { sim, a, wait } = valley(6);
  wait(5);
  expect(sim.lineOf(a)).toBeNull();
  expect(RAIL.most).toBe(4);
});

test('the train goes on after loading', () => {
  const { sim, wait } = valley();
  wait(9);
  const copy = Sim.restore(empty, JSON.parse(JSON.stringify(sim.save())));
  const later = [sim, copy].map((one) => { for (let i = 0; i < 100; i++) one.tick(); return [...one.buildings.values()].map((b) => b.line); });
  expect(later[0]).toEqual(later[1]);
  expect(later[0]!.filter(Boolean)).toHaveLength(1);
});

test('it goes around what stands in the way, and not over water', () => {
  const sim = new Sim({ ...empty, water: [{ x: 0, z: 2 * S, r: 4 * S }] });
  const a = sim.addBuilding('england', 'station', -14 * S, 0, 0);
  sim.addBuilding('england', 'station', 14 * S, 0, 0);
  for (let i = 0; i < 40; i++) sim.tick();
  const { way } = sim.lineOf(a)!.line;
  for (let i = 1; i < way.length; i++) for (let k = 0; k <= 10; k++) {
    const [x, z] = [0, 1].map((n) => way[i - 1]![n as 0]! + ((way[i]![n as 0]! - way[i - 1]![n as 0]!) * k) / 10);
    expect(Math.hypot(x!, z! - 2 * S)).toBeGreaterThan(3.9 * S);
  }
});

/** How near the train comes to somebody, while it rolls over the place where they stood. */
const nearest = (sim: Sim, line: () => Line, men: { x: number; z: number }[], seconds: number) => {
  let least = Infinity;
  for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) {
    sim.tick();
    const { way, at, wait } = line();
    if (wait) continue;
    for (let s = at - RAIL.train; s <= at; s += S / 4) {
      const [x, z] = spotOn(way, s);
      for (const u of men) least = Math.min(least, Math.hypot(u.x - x, u.z - z));
    }
  }
  return least;
};
/** A straight line from west to east. */
function straight(halfSize = 32) {
  const sim = new Sim({ ...empty, halfSize: halfSize * S });
  const a = sim.addBuilding('england', 'station', -14 * S, 0, 0);
  const b = sim.addBuilding('england', 'station', 14 * S, 0, 0);
  for (let i = 0; i < 30; i++) sim.tick();
  return { sim, a, b, line: () => sim.lineOf(a)!.line };
}

test('people on the rails step aside, friend or foe, and nobody is hurt', () => {
  const { sim, line } = straight();
  const z = RAIL.front;
  const men = [sim.addUnit('england', 'citizen', 0, z), sim.addUnit('france', 'citizen', 2 * S, z + 500), sim.addUnit('england', 'cavalry', 4 * S, z - 500)];
  for (const u of men) u.hold = true;
  const health = men.map((u) => u.health);
  expect(nearest(sim, line, men, 14)).toBeGreaterThan(0.3 * S);
  expect(men.map((u) => u.health)).toEqual(health);
  // not far away, only beside the rails
  for (const u of men) expect(Math.abs(u.z - z)).toBeLessThan(1.5 * S);
});

test('whoever wants to cross waits until the train has passed, and then goes on', () => {
  const { sim, line } = straight();
  const men = [-1, 0, 1, 2, 3].map((x) => sim.addUnit('england', 'fusilier', x * S, -5 * S));
  // over and over, so that some are just there when it comes
  for (const u of men) sim.issue({ type: 'move', owner: 'england', units: [u.id], targets: [[u.x, 6 * S]], round: true });
  expect(nearest(sim, line, men, 60)).toBeGreaterThan(0.25 * S);
  sim.issue({ type: 'move', owner: 'england', units: men.map((u) => u.id), targets: men.map((u) => [u.x, 7 * S]) });
  for (let i = 0; i < 400; i++) sim.tick();
  for (const u of men) expect(Math.abs(u.z - 7 * S)).toBeLessThan(S);
});

/** Two lines that cross in the middle. */
function crossing() {
  const { sim, a } = straight();
  const c = sim.addBuilding('france', 'station', 0, -14 * S, 1);
  const d = sim.addBuilding('france', 'station', 0, 9 * S, 1);
  for (let i = 0; i < 30 && !sim.lineOf(c); i++) sim.tick();
  return { sim, lines: () => [sim.lineOf(a)!.line, sim.lineOf(c)!.line] as const, d };
}

test('where two lines cross, one train waits for the other', () => {
  const { sim, lines } = crossing();
  for (let i = 0; i < 400; i++) sim.tick();
  let [least, held, arrived] = [Infinity, 0, 0] as [number, number, number];
  for (let i = 0; i < 300 * TICKS_PER_SECOND; i++) {
    const before = lines().map((l) => l.wait);
    sim.tick();
    const [one, two] = lines();
    [one, two].forEach((l, k) => { if (l.held) held++; if (l.wait > before[k]!) arrived++; });
    for (let s = one.at - RAIL.train; s <= one.at; s += S / 2) for (let r = two.at - RAIL.train; r <= two.at; r += S / 2) {
      const [[x, z], [u, w]] = [spotOn(one.way, s), spotOn(two.way, r)];
      least = Math.min(least, Math.hypot(x - u, z - w));
    }
  }
  expect(least).toBeGreaterThan(0.3 * S);
  expect(held).toBeGreaterThan(0);
  expect(held).toBeLessThan(1200);
  // nobody waits for ever
  expect(arrived).toBeGreaterThan(20);
});

test('a new line keeps away from rails that are there, if it can', () => {
  const { sim, line } = straight();
  const c = sim.addBuilding('france', 'station', -13 * S, 5 * S, 0);
  sim.addBuilding('france', 'station', 13 * S, 5 * S, 0);
  for (let i = 0; i < 40; i++) sim.tick();
  const { way } = sim.lineOf(c)!.line;
  for (let s = 0; s < longOf(way); s += S) {
    const [x, z] = spotOn(way, s);
    expect(onRails(line().way, x, z, 0, 0), `${x / S} ${z / S}`).toBe(false);
  }
});

test('the train stops in front of a bridge that has fallen on its way', () => {
  const { sim, line } = straight();
  for (let i = 0; i < 600 && line().at < 16 * S; i++) sim.tick();
  const [x, z] = spotOn(line().way, line().at + 4 * S);
  const { spans, spanDamage } = sim as unknown as { spans: object[]; spanDamage: number[] };
  spans.push({ x, z, w: S, d: 2 * S });
  spanDamage[0] = 1e9;
  for (let i = 0; i < 100; i++) sim.tick();
  expect(line().held).toBeTruthy();
  expect(line().at).toBeLessThan(21 * S);
});

test('rails lead around Stonehenge', () => {
  const sim = new Sim({ ...empty, stones: { x: 0, z: S } });
  const a = sim.addBuilding('england', 'station', -14 * S, 0, 0);
  sim.addBuilding('england', 'station', 14 * S, 0, 0);
  for (let i = 0; i < 40; i++) sim.tick();
  const { way } = sim.lineOf(a)!.line;
  for (let s = 0; s < longOf(way); s += S / 2) {
    const [x, z] = spotOn(way, s);
    expect(Math.hypot(x, z - S)).toBeGreaterThan(2.5 * S);
  }
});
