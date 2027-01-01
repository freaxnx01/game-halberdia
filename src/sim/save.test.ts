import { expect, test, vi } from 'vitest';
import { CIVS, startUnits, terrainFor, villagePlacements } from '../layout';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });

const terrain = () => terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });

function game() {
  const sim = new Sim(terrain());
  for (const civ of CIVS) {
    for (const { type, x, z, turns } of villagePlacements(civ)) if (type) sim.addBuilding(civ, type, x * SCALE, z * SCALE, turns);
    for (const { kind, x, z } of startUnits(civ)) sim.addUnit(civ, kind, x * SCALE, z * SCALE);
  }
  return { sim, players: CIVS.map((civ) => new Opponent(civ, 'normal')) };
}
const play = (sim: Sim, players: Opponent[], ticks: number) => {
  for (let i = 0; i < ticks; i++) {
    for (const player of players) player.think(sim);
    sim.tick();
  }
};

test('a saved game goes on exactly as if it had never been saved', () => {
  const { sim, players } = game();
  // the scout is there too, and everybody is busy: walking, working, fighting, building, training
  const scout = [...sim.units.values()].find((u) => u.owner === 'england' && u.kind === 'infantry')!;
  sim.issue({ type: 'explore', owner: 'england', units: [scout.id] });
  play(sim, players, 3123); // a little after the first attack
  const text = JSON.stringify({ sim: sim.save(), players: players.map((p) => p.save()) });
  const saved = JSON.parse(text);
  const copy = Sim.restore(terrain(), saved.sim);
  const again = players.map((p, i) => Opponent.restore(p.owner, saved.players[i]));
  expect(copy.checksum()).toBe(sim.checksum());
  expect([...copy.sight.england.known]).toEqual([...sim.sight.england.known]);
  for (let minute = 0; minute < 3; minute++) {
    play(sim, players, 600);
    play(copy, again, 600);
    expect(copy.checksum()).toBe(sim.checksum());
  }
  expect(text.length).toBeLessThan(400_000);
});

test('the saved game does not change when the original goes on', () => {
  const { sim, players } = game();
  play(sim, players, 300);
  const saved = JSON.parse(JSON.stringify(sim.save()));
  const before = Sim.restore(terrain(), saved).checksum();
  play(Sim.restore(terrain(), saved), players, 100);
  expect(Sim.restore(terrain(), saved).checksum()).toBe(before);
});
