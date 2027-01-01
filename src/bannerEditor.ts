import { t } from './i18n';
import { PATTERNS, randomBanner, TINCTURES, writeBanner, type Banner } from './banner';
import { paint, pictureOfBanner } from './bannerCloth';
import { CHARGES } from './charges';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const made = Object.assign(document.createElement(tag), more);
  made.append(...inside);
  return made;
};

/** A box of bricks for banners; tells every change at once, and the flags in the game follow. */
export function bannerEditor(start: Banner, usual: Banner, about: string, changed: (banner: Banner) => void): HTMLElement {
  let now = { ...start };
  const flag = make('canvas', { width: 480, height: 320 });
  const shield = make('canvas', { width: 200, height: 240 });
  const rows: (() => void)[] = [];
  const refresh = () => {
    paint(flag, now);
    paint(shield, now, 'shield');
    rows.forEach((row) => row());
    note.textContent = writeBanner(now) === writeBanner(usual) ? about : '';
  };
  const change = (part: Partial<Banner>) => {
    now = { ...now, ...part };
    refresh();
    changed(now);
  };
  const pick = (name: string, press: () => void, isOn: () => boolean) => {
    const made = make('button', { type: 'button', title: name, ariaLabel: name });
    made.addEventListener('click', press);
    rows.push(() => made.setAttribute('aria-pressed', String(isOn())));
    return made;
  };
  const row = (label: string, className: string, ...buttons: HTMLElement[]) => {
    const group = make('div', { className, role: 'group', ariaLabel: label }, ...buttons);
    return make('section', {}, make('h2', { textContent: label }), group);
  };
  const colours = (label: string, key: 'first' | 'second' | 'ink') => row(label, 'tinctures', ...TINCTURES.map(({ name, colour }, i) => {
    const made = pick(name, () => change({ [key]: i }), () => now[key] === i);
    made.style.background = colour;
    return made;
  }));
  const icon = (banner: Banner) => make('img', { alt: '', src: pictureOfBanner(banner, 'flag', 72, 48) });

  const patterns = row(t('Muster'), 'patterns', ...PATTERNS.map(({ name }, pattern) => {
    const made = pick(name, () => change({ pattern }), () => now.pattern === pattern);
    // always in two colours, or some would show nothing
    rows.push(() => made.replaceChildren(icon({ ...now, pattern, charge: -1, ...(now.first === now.second ? { second: TINCTURES[now.first]!.light ? 2 : 0 } : {}) })));
    return made;
  }));
  const none = pick(t('Kein Zeichen'), () => change({ charge: -1 }), () => now.charge < 0);
  none.append(t('ohne'));
  const signs = row(t('Zeichen'), 'signs', none, ...CHARGES.map(([, name, path], charge) => {
    const made = pick(name, () => change({ charge }), () => now.charge === charge);
    const drawing = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    drawing.setAttribute('viewBox', '0 0 512 512');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', path);
    drawing.append(line);
    made.append(drawing);
    return made;
  }));
  const many = [false, true].map((three) => {
    const made = pick(three ? t('Drei kleine Zeichen') : t('Ein grosses Zeichen'), () => change({ three }), () => now.three === three);
    made.textContent = three ? t('dreimal') : t('einmal');
    rows.push(() => { made.disabled = now.charge < 0; });
    return made;
  });
  signs.querySelector('h2')!.append(make('span', {}, ...many));

  const dice = make('button', { type: 'button', textContent: t('Würfeln') });
  dice.addEventListener('click', () => change(randomBanner()));
  const back = make('button', { type: 'button', textContent: t('Wie üblich') });
  back.addEventListener('click', () => change({ ...usual }));
  const note = make('p', {});
  const credit = make('small', {}, t('Zeichen von '), make('a', { href: 'https://game-icons.net', target: '_blank', rel: 'noopener', textContent: 'game-icons.net' }), t(' (Lorc, Delapouite, Caro Asercion), CC BY 3.0; Giraffe und Distel von uns.'));
  const element = make('div', { className: 'banners' },
    make('div', { className: 'sight' }, flag, shield, make('div', {}, dice, back, note)),
    make('div', { className: 'bricks' }, patterns, colours(t('Farbe'), 'first'), colours(t('Zweite Farbe'), 'second'), signs, colours(t('Farbe des Zeichens'), 'ink'), credit));
  refresh();
  return element;
}
