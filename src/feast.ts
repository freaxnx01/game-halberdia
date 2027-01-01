import { seededRandom } from './random';

/** After a victory: seconds of joy, and how long one rocket can be seen. */
export const FEAST = 30;
export const ROCKET = 3;
const RISE = 1.1;

/** When and where rockets go up, map units from the middle of the picture. Without gunpowder there are only a few burning arrows. */
export function launches(powder: boolean): { at: number; x: number; z: number }[] {
  const random = seededRandom(1386);
  const [count, every] = powder ? [26, 1] : [6, 1.6];
  return Array.from({ length: count }, (_, i) => {
    const [turn, out] = [i * 2.4 + random(), 2 + random() * 6];
    return { at: 0.4 + i * every + random() * 0.5 * every, x: Math.cos(turn) * out, z: Math.sin(turn) * out };
  });
}

/** How high somebody jumps now, in map units. */
export function hop(id: number, seconds: number): number {
  const strength = Math.min(1, seconds / 0.8, (FEAST - seconds) / 6);
  if (strength <= 0) return 0;
  const [own, pace] = [(id * 0.618) % 1, 5.5 + ((id * 7) % 5) * 0.4];
  // a few jumps, then a rest
  if ((seconds * 0.35 + own) % 1 > 0.7) return 0;
  return strength * 0.13 * Math.max(0, Math.sin(seconds * pace + own * 6.3));
}

/** A rocket at this age: how high it is or where it burst, how far the sparks are out and have fallen, how bright they are. */
export function rocketAt(age: number): { height: number; sparks: number; drop: number; light: number } {
  const up = Math.min(1, age / RISE);
  const since = Math.max(0, age - RISE);
  const part = Math.min(1, since / (ROCKET - RISE));
  return { height: 6.2 * (1 - (1 - up) ** 2), sparks: 2.4 * (1 - (1 - part) ** 3), drop: 0.75 * since * since, light: age < RISE ? 1 : 1 - part ** 1.5 };
}
