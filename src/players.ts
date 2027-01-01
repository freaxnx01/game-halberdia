import { t } from './i18n';
import { isChosen, type Chosen, isHero, isPeaceful, isWorker, type Civ, type Resource } from './sim/rules';
import { TRADE, type Relation, type Treaty } from './sim/pacts';

/** One line about whoever leads the side. */
export const RULERS: Record<Civ, string> = {
  england: t('König Heinrich V., Sieger von Azincourt 1415'),
  france: t('Jeanne d’Arc, die Jungfrau von Orléans, 1429'),
  swiss: t('Arnold Winkelried, der Sage nach Held von Sempach 1386'),
  habsburg: t('Herzog Leopold III. von Österreich, gefallen bei Sempach 1386'),
  vikings: t('König Harald Hardrada, gefallen bei Stamford Bridge 1066'),
  saxons: t('König Alfred der Grosse von Wessex, 871 bis 899'),
  sweden: t('König Gustav II. Adolf von Schweden, 1611 bis 1632'),
  poland: t('König Władysław II. Jagiełło, vereinte Polen und Litauen, 1386 bis 1434'),
  hussites: t('Jan Žižka, blinder Feldherr, nie besiegt, gestorben 1424'),
  ottomans: t('Sultan Süleyman der Prächtige, 1529 vor Wien'),
  scots: t('König Robert the Bruce, Sieger von Bannockburn 1314'),
  irish: t('Hochkönig Brian Boru, gefallen beim Sieg von Clontarf 1014'),
  picts: t('König Eóganán, gefallen 839 gegen die Wikinger'),
};

/** Who leads in the third age. */
const LATE_RULERS: Partial<Record<Civ, string>> = {
  england: t('Arthur Wellesley, Herzog von Wellington, Sieger von Waterloo 1815'),
  france: t('Napoleon Bonaparte, Kaiser der Franzosen, 1804 bis 1815'),
  habsburg: t('Erzherzog Karl von Österreich, Sieger von Aspern 1809'),
  sweden: t('König Karl XII. von Schweden, Sieger von Narva 1700'),
  swiss: t('Guillaume-Henri Dufour, General der Eidgenossen 1847'),
};
/** And in the fourth. */
const LAST_RULERS: Partial<Record<Civ, string>> = {
  england: t('Garnet Wolseley, Feldmarschall, erneuerte das britische Heer'),
  france: t('Pierre Denfert-Rochereau, Verteidiger von Belfort 1870/71'),
  habsburg: t('Erzherzog Albrecht von Österreich, Sieger von Custozza 1866'),
  sweden: t('König Oscar II. von Schweden, 1872 bis 1907'),
  swiss: t('Henri Guisan, Offizier seit 1894, General erst 1939'),
};
const CHOSEN_RULERS: Record<Chosen, string> = {
  wallace: t('William Wallace, Sieger von Stirling Bridge 1297'),
  tell: t('Wilhelm Tell, der Sage nach Armbrustschütze aus Uri, um 1307'),
  bubenberg: t('Adrian von Bubenberg, Verteidiger von Murten 1476'),
  royaume: t('Catherine Cheynel, genannt Mère Royaume, Genf 1602'),
};
export const rulerOf = (civ: Civ, kind: string): string => (isChosen(kind) ? CHOSEN_RULERS[kind] : (kind === 'marshal' && LATE_RULERS[civ]) || (kind === 'general' && LAST_RULERS[civ]) || RULERS[civ]);

interface Person { owner: string; kind: string }
export interface Count { citizens: number; soldiers: number; hero: boolean }

/** Who of this side can be seen. Boats without weapons are neither citizens nor soldiers. */
export function countOf<T extends Person>(units: Iterable<T>, civ: Civ, sees: (unit: T) => boolean): Count {
  const count: Count = { citizens: 0, soldiers: 0, hero: false };
  for (const unit of units) {
    if (unit.owner !== civ || !sees(unit)) continue;
    if (isWorker(unit.kind)) count.citizens++;
    else if (!isPeaceful(unit.kind)) count.soldiers++;
    if (isHero(unit.kind)) count.hero = true;
  }
  return count;
}

/** How a side stands to the player. Missing for the own side, and where nobody can answer. */
export interface Dealings {
  relation: Relation;
  /** Seconds until a truce is over. */
  left: number | null;
  /** What it offers, and what it has been offered. */
  offers: Treaty | null;
  asked: Treaty | null;
  /** Is a common enemy known, so that an ally can be asked to attack him together? */
  target: boolean;
  /** Which stores have enough for a gift. */
  rich: Resource[];
}

export interface Player {
  civ: Civ;
  name: string;
  hero: string;
  /** One line about whoever leads the side now. */
  ruler: string;
  picture: string;
  colour: string;
  /** Pictures of the banner as a shield. */
  arms: string;
  own: boolean;
  beaten: boolean;
  /** What is known: label and value. */
  facts: [label: string, value: string][];
  dealings: Dealings | null;
}

export type Deal = { do: 'call'; where: Call } | { do: 'treaty'; kind: Relation } | { do: 'decline' } | { do: 'tribute'; resource: Resource } | { do: 'trade'; give: Resource; take: Resource };
/** What an ally is asked for: to come to the own village, or to attack the enemy together. */
export type Call = 'home' | 'enemy';
/** What a gift is worth. */
export const TRIBUTE = 100;

const OFFERED: Record<Treaty, string> = { truce: t('Waffenruhe'), alliance: t('Bündnis') };
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** How it feels, in words; the numbers are from the computer player. */
export function moodName(score: number, relation: Relation = 'war'): string {
  if (relation === 'alliance') return score < -2 ? t('verletzt, aber treu') : t('treu');
  if (relation === 'truce' && score >= -2 && score < 5) return t('hält sich an die Waffenruhe');
  return score < -2 ? t('feindselig') : score < 0 ? t('überheblich') : score < 1 ? t('abweisend') : score < 2 ? t('abwartend') : score < 5 ? t('offen für eine Waffenruhe') : t('offen für ein Bündnis');
}

/** The mark below the picture. */
export function markOf({ dealings, beaten }: Pick<Player, 'dealings' | 'beaten'>): { text: string; asks: boolean } | null {
  if (!dealings || beaten) return null;
  if (dealings.offers) return { text: t('Angebot'), asks: true };
  if (dealings.relation === 'war') return null;
  return { text: dealings.relation === 'alliance' ? t('Bündnis') : t`Ruhe ${clock(dealings.left ?? 0)}`, asks: false };
}

/** Which buttons there are, the ones that matter most first. */
export function dealsOf({ relation, offers, asked, target, rich }: Dealings): { text: string; deal: Deal; off?: boolean; sure?: boolean }[] {
  const treaty = (kind: Treaty) => (asked === kind ? { text: t('Warten auf Antwort …'), deal: { do: 'treaty', kind } as Deal, off: true } : { text: t`${OFFERED[kind]} anbieten`, deal: { do: 'treaty', kind } as Deal });
  return [
    ...(offers ? [{ text: t`${OFFERED[offers]} annehmen`, deal: { do: 'treaty', kind: offers } as Deal }, { text: t('Ablehnen'), deal: { do: 'decline' } as Deal }] : []),
    ...(relation === 'alliance' ? [
      { text: t('Kommt mir zu Hilfe!'), deal: { do: 'call', where: 'home' } as Deal },
      { text: target ? t('Greift mit mir an!') : t('Greift mit mir an! (Noch kein Feind gefunden)'), deal: { do: 'call', where: 'enemy' } as Deal, off: !target },
    ] : []),
    ...(!offers && relation === 'war' ? [treaty('truce')] : []),
    ...(!offers && relation !== 'alliance' ? [treaty('alliance')] : []),
    ...(relation === 'war' ? [] : [{ text: relation === 'truce' ? t('Krieg erklären') : t('Bündnis brechen'), deal: { do: 'treaty', kind: 'war' } as Deal, sure: true }]),
    ...GIFTS.map(([resource, name]) => ({ text: name, deal: { do: 'tribute', resource } as Deal, off: !rich.includes(resource) })),
  ];
}
interface Spot { x: number; z: number }
interface House extends Spot { owner: Civ; type: string }
const between = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const closest = <T extends Spot>(list: T[], to: Spot): T | undefined => list.reduce<T | undefined>((best, one) => (!best || between(one, to) < between(best, to) ? one : best), undefined);

/** Where an ally is called to: home to where enemies are, or to the middle of the nearest enemy that one knows of. */
export function callTo(where: Call, own: Civ, known: House[], foes: Spot[], common: (civ: Civ) => boolean, near: number): Spot | null {
  const mine = known.filter((b) => b.owner === own);
  const home = mine.find((b) => b.type === 'town_center') ?? mine[0];
  if (!home) return null;
  if (where === 'home') return closest(foes.filter((f) => mine.some((b) => between(b, f) < near)), home) ?? home;
  const theirs = known.filter((b) => b.owner !== own && common(b.owner));
  return closest(theirs.filter((b) => b.type === 'town_center'), home) ?? closest(theirs, home) ?? null;
}

/** Merchants only come where nobody fights. */
export const canTrade = ({ relation }: Dealings): boolean => relation !== 'war';

/** How somebody stands to all the others, friends first. */
export function bondsOf(civ: Civ, civs: readonly Civ[], relation: (a: Civ, b: Civ) => Relation, name: (civ: Civ) => string = (c) => c): [label: string, value: string][] {
  const labels: [Relation, string][] = [['alliance', t('Verbündet mit')], ['truce', t('Waffenruhe mit')], ['war', t('Im Krieg mit')]];
  return labels.flatMap(([kind, label]) => {
    const others = civs.filter((c) => c !== civ && relation(civ, c) === kind).map(name);
    return others.length ? [[label, others.join(', ')] as [string, string]] : [];
  });
}

const GIFTS: [Resource, string][] = [['food', t('Nahrung')], ['wood', t('Holz')], ['gold', t('Gold')], ['stone', t('Stein')]];

/** Round pictures of all sides at the top right. A click opens a card with what is known about them, and to deal with them. */
export class Players {
  private readonly bar = document.getElementById('players')!;
  private readonly card = document.getElementById('player')!;
  private open: Civ | null = null;
  /** What the card shows; its parts are only made anew when they change, or a click would get lost. */
  private shown: Record<string, string> = {};
  /** This has been clicked once and needs a second click. */
  private sure = '';
  /** What the player wants to give in exchange. */
  private give: Resource = 'food';

  constructor(civs: readonly Civ[], private readonly visit: (civ: Civ) => void, private readonly deal: (civ: Civ, deal: Deal) => void, /** To where the own banner is made. */ private readonly paint: () => void) {
    for (const civ of civs) {
      const slot = document.createElement('div');
      const button = Object.assign(document.createElement('button'), { type: 'button' });
      button.dataset.civ = civ;
      button.append(Object.assign(document.createElement('img'), { alt: '' }));
      button.addEventListener('click', () => { button.blur(); this.toggle(civ); });
      slot.append(button, Object.assign(document.createElement('span'), { hidden: true }), Object.assign(document.createElement('img'), { alt: '', className: 'arms' }));
      this.bar.append(slot);
    }
  }

  toggle(civ: Civ | null): void {
    this.open = civ === this.open ? null : civ;
    this.shown = {};
    this.sure = '';
    this.card.hidden = !this.open;
    for (const button of this.bar.querySelectorAll('button')) button.setAttribute('aria-expanded', String(button.dataset.civ === this.open));
  }

  update(players: readonly Player[]): void {
    for (const player of players) {
      const { civ, name, hero, picture, colour, own, beaten } = player;
      const button = this.bar.querySelector<HTMLElement>(`[data-civ=${civ}]`);
      if (!button) continue;
      const image = button.querySelector('img')!;
      if (image.src !== picture) image.src = picture;
      const arms = button.parentElement!.querySelector<HTMLImageElement>('.arms')!;
      if (arms.src !== player.arms) arms.src = player.arms;
      button.style.setProperty('--side', colour);
      button.classList.toggle('beaten', beaten);
      const role = own ? t('Deine Seite') : player.dealings?.relation === 'alliance' ? t('Verbündet') : t('Gegner');
      if (!button.dataset.hint?.startsWith(role)) Object.assign(button.dataset, { name, hint: t`${role}, angeführt von ${hero} – Klick zeigt, was bekannt ist${own ? '' : t(', und lässt Dich verhandeln')}.` });
      const mark = markOf(player);
      button.setAttribute('aria-label', mark ? `${name}, ${mark.text}` : name);
      const label = button.nextElementSibling as HTMLElement;
      label.hidden = !mark;
      if (mark && label.textContent !== mark.text) label.textContent = mark.text;
      label.classList.toggle('asks', mark?.asks === true);
    }
    const player = players.find((p) => p.civ === this.open);
    if (player) this.fill(player);
  }

  /** A part of the card, made anew only when `now` is something else than before. */
  private part(name: string, now: unknown, make: () => HTMLElement[]): void {
    let place = this.card.querySelector<HTMLElement>(`[data-part=${name}]`);
    if (!place) {
      place = document.createElement('div');
      place.dataset.part = name;
      this.card.append(place);
    }
    const text = JSON.stringify(now);
    if (this.shown[name] === text) return;
    this.shown[name] = text;
    place.replaceChildren(...make());
  }

  private fill(player: Player): void {
    const { civ, name, own, beaten, dealings } = player;
    const line = (tag: string, textContent: string) => Object.assign(document.createElement(tag), { textContent });
    const button = (text: string, press: () => void, disabled = false) => {
      const made = Object.assign(line('button', text), { type: 'button', disabled }) as HTMLButtonElement;
      made.addEventListener('click', press);
      return made;
    };
    this.card.style.setProperty('--side', player.colour);
    const state = own ? t('Deine Seite') : beaten ? t('Besiegt') : dealings?.relation === 'alliance' ? t('Mit Dir verbündet') : dealings?.relation === 'truce' ? t`Waffenruhe, noch ${clock(dealings.left ?? 0)}` : t('Im Krieg mit Dir');
    this.part('head', [civ, state, player.ruler, player.picture, player.arms], () => {
      const title = document.createElement('div');
      title.append(line('h2', name), line('small', state), line('p', player.ruler));
      const head = document.createElement('header');
      head.append(Object.assign(document.createElement('img'), { src: player.picture, alt: '' }), title, Object.assign(document.createElement('img'), { src: player.arms, alt: '', className: 'arms' }));
      return [head];
    });
    this.part('facts', [civ, player.facts], () => {
      const facts = document.createElement('dl');
      for (const [label, value] of player.facts) facts.append(line('dt', label), line('dd', value));
      return [facts];
    });
    const deals = dealings && !beaten ? dealsOf(dealings) : [];
    this.part('deals', [civ, deals, this.sure], () => {
      if (!deals.length) return [];
      const made = deals.map(({ text, deal, off, sure }) => {
        const asks = sure && this.sure === text;
        const result = button(asks ? t('Wirklich? Das wird nicht vergessen.') : text, () => {
          if (sure && !asks) {
            this.sure = text;
            return this.fill(player);
          }
          this.sure = '';
          this.deal(civ, deal);
        }, off);
        if (asks) result.classList.add('sure');
        return { result, gift: deal.do === 'tribute' };
      });
      const gifts = document.createElement('div');
      gifts.className = 'gifts';
      gifts.append(...made.filter((m) => m.gift).map((m) => m.result));
      return [...made.filter((m) => !m.gift).map((m) => m.result), line('small', t`Je ${TRIBUTE} schenken`), gifts];
    });
    const trades = dealings && !beaten && canTrade(dealings) ? dealings : null;
    this.part('trade', [civ, trades?.relation, trades?.rich, this.give], () => {
      if (!trades) return [];
      const got = trades.relation === 'alliance' ? TRADE.alliance : TRADE.truce;
      const row = (make: (resource: Resource, text: string) => HTMLElement) => {
        const place = document.createElement('div');
        place.className = 'gifts';
        place.append(...GIFTS.map(([resource, text]) => make(resource, text)));
        return place;
      };
      return [
        line('small', t`Handeln: Du gibst ${TRADE.give}`),
        row((resource, text) => {
          const choice = button(text, () => { this.give = resource; this.fill(player); });
          choice.setAttribute('aria-pressed', String(this.give === resource));
          return choice;
        }),
        line('small', t`und bekommst ${got}`),
        row((resource, text) => button(text, () => this.deal(civ, { do: 'trade', give: this.give, take: resource }), resource === this.give || !trades.rich.includes(this.give))),
      ];
    });
    this.part('go', civ, () => [button(t('Zum Dorf'), () => this.visit(civ)), ...(own ? [button(t('Banner gestalten'), () => { this.toggle(null); this.paint(); })] : [])]);
  }
}
