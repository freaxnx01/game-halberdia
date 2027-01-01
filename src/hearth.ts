/** How much smoke comes out of a chimney at this moment, from 0 to 1: people light a fire now and then, not all at the same time. */
export function hearthOf(id: number, seconds: number, share: number): number {
  const round = 64 + (id % 7) * 9;
  const at = (seconds / round + id * 0.618) % 1;
  if (at >= share) return 0;
  return Math.min(1, at / 0.07, (share - at) / 0.1);
}
/** What part of the time a fire burns: more in the evening, and most of all in winter. */
export const shareOf = (isCold: boolean, dark: number): number => Math.min(0.85, (isCold ? 0.55 : 0.26) + 0.3 * Math.min(1, dark));
