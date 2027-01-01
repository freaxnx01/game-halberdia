import { expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE, type Civ } from './rules';
import { Sim, type SimEvent } from './sim';

vi.setConfig({ testTimeout: 600_000 });

test.each(['england', 'france'] as const)('%s trains its hero, one at a time, and still goes on to the next age', (civ) => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  for (const side of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(side)) if (type) sim.addBuilding(side, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(side)) sim.addUnit(side, kind, x * SCALE, z * SCALE);
  }
  const player = new Opponent(civ, 'normal');
  let most = 0;
  const refused: string[] = [];
  for (let i = 0; i < 24 * 600 && !(most && sim.age[civ] >= 2); i++) {
    player.think(sim);
    sim.tick();
    most = Math.max(most, [...sim.units.values()].filter((u) => u.owner === civ && u.kind === 'hero').length);
    for (const e of sim.takeEvents()) if (e.type === 'refused') refused.push(e.reason);
  }
  expect(most).toBe(1);
  expect(sim.age[civ]).toBeGreaterThanOrEqual(2);
  expect(refused).not.toContain('hero');
});

test.each(['england', 'france'] as const)('%s uses the special action of its hero in a fight', (civ) => {
  const other: Civ = civ === 'england' ? 'france' : 'england';
  const sim = new Sim({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [] });
  const player = new Opponent(civ, 'normal');
  sim.addUnit(civ, 'hero', 0, 0);
  for (let i = 0; i < 5; i++) {
    sim.addUnit(civ, 'infantry', SCALE, i * 5000);
    sim.addUnit(other, 'infantry', 3 * SCALE, i * 5000);
  }
  const events: SimEvent[] = [];
  for (let i = 0; i < 100; i++) {
    player.think(sim);
    sim.tick();
    events.push(...sim.takeEvents());
  }
  expect(events.filter((e) => e.type === 'special')).toHaveLength(1);
  expect(events.filter((e) => e.type === 'refused')).toEqual([]);
});
