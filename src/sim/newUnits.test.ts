import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = () => new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [] });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('a grenade hits everybody who stands close together', () => {
  const sim = field();
  const thrower = sim.addUnit('france', 'grenadier', 0, 0);
  const crowd = [-0.4, 0, 0.4].map((z) => sim.addUnit('habsburg', 'citizen', at(2), at(z)));
  const far = sim.addUnit('habsburg', 'citizen', at(2), at(6));
  sim.issue({ type: 'attack', owner: 'france', units: [thrower.id], target: crowd[1]!.id } as never);
  run(sim, 3);
  const full = FIGHTERS.habsburg.citizen!.health;
  for (const unit of crowd) expect(unit.health).toBeLessThan(full);
  expect(far.health).toBe(full);
});

test('grenades do more to a wall than bullets do', () => {
  const harm = (kind: string) => {
    const sim = field();
    const unit = sim.addUnit('france', kind, 0, 0);
    const house = sim.addBuilding('habsburg', 'house', at(3), 0, 0);
    sim.issue({ type: 'attack', owner: 'france', units: [unit.id], target: house.id } as never);
    run(sim, 20);
    return house.damage;
  };
  expect(harm('line')).toBeGreaterThan(0);
  expect(harm('grenadier')).toBeGreaterThan(harm('line') * 1.5);
});

test('the shield on the back keeps arrows off, and the heavy crossbow hits harder than the light one', () => {
  for (const civ of ['england', 'france', 'swiss', 'habsburg', 'poland', 'hussites', 'scots'] as const) {
    const [heavy, light] = [FIGHTERS[civ].crossbow!, FIGHTERS[civ].archer!];
    expect(heavy.armour.arrow, civ).toBeGreaterThan(light.armour.arrow);
    expect(heavy.attack, civ).toBeGreaterThan(light.attack);
    expect(heavy.reload, civ).toBeGreaterThan(light.reload ?? 2);
  }
});

test('dragoons come from the stable and shoot from the saddle', () => {
  for (const civ of ['england', 'france', 'sweden', 'habsburg', 'poland'] as const) {
    expect(TRAINING[civ].dragoon, civ).toMatchObject({ building: 'stable', age: 2 });
    expect(FIGHTERS[civ].dragoon, civ).toMatchObject({ weapon: 'gun', mounted: true });
  }
  const sim = field();
  const rider = sim.addUnit('sweden', 'dragoon', 0, 0);
  const foe = sim.addUnit('france', 'citizen', at(3), 0);
  sim.issue({ type: 'attack', owner: 'sweden', units: [rider.id], target: foe.id } as never);
  run(sim, 2);
  expect(foe.health).toBeLessThan(FIGHTERS.france.citizen!.health);
  expect(rider.x).toBeLessThan(at(1));
});

const VIKING_TIMES = ['saxons', 'picts', 'irish'] as const;

test('slingers cost no gold and little wood, and mail does not help against their stones', () => {
  for (const civ of VIKING_TIMES) {
    const [cost, archers] = [TRAINING[civ].slinger!.cost, TRAINING[civ].archer!.cost];
    const sum = (all: object) => Object.values(all).reduce((a: number, b: number) => a + b, 0);
    expect(cost.gold ?? 0, civ).toBe(0);
    expect(sum(cost), civ).toBeLessThan(sum(archers));
    expect(FIGHTERS[civ].slinger!.health, civ).toBeLessThan(FIGHTERS[civ].archer!.health);
  }
  const harm = (kind: string, target: string) => {
    const sim = field();
    const unit = sim.addUnit('saxons', kind, 0, 0);
    const foe = sim.addUnit('picts', target, at(3), 0);
    sim.issue({ type: 'attack', owner: 'saxons', units: [unit.id], target: foe.id } as never);
    run(sim, 1);
    return FIGHTERS.picts[target]!.health - foe.health;
  };
  // an arrow is held up by the armour, a stone is not
  expect(harm('archer', 'pikeman')).toBeLessThan(harm('archer', 'citizen'));
  expect(harm('slinger', 'pikeman')).toBe(FIGHTERS.saxons.slinger!.attack);
});

test('a slinger does next to nothing to a house', () => {
  const sim = field();
  const unit = sim.addUnit('irish', 'slinger', 0, 0);
  const house = sim.addBuilding('vikings', 'house', at(3), 0, 0);
  sim.issue({ type: 'attack', owner: 'irish', units: [unit.id], target: house.id } as never);
  run(sim, 6);
  expect(house.damage).toBeGreaterThan(0);
  expect(house.damage).toBeLessThan(20);
});
