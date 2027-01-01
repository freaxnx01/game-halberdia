import { RESEARCH } from './sim/rules';

/** What has to be known before; the first age of a tech needs the step into that age. */
const needsOf = (kind: string): string[] => {
  const { after, from } = RESEARCH[kind]!;
  return [...new Set([...(after ? [after] : []), ...((from ?? 1) > 1 ? ['gunpowder'] : []), ...((from ?? 1) > 2 ? ['revolution'] : []), ...((from ?? 1) > 3 ? ['industry'] : [])])];
};

/** What stands in its way first, null when nothing does. */
export const firstNeeded = (kind: string, done: (kind: string) => boolean): string | null => needsOf(kind).find((k) => !done(k)) ?? null;

/** The list with this one at its end, and before it all that it needs. `has`: known already, or being researched. */
export function withNeeds(list: readonly string[], kind: string, has: (kind: string) => boolean): string[] {
  const all = [...list];
  const add = (k: string) => {
    if (has(k) || all.includes(k)) return;
    needsOf(k).forEach(add);
    all.push(k);
  };
  add(kind);
  return all;
}

/** Without this one and all that would need it. */
export function without(list: readonly string[], kind: string): string[] {
  const gone = new Set([kind]);
  for (let before = 0; before !== gone.size;) {
    before = gone.size;
    for (const k of list) if (needsOf(k).some((n) => gone.has(n))) gone.add(k);
  }
  return list.filter((k) => !gone.has(k));
}

/** One place further to the front; what it needs goes ahead of it. */
export function earlier(list: readonly string[], kind: string): string[] {
  const before = list[list.indexOf(kind) - 1];
  const all = before && needsOf(kind).includes(before) ? earlier(list, before) : [...list];
  const i = all.indexOf(kind);
  if (i > 0 && !needsOf(kind).includes(all[i - 1]!)) [all[i - 1], all[i]] = [all[i]!, all[i - 1]!];
  return all;
}
