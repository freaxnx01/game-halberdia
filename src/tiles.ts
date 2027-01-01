import { isHero, isPeaceful } from './sim/rules';

interface Shown { id: number; civ: string; kind: string; health: number; full: number }
export interface Tile { civ: string; kind: string; count: number; /** Health of all of them together. */ percent: number }

/** One picture for every kind that is selected. */
export function tilesOf(units: readonly Shown[]): Tile[] {
  const kinds = new Map<string, { civ: string; kind: string; count: number; health: number; full: number }>();
  for (const { civ, kind, health, full } of units) {
    const sum = kinds.get(`${civ}|${kind}`) ?? { civ, kind, count: 0, health: 0, full: 0 };
    kinds.set(`${civ}|${kind}`, { ...sum, count: sum.count + 1, health: sum.health + Math.max(0, health), full: sum.full + full });
  }
  const rank = (kind: string) => (isHero(kind) ? 0 : isPeaceful(kind) ? 2 : 1);
  return [...kinds.values()]
    .sort((a, b) => rank(a.kind) - rank(b.kind) || a.kind.localeCompare(b.kind))
    .map(({ civ, kind, count, health, full }) => ({ civ, kind, count, percent: Math.max(5, Math.round((100 * health) / full)) }));
}

interface Size { width: number; height: number }
const GAP = 8;

/** Above what it explains, but always on the screen. */
export function placeHint(target: Size & { left: number; top: number }, hint: Size, screen: Size): { left: number; top: number } {
  const above = target.top - hint.height - GAP;
  return {
    left: Math.max(GAP, Math.min(screen.width - hint.width - GAP, target.left + target.width / 2 - hint.width / 2)),
    top: above >= GAP ? above : target.top + target.height + GAP,
  };
}
