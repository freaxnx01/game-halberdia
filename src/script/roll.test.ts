import { expect, test } from 'vitest';
import { Orders } from './orders';
import { SCALE } from '../sim/rules';
import { Sim, type Terrain } from '../sim/sim';

const at = (n: number) => Math.round(n * SCALE);
const hilly: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [], hills: [{ x: 0, z: 0, top: at(1.5), r: at(6), height: at(1.5) }] };

test('a script lets burning balls roll, but only downhill', () => {
  const sim = new Sim(hilly);
  const ball = sim.addBuilding('england', 'fireball', at(3), 0, 0);
  const orders = new Orders(sim, hilly as never);
  expect(orders.roll([ball.id], { x: -9, z: 0 })).toBe(false);
  expect(orders.roll([999], { x: 9, z: 0 })).toBe(false);
  expect(orders.roll([ball.id, ball.id], { x: 9, z: 0 })).toBe(true);
  sim.tick();
  expect(sim.buildings.has(ball.id)).toBe(false);
  expect(sim.rollers).toHaveLength(1);
});
