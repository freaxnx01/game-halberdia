import type { Point } from './movement';

export interface RouteLine { from: Point; to: Point; fight: boolean }

/** Lines to draw for units on their way: one for all that have the same number of way points left. */
export function groupRoutes(units: { x: number; z: number; route: { x: number; z: number; fight: boolean }[] }[]): RouteLine[] {
  const groups = new Map<number, typeof units>();
  for (const u of units) if (u.route.length) groups.set(u.route.length, [...(groups.get(u.route.length) ?? []), u]);
  const middle = (points: Point[]): Point => ({ x: points.reduce((s, p) => s + p.x, 0) / points.length, z: points.reduce((s, p) => s + p.z, 0) / points.length });
  return [...groups.values()].flatMap((group) => {
    let from = middle(group);
    return group[0]!.route.map(({ fight }, i) => {
      const line = { from, to: middle(group.map((u) => u.route[i]!)), fight };
      from = line.to;
      return line;
    });
  });
}
