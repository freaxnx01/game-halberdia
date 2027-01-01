import { expect, test } from 'vitest';
import { terrainFor } from '../layout';
import { Sim } from '../sim/sim';
import { readCommand } from './commands';

test('takes what a player can order', () => {
  const move = { type: 'move', owner: 'france', units: [3, 4], targets: [[10, -20], [30, 40]], fight: true };
  expect(readCommand(move, 'france')).toEqual(move);
  const place = { type: 'place', owner: 'france', building: 'barracks', x: 5000, z: -5000, turns: 1, units: [7], queue: false };
  expect(readCommand(place, 'france')).toEqual(place);
  const own = { type: 'rally', owner: 'france', building: 4, x: 1, z: 2, deposit: null, kind: 'archer', off: true };
  expect([readCommand(own, 'france'), readCommand({ ...own, kind: 'constructor' }, 'france'), readCommand({ ...own, off: 1 }, 'france')]).toEqual([own, null, null]);
  expect(readCommand({ type: 'rally', owner: 'france', building: 4, x: 1, z: 2, deposit: null }, 'france')).toEqual({ type: 'rally', owner: 'france', building: 4, x: 1, z: 2, deposit: null });
});

test('nobody commands the other side', () => {
  expect(readCommand({ type: 'stop', owner: 'england', units: [1] }, 'france')).toBeNull();
  expect(readCommand({ type: 'limit', on: false }, 'france')).toBeNull();
});

test('nothing odd gets through', () => {
  for (const odd of [null, 7, 'stop', [], {}, { type: 'toString', owner: 'france' }, { type: 'nuke', owner: 'france' }, { type: 'stop', owner: 'france' },
    { type: 'stop', owner: 'france', units: ['1'] }, { type: 'stop', owner: 'france', units: [1.5] }, { type: 'stop', owner: 'france', units: Array(5000).fill(1) },
    { type: 'move', owner: 'france', units: [1], targets: [[1]] }, { type: 'move', owner: 'france', units: [1], targets: [[1, 1e300]] },
    { type: 'place', owner: 'france', building: '__proto__', x: 0, z: 0, turns: 0, units: [], queue: false },
    { type: 'place', owner: 'france', building: 'house', x: 0, z: 0, turns: 9, units: [], queue: false },
    { type: 'tribute', owner: 'france', to: 'england', resource: 'food', amount: -100 }, { type: 'tribute', owner: 'france', to: 'england', resource: 'constructor', amount: 100 },
    { type: 'train', owner: 'france', building: 1, kind: 'constructor', count: 1 }]) expect(readCommand(odd, 'france'), JSON.stringify(odd)).toBeNull();
});

test('what is not known is left out', () => {
  expect(readCommand({ type: 'stop', owner: 'france', units: [1], extra: 'x' }, 'france')).toEqual({ type: 'stop', owner: 'france', units: [1] });
});

test('an order for something that does not exist does no harm', () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  const hall = sim.addBuilding('france', 'town_center', 60000, 60000, 0);
  const man = sim.addUnit('france', 'citizen', 20000, 20000);
  const raw = [{ type: 'train', building: hall.id, kind: 'dragon', count: 1 }, { type: 'untrain', building: hall.id, kind: 'dragon' }, { type: 'train', building: 999, kind: 'citizen', count: 1 },
    { type: 'gather', units: [man.id, 999], deposit: 999 }, { type: 'attack', units: [man.id], target: 999 }, { type: 'guard', units: [man.id], ward: man.id }, { type: 'board', units: [man.id], ship: hall.id },
    { type: 'construct', units: [man.id], building: 999, queue: false }, { type: 'deliver', units: [man.id], building: 999 }, { type: 'move', units: [man.id], targets: [] }, { type: 'move', units: [man.id], targets: [[2 ** 30, -(2 ** 30)]] },
    { type: 'wall', units: [man.id], cells: [[2 ** 30, 0]], queue: false }, { type: 'place', building: 'warship', x: 0, z: 0, turns: 0, units: [man.id], queue: false }, { type: 'special', hero: man.id, x: 0.5, z: 1 },
    { type: 'treaty', to: 'france', kind: 'alliance' }, { type: 'trade', to: 'poland', give: 'food', take: 'gold' }, { type: 'make', building: hall.id, resource: 'gold' }, { type: 'roll', building: hall.id, x: 0, z: 0 }, { type: 'unload', units: [man.id], x: 1, z: 1 }];
  for (const one of raw) {
    const command = readCommand({ ...one, owner: 'france' }, 'france');
    if (command) sim.issue(command);
    for (let i = 0; i < 3; i++) expect(() => sim.tick(), JSON.stringify(one)).not.toThrow();
  }
  expect(Number.isInteger(sim.checksum())).toBe(true);
});
