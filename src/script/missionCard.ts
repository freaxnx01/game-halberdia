import type { Goal, Knob } from './host';
import { t } from '../i18n';

const make = (tag: string, className = '', text = ''): HTMLElement => Object.assign(document.createElement(tag), { className, textContent: text });
/** Finished ones stay for a look back, but not all of them. */
const OLD = 3;

/** The first buttons have a key as well. */
export const KNOB_KEYS = ['F6', 'F7', 'F8', 'F9'];

/** The goals and buttons of a script in the corner. What they say comes from the script, so it is only ever text. */
export class MissionCard {
  private readonly box = document.getElementById('goals')!;
  private closed = false;
  private goals: Goal[] = [];
  private buttons: Knob[] = [];

  constructor(private readonly press: (id: number) => void) {}

  knobs(all: Knob[]): void {
    this.buttons = all;
    this.show();
  }

  update(goals: Goal[]): void {
    this.goals = goals;
    this.show();
  }

  cheer(): void {
    this.box.classList.remove('cheer');
    void this.box.offsetWidth; // starts the animation again
    this.box.classList.add('cheer');
  }

  private show(): void {
    const { box, goals, closed } = this;
    box.hidden = !goals.length && !this.buttons.length;
    box.classList.add('mission');
    const over = goals.filter((g) => g.state !== 'open');
    const fold = Object.assign(make('button', '', closed ? '▾' : '▴') as HTMLButtonElement, { type: 'button', ariaExpanded: String(!closed), ariaLabel: closed ? t('Zeigen') : t('Verbergen') });
    fold.addEventListener('click', () => { this.closed = !closed; this.show(); fold.blur(); });
    const head = make('header');
    head.append(make('h2', '', goals.length ? t('Ziele') : t('Abläufe')), make('small', '', goals.length ? `${over.filter((g) => g.state === 'done').length}/${goals.length}` : ''), fold);
    const rows = closed ? [] : goals.filter((g) => g.state === 'open' || over.slice(-OLD).includes(g)).map((g) => {
      const row = make('p', g.state);
      row.append(make('i', '', g.state === 'done' ? '✓' : g.state === 'failed' ? '✗' : ''), make('span', '', g.text));
      if (g.need > 1) row.append(make('b', '', `${g.have}/${g.need}`));
      return row;
    });
    const knobs = closed ? [] : this.buttons.map(({ id, name, runs }, i) => {
      const knob = Object.assign(make('button', runs ? 'knob runs' : 'knob') as HTMLButtonElement, { type: 'button', title: runs ? t('Anhalten') : '' });
      knob.setAttribute('aria-pressed', String(runs));
      knob.append(make('i', '', runs ? '■' : '▶'), make('span', '', name), ...(KNOB_KEYS[i] ? [make('kbd', '', KNOB_KEYS[i])] : []));
      knob.addEventListener('click', () => { knob.blur(); this.press(id); });
      return knob;
    });
    box.replaceChildren(head, ...rows, ...knobs);
  }
}
