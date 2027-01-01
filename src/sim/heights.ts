/** A round hill, all in simulation steps: flat up to `top` from its middle, level ground from `r` on. */
export interface Hill { x: number; z: number; top: number; r: number; height: number }

/** Height of the ground, a whole number. Only uses arithmetic that is the same in every browser. */
export function heightAt(hills: readonly Hill[], x: number, z: number): number {
  let best = 0;
  for (const h of hills) {
    const [dx, dz] = [x - h.x, z - h.z];
    const square = dx * dx + dz * dz;
    if (square >= h.r * h.r) continue;
    const part = Math.min(1, (h.r - Math.sqrt(square)) / (h.r - h.top));
    best = Math.max(best, Math.round(h.height * part * part * (3 - 2 * part)));
  }
  return best;
}
