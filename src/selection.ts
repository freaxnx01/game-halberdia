export interface Rect { left: number; top: number; right: number; bottom: number }

export function normaliseRect(x0: number, y0: number, x1: number, y1: number): Rect {
  return { left: Math.min(x0, x1), top: Math.min(y0, y1), right: Math.max(x0, x1), bottom: Math.max(y0, y1) };
}

export function inRect(r: Rect, x: number, y: number): boolean {
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

/** Index of the point nearest to (x, y) within `reach` pixels, or -1. */
export function pick(points: { x: number; y: number }[], x: number, y: number, reach: number): number {
  let best = -1;
  let bestDistance = reach;
  points.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= bestDistance) {
      best = i;
      bestDistance = d;
    }
  });
  return best;
}

/** Which units a double click on `clicked` selects: same kind, same side, visible inside `area`. */
export function sameKind<T extends { civ: string; kind: string }>(units: T[], points: { x: number; y: number }[], clicked: T, area: Rect): boolean[] {
  return units.map((u, i) => u.civ === clicked.civ && u.kind === clicked.kind && inRect(area, points[i]!.x, points[i]!.y));
}
