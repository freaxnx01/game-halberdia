import { LOCALE, t } from './i18n';
import { CIV_NAMES } from './hud';
import type { Chronicle, Standing } from './sim/chronicle';
import { TICKS_PER_SECOND, type Civ, type Resource } from './sim/rules';

const TABS = [[t('Truppen'), t('Wert der Truppen')], [t('Bürger~many'), t('Anzahl Bürger')], [t('Gebäude'), t('Anzahl Gebäude')]] as const;
const [WIDE, HIGH] = [620, 220];
const PLOT = { left: 48, right: WIDE - 128, top: 14, bottom: HIGH - 26 };
const RESOURCES: [Resource, string][] = [['food', t('Nahrung')], ['wood', t('Holz')], ['gold', t('Gold')], ['stone', t('Stein')]];

/** The next round number that is at least as big: 1, 2, 5, 10, 20, ... */
export function roundUp(value: number): number {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 8, 10].map((n) => n * power).find((n) => n >= value)!;
}

/** Heights for labels that want to be at `wanted` but at least `room` apart, in the same order. */
export function spread(wanted: number[], room: number, lowest: number): number[] {
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a]! - wanted[b]!);
  const out: number[] = [];
  let last = -Infinity;
  for (const i of order) last = out[i] = Math.max(wanted[i]!, last + room);
  let limit = lowest;
  for (const i of [...order].reverse()) {
    out[i] = Math.min(out[i]!, limit);
    limit = out[i]! - room;
  }
  return out;
}

const clock = (ticks: number) => {
  const seconds = Math.floor(ticks / TICKS_PER_SECOND);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
const number = (n: number) => Math.round(n).toLocaleString(LOCALE);

function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  const it = document.createElement(tag);
  it.textContent = text;
  if (className) it.className = className;
  return it;
}
function draw(tag: string, attributes: Record<string, string | number>, text = ''): SVGElement {
  const it = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) it.setAttribute(name, String(value));
  it.textContent = text;
  return it;
}

/** How the game went: a line for every side, and what each has done. */
export function tellStory(into: HTMLElement, chronicle: Chronicle, civs: readonly Civ[], colours: Record<Civ, string>, own: Civ): void {
  into.replaceChildren();
  const { samples } = chronicle;
  if (samples.length > 1) {
    const tabs = make('div', '', 'tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', t('Verlauf von'));
    const chart = make('div', '', 'chart');
    const show = (which: number) => {
      [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === which)));
      chart.replaceChildren(...lines(chronicle, civs, colours, which as 0 | 1 | 2));
    };
    TABS.forEach(([name], i) => {
      const button = make('button', name);
      button.type = 'button';
      button.addEventListener('click', () => show(i));
      tabs.append(button);
    });
    into.append(tabs, chart);
    show(0);
  }
  into.append(table(chronicle, civs, colours, own));
}

function lines(chronicle: Chronicle, civs: readonly Civ[], colours: Record<Civ, string>, which: 0 | 1 | 2): Node[] {
  const { samples } = chronicle;
  const value = (sides: Partial<Record<Civ, Standing>>, civ: Civ) => sides[civ]?.[which] ?? 0;
  const [first, last] = [samples[0]!.time, samples.at(-1)!.time];
  const top = roundUp(Math.max(1, ...samples.flatMap((s) => civs.map((civ) => value(s.sides, civ)))));
  const x = (time: number) => PLOT.left + ((time - first) / (last - first)) * (PLOT.right - PLOT.left);
  const y = (n: number) => PLOT.bottom - (n / top) * (PLOT.bottom - PLOT.top);
  const svg = draw('svg', { viewBox: `0 0 ${WIDE} ${HIGH}`, role: 'img', tabindex: 0, 'aria-label': t`${TABS[which][1]} im Verlauf der Partie; am Ende ${civs.map((civ) => `${CIV_NAMES[civ]} ${number(value(samples.at(-1)!.sides, civ))}`).join(', ')}` });
  for (let i = 0; i <= 4; i++) {
    const at = y((top * i) / 4);
    svg.append(draw('line', { x1: PLOT.left, x2: PLOT.right, y1: at, y2: at, class: 'grid' }), draw('text', { x: PLOT.left - 7, y: at + 4, 'text-anchor': 'end' }, number((top * i) / 4)));
  }
  const minutes = (last - first) / TICKS_PER_SECOND / 60;
  const step = [1, 2, 5, 10, 15, 30, 60].find((n) => minutes / n <= 7) ?? 120;
  for (let m = 0; m * 60 * TICKS_PER_SECOND <= last; m += step) svg.append(draw('text', { x: x(Math.max(first, m * 60 * TICKS_PER_SECOND)), y: HIGH - 8, 'text-anchor': 'middle' }, m ? `${m} min` : '0'));
  const ends = civs.map((civ) => y(value(samples.at(-1)!.sides, civ)));
  const labels = spread(ends, 16, PLOT.bottom);
  civs.forEach((civ, i) => {
    svg.append(draw('polyline', { points: samples.map((s) => `${x(s.time).toFixed(1)},${y(value(s.sides, civ)).toFixed(1)}`).join(' '), stroke: colours[civ], class: 'line' }));
    if (Math.abs(labels[i]! - ends[i]!) > 3) svg.append(draw('line', { x1: PLOT.right + 6, y1: ends[i]!, x2: PLOT.right + 15, y2: labels[i]!, class: 'leader' }));
    svg.append(draw('circle', { cx: PLOT.right, cy: ends[i]!, r: 4, fill: colours[civ], class: 'dot' }), draw('text', { x: PLOT.right + 18, y: labels[i]! + 4, class: 'name' }, CIV_NAMES[civ]));
  });
  const hair = draw('line', { y1: PLOT.top, y2: PLOT.bottom, class: 'hair', visibility: 'hidden' });
  svg.append(hair);
  const tip = make('div', '', 'tip');
  tip.hidden = true;
  let at = samples.length - 1;
  const point = (i: number) => {
    at = Math.max(0, Math.min(samples.length - 1, i));
    const { time, sides } = samples[at]!;
    hair.setAttribute('x1', String(x(time)));
    hair.setAttribute('x2', String(x(time)));
    hair.setAttribute('visibility', 'visible');
    tip.hidden = false;
    tip.replaceChildren(make('small', clock(time)), ...civs.map((civ) => {
      const row = make('div');
      const key = make('i');
      key.style.background = colours[civ];
      row.append(key, make('b', number(value(sides, civ))), ` ${CIV_NAMES[civ]}`);
      return row;
    }));
    const part = x(time) / WIDE;
    tip.style.left = part < 0.5 ? `${part * 100 + 2}%` : '';
    tip.style.right = part < 0.5 ? '' : `${102 - part * 100}%`;
  };
  const leave = () => { hair.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  svg.addEventListener('pointermove', (e) => {
    const box = svg.getBoundingClientRect();
    const time = first + (((e as PointerEvent).clientX - box.left) / box.width * WIDE - PLOT.left) / (PLOT.right - PLOT.left) * (last - first);
    let best = 0;
    samples.forEach((s, i) => { if (Math.abs(s.time - time) < Math.abs(samples[best]!.time - time)) best = i; });
    point(best);
  });
  svg.addEventListener('pointerleave', leave);
  svg.addEventListener('blur', leave);
  svg.addEventListener('focus', () => point(at));
  svg.addEventListener('keydown', (e) => {
    const { code } = e as KeyboardEvent;
    if (code !== 'ArrowLeft' && code !== 'ArrowRight') return;
    e.preventDefault();
    e.stopPropagation(); // the map stays where it is
    point(at + (code === 'ArrowLeft' ? -1 : 1));
  });
  return [make('p', TABS[which][1], 'what'), svg, tip];
}

function table(chronicle: Chronicle, civs: readonly Civ[], colours: Record<Civ, string>, own: Civ): HTMLTableElement {
  const it = make('table');
  const head = it.createTHead().insertRow();
  const columns = [t('Ausgebildet'), t('Gefallen'), t('Besiegt'), t('Zerstört'), ...RESOURCES.map(([, name]) => name)];
  for (const name of ['', ...columns]) head.append(make('th', name));
  const body = it.createTBody();
  for (const civ of civs) {
    const row = body.insertRow();
    const name = make('th');
    name.scope = 'row';
    const key = make('i');
    key.style.background = colours[civ];
    name.append(key, CIV_NAMES[civ] + (civ === own ? t(' (Du)') : ''));
    row.append(name);
    const { trained, lost, beaten, razed, gathered } = chronicle.of(civ);
    for (const n of [trained, lost, beaten, razed, ...RESOURCES.map(([resource]) => gathered[resource] ?? 0)]) row.append(make('td', number(n)));
  }
  return it;
}
