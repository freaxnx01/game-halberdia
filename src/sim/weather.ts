import { TICKS_PER_SECOND } from './rules';

/** Rain puts out burning houses `douse` times faster; guns and cannons need this much of their usual time to load, and horses keep this much of their speed, in percent. */
export const RAIN = { douse: 4, powder: 150, horse: 82 };
/** In a snowstorm or sandstorm everybody sees this much of the usual distance and walks or flies with this much of the usual speed, in percent; `hardy` people know it from home. */
export const GALE = { sight: 60, pace: 80, air: 70, hardy: { snow: ['vikings', 'swiss', 'scots', 'sweden'], sand: ['ottomans'] } };
/** At night people see this much of the usual distance, in percent; a big fire lights up so many map units around it, for everybody; a torch can be seen from so far away, with those next to it. */
export const NIGHT = { sight: 70, /** Without torches. */ dimmed: 50, fire: 4, torch: 18, glow: 1.5 };
/** Day and night in turn, in seconds: a day, then it gets dark, a night, and it gets light again. */
export const HOURS = { day: 300, dusk: 90, night: 210, dawn: 90 };
/** From this darkness on it counts as night. */
export const DARK_FROM = 65;

/** How dark it is at this tick, from 0 (day) over 50 (evening) to 100 (night), and whether it is getting light again. */
export function darknessAt(tick: number): { dark: number; morning: boolean } {
  const { day, dusk, night, dawn } = HOURS;
  const now = tick % ((day + dusk + night + dawn) * TICKS_PER_SECOND);
  const part = (from: number, length: number) => Math.max(0, Math.min(100, Math.floor(((now - from * TICKS_PER_SECOND) * 100) / (length * TICKS_PER_SECOND))));
  const morning = now >= (day + dusk + night / 2) * TICKS_PER_SECOND;
  return { dark: morning ? 100 - part(day + dusk + night, dawn) : part(day, dusk), morning };
}

/** The same for the eye, without steps. `course`: the way of the sun over the sky, from 0 in the middle of dawn to 1 in the middle of dusk. */
export function skyAt(tick: number): { dark: number; morning: boolean; course: number } {
  const { day, dusk, night, dawn } = HOURS;
  const round = day + dusk + night + dawn;
  const now = (tick / TICKS_PER_SECOND) % round;
  const part = (from: number, length: number) => Math.max(0, Math.min(100, ((now - from) * 100) / length));
  const morning = now >= day + dusk + night / 2;
  const since = (morning ? now - round : now) + dawn / 2;
  return { dark: morning ? 100 - part(day + dusk + night, dawn) : part(day, dusk), morning, course: Math.max(0, Math.min(1, since / (dawn / 2 + day + dusk / 2))) };
}

/** One shower in each of these stretches, all in seconds: it begins somewhere in the middle and lasts a while. */
const [STRETCH, EARLIEST, SPREAD, SHORTEST, MORE, FADE] = [300, 90, 90, 55, 45, 8];

/** How hard it rains or storms at this tick, from 0 to 100. Always the same showers, so nothing has to be saved. */
export function rainAt(tick: number): number {
  const stretch = Math.floor(tick / (STRETCH * TICKS_PER_SECOND));
  const start = EARLIEST + ((stretch * 37 + 11) % SPREAD);
  const end = start + SHORTEST + ((stretch * 53 + 7) % MORE);
  const now = tick - stretch * STRETCH * TICKS_PER_SECOND;
  const edge = Math.min(now - start * TICKS_PER_SECOND, end * TICKS_PER_SECOND - now);
  return Math.max(0, Math.min(100, Math.floor((edge * 100) / (FADE * TICKS_PER_SECOND))));
}

/** Seconds of hard rain until everything is soaked, and until it is dry again. */
const [SOAK, DRY] = [45, 150];
/** How wet the ground is at this tick, from 0 to 1; only for the eye. */
export function wetAt(tick: number): number {
  const now = Math.floor(tick / TICKS_PER_SECOND);
  let wet = 0;
  // longer ago it does not matter any more
  for (let s = Math.max(0, now - DRY - 100); s <= now; s++) {
    const hard = rainAt(s * TICKS_PER_SECOND) / 100;
    wet = Math.max(0, Math.min(1, wet + (hard > 0 ? hard / SOAK : -1 / DRY)));
  }
  return wet;
}
