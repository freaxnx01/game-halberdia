import { ENGINES } from './sim/opponent';
import { isBoat, isHero, isWorker, type Civ } from './sim/rules';

export interface Rank { kind: string; /** On the map, and in houses or on ships besides. */ ids: number[]; inside: number; /** All of them together, in percent. */ health: number }
interface Man { id: number; owner: Civ; kind: string; health: number; aboard?: Man[] }

/** Citizens, the hero, soldiers, engines, ships. */
const place = (kind: string) => (kind === 'citizen' ? 0 : isHero(kind) ? 1 : ENGINES.includes(kind) || kind === 'siege_tower' ? 3 : isBoat(kind) ? 4 : isWorker(kind) ? 0 : 2);

/** Whom this side has, and how many of each: the most numerous first within their class. */
export function musterOf(sim: { units: Map<number, Man>; buildings: Map<number, { owner: Civ; aboard?: Man[] }> }, owner: Civ, full: (kind: string) => number): Rank[] {
  const ranks = new Map<string, { ids: number[]; inside: number; health: number }>();
  const count = (u: Man, inside: boolean) => {
    if (u.owner !== owner) return;
    const rank = ranks.get(u.kind) ?? { ids: [], inside: 0, health: 0 };
    ranks.set(u.kind, rank);
    if (inside) rank.inside++;
    else rank.ids.push(u.id);
    rank.health += u.health / Math.max(1, full(u.kind));
  };
  for (const u of sim.units.values()) { count(u, false); for (const p of u.aboard ?? []) count(p, true); }
  for (const b of sim.buildings.values()) for (const p of b.aboard ?? []) count(p, true);
  return [...ranks].map(([kind, r]) => ({ kind, ids: r.ids, inside: r.inside, health: Math.min(100, Math.round((100 * r.health) / (r.ids.length + r.inside))) }))
    .sort((a, b) => place(a.kind) - place(b.kind) || b.ids.length + b.inside - a.ids.length - a.inside || (a.kind < b.kind ? -1 : 1));
}
