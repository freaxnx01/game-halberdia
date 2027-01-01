import { t } from './i18n';
import type { Sim } from './sim/sim';
import { isHero, type Civ } from './sim/rules';
import { HAS_REINDEER } from './layout';

/** Counts what stands on the map: `house`, `cow`, `wood`, `citizen`, and `people` for everybody on foot or horse. */
export type Counts = Record<string, number>;
export interface Goal { id: string; name: string; needs: [what: string, many: number, words: string][]; water?: true; season?: 'summer' | 'winter' }

/** Things to do in the creative mode, easy ones first. Everything counts that was not there at the start. */
export const GOALS: Goal[] = [
  { id: 'trees', name: t('Ein kleiner Wald'), needs: [['wood', 15, t('Bäume')]] },
  { id: 'homes', name: t('Ein Zuhause für alle'), needs: [['house', 3, t('Häuser')], ['well', 1, t('Brunnen')]] },
  { id: 'farm', name: t('Auf dem Bauernhof'), needs: [['farm', 1, t('Feld')], ['cow', 3, t('Kühe')], ['haystack', 2, t('Heuhaufen')]] },
  { id: 'garden', name: t('Blumengarten'), needs: [['flowers', 6, t('Blumen')], ['fence', 4, t('Zäune')]], season: 'summer' },
  { id: 'snowmen', name: t('Schneemänner bauen'), needs: [['snowman', 3, t('Schneemänner')]], season: 'winter' },
  { id: 'flock', name: t('Eine Schafherde'), needs: [['sheep', 10, t('Schafe')], ['dog', 1, t('Hund')]] },
  { id: 'zoo', name: t('Alle Tiere'), needs: [['hen', 2, t('Hühner')], ['cat', 1, t('Katze')], ['deer', 3, HAS_REINDEER ? t('Rentiere') : t('Hirsche')], ['boar', 1, t('Wildschwein')], ['cow', 1, t('Kuh')], ['dog', 1, t('Hund')]] },
  { id: 'harbour', name: t('Am Wasser'), needs: [['dock', 1, t('Dock')], ['fishing_boat', 2, t('Fischerboote')], ['transport', 1, t('grosses Schiff')]], water: true },
  { id: 'castle', name: t('Eine richtige Burg'), needs: [['tower', 4, t('Türme')], ['wall', 12, t('Mauern')], ['gate', 1, t('Tor')]] },
  { id: 'feast', name: t('Dorffest'), needs: [['people', 25, t('Leute')], ['christmas_tree', 1, t('geschmückter Baum')], ['hero', 1, t('Held')]] },
  { id: 'army', name: t('Die grosse Parade'), needs: [['soldiers', 30, t('Soldaten')], ['barracks', 1, t('Kaserne')]] },
  { id: 'town', name: t('Eine ganze Stadt'), needs: [['house', 12, t('Häuser')], ['wood', 40, t('Bäume')], ['people', 50, t('Leute')]] },
];

export function countAll(sim: Sim, civ: Civ, isSoldier: (kind: string) => boolean): Counts {
  const counts: Counts = {};
  const add = (what: string) => { counts[what] = (counts[what] ?? 0) + 1; };
  for (const { sort, it } of sim.things()) {
    if ('owner' in it && it.owner !== civ) continue;
    if (sort === 'building') add(it.type === 'towngate' ? 'gate' : it.type);
    else if (sort === 'deposit') {
      if (it.source !== 'farm') add(it.source === 'hunt' ? it.key.split(':')[0]! : it.source);
    }
    else if (sort === 'ornament') add(it.name === 'fountain' ? 'well' : it.name);
    else if (sort === 'paving') add('paving');
    else if (sort === 'pet') add(it.kind);
    else {
      add(it.kind);
      if (isHero(it.kind) && it.kind !== 'hero') add('hero');
      add('people');
      if (isSoldier(it.kind)) add('soldiers');
    }
  }
  return counts;
}

export interface Step { words: string; have: number; need: number }
export interface Open { id: string; name: string; steps: Step[] }

/** Which goals are open, and which have just been reached. What is reached stays reached. */
export class Goals {
  readonly won: string[];
  private readonly base: Counts;
  readonly all: Goal[];

  constructor(start: Counts, { water, winter }: { water: boolean; winter: boolean }, saved?: { won: string[]; base: Counts }) {
    this.base = saved?.base ?? start;
    this.won = [...(saved?.won ?? [])];
    this.all = GOALS.filter((g) => (water || !g.water) && (!g.season || (g.season === 'winter') === winter));
  }

  save(): { won: string[]; base: Counts } { return { won: this.won, base: this.base }; }

  update(now: Counts): { open: Open[]; reached: Goal[] } {
    const reached: Goal[] = [];
    const open: Open[] = [];
    for (const goal of this.all) {
      if (this.won.includes(goal.id)) continue;
      const steps = goal.needs.map(([what, need, words]) => ({ words, need, have: Math.min(need, Math.max(0, (now[what] ?? 0) - (this.base[what] ?? 0))) }));
      if (steps.every((s) => s.have >= s.need)) {
        this.won.push(goal.id);
        reached.push(goal);
      } else open.push({ id: goal.id, name: goal.name, steps });
    }
    return { open, reached };
  }
}

const SHOWN = 3;
/** What one of the townspeople wishes for, and what the place is called by now. */
export interface Asked { rank: string; granted: number; next: number | null; wish: { says: string; words: string; have: number; need: number; image: string } | null }
const plain = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The list in the corner, with a star for each goal. */
export class GoalCard {
  private readonly box = document.getElementById('goals')!;
  private text = '';
  private closed = false;

  /** `take`: the thing wished for goes into the hand; `skip`: another wish, please. */
  constructor(on: { take(): void; skip(): void }) {
    this.box.hidden = false;
    this.box.addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-wish]');
      if (button) { button.blur(); return button.dataset.wish === 'take' ? on.take() : on.skip(); }
      if (!(e.target as HTMLElement).closest('button')) return;
      this.closed = !this.closed;
      this.text = '';
    });
  }

  update(open: Open[], won: number, all: number, asked: Asked | null = null): void {
    const w = asked?.wish;
    const town = !asked ? '' : `<section class="wish"><p><span>♥ ${asked.rank}</span><b>${asked.next === null ? asked.granted : `${asked.granted}/${asked.next}`}</b></p>${w && !this.closed ? `<button type="button" data-wish="take" title="${t('In die Hand nehmen')}"><img src="${w.image}" alt=""><q>${plain(w.says)}</q></button><p><span>${plain(w.words)}</span><b>${w.have}/${w.need}</b><button type="button" data-wish="skip" title="${t('Einen anderen Wunsch hören')}">${t('Anderer')}</button></p>` : ''}</section>`;
    const stars = `<span aria-label="${t`${won} von ${all} Sternen`}">${'★'.repeat(won)}<i>${'★'.repeat(all - won)}</i></span>`;
    const html = `<header><h2>${t('Aufgaben')}</h2><button type="button" aria-expanded="${!this.closed}" aria-label="${t`Aufgaben ${this.closed ? t('zeigen') : t('verbergen')}`}">${this.closed ? '▾' : '▴'}</button></header>${stars}${town}${this.closed ? '' : open.slice(0, w ? SHOWN - 1 : SHOWN).map(({ name, steps }) =>
      `<section><h3>${name}</h3>${steps.map(({ words, have, need }) => `<p class="${have >= need ? 'done' : ''}"><span>${have >= need ? '✓ ' : ''}${words}</span><b>${have}/${need}</b></p>`).join('')}</section>`).join('')
      || t('<section><h3>Alles geschafft!</h3><p>Du bist ein Baumeister.</p></section>')}`;
    if (html === this.text) return;
    this.text = html;
    this.box.innerHTML = html;
  }

  /** The new star jumps. */
  cheer(): void {
    this.box.classList.remove('cheer');
    void this.box.offsetWidth; // starts the animation again
    this.box.classList.add('cheer');
  }
}
