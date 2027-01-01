import { LOCALE } from './i18n';
import { NEWER, NEWEST } from './randomMap';
import { seededRandom } from './random';
import type { Daytime, Season, Weather } from './season';
import { allOf, rivalFor, type Sides } from './sides';
import { PERIODS } from './sim/rules';

/** One game for each day, the same for everybody. */
export interface Daily { day: string; seed: number; sides: Sides; season: Season; time: Daytime; weather: Weather }

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const [FIRST, LENGTH] = [Date.UTC(2026, 0, 1), 86_400_000];
/** Days since the first of January 2026. */
const count = (day: string) => Math.round((Date.parse(`${day}T00:00:00Z`) - FIRST) / LENGTH);
const dayAt = (n: number) => new Date(FIRST + n * LENGTH).toISOString().slice(0, 10);

/** The day where the player is, not in Greenwich. */
export const dayOf = (now: Date): string => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
export const dayName = (day: string): string => new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

export function dailyFor(day: string): Daily {
  const n = count(day);
  const random = seededRandom(n * 104_729 + 5);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
  const { civs } = PERIODS[random() < 0.7 ? 'late' : 'viking'];
  const own = pick(civs);
  // mostly those who were enemies in history
  const rival = random() < 0.6 ? rivalFor(own) : pick(civs.filter((c) => c !== own));
  const third = random() < 0.2 ? pick(civs.filter((c) => c !== own && c !== rival)) : null;
  const month = Number(day.slice(5, 7));
  const season: Season = month === 12 || month < 3 ? 'winter' : 'summer';
  return {
    // straits came in the new year; the days before keep their maps
    day, seed: (n < 365 ? NEWER : NEWEST) + Math.floor(random() * NEWER), season,
    sides: third ? { own, rival, more: [third] } : { own, rival },
    time: pick(['day', 'day', 'day', 'day', 'day', 'evening', 'evening', 'night', 'turn', 'turn'] as const),
    weather: season === 'summer' && random() < 0.3 ? 'showers' : 'fair',
  };
}

/** The daily game that is being played, if the address still fits to it. */
export function dailyIn(search: string, seed: number, sides: Sides): Daily | null {
  const params = new URLSearchParams(search);
  const day = params.get('daily') ?? '';
  if (!DAY.test(day) || Number.isNaN(Date.parse(day)) || params.get('map') !== 'random' || params.has('mode')) return null;
  const daily = dailyFor(day);
  return daily.seed === seed && allOf(daily.sides).join() === allOf(sides).join() ? daily : null;
}

/** Best time for each day that was won, in seconds. */
export type Wins = Record<string, number>;
export const DAILY_KEY = 'rts.daily';
const KEEP = 400;

export function readWins(stored: string | null): Wins {
  try {
    const all: unknown = JSON.parse(stored ?? '{}');
    if (typeof all !== 'object' || all === null) return {};
    return Object.fromEntries(Object.entries(all).filter(([day, time]) => DAY.test(day) && typeof time === 'number' && time > 0));
  } catch { return {}; }
}
/** With this one in it, and whether it is the best so far. */
export function withWin(wins: Wins, day: string, seconds: number): { wins: Wins; best: boolean } {
  const best = !(wins[day]! <= seconds);
  const all = { ...wins, [day]: best ? seconds : wins[day]! };
  return { wins: Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-KEEP)), best };
}
/** Days won one after the other up to today; today may still come. */
export function streak(wins: Wins, today: string): number {
  const n = count(today);
  const from = wins[today] ? n : n - 1;
  let days = 0;
  while (wins[dayAt(from - days)]) days++;
  return days;
}
export function dailyWins(): Wins {
  try { return readWins(localStorage.getItem(DAILY_KEY)); } catch { return {}; }
}
export function rememberWin(day: string, seconds: number): boolean {
  const { wins, best } = withWin(dailyWins(), day, seconds);
  try { localStorage.setItem(DAILY_KEY, JSON.stringify(wins)); } catch { /* only for this visit */ }
  return best;
}
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
