import { SLOTS } from './favourites';
import { t } from './i18n';

/** From the middle of the ring to the middle of a place, in pixels. */
export const RADIUS = 98;
/** Half a place, and a little air to the edge of the window. */
const MARGIN = 40;

interface Point { x: number; y: number }

/** From the middle, clockwise, the first one on top. */
export const placesOn = (count: number): Point[] => Array.from({ length: count }, (_, i) => {
  const turn = (i / count) * Math.PI * 2;
  return { x: Math.round(Math.sin(turn) * RADIUS), y: Math.round(-Math.cos(turn) * RADIUS) || 0 };
});

/** As close to the pointer as the whole ring fits. */
export function centreFor(at: Point, { width, height }: { width: number; height: number }): Point {
  const within = (n: number, size: number) => (size < 2 * (RADIUS + MARGIN) ? size / 2 : Math.min(Math.max(n, RADIUS + MARGIN), size - RADIUS - MARGIN));
  return { x: within(at.x, width), y: within(at.y, height) };
}

export interface Wheeled { item: string; name: string; picture: string; /** Costs, ready to be shown. */ price: string; can: boolean; hero?: boolean }
interface Calls {
  /** What is on the ring, in this order. */
  chosen(): Wheeled[];
  /** Everything that could be on it. */
  all(): Wheeled[];
  use(item: string): void;
  put(item: string, place: number): void;
  remove(item: string): void;
}

/** The ring for building quickly: right click on the ground, while nothing is selected. It shows the favourites, so both change together. */
export class Wheel {
  private changing = false;
  /** The place that is being filled. */
  private place: number | null = null;

  constructor(private readonly box: HTMLElement, private readonly on: Calls) {
    box.addEventListener('contextmenu', (e) => { e.preventDefault(); this.close(); });
    addEventListener('pointerdown', (e) => { if (this.isOpen && !box.contains(e.target as Node)) this.close(); }, true);
    addEventListener('blur', () => this.close());
    box.addEventListener('pointerover', (e) => this.name((e.target as Element).closest<HTMLElement>('[data-item]')));
    box.addEventListener('focusin', (e) => this.name((e.target as Element).closest<HTMLElement>('[data-item]')));
    box.addEventListener('click', (e) => this.click((e.target as Element).closest('button')));
  }

  get isOpen(): boolean { return !this.box.hidden; }

  open(x: number, y: number): void {
    const at = centreFor({ x, y }, { width: innerWidth, height: innerHeight });
    Object.assign(this.box.style, { left: `${at.x}px`, top: `${at.y}px` });
    this.changing = this.on.chosen().length === 0;
    this.place = null;
    this.box.hidden = false;
    this.draw();
  }

  close(): void {
    this.box.hidden = true;
    this.box.replaceChildren();
  }

  private click(button: HTMLButtonElement | null): void {
    if (!button) return;
    const { item, place, act } = button.dataset;
    if (act === 'change') this.changing = !this.changing;
    else if (act === 'back') this.place = null;
    else if (act === 'clear') { const old = this.on.chosen()[this.place!]; if (old) this.on.remove(old.item); this.place = null; }
    else if (this.place !== null && item) { this.on.put(item, this.place); this.place = null; }
    else if (place !== undefined && (this.changing || !item)) this.place = Number(place);
    else if (item) { this.close(); return this.on.use(item); }
    this.draw();
  }

  private name(button: HTMLElement | null): void {
    const words = this.box.querySelector('.about');
    if (!words || !button) return;
    words.innerHTML = `<b></b><small>${button.dataset.price ?? ''}</small>`;
    words.querySelector('b')!.textContent = button.dataset.name ?? '';
  }

  private draw(): void {
    this.box.classList.toggle('changing', this.changing);
    this.box.classList.toggle('picking', this.place !== null);
    if (this.place !== null) return this.drawAll();
    const chosen = this.on.chosen();
    this.box.innerHTML = `<div class="hub"><p class="about">${this.changing ? t('Platz wählen, um ihn neu zu belegen') : t('Was bauen?')}</p><button type="button" data-act="change">${this.changing ? t('Fertig') : t('Anpassen')}</button></div>`;
    // one free place at most, so that the ring is even with few of them too
    placesOn(Math.min(SLOTS, chosen.length + 1)).forEach(({ x, y }, i) => {
      const it = chosen[i];
      const button = it ? this.button(it) : Object.assign(document.createElement('button'), { type: 'button', textContent: '+' });
      if (!it) Object.assign(button.dataset, { name: t('Freier Platz') });
      button.dataset.place = String(i);
      button.classList.add('place');
      button.setAttribute('aria-label', it?.name ?? t('Freier Platz'));
      Object.assign(button.style, { left: `${x}px`, top: `${y}px` });
      this.box.append(button);
    });
  }

  private drawAll(): void {
    const chosen = this.on.chosen();
    const old = chosen[this.place!];
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.innerHTML = `<p class="about">${old ? `<b></b>` : t('Was soll hierhin?')}</p><div class="all"></div><footer><button type="button" data-act="back">${t('Zurück')}</button>${old ? t('<button type="button" data-act="clear">Platz leeren</button>') : ''}</footer>`;
    if (old) sheet.querySelector('b')!.textContent = t`Statt ${old.name}`;
    sheet.querySelector('.all')!.append(...this.on.all().filter((it) => !chosen.some((c) => c.item === it.item)).map((it) => this.button(it)));
    this.box.replaceChildren(sheet);
    // the sheet is larger than the ring, so it may have to move
    const { left, top, right, bottom } = sheet.getBoundingClientRect();
    const shift = (from: number, to: number, size: number) => (from < 8 ? 8 - from : to > size - 8 ? size - 8 - to : 0);
    sheet.style.translate = `calc(-50% + ${shift(left, right, innerWidth)}px) calc(-50% + ${shift(top, bottom, innerHeight)}px)`;
  }

  private button({ item, name, picture, price, can }: Wheeled): HTMLButtonElement {
    const button = Object.assign(document.createElement('button'), { type: 'button' });
    Object.assign(button.dataset, { item, name, price });
    button.classList.toggle('poor', !can);
    button.append(Object.assign(document.createElement('img'), { src: picture, alt: name, draggable: false }));
    return button;
  }
}
