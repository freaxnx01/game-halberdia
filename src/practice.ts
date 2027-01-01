import type { BuildingType, Civ } from './sim/rules';
import { ALL_CIVS, GRID, isBoat, isHero, isPeaceful, SCALE, TRAINING } from './sim/rules';
import type { Sim } from './sim/sim';

/** A piece of the ready-made castle, in map units from its middle. */
interface Piece { type: BuildingType; x: number; z: number; turns: number }
const HALF = 4;

/** Walls all around with towers at the corners and beside the gate, town centre and barracks inside. The gate looks west. */
export function castle(): Piece[] {
  const pieces: Piece[] = [];
  for (let i = -HALF; i <= HALF; i++) {
    for (let k = -HALF; k <= HALF; k++) {
      if (Math.max(Math.abs(i), Math.abs(k)) !== HALF) continue;
      const atGate = i === -HALF && (k === 0 || k === 1);
      if (atGate) continue;
      const isTower = (Math.abs(i) === HALF && Math.abs(k) === HALF) || (i === -HALF && (k === -1 || k === 2));
      pieces.push({ type: isTower ? 'tower' : 'wall', x: i, z: k, turns: 0 });
    }
  }
  pieces.push({ type: 'gate', x: -HALF, z: 0.5, turns: 0 }, { type: 'town_center', x: 1.5, z: -1.5, turns: 0 }, { type: 'barracks', x: 1.5, z: 2, turns: 0 });
  return pieces;
}

/** Does the whole castle fit here? Simulation steps. */
export const castleFits = (sim: Sim, civ: Civ, x: number, z: number): boolean =>
  castle().every((p) => sim.canPlace(civ, p.type, x + p.x * SCALE, z + p.z * SCALE, p.turns));

/** Nearest place to a point where it fits. */
export function castleSpot(sim: Sim, civ: Civ, near: { x: number; z: number }, reach = 24): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null;
  let bestAway = Infinity;
  for (let i = -reach; i <= reach; i++) {
    for (let k = -reach; k <= reach; k++) {
      const [x, z] = [near.x + i * 2 * GRID, near.z + k * 2 * GRID];
      const away = i * i + k * k;
      if (away >= bestAway || !castleFits(sim, civ, x, z)) continue;
      best = { x, z };
      bestAway = away;
    }
  }
  return best;
}

export function buildCastle(sim: Sim, civ: Civ, x: number, z: number): void {
  for (const p of castle()) sim.addBuilding(civ, p.type, x + p.x * SCALE, z + p.z * SCALE, p.turns);
}

/** So few peoples have it that it counts as their own. */
const RARE = 5;
/** The heroes of all peoples and what only a few of them have, as `people|kind`. */
export function specials(boats: boolean): string[] {
  const having = (kind: string) => ALL_CIVS.filter((civ) => TRAINING[civ][kind]).length;
  const own = (kind: string) => isHero(kind) || kind === 'guard' || (!isPeaceful(kind) && having(kind) <= RARE);
  const all = ALL_CIVS.flatMap((civ) => Object.keys(TRAINING[civ]).filter((kind) => own(kind) && (boats || !isBoat(kind))).map((kind) => `${civ}|${kind}`));
  const hero = (item: string) => Number(isHero(item.split('|')[1]!));
  return all.sort((a, b) => hero(b) - hero(a));
}
