import { ALL_TECHS, BRANCHES, COLUMNS, TECHS } from './techs';
import { RESEARCH, type BuildingType } from './sim/rules';
import { t } from './i18n';

export interface Card {
  state: 'done' | 'running' | 'open' | 'locked' | 'never';
  /** Running: 0 to 100, how many seconds are left with all that comes before it, and what is being made first. */
  percent: number; left: number; waits: string;
  /** Open, but something is missing. */
  lacks: 'building' | 'resources' | null;
  cost: Partial<Record<string, number>>;
  /** Locked: what has to be known first. */
  first: string | null;
  /** Place on the list of what comes next, from 1; 0 if it is not on it. */
  turn: number;
}
/** "45 s" or "1:20" */
export const clock = (seconds: number): string => (seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
const AGE_NAMES = { 1: t('Mittelalter'), 2: t('Schiesspulver'), 3: t('Revolutionen'), 4: t('Industrie') } as const;
interface Texts { building(type: BuildingType): string; price(cost: Record<string, number>): string }

/** Overview of all progress, above the running game. A click on a card starts it in the right building, a click on a running one calls it off. */
export class TechTree {
  private readonly box = document.getElementById('tree')!;
  private readonly button = document.getElementById('opentree')!;
  private shown = '';

  constructor(private readonly texts: Texts, private readonly pick: (kind: string) => void, private readonly sooner: (kind: string) => void) {
    this.button.addEventListener('click', () => { this.button.blur(); this.toggle(); });
    // the cards are made anew all the time, so the box listens
    this.box.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-close]')) return this.toggle(false);
      const front = target.closest<HTMLElement>('[data-sooner]')?.dataset.sooner;
      if (front) return this.sooner(front);
      const kind = target.closest<HTMLElement>('[data-tech], [data-off]');
      const wanted = kind?.dataset.tech ?? kind?.dataset.off;
      if (wanted) this.pick(wanted);
    });
  }

  get isOpen(): boolean { return !this.box.hidden; }

  toggle(open = this.box.hidden === true): void {
    this.box.hidden = !open;
    this.shown = '';
    this.button.setAttribute('aria-expanded', String(open));
  }

  update(cardOf: (kind: string) => Card): void {
    if (!this.isOpen) return;
    const cards = new Map(ALL_TECHS.map((kind) => [kind, cardOf(kind)]));
    const seen = (kind: string | null | undefined): kind is string => !!kind && cards.get(kind)!.state !== 'never';
    const offered = [...cards.values()].filter((c) => c.state !== 'never');
    const ages = COLUMNS.filter((_, i) => BRANCHES.some(({ row }) => seen(row[i])));
    const cells = BRANCHES.filter(({ row }) => row.some(seen)).map(({ name, row }) => `<h3>${name}</h3>${ages.map((_, i) => {
      const kind = row[i];
      if (!seen(kind)) return '<div></div>';
      const before = row[i - 1];
      const joined = seen(before) && RESEARCH[kind]!.after === before;
      return `<div${joined ? ` class="joined${cards.get(before)!.state === 'done' ? ' lit' : ''}"` : ''}>${this.card(kind, cards.get(kind)!)}</div>`;
    }).join('')}`).join('');
    const heads = ([1, 2, 3, 4] as const).map((age) => [age, ages.filter((a) => a === age).length] as const).filter(([, n]) => n);
    const next = ALL_TECHS.filter((kind) => cards.get(kind)!.turn).sort((a, b) => cards.get(a)!.turn - cards.get(b)!.turn);
    const list = next.length
      ? `<b>${t('Als Nächstes')}</b><ol>${next.map((kind, i) => `<li>${i ? `<button type="button" data-sooner="${kind}" data-hint="${t('Eins nach vorne')}" aria-label="${t`${TECHS[kind]!.name} vorziehen`}">‹</button>` : ''}<span>${i + 1}. ${TECHS[kind]!.name}</span><button type="button" data-off="${kind}" data-hint="${t('Von der Liste nehmen')}" aria-label="${t`${TECHS[kind]!.name} von der Liste nehmen`}">✕</button></li>`).join('')}</ol>`
      : t('<span>Klicke an, was Du wissen willst. Was noch nicht geht, kommt auf eine Liste und wird der Reihe nach von selbst erforscht.</span>');
    const html = `<header><h2>${t('Fortschritt')}</h2><small>${t`${offered.filter((c) => c.state === 'done').length} von ${offered.length} erforscht`}</small><button type="button" data-close aria-label="${t('Schliessen')}">✕</button></header>`
      + `<div class="next">${list}</div><div class="grid" style="grid-template-columns: auto repeat(${ages.length}, 184px)"><i></i>${heads.map(([age, n]) => `<h4 style="grid-column: span ${n}">${AGE_NAMES[age]}</h4>`).join('')}${cells}</div>`;
    if (html !== this.shown) {
      this.shown = html;
      this.box.innerHTML = html;
    }
    for (const [kind, { left, state }] of cards) if (state === 'running') this.box.querySelector(`[data-tech=${kind}] i`)!.textContent = t`noch ${clock(left)}`;
    for (const [kind, { percent }] of cards) this.box.querySelector<HTMLElement>(`[data-tech=${kind}] .bar`)?.style.setProperty('width', `${percent}%`);
  }

  private card(kind: string, { state, waits, lacks, cost, turn, first }: Card): string {
    const { building, seconds } = RESEARCH[kind]!;
    const { name, hint, icon } = TECHS[kind]!;
    const place = this.texts.building(building);
    const line = turn ? t`${turn}. auf der Liste` : state === 'done' ? t('✓ erforscht') : state === 'running' ? '<i></i>' : lacks === 'building' ? t`${place} fehlt` : this.texts.price(cost as Record<string, number>) || t('kostenlos');
    const more = state === 'done' ? '' : state === 'running' ? t`${waits ? t` Zuerst kommt noch: ${waits}.` : ''} Klick bricht ab, die Kosten kommen zurück.` : t`${first ? t` Zuerst: ${TECHS[first]!.name}.` : ''} Wird erforscht in: ${building === 'barracks' ? t`${place} oder Schmiede` : place}.${turn ? t(' Klick nimmt es von der Liste.') : state === 'locked' || lacks ? t(' Klick setzt es auf die Liste.') : ''}`;
    return `<button type="button" data-tech="${kind}" data-about="tech:${kind}" class="${state}${lacks ? ' lacks' : ''}${waits ? ' waits' : ''}${turn ? ' listed' : ''}" data-name="${name}" data-hint="${hint}${more}"${state === 'open' || state === 'locked' ? ` data-cost='${JSON.stringify(cost)}' data-seconds="${seconds}"` : ''}><svg viewBox="0 0 60 42" aria-hidden="true">${icon}</svg><b>${name}</b><span>${line}</span>${state === 'running' ? '<i class="bar"></i>' : ''}</button>`;
  }
}
