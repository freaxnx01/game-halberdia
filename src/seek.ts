import { plain } from './guide';
import type { Civ } from './sim/rules';

/** What can be put on the practice ground: `item` is a kind of unit or building. */
export interface Find { civ: Civ; item: string; name: string; people: string }

/** Everything whose name fits, of all peoples: the own ones first, and what several peoples have only once. Whoever writes the name of a people gets all of it. */
export function seek(words: string, all: Find[], own: Civ, most = 60): Find[] {
  const wanted = plain(words).split(/\s+/).filter(Boolean);
  if (!wanted.length) return [];
  const rank = ({ civ, name, people }: Find): number => {
    const [title, whose] = [plain(name), plain(people)];
    const inName = wanted.filter((w) => title.includes(w));
    if (!wanted.every((w) => title.includes(w) || whose.includes(w))) return -1;
    return (inName.length && title.startsWith(inName[0]!) ? 0 : inName.length ? 2 : 4) + (civ === own ? 0 : 1);
  };
  const found = all.map((find) => ({ find, r: rank(find) })).filter(({ r }) => r >= 0).sort((a, b) => a.r - b.r).map(({ find }) => find);
  const byPeople = wanted.some((w) => all.some((f) => plain(f.people).includes(w)) && !all.some((f) => plain(f.name).includes(w)));
  const seen = new Set<string>();
  return found.filter(({ name }) => byPeople || (!seen.has(name) && seen.add(name))).slice(0, most);
}
