import { t } from './i18n';
import { hand } from './touch';

export interface KeyGroup { name: string; /** `+` presses together, `|` one or the other. */ rows: [keys: string, does: string][] }

/** Short on purpose: one line each. How the game works is told in the reference book. */
export const KEYS: KeyGroup[] = [
  { name: t('Auswählen'), rows: [
    [t('Klick|Ziehen'), t('Einzeln oder mit Rahmen')],
    [t('Doppelklick'), t('Alle gleichen, ganze Mauer')],
    [t('Umschalt+Klick'), t('Dazunehmen')],
    [t('Strg+1–9'), t('Als Gruppe speichern')],
    ['1–9', t('Wählen, zweimal: hingehen')],
    ['Tab', t('Freier Bürger (F2: alle)')],
    [t('Komma'), t('Freier Soldat (F3: alle)')],
    ['V', t('Held')],
    ['H', t('Stadtzentrum')],
    ['Y', t('Truppenübersicht')],
  ] },
  { name: t('Karte'), rows: [
    [t('WASD|Pfeile|Rechts ziehen'), t('Schieben')],
    [t('Mausrad'), t('Näher und weiter')],
    [t('Umschalt+↑|↓'), t('Näher und weiter')],
    ['0', t('Ganze Karte und zurück')],
    ['Q|E', t('Drehen, halten: frei')],
    [t('Mausrad drücken'), t('Drehen mit der Maus')],
    ['Z', t('Übliche Ansicht')],
    [t('Alt+F'), t('Signal an Verbündete')],
  ] },
  { name: t('Befehle~heading'), rows: [
    [t('Rechtsklick'), t('Gehen, sammeln, angreifen')],
    [t('Rechts ziehen'), t('Mit Truppen: aufstellen')],
    [t('Umschalt+Rechtsklick'), t('Weitere Ziele')],
    ['A', t('Kämpfend vorrücken')],
    ['P', t('Patrouille, bewachen')],
    ['T|J', t('Stellung halten, aggressiv')],
    ['M 1–4', t('Formation')],
    ['I', t('Gelände erkunden')],
    ['X', t('Tat des Helden')],
    ['U', t('Aussteigen')],
    ['N', t('Nachts ohne Fackeln')],
    [t('Entf|⌫'), t('Entlassen, abreissen')],
  ] },
  { name: t('Bauen'), rows: [
    ['R', t('Gebäude drehen, um 45 Grad')],
    [t('Umschalt+R'), t('Fein drehen, um 15 Grad')],
    ['M', t('Gewähltes Gebäude verschieben')],
    ['C', t('Gewähltes kopieren')],
    [t('Umschalt+C'), t('Stempel: speichern, setzen')],
    [t('Umschalt+Klick'), t('Danach auch das bauen')],
    [t('Ziehen'), t('Mauer oder Graben')],
    [t('Rechtsklick'), t('Ohne Auswahl: Ring zum Bauen')],
    ['B 1–9', t('Favorit bauen')],
    ['G', t('Glocke: Bürger in Sicherheit')],
  ] },
  { name: t('Spiel'), rows: [
    [t('Esc'), t('Menü und Pause')],
    ['F', t('Fortschritt erforschen')],
    ['?', t('Nachschlagen')],
    ['O|+', t('Schneller')],
    ['K|−', t('Langsamer')],
    ['L', t('Anderer Look')],
    ['F1', t('Diese Liste')],
    ['F4', t('Messwerte')],
  ] },
];
export const FINGERS: KeyGroup = { name: t('Mit den Fingern'), rows: [
  [t('Tippen'), t('Auswählen oder Befehl geben')],
  [t('Ziehen'), t('Karte schieben')],
  [t('Zwei Finger'), t('Näher, weiter, drehen')],
  [t('Halten'), t('Loslassen: wie die rechte Maustaste')],
  [t('Halten, ziehen'), t('Mehrere mit einem Rahmen wählen')],
  [t('In Linie'), t('Danach ziehen: Truppen aufstellen')],
  [t('Dazu wählen'), t('Zu den anderen dazunehmen')],
] };

const caps = (keys: string) => keys.split('|').map((way) => (way === '+' ? ['+'] : way.split('+')).map((key) => `<kbd>${key}</kbd>`).join('+')).join(' ');
const drawn = ({ name, rows }: KeyGroup) => `<section><h2>${name}</h2><dl>${rows.map(([keys, does]) => `<dt>${caps(keys)}</dt><dd>${does}</dd>`).join('')}</dl></section>`;

/** All keys on one board. A dialog, so Escape closes it; the game stands still meanwhile. */
export class KeyBoard {
  constructor(private readonly dialog: HTMLDialogElement, private readonly on: { paused(on: boolean): void; rules(): void }) {
    dialog.addEventListener('close', () => on.paused(false));
    dialog.addEventListener('contextmenu', (e) => e.preventDefault());
    dialog.addEventListener('keydown', (e) => {
      if (e.code !== 'F1') return;
      e.preventDefault();
      e.stopPropagation(); // or it opens again at once
      dialog.close();
    });
    dialog.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-rules]')) { dialog.close(); on.rules(); }
      else if (target === dialog || target.closest('[data-close]')) dialog.close(); // also beside it
    });
  }

  get isOpen(): boolean { return this.dialog.open; }

  open(): void {
    if (this.dialog.open) return;
    this.dialog.innerHTML = `<header><h1>${hand.on ? t('Bedienung') : t('Tasten und Maus')}</h1><button type="button" data-rules>${t('Spielregeln nachschlagen')}</button><button type="button" data-close aria-label="${t('Schliessen')}">✕</button></header>
      <div>${[...(hand.on ? [FINGERS] : []), ...KEYS].map(drawn).join('')}</div>`;
    this.dialog.showModal();
    this.on.paused(true);
  }
}
