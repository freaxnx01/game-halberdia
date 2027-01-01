/** Places in the bar. */
export const SLOTS = 8;

/** What names of buildings, animals and trees look like. The page shows them, so nothing else may get in, wherever it was dragged from. */
const isName = (item: unknown): item is string => typeof item === 'string' && /^[\w:+|-]{1,60}$/.test(item);

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** The buildings a player wants at hand, kept in the browser. */
export class Favourites {
  items: string[];

  constructor(private readonly store: Store | null, private readonly key: string, start: string[]) {
    this.items = this.load() ?? [...start];
  }

  /** False when it is there already, or when all places are taken. */
  add(item: string): boolean {
    if (!isName(item) || this.items.includes(item) || this.items.length >= SLOTS) return false;
    this.keep([...this.items, item]);
    return true;
  }

  remove(item: string): void {
    this.keep(this.items.filter((i) => i !== item));
  }

  /** Puts it on this place, whether it is new or only moves. */
  drop(item: string, place: number): void {
    if (!isName(item)) return;
    const others = this.items.filter((i) => i !== item);
    others.splice(place, others.length >= SLOTS ? 1 : 0, item);
    this.keep(others);
  }

  private keep(items: string[]): void {
    this.items = items;
    try { this.store?.setItem(this.key, JSON.stringify(items)); } catch { /* only for this visit */ }
  }

  private load(): string[] | null {
    try {
      const saved: unknown = JSON.parse(this.store?.getItem(this.key) ?? 'null');
      return Array.isArray(saved) ? saved.filter(isName).slice(0, SLOTS) : null;
    } catch {
      return null;
    }
  }
}

interface Worker { id: number; x: number; z: number; state: string; jobs: number[] }

/** Who builds when no citizens are chosen: the nearest ones, best those without work, and builders only if there is nobody else. */
export function crewFor(citizens: Worker[], at: { x: number; z: number }, count: number): number[] {
  const rank = (u: Worker) => (u.jobs.length ? 2 : u.state === 'idle' ? 0 : 1);
  const away = (u: Worker) => Math.hypot(u.x - at.x, u.z - at.z);
  const all = [...citizens].sort((a, b) => rank(a) - rank(b) || away(a) - away(b) || a.id - b.id);
  const free = all.filter((u) => !u.jobs.length);
  return (free.length ? free : all).slice(0, count).map((u) => u.id);
}
