import { placeHint } from './tiles';
import { forFingers } from './touch';
import { t } from './i18n';

/** What a button does, readable at once. Buttons carry it in `data-hint`; `price` draws the costs. */
export class Hint {
  private readonly box = document.getElementById('hint')!;
  private target: HTMLElement | null = null;
  private pointer = { x: -1, y: -1 };

  constructor(private readonly price: (cost: Record<string, number>) => string, private readonly people: (civ: string) => { flag: string; name: string }) {
    document.addEventListener('pointerover', (e) => {
      this.pointer = { x: e.clientX, y: e.clientY };
      this.show(this.owner(e.target));
    });
    document.addEventListener('pointerleave', () => this.show(null));
    for (const end of ['pointerup', 'pointercancel'] as const) document.addEventListener(end, (e) => { if (e.pointerType === 'touch') this.show(null); });
    document.addEventListener('focusin', (e) => { if ((e.target as HTMLElement).matches(':focus-visible')) this.show(this.owner(e.target)); });
    document.addEventListener('focusout', () => this.show(null));
  }

  /** The page of the reference book about what is under the pointer. */
  get about(): string | undefined { return this.target?.dataset.about; }

  private owner(from: EventTarget | null): HTMLElement | null {
    return from instanceof Element ? from.closest<HTMLElement>('[data-hint]') : null;
  }

  /** Buttons are made anew all the time: stay with the one that is under the pointer now. */
  refresh(): void {
    if (this.target && !this.target.isConnected) this.show(this.owner(document.elementFromPoint(this.pointer.x, this.pointer.y)));
  }

  private show(target: HTMLElement | null): void {
    if (target === this.target) return;
    this.target = target;
    this.box.hidden = !target;
    if (!target) return;
    const { hint = '', name, keyName, cost, seconds, side } = target.dataset;
    const heading = document.createElement('header');
    heading.append(Object.assign(document.createElement('h3'), { textContent: name ?? target.textContent }));
    if (keyName) heading.append(Object.assign(document.createElement('kbd'), { textContent: keyName }));
    const costs = Object.assign(document.createElement('div'), { className: 'price' });
    if (cost) costs.innerHTML = this.price(JSON.parse(cost) as Record<string, number>);
    if (seconds) costs.append(Object.assign(document.createElement('span'), { textContent: `${seconds} s` }));
    const whose = document.createElement('div');
    if (side) {
      const { flag, name: people } = this.people(side);
      whose.className = 'whose';
      whose.append(Object.assign(document.createElement('img'), { src: flag, alt: '' }), people);
    }
    this.box.replaceChildren(heading, ...(side ? [whose] : []), ...(costs.childNodes.length ? [costs] : []), ...(hint ? [Object.assign(document.createElement('p'), { textContent: forFingers(hint.charAt(0).toUpperCase() + hint.slice(1)) })] : []));
    if (target.dataset.about && !document.body.classList.contains('byhand')) this.box.append(Object.assign(document.createElement('small'), { textContent: t('Taste ?: mehr dazu') }));
    const { left, top } = placeHint(target.getBoundingClientRect(), this.box.getBoundingClientRect(), { width: innerWidth, height: innerHeight });
    Object.assign(this.box.style, { left: `${left}px`, top: `${top}px` });
  }
}
