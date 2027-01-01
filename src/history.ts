import { SCALE } from './sim/rules';
import type { Sim } from './sim/sim';

type Thing = ReturnType<Sim['things']>[number];
/** One stroke of the player: what came and what went. */
interface Stroke { added: Thing[]; removed: Thing[] }
const MOST = 60;

/** Undo and redo for the creative mode. Compares the map before and after each change, whatever it was. */
export class History {
  private readonly past: Stroke[] = [];
  private readonly future: Stroke[] = [];
  private open = false;

  constructor(private readonly sim: Sim, private readonly takeOut: (id: number) => void) {}

  /** Everything until the next call belongs together: a wall, or a wood painted with the mouse. */
  begin(): void { this.open = false; }

  record(change: () => void): void {
    const before = new Map(this.sim.things().map((t) => [t.it.id, t]));
    change();
    const after = this.sim.things();
    const now = new Set(after.map((t) => t.it.id));
    const added = after.filter((t) => !before.has(t.it.id));
    const removed = [...before.values()].filter((t) => !now.has(t.it.id));
    if (!added.length && !removed.length) return;
    this.future.length = 0;
    if (!this.open) this.past.push({ added: [], removed: [] });
    this.open = true;
    const stroke = this.past.at(-1)!;
    // what came and went within one stroke never was
    stroke.removed.push(...removed.filter((t) => !stroke.added.includes(t) && !stroke.added.some((a) => a.it.id === t.it.id)));
    stroke.added = [...stroke.added.filter((t) => now.has(t.it.id)), ...added];
    if (this.past.length > MOST) this.past.shift();
  }

  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }

  undo(): boolean { return this.turn(this.past, this.future, 'added', 'removed'); }
  redo(): boolean { return this.turn(this.future, this.past, 'removed', 'added'); }

  private turn(from: Stroke[], to: Stroke[], out: keyof Stroke, back: keyof Stroke): boolean {
    this.open = false;
    const stroke = from.pop();
    if (!stroke) return false;
    // as they are now: a house may have been damaged, a sheep has wandered
    const now = new Map(this.sim.things().map((t) => [t.it.id, t]));
    stroke[out] = stroke[out].map((t) => now.get(t.it.id) ?? t);
    for (const { it } of stroke[out]) this.takeOut(it.id);
    stroke[back] = stroke[back].filter((thing) => !this.isTaken(thing));
    for (const thing of stroke[back]) this.sim.putBack(thing);
    to.push(stroke);
    return true;
  }

  /** Has somebody else built there since? What is older was there before as well. */
  private isTaken(thing: Thing): boolean {
    const own = areaOf(thing);
    if (!own) return false;
    return this.sim.things().some((other) => {
      const area = other.it.id > thing.it.id && (other.sort !== 'deposit' || thing.sort !== 'deposit') ? areaOf(other) : null;
      return area !== null && Math.abs(area.x - own.x) < area.w + own.w - TOUCH && Math.abs(area.z - own.z) < area.d + own.d - TOUCH;
    });
  }
}

/** Neighbours in a wall reach into each other a little. */
const TOUCH = 0.3 * SCALE;
/** The ground that something takes, as half sizes; people and animals make room. */
function areaOf({ sort, it }: Thing): { x: number; z: number; w: number; d: number } | null {
  if (sort === 'building') return { x: it.x, z: it.z, w: it.halfX, d: it.halfZ };
  if (sort === 'ornament') return { x: it.x, z: it.z, w: it.w / 2, d: it.d / 2 };
  return sort === 'deposit' && it.source !== 'hunt' && !it.farm ? { x: it.x, z: it.z, w: it.r, d: it.r } : null;
}
