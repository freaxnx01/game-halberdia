import { describe, expect, test } from 'vitest';
import { canForm, depthOf, FORMS, inSteps, places, sheltered, SHAPES, type Shape } from './forms';
import { SCALE, type Civ } from './rules';
import { Sim, type SavedSim, type SimUnit } from './sim';
import { Opponent } from './opponent';
import { readCommand } from '../net/commands';

const at = (n: number) => Math.round(n * SCALE);
const terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [] };
const crowd = (n: number, mounted = false) => Array.from({ length: n }, (_, i) => ({ x: (i % 5) * 0.4, z: Math.floor(i / 5) * 0.4, mounted }));
const NORTH = { x: 0, z: 1 };

describe('who stands where', () => {
  test('everybody has a place of his own, not too close to the next', () => {
    for (const shape of SHAPES) for (const n of [1, 2, 5, 12, 27, 28, 60]) {
      const all = places(shape, crowd(n), { x: 3, z: -2 }, { x: 1, z: 2 });
      expect(all.filter(Boolean)).toHaveLength(n);
      for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${shape} ${n}`).toBeGreaterThan(shape === 'loose' ? 0.8 : 0.2);
    }
  });

  test('the wall is wide and flat and looks ahead', () => {
    const wall = places('wall', crowd(12), { x: 0, z: 0 }, NORTH);
    const [xs, zs] = [wall.map((p) => p.x), wall.map((p) => p.z)];
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(3 * (Math.max(...zs) - Math.min(...zs)));
    expect(wall.every((p) => p.toward[0] === 0 && p.toward[1] === 1000)).toBe(true);
  });

  test('the hedge is empty inside and looks to all sides', () => {
    const hedge = places('hedge', crowd(16), { x: 0, z: 0 }, NORTH);
    expect(Math.min(...hedge.map((p) => Math.max(Math.abs(p.x), Math.abs(p.z))))).toBeGreaterThan(0.4);
    for (const p of hedge) expect(p.x * p.toward[0] + p.z * p.toward[1]).toBeGreaterThan(0);
    for (const p of sheltered(16, 9, { x: 0, z: 0 })) expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(0.5);
  });

  test('the wedge has one man at its tip and gets wider', () => {
    const wedge = places('wedge', crowd(10), { x: 0, z: 0 }, NORTH);
    const rows = new Map<string, number>();
    for (const p of wedge) rows.set(p.z.toFixed(2), (rows.get(p.z.toFixed(2)) ?? 0) + 1);
    expect([...rows].sort((a, b) => Number(b[0]) - Number(a[0])).map(([, n]) => n)).toEqual([1, 2, 3, 4]);
    expect(depthOf('wedge', 10, true)).toBeGreaterThan(depthOf('wedge', 10));
  });

  test('only those who can', () => {
    const who = (shape: Shape, list: [Civ, string][]) => list.map(([civ, kind]) => canForm(civ, kind, shape));
    expect(who('wall', [['vikings', 'infantry'], ['vikings', 'shieldmaid'], ['saxons', 'pikeman'], ['vikings', 'berserker'], ['swiss', 'pikeman']])).toEqual([true, true, true, false, false]);
    expect(who('hedge', [['swiss', 'pikeman'], ['france', 'line'], ['france', 'cavalry'], ['saxons', 'pikeman'], ['england', 'archer']])).toEqual([true, true, false, false, false]);
    expect(who('wedge', [['france', 'cavalry'], ['vikings', 'infantry'], ['england', 'archer'], ['swiss', 'pikeman']])).toEqual([true, true, false, false]);
    expect(who('loose', [['england', 'archer'], ['france', 'citizen'], ['france', 'catapult'], ['england', 'warship']])).toEqual([true, false, false, false]);
  });
});

const form = (sim: Sim, units: SimUnit[], shape: Shape | null, toward: [number, number] = [1000, 0]) => sim.issue({ type: 'form', owner: units[0]!.owner, units: units.map((u) => u.id), shape, toward: units.map(() => toward) });

/** What the middle one of nine loses by the first hit, in this shape and without. */
function loss(owner: Civ, kind: string, shape: Shape | null, enemy: [Civ, string], x: number, spacing = 0.35): number {
  const sim = new Sim(terrain);
  const men = Array.from({ length: 9 }, (_, i) => sim.addUnit(owner, kind, 0, at((i - 4) * spacing)));
  const victim = men[4]!;
  for (const u of men) sim.issue({ type: 'stance', owner, units: [u.id], hold: true });
  if (shape) form(sim, men, shape);
  const foe = sim.addUnit(enemy[0], enemy[1], at(x), 0);
  foe.health = 1e7;
  sim.issue({ type: 'attack', owner: enemy[0], units: [foe.id], target: victim.id });
  const { health } = victim;
  for (let i = 0; i < 150 && victim.health === health; i++) sim.tick();
  expect(victim.health).toBeLessThan(health);
  return health - victim.health;
}
const share = (n: number, percent: number) => Math.max(1, Math.floor((n * percent) / 100));

describe('what the shapes are good and bad for', () => {
  test('shields hold off arrows and blows from ahead, but not from behind', () => {
    const [archer, sword]: [Civ, string][] = [['england', 'archer'], ['england', 'infantry']];
    const [shot, blow] = [loss('vikings', 'infantry', null, archer!, 4), loss('vikings', 'infantry', null, sword!, 0.5)];
    expect(loss('vikings', 'infantry', 'wall', archer!, 4)).toBe(share(shot, FORMS.wall.shots));
    expect(loss('vikings', 'infantry', 'wall', sword!, 0.5)).toBe(share(blow, FORMS.wall.blows));
    expect(loss('vikings', 'infantry', 'wall', archer!, -4)).toBe(share(shot, FORMS.wall.behind));
  });

  test('stones hit a wall harder and an open order less', () => {
    const stone: [Civ, string] = ['england', 'catapult'];
    const usual = loss('vikings', 'infantry', null, stone, 5, 0.9);
    expect(loss('vikings', 'infantry', 'wall', stone, 5, 0.45)).toBeGreaterThan(usual);
    expect(loss('vikings', 'infantry', 'loose', stone, 5, 0.9)).toBe(share(usual, FORMS.loose.stones));
    expect(loss('vikings', 'infantry', 'loose', stone, 5, 0.3)).toBe(loss('vikings', 'infantry', null, stone, 5, 0.3));
  });

  test('pikes to all sides stop riders, but are a good target for bowmen', () => {
    const wide = 0.41;
    const [rider, archer]: [Civ, string][] = [['france', 'cavalry'], ['england', 'archer']];
    expect(loss('swiss', 'pikeman', 'hedge', rider!, 0.7, wide)).toBe(share(loss('swiss', 'pikeman', null, rider!, 0.7, 1.7), FORMS.hedge.riders));
    expect(loss('swiss', 'pikeman', 'hedge', archer!, 4, wide)).toBe(share(loss('swiss', 'pikeman', null, archer!, 4, wide), FORMS.hedge.shots));
  });

  test('the first blow of a wedge goes through the shields, the second does not', () => {
    const blows = (shape: Shape | null) => {
      const sim = new Sim(terrain);
      const wall = Array.from({ length: 7 }, (_, i) => sim.addUnit('saxons', 'pikeman', 0, at((i - 3) * 0.3)));
      form(sim, wall, 'wall');
      const riders = Array.from({ length: 5 }, (_, i) => sim.addUnit('france', 'cavalry', at(7), at((i - 2) * 0.5)));
      for (const u of [...wall, ...riders]) u.health = 1e7;
      if (shape) form(sim, riders, shape, [-1000, 0]);
      sim.issue({ type: 'attack', owner: 'france', units: riders.map((u) => u.id), target: wall[3]!.id });
      const all: number[] = [];
      let before = 1e7;
      for (let i = 0; i < 250; i++) {
        sim.tick();
        for (const shot of sim.shots) if (shot.from === riders[2]!.id && !all.includes(shot.id)) all.push(shot.id);
        before = Math.min(before, wall[3]!.health);
      }
      return { damage: 1e7 - before, run: riders.some((u) => u.form?.run) };
    };
    const wedge = blows('wedge');
    expect(wedge.run).toBe(false);
    expect(wedge.damage).toBeGreaterThan(blows(null).damage);
  });

  test('a wall marches slowly, stays where it is and is over when it is told so', () => {
    const sim = new Sim(terrain);
    const men = Array.from({ length: 6 }, (_, i) => sim.addUnit('vikings', 'infantry', 0, at(i * 0.3)));
    const alone = sim.addUnit('vikings', 'infantry', 0, at(5));
    form(sim, men, 'wall');
    const all = [...men, alone];
    sim.issue({ type: 'move', owner: 'vikings', units: all.map((u) => u.id), targets: all.map((u) => [at(8), u.z] as [number, number]) });
    for (let i = 0; i < 40; i++) sim.tick();
    expect(men[0]!.x).toBeLessThan(alone.x * 0.6);
    for (let i = 0; i < 260; i++) sim.tick();
    const { x } = men[0]!;
    sim.addUnit('england', 'archer', at(11), 0).health = 1e7;
    for (let i = 0; i < 50; i++) sim.tick();
    expect(Math.abs(men[0]!.x - x)).toBeLessThan(at(0.3));
    form(sim, men, null);
    sim.tick();
    expect(men[0]!.form).toBeUndefined();
  });
});

describe('it pays', () => {
  /** Health left on this side minus the other, after ninety seconds. */
  const stand = (owner: Civ, kind: string, enemy: [Civ, string], shape: Shape, formed: boolean) => {
    const sim = new Sim(terrain);
    const spots = places(shape, crowd(16), { x: 0, z: 0 }, { x: 1, z: 0 });
    const men = spots.map((p) => sim.addUnit(owner, kind, ...inSteps(p)));
    if (formed) sim.issue({ type: 'form', owner, units: men.map((u) => u.id), shape, toward: spots.map((p) => p.toward) });
    const foes = Array.from({ length: 13 }, (_, i) => sim.addUnit(enemy[0], enemy[1], at(6 + Math.floor(i / 6) * 0.6), at((i % 6 - 2.5) * 0.6)));
    sim.issue({ type: 'move', owner: enemy[0], units: foes.map((u) => u.id), targets: foes.map((u) => [0, Math.round(u.z / 3)] as [number, number]), fight: true });
    for (let i = 0; i < 900; i++) sim.tick();
    return [...sim.units.values()].reduce((sum, u) => sum + (u.owner === owner ? u.health : -u.health), 0);
  };
  test.each([['vikings', 'infantry', ['saxons', 'infantry'], 'wall'], ['swiss', 'pikeman', ['france', 'cavalry'], 'hedge']] as [Civ, string, [Civ, string], Shape][])('%s %s against %s in the %s', (owner, kind, enemy, shape) => {
    expect(stand(owner, kind, enemy, shape, true)).toBeGreaterThan(stand(owner, kind, enemy, shape, false) + 1000);
  });

  test('the computer does not walk home in the hedge, but fights', () => {
    const sim = new Sim(terrain);
    sim.addBuilding('swiss', 'town_center', at(-22), 0, 0);
    sim.addBuilding('france', 'town_center', at(22), 0, 0);
    const line = (owner: Civ, kind: string, side: number) => Array.from({ length: 20 }, (_, i) => sim.addUnit(owner, kind, at(side * (5 + Math.floor(i / 5) * 0.5)), at((i % 5 - 2) * 0.6)));
    const [pikes, riders] = [line('swiss', 'pikeman', -1), line('france', 'cavalry', 1)];
    sim.issue({ type: 'move', owner: 'france', units: riders.map((u) => u.id), targets: riders.map((u) => [at(-20), u.z] as [number, number]), fight: true });
    const player = new Opponent('swiss', 'normal');
    (player as unknown as { charge: (units: number[]) => void }).charge(pikes.map((u) => u.id));
    for (let i = 0; i < 300; i++) { player.think(sim); sim.tick(); }
    expect(riders.reduce((sum, u) => sum + u.health, 0)).toBeLessThan(20 * 875 - 4000);
    expect(pikes.reduce((sum, u) => sum + u.x, 0) / 20).toBeGreaterThan(at(-9));
  });
});

test('saved games and other browsers know the shape', () => {
  const sim = new Sim(terrain);
  const men = Array.from({ length: 4 }, (_, i) => sim.addUnit('vikings', 'infantry', 0, at(i * 0.3)));
  const before = sim.checksum();
  const command = { type: 'form' as const, owner: 'vikings' as const, units: men.map((u) => u.id), shape: 'wall' as const, toward: men.map(() => [0, 1000] as [number, number]) };
  sim.issue(command);
  sim.tick();
  expect(sim.checksum()).not.toBe(before);
  const again = Sim.restore(terrain, JSON.parse(JSON.stringify(sim.save())) as SavedSim);
  expect(again.units.get(men[0]!.id)!.form).toEqual({ shape: 'wall', toward: [0, 1000] });
  expect(again.checksum()).toBe(sim.checksum());
  expect(readCommand(JSON.parse(JSON.stringify(command)), 'vikings')).toEqual(command);
  expect(readCommand({ ...command, shape: 'circle' }, 'vikings')).toBeNull();
  expect(readCommand({ ...command, toward: [[9999, 0]] }, 'vikings')).toBeNull();
  expect(inSteps({ x: 1, z: -0.5 })).toEqual([SCALE, -SCALE / 2]);
});

describe('the computer', () => {
  const battle = (mine: [Civ, string, number], theirs: [Civ, string, number], away: number, level: 'easy' | 'normal' = 'normal') => {
    const sim = new Sim(terrain);
    sim.addBuilding(mine[0], 'town_center', at(-14), at(-14), 0);
    const men = Array.from({ length: mine[2] }, (_, i) => sim.addUnit(mine[0], mine[1], at((i % 4) * 0.4), at(Math.floor(i / 4) * 0.4)));
    for (let i = 0; i < theirs[2]; i++) sim.addUnit(theirs[0], theirs[1], at(away + Math.floor(i / 4) * 0.5), at((i % 4) * 0.5));
    const player = new Opponent(mine[0], level);
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) { player.think(sim); sim.tick(); for (const u of men) if (u.form) seen.add(u.form.shape); }
    return [...seen];
  };
  test('takes the shape that helps', () => {
    expect(battle(['swiss', 'pikeman', 8], ['france', 'cavalry', 6], 4.5)).toContain('hedge');
    expect(battle(['vikings', 'infantry', 8], ['saxons', 'infantry', 8], 4)).toContain('wall');
    expect(battle(['vikings', 'infantry', 8], ['saxons', 'archer', 8], 6)).not.toContain('wall');
    expect(battle(['france', 'cavalry', 8], ['england', 'infantry', 6], 6)).toContain('wedge');
    expect(battle(['england', 'archer', 8], ['france', 'cannon', 4], 7)).toContain('loose');
  });
  test('does not know them when it is easy', () => {
    expect(battle(['swiss', 'pikeman', 8], ['france', 'cavalry', 6], 4.5, 'easy')).toEqual([]);
  });
});
