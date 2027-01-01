import { t } from './i18n';
import { BUILDINGS, groundOf, isGate, isTower, SCALE, type BuildingType, type Civ } from './sim/rules';
import { LONGEST_STAMP, MOST_STAMPS, type StampPart, type Stamps } from './stamps';

const clean = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const colourOf = (type: BuildingType): string => (type === 'moat' ? '#4f86a8' : isGate(type) ? '#9a6b3c' : isTower(type) || ['keep', 'fort'].includes(type) ? '#e0d6bd'
  : ['wall', 'postern', 'rampart'].includes(type) ? '#a9a596' : ['palisade', 'stakes', 'caltrops', 'wire', 'trench', 'pit'].includes(type) ? '#8a6a44' : type === 'farm' ? '#8c9a4a' : '#c98d4b');

/** The stamp from above, turned like the map on the screen. */
export function planOf(parts: readonly StampPart[], civ: Civ): string {
  const boxes = parts.map((p) => {
    const [halfX, halfZ] = groundOf(BUILDINGS[civ][p.type].size, p.turns).map((n) => n / SCALE) as [number, number];
    return { type: p.type, x: p.x / SCALE, z: p.z / SCALE, halfX, halfZ };
  });
  // x goes down to the right, z down to the left
  const corners = boxes.flatMap((b) => [-1, 1].flatMap((i) => [-1, 1].map((k) => [b.x + i * b.halfX, b.z + k * b.halfZ] as const))).map(([x, z]) => [(x - z) * Math.SQRT1_2, (x + z) * Math.SQRT1_2] as const);
  const [us, vs] = [corners.map((c) => c[0]), corners.map((c) => c[1])];
  const [left, top] = [Math.min(...us) - 0.4, Math.min(...vs) - 0.4];
  // a single house should not fill the whole picture
  const [wide, high] = [Math.max(...us) + 0.4 - left, Math.max(...vs) + 0.4 - top];
  const [w, h] = [Math.max(wide, 6), Math.max(high, 4.5)];
  const rects = boxes.map((b) => `<rect x="${(b.x - b.halfX).toFixed(2)}" y="${(b.z - b.halfZ).toFixed(2)}" width="${(b.halfX * 2).toFixed(2)}" height="${(b.halfZ * 2).toFixed(2)}" fill="${colourOf(b.type)}"/>`).join('');
  return `<svg viewBox="${(left - (w - wide) / 2).toFixed(2)} ${(top - (h - high) / 2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" aria-hidden="true"><g transform="rotate(45)" stroke="#1d1a14" stroke-width=".12">${rects}</g></svg>`;
}

/** Where one keeps what one has built, to build it again just so. */
export class StampDesk {
  private readonly desk = document.getElementById('stampdesk')!;
  /** The stamp whose button to throw it away has been pressed once. */
  private asked: string | null = null;

  constructor(private readonly stamps: Stamps, private readonly on: { civ(): Civ; price(parts: StampPart[]): string; frame(): void; use(parts: StampPart[]): void; say(text: string): void }) {
    this.desk.addEventListener('click', (e) => this.click(e.target as HTMLElement));
    this.desk.addEventListener('change', (e) => {
      const field = e.target as HTMLInputElement;
      if (!this.stamps.rename(field.dataset.name!, field.value)) this.on.say(t('Dieser Name geht nicht: Er ist leer oder schon vergeben.'));
      this.draw();
    });
    // while one writes a name, the keys are letters and no orders
    this.desk.addEventListener('keydown', (e) => {
      if (!(e.target instanceof HTMLInputElement)) return;
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); }
    });
  }

  get isOpen(): boolean { return !this.desk.hidden; }
  toggle(open = this.desk.hidden === true): void {
    this.desk.hidden = !open;
    this.asked = null;
    if (open) this.draw();
  }
  /** Opens with the name of this one ready to be written over. */
  showNew(name: string): void {
    this.toggle(true);
    const field = [...this.desk.querySelectorAll('input')].find((f) => f.dataset.name === name);
    field?.scrollIntoView({ block: 'nearest' });
    field?.focus();
    field?.select();
  }

  private draw(): void {
    const all = this.stamps.list();
    const civ = this.on.civ();
    this.desk.innerHTML = `<header><h2>${t('Stempel')}</h2><button type="button" data-close aria-label="${t('Schliessen')}">✕</button></header>
      <button type="button" class="go" data-frame${all.length >= MOST_STAMPS ? ' disabled' : ''}>${t('Neu: Rahmen um Gebautes ziehen')}</button>
      ${all.length ? `<ul>${all.map(({ name, parts }, i) => `<li><button type="button" class="plan" data-use="${i}" aria-label="${t`${clean(name)} setzen`}">${planOf(parts, civ)}</button>
        <div><input data-name="${clean(name)}" maxlength="${LONGEST_STAMP}" aria-label="${t('Name')}" value="${clean(name)}"><small>${this.on.price(parts)}</small>
        <span><button type="button" data-use="${i}">${t('Setzen')}</button><button type="button" data-remove="${i}">${this.asked === name ? t('Wirklich löschen?') : t('Löschen')}</button></span></div></li>`).join('')}</ul>`
        : `<p>${t('Speichere Mauern, Türme, Tore oder ein ganzes Dorf und baue es genau so nochmals.')}</p>`}`;
  }

  private click(target: HTMLElement): void {
    const button = target.closest('button');
    if (!button) return;
    button.blur();
    const { use, remove } = button.dataset;
    if ('close' in button.dataset) return this.toggle(false);
    if ('frame' in button.dataset) { this.toggle(false); return this.on.frame(); }
    const stamp = this.stamps.list()[Number(use ?? remove)];
    if (!stamp) return;
    if (use !== undefined) { this.toggle(false); return this.on.use(stamp.parts); }
    if (this.asked === stamp.name) { this.stamps.remove(stamp.name); this.asked = null; } else this.asked = stamp.name;
    this.draw();
  }
}
