import { FORTIFICATIONS, WALKABLE, type BuildingType } from './sim/rules';

/** A patch of light on the ground, longer than wide, pointing away from the wall. */
export interface Spot { x: number; z: number; r: number; long: number; turn: number; strength: number; /** 0 a low fire, 1 many candles. */ warm: number }

/** From 0 to 1, always the same for this building. */
function whim(id: number, salt: number): number {
  let t = Math.imul(id * 73_856 + salt * 19_349_663 + 11, 0x5bd1e995);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
}
const DARK: BuildingType[] = [...FORTIFICATIONS, 'fort', 'keep', 'tower', 'towngate', ...WALKABLE, 'bridge', 'powder', 'petard', 'fireball', 'lighthouse'];

/** Where the windows of a building throw their light at night. Somebody is up here, there it is dark already. */
export function windowLight({ id, type, x, z, halfX, halfZ }: { id: number; type: BuildingType; x: number; z: number; halfX: number; halfZ: number }): Spot[] {
  if (DARK.includes(type)) return [];
  // a tent has one lantern
  if (type === 'settlement') return [{ x: x + halfX * (whim(id, 1) - 0.5) * 0.5, z: z + halfZ + 0.02, r: 0.6, long: 0.7, turn: 0, strength: 0.24, warm: 0.2 }];
  const spots: Spot[] = [];
  for (let side = 0; side < 4; side++) {
    const turn = (side * Math.PI) / 2;
    const [out, along] = side % 2 ? [halfX, halfZ] : [halfZ, halfX];
    const windows = Math.max(1, Math.round((along * 2) / 0.8));
    for (let i = 0; i < windows; i++) {
      const own = (n: number) => whim(id, side * 97 + i * 13 + n);
      // the front, which one sees, is dark less often
      if (own(1) < (side < 2 ? 0.45 : 0.6) && !(side === 0 && i === 0)) continue;
      const place = ((i + 0.5) / windows - 0.5) * 2 * along + (own(2) - 0.5) * 0.35;
      const far = out + 0.05 + own(3) * 0.12;
      const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
      spots.push({
        x: x + sin * far + cos * place, z: z + cos * far - sin * place, turn, r: 0.34 + own(4) * 0.3, long: 0.5 + own(5) * 0.55,
        strength: 0.1 + own(6) ** 1.5 * (type === 'town_center' ? 0.32 : 0.26), warm: own(7),
      });
    }
  }
  return spots;
}
