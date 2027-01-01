import { readCustom } from './custom';
import { readPlan } from './plan';
import type { Daytime, Season, Weather } from './season';
import { allOf, readSides, type Sides } from './sides';
import type { Start } from './era';
import type { Play } from './siege';
import type { Age } from './sim/rules';
import type { MapSize, WaterMap } from './water';

/** Everything that can be chosen for a new game. */
export interface Setup {
  sides: Sides; season: Season; water: Exclude<WaterMap, 'off'>; time: Daytime; play: Play; weather: Weather; wonder: boolean; from: Age; size: MapSize;
  /** What stands at the beginning, when it is not a whole village. */
  start?: Exclude<Start, 'village'>;
  /** The number of a random map. */
  seed?: number;
  /** A drawn map, see plan.ts. */
  plan?: string;
  /** Other rules than usual, see custom.ts. */
  rules?: string;
}
export interface Template { name: string; setup: Setup }

export const TEMPLATES_KEY = 'rts.templates';
export const MOST_TEMPLATES = 20;
export const LONGEST_TEMPLATE = 30;
const CHOICES = {
  season: ['summer', 'winter'], water: ['lakes', 'river', 'strait', 'pass', 'oasis', 'savanna', 'forest', 'islands', 'moor', 'random', 'drawn'], time: ['day', 'evening', 'night', 'turn'],
  play: ['battle', 'siege', 'storm'], weather: ['fair', 'showers'], from: [1, 2, 3], size: ['small', 'medium', 'large'], wonder: [true, false],
} satisfies Partial<Record<keyof Setup, unknown[]>>;

function readSetup(raw: Record<string, unknown> | null | undefined): Setup | null {
  if (typeof raw !== 'object' || raw === null) return null;
  for (const [key, allowed] of Object.entries(CHOICES)) if (!(allowed as unknown[]).includes(raw[key])) return null;
  const wanted = raw.sides as Partial<Sides> | null;
  if (!wanted || typeof wanted !== 'object') return null;
  const names = [wanted.own, wanted.rival, ...(Array.isArray(wanted.more) ? wanted.more : [])].join('|');
  const sides = readSides('', names);
  if (allOf(sides).join('|') !== names) return null;
  const plan = typeof raw.plan === 'string' && readPlan(raw.plan) ? raw.plan : undefined;
  if (raw.water === 'drawn' && !plan) return null;
  const { season, water, time, play, weather, wonder, from, size, seed, rules, start } = raw as unknown as Setup;
  return {
    sides, season, water, time, play, weather, wonder, from, size,
    ...(start === 'centre' || start === 'nothing' ? { start } : {}),
    ...(Number.isInteger(seed) && seed! > 0 && seed! < 10_000_000 ? { seed } : {}), ...(plan ? { plan } : {}), ...(typeof rules === 'string' && readCustom(rules) ? { rules } : {}),
  };
}

export function readTemplates(text: string | null): Template[] {
  try {
    const all: unknown = JSON.parse(text ?? '[]');
    return (Array.isArray(all) ? all : []).flatMap((one) => {
      const setup = readSetup(one?.setup);
      return setup && typeof one.name === 'string' && one.name && one.name.length <= LONGEST_TEMPLATE ? [{ name: one.name, setup }] : [];
    }).slice(0, MOST_TEMPLATES);
  } catch { return []; }
}

/** What the player likes to play, under names of their own, kept in the browser. */
export class Templates {
  constructor(private readonly store: Pick<Storage, 'getItem' | 'setItem'> | null) {}

  list(): Template[] {
    try { return readTemplates(this.store?.getItem(TEMPLATES_KEY) ?? null); } catch { return []; }
  }
  /** False when there is no room; the same name is written over. */
  put(name: string, setup: Setup): boolean {
    const all = this.list();
    const old = all.find((t) => t.name === name);
    if (old) old.setup = setup;
    else if (all.length >= MOST_TEMPLATES) return false;
    else all.push({ name, setup });
    return this.keep(all);
  }
  remove(name: string): void { this.keep(this.list().filter((t) => t.name !== name)); }

  private keep(all: Template[]): boolean {
    if (!this.store) return false;
    try { this.store.setItem(TEMPLATES_KEY, JSON.stringify(all)); return true; } catch { return false; }
  }
}
