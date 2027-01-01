/** A decorated tree in every village, from the first of December to Epiphany. */
export function hasTree(search: string, today: Date): boolean {
  const wanted = new URLSearchParams(search).get('xmas');
  if (wanted) return wanted !== 'off';
  return today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6);
}
/** Only in the browser: tests must not depend on the day. */
export const isChristmas = 'document' in globalThis && hasTree(location.search, new Date());

/** Place in the village as in the layout, and size of the tree in map units. */
export const TREE_AT = [1.7, 3.3] as const;
export const TREE = { foot: 0.26, top: 2.05, wide: 0.72 };
/** How far the branches reach at this height. */
export const reachAt = (y: number): number => TREE.wide * Math.max(0, (TREE.top - y) / (TREE.top - TREE.foot)) ** 0.9;
/** Where something hangs, winding up the tree. */
export const TRIMMINGS: [number, number, number][] = Array.from({ length: 34 }, (_, i) => {
  const y = TREE.foot + 0.08 + (TREE.top - TREE.foot - 0.35) * (1 - (1 - i / 34) ** 1.25);
  const angle = i * 2.39996;
  return [Math.cos(angle) * reachAt(y) * 1.02, y, Math.sin(angle) * reachAt(y) * 1.02];
});
