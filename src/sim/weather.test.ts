import { expect, test } from 'vitest';
import { SCALE, TICKS_PER_SECOND } from './rules';
import { Sim } from './sim';
import { HOURS, darknessAt, rainAt, wetAt } from './weather';

const terrain = (showers: boolean) => ({ halfSize: 32 * SCALE, circles: [], deposits: [], boxes: [], ...(showers ? { showers } : {}) });
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
/** The first tick with full rain, and how long that lasts. */
const wet = Array.from({ length: 3000 }, (_, t) => t).filter((t) => rainAt(t) === 100);
/** Two games at the same time, one of them in the rain. */
const both = () => [true, false].map((showers) => { const sim = new Sim(terrain(showers)); run(sim, wet[0]!); return sim; }) as [Sim, Sim];

test('showers come and go, now earlier and now later, and never at the very start', () => {
  const minutes = 40;
  const rain = Array.from({ length: minutes * 60 }, (_, s) => rainAt(s * TICKS_PER_SECOND));
  expect(rain.slice(0, 80).every((r) => r === 0)).toBe(true);
  const share = rain.filter((r) => r > 50).length / rain.length;
  expect(share).toBeGreaterThan(0.15);
  expect(share).toBeLessThan(0.35);
  const starts = rain.flatMap((r, s) => (r > 0 && rain[s - 1] === 0 ? [s % 300] : []));
  expect(starts).toHaveLength(8);
  expect(new Set(starts).size).toBeGreaterThan(4);
  expect(wet.length).toBeGreaterThan(30 * TICKS_PER_SECOND);
});

test('puddles grow in a shower and dry up afterwards, without a jump', () => {
  const wet = Array.from({ length: 1200 }, (_, s) => wetAt(s * 10));
  expect(wet[80]).toBe(0);
  expect(Math.max(...wet)).toBe(1);
  for (let s = 1; s < wet.length; s++) expect(Math.abs(wet[s]! - wet[s - 1]!), `${s}`).toBeLessThan(0.03);
  const first = wet.findIndex((w) => w > 0.9);
  expect(wet.slice(first, first + 260).some((w) => w === 0)).toBe(true);
});

test('rain puts out burning houses soon, and nothing new catches fire', () => {
  const burnt = both().map((sim) => {
    const [first, second] = [-5, 5].map((x) => { const b = sim.addBuilding('england', 'house', x * SCALE, 0, 0); b.done = true; return b; });
    sim.kindle(second!);
    if (sim.pours) { expect(second!.blaze).toBeUndefined(); second!.charred = false; }
    Object.assign(first!, { blaze: sim.time + 400, lit: sim.time, charred: true });
    run(sim, 150);
    return first!;
  });
  expect(burnt[0]!.blaze).toBeUndefined();
  expect(burnt[1]!.blaze).toBeGreaterThan(0);
  expect(burnt[0]!.damage).toBeLessThan(burnt[1]!.damage);
});

test('no trench can be set on fire in the rain', () => {
  for (const sim of both()) {
    const trench = sim.addBuilding('england', 'trench', 0, 0, 0);
    trench.done = true;
    sim.ignite(trench);
    expect(!!trench.burning).toBe(!sim.pours);
  }
});

test('wet powder: guns shoot less often, bows as often as ever', () => {
  const shots = (kind: string) => both().map((sim) => {
    sim.age.england = 2;
    sim.addUnit('england', kind, 0, 0);
    const wall = sim.addBuilding('france', 'town_center', 5 * SCALE, 0, 0);
    wall.done = true;
    sim.issue({ type: 'attack', owner: 'england', units: [[...sim.units.keys()][0]!], target: wall.id });
    run(sim, 300);
    return wall.damage;
  });
  const [wetGun, dryGun] = shots('gunner');
  expect(wetGun).toBeLessThan(dryGun! * 0.8);
  expect(wetGun).toBeGreaterThan(0);
  const [wetBow, dryBow] = shots('archer');
  expect(wetBow).toBe(dryBow);
});

test('horses sink into the mud, people on foot do not mind', () => {
  const way = (kind: string) => both().map((sim) => {
    const unit = sim.addUnit('england', kind, -20 * SCALE, 0);
    sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[25 * SCALE, 0]] });
    run(sim, 60);
    return unit.x + 20 * SCALE;
  });
  const [wetHorse, dryHorse] = way('cavalry');
  expect(wetHorse! / dryHorse!).toBeCloseTo(0.82, 1);
  const [wetFoot, dryFoot] = way('infantry');
  expect(wetFoot).toBe(dryFoot);
});

test('at night people see less far, houses as far as ever, and a burning house is seen by everybody', () => {
  const views = [false, true].map((dark) => {
    const sim = new Sim({ ...terrain(false), dark });
    sim.addUnit('england', 'infantry', 0, 0);
    const house = sim.addBuilding('france', 'house', 20 * SCALE, 0, 0);
    house.done = true;
    run(sim, 3);
    const far = (civ: 'england' | 'france', from: number) => { let d = 0; while (sim.sight[civ].sees((from + d) * SCALE, 0)) d += 0.25; return d; };
    const out = { unit: far('england', 0), house: far('france', 20) };
    expect(sim.sight.england.sees(20 * SCALE, 0)).toBe(false);
    sim.kindle(house);
    run(sim, 3);
    expect(sim.sight.england.sees(20 * SCALE, 0)).toBe(dark);
    return out;
  });
  expect(views[1]!.unit / views[0]!.unit).toBeCloseTo(0.7, 1);
  expect(views[1]!.house).toBe(views[0]!.house);
});

test('day and night in turn: it gets dark and light again without a jump, and people see less far at night', () => {
  const round = HOURS.day + HOURS.dusk + HOURS.night + HOURS.dawn;
  expect(darknessAt(0)).toEqual({ dark: 0, morning: false });
  for (let t = 1; t < round * 20; t++) expect(Math.abs(darknessAt(t).dark - darknessAt(t - 1).dark)).toBeLessThanOrEqual(1);
  expect(darknessAt((HOURS.day + HOURS.dusk + 5) * 10).dark).toBe(100);
  expect(darknessAt((round - 5) * 10)).toMatchObject({ morning: true });
  const sim = new Sim({ ...terrain(false), hours: true });
  expect(sim.isNight).toBe(false);
  for (let i = 0; i < (HOURS.day + HOURS.dusk) * 10; i++) sim.tick();
  expect(sim.isNight).toBe(true);
});

/** Two games in the middle of the first storm, one of them on a map without any. */
const inStorm = (gales: 'snow' | 'sand') => [gales, undefined].map((kind) => { const sim = new Sim({ ...terrain(false), ...(kind ? { gales: kind } : {}) }); run(sim, wet[0]!); return sim; }) as [Sim, Sim];

test('in a snowstorm or sandstorm everybody sees less far, and it passes', () => {
  for (const kind of ['snow', 'sand'] as const) {
    const [far, usual] = inStorm(kind).map((sim) => {
      sim.addUnit('england', 'infantry', 0, 0);
      run(sim, 3);
      let d = 0;
      while (sim.sight.england.sees(d * SCALE, 0)) d += 0.25;
      return d;
    });
    expect(far! / usual!).toBeCloseTo(0.6, 1);
  }
  const [sim] = inStorm('sand');
  expect([sim.isStormy, sim.pours]).toEqual([true, false]);
  run(sim, 110 * TICKS_PER_SECOND);
  expect(sim.isStormy).toBe(false);
});

test('one gets on slowly in a storm, but some know it from home, and ships do not mind', () => {
  const part = (kind: 'snow' | 'sand', civ: 'england' | 'vikings' | 'ottomans', who = 'infantry') => {
    const [slow, usual] = inStorm(kind).map((sim) => {
      const unit = sim.addUnit(civ, who, -20 * SCALE, 0);
      sim.issue({ type: 'move', owner: civ, units: [unit.id], targets: [[25 * SCALE, 0]] });
      run(sim, 60);
      return unit.x + 20 * SCALE;
    });
    return slow! / usual!;
  };
  expect(part('snow', 'england')).toBeCloseTo(0.8, 1);
  expect(part('snow', 'vikings')).toBe(1);
  expect(part('sand', 'ottomans')).toBe(1);
  expect(part('sand', 'england', 'monoplane')).toBeCloseTo(0.7, 1);
});

test('on the practice ground it rains, storms and gets dark at once, and stops again', () => {
  const place: ConstructorParameters<typeof Sim>[0] = { ...terrain(true), gales: 'snow', sky: 'good' };
  const sim = new Sim(place);
  run(sim, wet[0]!);
  expect([sim.pours, sim.isStormy, sim.isNight]).toEqual([false, false, false]);
  Object.assign(place, { sky: 'bad', dark: true });
  expect([sim.pours, sim.isStormy, sim.isNight]).toEqual([true, true, true]);
});
