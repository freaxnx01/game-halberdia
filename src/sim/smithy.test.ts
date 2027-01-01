import { expect, test } from 'vitest';
import { FIGHTERS, RESEARCH, SCALE, SMITHY, teaches } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = () => { const sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [] }); sim.gifts = true; return sim; };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const learn = (sim: Sim, building: number, kind: string) => sim.issue({ type: 'train', owner: 'england', building, kind, count: 1 });

test('what has to do with weapons can be found out in the smithy, and sooner than in the barracks', () => {
  const seconds = (type: 'barracks' | 'smithy') => {
    const sim = field();
    learn(sim, sim.addBuilding('england', type, 0, 0, 0).id, 'blades');
    let n = 0;
    while (!sim.techs.england.includes('blades') && n < 1000) { sim.tick(); n++; }
    return n / 10;
  };
  expect(seconds('barracks')).toBeCloseTo(RESEARCH.blades!.seconds, 0);
  expect(seconds('smithy')).toBeCloseTo((RESEARCH.blades!.seconds * SMITHY.time) / 100, 0);
});

test('ploughs and books are none of its business', () => {
  expect(teaches('smithy', 'mail')).toBe(true);
  expect(teaches('smithy', 'plough')).toBe(false);
  const sim = field();
  const smithy = sim.addBuilding('england', 'smithy', 0, 0, 0);
  learn(sim, smithy.id, 'plough');
  learn(sim, smithy.id, 'infantry');
  run(sim, 1);
  expect(smithy.queue).toEqual([]);
});

test('the list of research prefers the smithy', () => {
  const sim = field();
  const [barracks, smithy] = [sim.addBuilding('england', 'barracks', 0, 0, 0), sim.addBuilding('england', 'smithy', at(8), 0, 0)];
  sim.issue({ type: 'agenda', owner: 'england', kinds: ['blades'] });
  run(sim, 1);
  expect([barracks.queue, smithy.queue]).toEqual([[], ['blades']]);
});

test('it mends engines beside it, but nobody made of flesh and blood', () => {
  const sim = field();
  const smithy = sim.addBuilding('england', 'smithy', 0, 0, 0);
  const [near, far, man] = [sim.addUnit('england', 'trebuchet', smithy.x + at(3), 0), sim.addUnit('england', 'trebuchet', at(15), 0), sim.addUnit('england', 'infantry', 0, at(3))];
  for (const u of [near, far, man]) u.health = 100;
  run(sim, 10);
  expect(near.health).toBeGreaterThan(100 + SMITHY.life * 9);
  expect([far.health, man.health]).toEqual([100, 100]);
  run(sim, 200);
  expect(near.health).toBe(FIGHTERS.england.trebuchet!.health);
});
