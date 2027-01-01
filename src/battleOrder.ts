import { lineHeading, type Point } from './movement';
import { t } from './i18n';

/** Who is alike in a battle order. */
export const ROLES = { foot: t('Nahkampf'), pike: t('Spiesse'), shot: t('Schützen'), horse: t('Reiter'), engine: t('Geräte'), hero: t('Helden') } as const;
export type Role = keyof typeof ROLES;
export const POSTS = { front: t('vorne'), middle: t('Mitte'), back: t('hinten'), wings: t('Flanken') } as const;
export type Post = keyof typeof POSTS;
export interface BattleOrder { name: string; posts: Record<Role, Post> }

export const USUAL: BattleOrder[] = [
  { name: t('Klassisch'), posts: { foot: 'front', pike: 'front', shot: 'middle', horse: 'wings', engine: 'back', hero: 'middle' } },
  { name: t('Schützen voran'), posts: { foot: 'middle', pike: 'middle', shot: 'front', horse: 'wings', engine: 'back', hero: 'middle' } },
  { name: t('Reitersturm'), posts: { foot: 'middle', pike: 'middle', shot: 'back', horse: 'front', engine: 'back', hero: 'front' } },
];
/** So many of his own a player can keep. */
export const MOST_ORDERS = 4;
const NAME = 24;

export interface Fighter extends Point { role: Role | null; /** Room he needs. */ gap: number }

/** Riders first, for a mounted archer rides at the wings with the others. */
export const roleOf = ({ kind, mounted, engine, hero, peaceful, range, weapon }: { kind: string; mounted: boolean; engine: boolean; hero: boolean; peaceful: boolean; range: number; weapon: string }): Role | null =>
  hero ? 'hero' : peaceful && kind !== 'scout' ? null : engine ? 'engine' : mounted || kind === 'scout' ? 'horse' : range > 1.5 ? 'shot' : weapon === 'pike' ? 'pike' : 'foot';

/**
 * A place for everybody on the line from `left` to `right`, the first row on it. The wings stand beside the others, half on
 * each side, and are as deep as they are; who fights nobody comes last. Within a row everybody keeps to the side he comes from.
 */
export function arrayed(order: BattleOrder, men: readonly Fighter[], left: Point, right: Point): Point[] {
  const width = Math.hypot(right.x - left.x, right.z - left.z);
  if (!width) return men.map(() => ({ ...left }));
  const along = { x: (right.x - left.x) / width, z: (right.z - left.z) / width };
  const heading = lineHeading(left, right);
  const side = (i: number) => men[i]!.x * along.x + men[i]!.z * along.z;
  const at = (across: number, depth: number): Point => ({ x: left.x + along.x * across - Math.sin(heading) * depth, z: left.z + along.z * across - Math.cos(heading) * depth });
  const all = men.map((_, i) => i);
  const postOf = (i: number) => (men[i]!.role ? order.posts[men[i]!.role!] : null);
  const rows = (['front', 'middle', 'back', null] as const).map((post) => all.filter((i) => postOf(i) === post)).filter((row) => row.length);
  let wings = all.filter((i) => postOf(i) === 'wings').sort((a, b) => side(a) - side(b));
  // alone they are no wings
  if (!rows.length) { rows.push(wings); wings = []; }
  const wide = wings.length ? Math.max(...wings.map((i) => men[i]!.gap)) : 0;
  // the wings take a third of the line at most
  const files = wings.length ? Math.max(1, Math.min(Math.ceil(wings.length / 2 / 3), Math.floor(width / 6 / wide))) : 0;
  const inner = wings.length ? Math.max(0, width - 2 * (files * wide + 0.4)) : width;
  const places: Point[] = [];
  let depth = 0;
  for (const row of rows) {
    const gap = Math.max(...row.map((i) => men[i]!.gap));
    const columns = Math.max(1, Math.floor(inner / gap + 1e-6) + 1);
    for (let k = 0; k < row.length; k += columns) {
      const rank = row.slice(k, k + columns).sort((a, b) => side(a) - side(b));
      const between = rank.length > 1 ? Math.min(inner / (rank.length - 1), gap * 1.6) : 0;
      if (depth) depth += gap / 2;
      rank.forEach((i, n) => { places[i] = at(width / 2 + (n - (rank.length - 1) / 2) * between, depth); });
      depth += gap / 2;
    }
  }
  const half = Math.ceil(wings.length / 2);
  // beside those who really stand there, not far out at the end of a long line
  const reach = Math.max(0, ...rows.flat().map((i) => Math.abs((places[i]!.x - left.x) * along.x + (places[i]!.z - left.z) * along.z - width / 2)));
  wings.forEach((i, n) => {
    const [sign, k] = n < half ? [-1, n] : [1, n - half];
    places[i] = at(width / 2 + sign * (reach + 0.4 + wide * (0.5 + (k % files))), Math.floor(k / files) * wide);
  });
  return places;
}

/** How wide a line they take without being told. */
export const widthFor = (men: readonly Fighter[]): number => Math.max(2, Math.sqrt(men.length * 2.6) * (men.reduce((sum, m) => sum + m.gap, 0) / Math.max(1, men.length)));

const isOrder = (it: unknown): it is BattleOrder => {
  const o = it as BattleOrder;
  return typeof o?.name === 'string' && o.name.length > 0 && o.name.length <= NAME && typeof o.posts === 'object' && o.posts !== null && (Object.keys(ROLES) as Role[]).every((role) => Object.hasOwn(POSTS, o.posts[role]));
};

/** The orders to choose from, the own ones kept in the browser, and whether simple moves follow them as well. */
export class BattleOrders {
  own: BattleOrder[] = [];
  chosen = 0;
  /** Also without drawing a line. */
  always = false;

  constructor(private readonly store: Pick<Storage, 'getItem' | 'setItem'> | null, private readonly key = 'rts.array') {
    try {
      const saved = JSON.parse(store?.getItem(key) ?? 'null') as { own?: unknown; chosen?: unknown; always?: unknown } | null;
      if (Array.isArray(saved?.own)) this.own = saved.own.filter(isOrder).slice(0, MOST_ORDERS).map(({ name, posts }) => ({ name, posts: Object.fromEntries((Object.keys(ROLES) as Role[]).map((r) => [r, posts[r]])) as Record<Role, Post> }));
      if (Number.isInteger(saved?.chosen)) this.choose(saved!.chosen as number, false);
      this.always = saved?.always === true;
    } catch { /* as at first */ }
  }

  get all(): BattleOrder[] { return [...USUAL, ...this.own]; }
  get now(): BattleOrder { return this.all[this.chosen]!; }
  get isOwn(): boolean { return this.chosen >= USUAL.length; }

  choose(i: number, keep = true): void {
    if (i >= 0 && i < this.all.length) this.chosen = i;
    if (keep) this.keep();
  }

  setAlways(on: boolean): void { this.always = on; this.keep(); }

  /** Changing one of the usual ones makes an own one of it. False if there is no room for one more. */
  set(role: Role, post: Post): boolean {
    if (!this.isOwn) {
      if (this.own.length >= MOST_ORDERS) return false;
      let n = 1;
      while (this.own.some((o) => o.name === t`Eigene ${n}`)) n++;
      this.own.push({ name: t`Eigene ${n}`, posts: { ...this.now.posts } });
      this.chosen = this.all.length - 1;
    }
    this.now.posts[role] = post;
    this.keep();
    return true;
  }

  rename(name: string): void {
    const clean = name.trim().slice(0, NAME);
    if (!this.isOwn || !clean) return;
    this.now.name = clean;
    this.keep();
  }

  remove(): void {
    if (!this.isOwn) return;
    this.own.splice(this.chosen - USUAL.length, 1);
    this.chosen = 0;
    this.keep();
  }

  private keep(): void {
    try { this.store?.setItem(this.key, JSON.stringify({ own: this.own, chosen: this.chosen, always: this.always })); } catch { /* only for this visit */ }
  }
}
