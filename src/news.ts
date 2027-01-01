import { t } from './i18n';
import { TECHS } from './techs';

/** What the game tells about, and whether one hears of it without having changed anything. */
export const NEWS_KINDS = {
  attack: { name: t('Angriff auf Dich'), icon: 'M3 3l9 9M13 3l-9 9M2.500 10.500l3 3M10.500 13.500l3-3', usual: true },
  lost: { name: t('Zerstörte Gebäude'), icon: 'M8 1.500c.5 3-3.500 4.500-3.500 8a3.500 4 0 0 0 7 .5c0-2-1.200-2.700-1-4.500-1 .3-1.500 1.200-1.500 2C8 6 8.700 3.500 8 1.500z', usual: true },
  research: { name: t('Forschung fertig'), icon: 'M8 4C6 2.500 4 2.500 2 3v9.500c2-.5 4-.5 6 1 2-1.500 4-1.500 6-1V3c-2-.5-4-.5-6 1zm0 0v9.500', usual: true },
  list: { name: t('Forschungsliste fertig'), icon: 'M3 4h10M3 8h10M3 12h6M11 11.500l1.500 1.500 2.500-3', usual: true },
  built: { name: t('Gebäude fertig'), icon: 'M2 8l6-5 6 5M4 7v6.500h8V7M7 13.500V10h2v3.500', usual: true },
  trained: { name: t('Ausbildung fertig'), icon: 'M4 14.500v-13M4 2.500h8l-2 2.700 2 2.800H4', usual: true },
  scouts: { name: t('Späher und Wölfe'), icon: 'M1.500 8C4 3.500 12 3.500 14.500 8 12 12.500 4 12.500 1.500 8zM8 6.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z', usual: true },
  rivals: { name: t('Gegner im neuen Zeitalter'), icon: 'M4 14h8M5 14V6.500h6V14M4 2.500v4h8v-4M6.700 2.500v2M9.300 2.500v2', usual: true },
  idle: { name: t('Untätige Bürger'), icon: 'M8 1.800a6.200 6.200 0 1 0 0 12.400A6.200 6.200 0 0 0 8 1.800zM8 4.500V8l2.500 1.800', usual: false },
} as const;
const iconOf = (kind: keyof typeof NEWS_KINDS) => `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${NEWS_KINDS[kind].icon}"/></svg>`;
/** What scouts have reported already. The same people are news again only after they were out of sight for a while. */
export class Sightings {
  private readonly last = new Map<number, number>();
  constructor(private readonly forget = 60) {}

  /** Who of those in sight now is new; `now` in seconds. */
  fresh(ids: number[], now: number): number[] {
    const found = ids.filter((id) => now - (this.last.get(id) ?? -Infinity) > this.forget);
    for (const id of ids) this.last.set(id, now);
    return found;
  }
}

export type NewsKind = keyof typeof NEWS_KINDS;
export const ALL_NEWS = Object.keys(NEWS_KINDS) as NewsKind[];
export interface Piece { id: number; kind: NewsKind; title: string; text: string; /** Where it happened. */ at: { x: number; z: number } | null; times: number; /** Seconds of the game. */ when: number; /** Milliseconds, real time. */ until: number }

const KEPT = 30;
const SHOWN = 4;
const LASTS = 7000;

/** Everything that was told, newest last. */
export class Newsbook {
  readonly pieces: Piece[] = [];
  private next = 1;

  constructor(readonly muted: Set<NewsKind>) {}

  /** The same again while it is still to be seen only counts up. False: nobody wants to hear of it. */
  tell(kind: NewsKind, title: string, text: string, at: Piece['at'], when: number, now: number): boolean {
    if (this.muted.has(kind)) return false;
    const same = this.pieces.find((p) => p.kind === kind && p.title === title && p.until > now);
    if (same) Object.assign(same, { times: same.times + 1, at, when, until: now + LASTS });
    else this.pieces.push({ id: this.next++, kind, title, text, at, times: 1, when, until: now + LASTS + (text ? 2500 : 0) });
    if (this.pieces.length > KEPT) this.pieces.shift();
    return true;
  }

  current(now: number): Piece[] { return this.pieces.filter((p) => p.until > now).slice(-SHOWN); }
}

const STORE = 'rts.news';
/** Only what differs from the usual is kept, so that new kinds appear for everybody. */
export function mutedFrom(saved: string | null): Set<NewsKind> {
  let changed: Partial<Record<string, unknown>> = {};
  try { changed = JSON.parse(saved ?? '{}') ?? {}; } catch { /* as usual */ }
  return new Set(ALL_NEWS.filter((kind) => !(typeof changed[kind] === 'boolean' ? changed[kind] : NEWS_KINDS[kind].usual)));
}
export const savedFrom = (muted: ReadonlySet<NewsKind>): string =>
  JSON.stringify(Object.fromEntries(ALL_NEWS.filter((kind) => muted.has(kind) === NEWS_KINDS[kind].usual).map((kind) => [kind, !muted.has(kind)])));

const clean = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`;

/** Small cards at the edge, and behind the bell what was told before and what one wants to hear of. */
export class News {
  private readonly book: Newsbook;
  private readonly cards = document.getElementById('news')!;
  private readonly bell = document.getElementById('newsbell')!;
  private readonly desk = document.getElementById('newsdesk')!;
  private shown = '';

  constructor(private readonly go: (at: { x: number; z: number }) => void) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(STORE); } catch { /* not allowed: as usual */ }
    this.book = new Newsbook(mutedFrom(saved));
    this.bell.addEventListener('click', () => { this.bell.blur(); this.toggle(); });
    for (const box of [this.cards, this.desk]) box.addEventListener('click', (e) => this.click(e));
  }

  get isOpen(): boolean { return !this.desk.hidden; }
  toggle(open = this.desk.hidden === true): void {
    this.desk.hidden = !open;
    this.bell.setAttribute('aria-expanded', String(open));
    if (open) this.drawDesk();
  }

  tell(kind: NewsKind, title: string, { text = '', at = null, when = 0 }: { text?: string; at?: Piece['at']; when?: number } = {}): boolean {
    const told = this.book.tell(kind, title, text, at, when, performance.now());
    if (told && this.isOpen) this.drawDesk();
    return told;
  }

  /** Those that have been there long enough go away. */
  update(now: number): void {
    const html = this.book.current(now).map((p) => this.row(p, true)).join('');
    if (html === this.shown) return;
    this.shown = html;
    this.cards.innerHTML = html;
  }

  private row({ id, kind, title, text, at, times, when }: Piece, card: boolean): string {
    const words = `<i>${iconOf(kind)}</i><span><b>${clean(title)}${times > 1 ? ` ×${times}` : ''}</b>${text && card ? `<small>${clean(text)}</small>` : ''}</span>${card ? '' : `<time>${time(when)}</time>`}`;
    return `<div class="${kind}"><button type="button" data-news="${id}"${at ? ' title="' + t('Hinspringen') + '"' : ''}>${words}</button>${card ? `<button type="button" data-gone="${id}" aria-label="${t('Schliessen')}">✕</button>` : ''}</div>`;
  }

  private drawDesk(): void {
    const { pieces, muted } = this.book;
    this.desk.innerHTML = `<header><h2>${t('Meldungen')}</h2><button type="button" data-close aria-label="${t('Schliessen')}">✕</button></header><div class="filters">${
      ALL_NEWS.map((kind) => `<button type="button" role="switch" aria-checked="${!muted.has(kind)}" data-filter="${kind}"><i>${iconOf(kind)}</i>${NEWS_KINDS[kind].name}</button>`).join('')
    }</div><h3>${t('Zuletzt')}</h3><div class="past">${[...pieces].reverse().slice(0, 12).map((p) => this.row(p, false)).join('') || t('<p>Noch nichts passiert.</p>')}</div>`;
  }

  private click(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    const of = (name: string) => target.closest<HTMLElement>(`[data-${name}]`)?.dataset[name];
    if (target.closest('[data-close]')) return this.toggle(false);
    const filter = of('filter') as NewsKind | undefined;
    if (filter) {
      const { muted } = this.book;
      if (!muted.delete(filter)) muted.add(filter);
      try { localStorage.setItem(STORE, savedFrom(muted)); } catch { /* for this time only */ }
      return this.drawDesk();
    }
    const piece = this.book.pieces.find((p) => String(p.id) === (of('news') ?? of('gone')));
    if (!piece) return;
    piece.until = 0;
    if (of('news') && piece.at) this.go(piece.at);
  }
}

/** Name and use of what has been found out. */
export const techNews = (kind: string): [title: string, text: string] => [t`${TECHS[kind]!.name} erforscht`, TECHS[kind]!.hint];
