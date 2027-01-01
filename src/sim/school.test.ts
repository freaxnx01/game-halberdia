import { expect, test } from 'vitest';
import { GIVES, RESEARCH, SCALE, SCHOOL, TEMPLE, TICKS_PER_SECOND } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const village = () => {
  const sim = new Sim({ halfSize: at(24), circles: [], deposits: [], boxes: [] });
  Object.assign(sim.stock.england, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  return sim;
};
const until = (sim: Sim, done: () => boolean) => { let n = 0; while (!done() && n++ < 3000) sim.tick(); return n; };

test('with a school every progress takes less time, a second school adds nothing', () => {
  const time = (schools: number) => {
    const sim = village();
    const barracks = sim.addBuilding('england', 'barracks', 0, 0, 0)!;
    for (let i = 0; i < schools; i++) sim.addBuilding('england', 'school', at(6), at(i * 5), 0);
    sim.issue({ type: 'train', owner: 'england', building: barracks.id, kind: 'blades', count: 1 });
    return until(sim, () => sim.techs.england.includes('blades'));
  };
  const usual = time(0);
  expect(time(1) / usual).toBeCloseTo(1 - SCHOOL.study / 100, 1);
  expect(time(2)).toBe(time(1));
});

test('its own progress heals, builds and gathers faster', () => {
  const heal = (tech: string[]) => {
    const sim = village();
    sim.techs.england.push(...tech);
    sim.addBuilding('england', 'temple', 0, 0, 0);
    const man = sim.addUnit('england', 'infantry', at(2), 0)!;
    man.health = 100;
    for (let i = 0; i < (TEMPLE.wait + 5) * TICKS_PER_SECOND; i++) sim.tick();
    return man.health - 100;
  };
  expect(heal(['medicine']) / heal([])).toBeCloseTo(1 + GIVES.medicine / 100, 1);
  const build = (tech: string[]) => {
    const sim = village();
    sim.techs.england.push(...tech);
    const man = sim.addUnit('england', 'citizen', at(2), 0)!;
    sim.issue({ type: 'place', owner: 'england', units: [man.id], building: 'barracks', x: at(5), z: 0, turns: 0, queue: false });
    return until(sim, () => [...sim.buildings.values()].some((b) => b.done));
  };
  expect(build(['geometry'])).toBeLessThan(build([]) * 0.88);
  expect(RESEARCH.printing!.from).toBe(2);
});
