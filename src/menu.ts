import { isPhone } from './touch';
import { USUAL_LEVELS, type Levels, type Part } from './sound';
import { closeBeside } from './beside';
import { BUILT, CHANGES, VERSION } from './changelog';
import { language, LANGUAGES, LOCALE, t, type Language } from './i18n';
import type { Edge } from './oldMap';
import { chooseTheme, theme, THEMES, type Theme } from './theme';
import { READY_MAPS } from './readyMaps';
import type { Options } from './options';
import type { SaveInfo } from './saves';
import { contentsOf, type Backup } from './backup';
import type { Play } from './siege';
import type { Daytime, Season, Weather } from './season';
import { clock, dailyFor, dailyWins, dayName, dayOf, streak, type Daily } from './daily';
import { drawPlan, drawPreview } from './mapPreview';
import { SIDE_DOTS } from './editor';
import { countChanges, readCustom, usual, writeCustom } from './custom';
import { LONGEST_TEMPLATE, MOST_TEMPLATES, type Setup, type Templates } from './templates';
import { rulesTable } from './rulesTable';
import type { OwnMaps } from './ownMaps';
import { readPlan, villagesOf } from './plan';
import { fieldsOf, isHot, isNumbered, mapFor, mapSeed, readSeed, sizeFor, type MapSize, type WaterMap } from './water';
import { chapters, type Battle } from './battles';
import { CAMPAIGNS, drawStars, goalsOf, missionOf, nameOf, progress, stars, type Campaign, type Place } from './campaign';
import { WANTED, type Wanted } from './quality';
import type { Banner } from './banner';
import { bannerEditor } from './bannerEditor';
import { TASKS } from './tasks';
import { MORE, allOf, rivalFor, type Sides } from './sides';
import { LAST_AGE, PERIODS, periodOf, type Age, type Civ, type Period } from './sim/rules';
import type { Era, Start } from './era';

export interface MenuActions {
  /** Scenes from the whole game that run by themselves. */
  demo(): void;
  /** Opened or closed; the game stands still while it is open. */
  paused(on: boolean): void;
  saves(): SaveInfo[];
  /** Another language: the page loads again, and the game goes on. */
  speak(wanted: Language): void;
  /** The game that can go on where it was. */
  last(): SaveInfo | null;
  /** Leaves the game, which stays saved, for the main menu. */
  toTitle(): void;
  /** Suggested name for a new saved game. */
  suggestion(): string;
  /** False when there is no room. `replace` overwrites this one. */
  save(name: string, replace?: string): Promise<boolean>;
  load(id: string): void;
  /** Everything the player has, as a file and back, see backup.ts. */
  backup: { write(): Promise<void>; read(file: File): Promise<Backup | null>; take(backup: Backup): Promise<string> };
  remove(id: string): void;
  /** The landscape one is in now. */
  season: Season;
  daytime: Daytime;
  weather: Weather;
  water: WaterMap;
  size: MapSize;
  /** Does a wonder that stands ten minutes win? */
  wonder: boolean;
  /** What stands at the beginning. */
  start: Start;
  /** The age in which a chosen game begins. */
  from: Age;
  /** Who plays now, and the names of all who can. */
  sides: Sides;
  civs: Record<Civ, string>;
  play: Play;
  restart(season: Season, sides: Sides, water: WaterMap, time: Daytime, play: Play, weather: Weather, seed?: number | null, wonder?: boolean, era?: Era, size?: MapSize, pair?: boolean, plan?: string | null, rules?: string | null, script?: string | null): void;
  /** Straight to the creative mode on this map. */
  build(plan: string, rules?: string): void;
  /** To the place where maps are drawn; without a plan a new one. */
  draw(plan: string | null, name: string): void;
  /** The maps the player has drawn. */
  maps: OwnMaps;
  /** Settings for a new game, kept under a name. */
  templates: Templates;
  /** To the place where scripts are written; null where there are none. */
  scripts: (() => void) | null;
  /** The flags of the own side. */
  banner: { now(): Banner; usual: Banner; about: string; choose(banner: Banner): void };
  /** Is there a script with this name? */
  hasScript(name: string): boolean;
  /** The drawn map one plays on right now. */
  plan: string | null;
  /** Other rules than usual, see custom.ts. */
  rules: string | null;
  colour(civ: Civ): string;
  /** A game between two people that is going on. */
  pair: { isPaused(): boolean; pause(on: boolean): void; giveUp(): void; /** They build together. */ together: boolean } | null;
  /** In the creative mode somebody else can join at any time. */
  invite: (() => void) | null;
  buildTogether(): void;
  /** Goes into the room of somebody else; what is wrong if that does not work. */
  join(code: string): Promise<string>;
  /** The battle of a campaign that is fought right now, and to another one. */
  mission: Place | null;
  /** How far the special task of this battle is, empty before it begins. */
  task(): string;
  fight(place: Place): void;
  /** The game that everybody has today. */
  daily(today: Daily): void;
  /** Sound, computer player and list of keys; no opponent in the practice ground. */
  sound: { readonly levels: Levels; readonly on: Record<Part, boolean>; set(part: Part, level: number): void; turn(part: Part, on: boolean): void; sample(part: Part): void };
  edge: { now(): Edge; choose(wanted: Edge): void };
  quality: { now(): Wanted; choose(wanted: Wanted): void };
  options: { now(): Options; choose(options: Options): void; /** The host has chosen for both. */ settled(): boolean };
  /** Does the browser keep the whole game? */
  offline(): boolean;
  opponent: { names: Record<string, string>; now(): string; choose(level: string): void } | null;
  keys(): void;
  /** The reference book. */
  guide(page?: string): void;
  /** Shows a beginner around, only where village plays against village. */
  lessons: (() => void) | null;
  /** To the practice ground, or back from it. */
  practice: { name: string; go(): void };
  /** The same for the creative mode. */
  creative: { name: string; go(): void };
}

const list = new Intl.ListFormat(LOCALE, { type: 'conjunction' });
/** "Frankreich, Habsburg und England" */
export const inWords = (names: string[]): string => list.format(names);

/** The same game with this opponent added or left out; one always stays, and when all corners are taken the last one makes room. */
export function withRival(sides: Sides, civ: Civ): Sides {
  const { own } = sides;
  const [, ...rivals] = allOf(sides);
  const [rival, ...more] = rivals.includes(civ) ? rivals.filter((c) => c !== civ) : [...rivals.slice(0, MORE), civ];
  if (civ === own || !rival) return sides;
  return more.length ? { own, rival, more } : { own, rival };
}
/** Whoever was an opponent before, leaves that place to the side the player had. */
export function withOwn(sides: Sides, own: Civ): Sides {
  const [rival, ...more] = allOf(sides).slice(1).map((c) => (c === own ? sides.own : c)) as [Civ, ...Civ[]];
  return more.length ? { own, rival, more } : { own, rival };
}

/** Chrome and Edge tell when the game can be put on the home screen; elsewhere it is in the menu of the browser. */
interface Installer extends Event { prompt(): Promise<unknown> }
let installer: Installer | null = null;
globalThis.addEventListener?.('beforeinstallprompt', (e) => {
  e.preventDefault();
  installer = e as Installer;
});

const when = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });

/** Escape menu: go on, save, load, start again. The dialog element keeps the focus inside and closes with Escape. */
export class Menu {
  /** Is a game for two being chosen? */
  private pair = false;
  /** The drawn map that was chosen. */
  private plan: string | null;
  private rules: string | null;
  /** The script that belongs to the drawn map may stay at home. */
  private withScript = true;

  /** The main menu before the first game. */
  private titled = false;

  constructor(private readonly dialog: HTMLDialogElement, private readonly on: MenuActions) {
    this.plan = on.plan;
    this.rules = on.rules;
    closeBeside(dialog, () => !this.titled);
    dialog.addEventListener('close', () => { this.titled = carefree = false; dialog.classList.remove('title'); on.paused(false); });
    // before the game there is nothing to go back to but the first page
    dialog.addEventListener('cancel', (e) => { if (this.titled) { e.preventDefault(); this.start(); } });
    dialog.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get isTitle(): boolean {
    return this.titled;
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  open(): void {
    if (this.dialog.open) return;
    this.start();
    this.dialog.showModal();
    this.on.paused(true);
  }

  /** The first thing to be seen, in front of a painting. */
  openTitle(): void {
    this.titled = carefree = true;
    this.start(this.onceOnPhones());
    if (!this.dialog.open) this.dialog.showModal();
    this.on.paused(true);
  }

  /** Said a single time; after that whoever plays on a phone knows. */
  private onceOnPhones(): string {
    if (!isPhone(innerWidth, innerHeight)) return '';
    try {
      if (localStorage.getItem('rts.phone')) return '';
      localStorage.setItem('rts.phone', '1');
    } catch { /* forbidden: then it is said every time */ }
    return t('Halberdia ist für Computer und Tablets im Querformat gemacht. Auf dem Handy läuft es auch, aber alles ist klein und eng.');
  }

  private title(message: string): void {
    const last = this.on.last();
    const go = last && button(t('Weiterspielen'), () => this.on.load(last.id));
    go?.append(Object.assign(document.createElement('small'), { textContent: last!.details }));
    const [own, ...others] = allOf(this.on.sides).map((civ) => this.on.civs[civ]);
    const begin = button(last ? t('Neues Dorf') : t('Losspielen'), () => this.dialog.close());
    begin.append(Object.assign(document.createElement('small'), { textContent: t`${own} gegen ${inWords(others)}` }));
    const pairs = Object.assign(document.createElement('div'), { className: 'ways' });
    pairs.append(
      button(t('Feldzug'), () => this.campaignsPage()), button(t('Kreativmodus'), () => this.on.creative.go()),
      button(t('Zu zweit'), () => this.pairPage()), button(t('Übungsplatz'), () => this.on.practice.go()),
      button(t('Laden'), () => this.loadPage()), button(t('Eigene Karten'), () => this.mapsPage()),
      button(t('Nachschlagen'), () => this.on.guide()), button(t('Einstellungen'), () => this.settingsPage()),
    );
    const other = (Object.keys(LANGUAGES) as Language[]).filter((l) => l !== language).map((l) => Object.assign(button(LANGUAGES[l], () => this.on.speak(l)), { className: 'tongue', lang: l }));
    this.show('Halberdia', [
      ...(go ? [go] : []), begin, button(t('Neue Partie'), () => this.battlesPage()), Object.assign(button(t('Einblicke ins Spiel'), () => this.on.demo()), { title: t('Szenen aus dem ganzen Spiel, die von selbst laufen') }), pairs, ...other, Object.assign(button(t('FAQ'), () => this.on.guide('faq:name')), { className: 'version' }), this.version(),
    ], message);
    this.dialog.classList.add('title');
  }

  /** Back from drawing: to the list of maps, or to the choices for a game on this one. */
  openMaps(code: string | null): void {
    if (code) this.playOn(code);
    else this.mapsPage();
    if (!this.dialog.open) this.dialog.showModal();
    this.on.paused(true);
  }

  /** For somebody who comes back: the last game goes on where it was. */
  welcome({ id, details, date }: SaveInfo): void {
    const text = Object.assign(document.createElement('p'), { textContent: `${details} (${when.format(date)})` });
    this.show(t('Willkommen zurück!'), [text, button(t('Letzte Partie fortsetzen'), () => this.on.load(id)), button(t('Neu beginnen'), () => this.dialog.close()), button(t('Andere Partie wählen'), () => this.battlesPage())]);
    if (!this.dialog.open) this.dialog.showModal();
    this.on.paused(true);
  }

  /** The story before a battle; the game waits. */
  tell(place: Place): void {
    const { name, year, before } = missionOf(place);
    const text = Object.assign(document.createElement('p'), { textContent: before, className: 'tale' });
    const part = Object.assign(document.createElement('p'), { textContent: t`${place.campaign.name}, ${place.at + 1}. Schlacht von ${place.campaign.missions.length}` });
    const { minutes, losses } = goalsOf(missionOf(place));
    const goals = Object.assign(document.createElement('p'), { textContent: t`★ Sieg   ★ in ${minutes} Minuten   ★ höchstens ${losses} Gefallene`, className: 'stars' });
    const now = this.on.task();
    const own = Object.assign(document.createElement('p'), { textContent: `★ ${TASKS[nameOf(place)]!.words}${now && ` (${now})`}`, className: 'stars' });
    this.show(`${name}, ${year}`, [part, text, goals, own, button(t('In die Schlacht'), () => this.dialog.close())]);
    if (!this.dialog.open) this.dialog.showModal();
    this.on.paused(true);
  }

  /** What there is to say about a game between two, with a few things to do. */
  page(title: string, content: (HTMLElement | string)[], actions: [string, () => void][]): void {
    const lines = content.map((line) => (typeof line === 'string' ? Object.assign(document.createElement('p'), { textContent: line, className: 'say' }) : line));
    this.show(title, [...lines, ...actions.map(([text, go]) => button(text, go))]);
    if (!this.dialog.open) this.dialog.showModal();
    this.on.paused(true);
  }

  close(): void {
    this.dialog.close();
  }

  private pairStart(pair: NonNullable<MenuActions['pair']>, message = ''): void {
    this.show(t('Zu zweit'), [
      button(t('Weiterspielen'), () => this.dialog.close()),
      groups([
        [t('Diese Partie'), [
          button(pair.isPaused() ? t('Pause beenden') : t('Pause für beide'), () => { pair.pause(!pair.isPaused()); this.dialog.close(); }),
          ...(pair.together ? [button(t('Speichern'), () => this.savePage())] : []),
          pair.together ? button(t('Verlassen'), () => pair.giveUp(), { ask: t('Wirklich verlassen?') }) : button(t('Aufgeben'), () => pair.giveUp(), { ask: t('Partie wirklich aufgeben?') }),
        ]],
        [t('Hilfe'), this.help()],
        [t('Einrichten'), this.device()],
      ]),
      this.version(),
    ], message || (pair.isPaused() ? '' : t('Das Spiel läuft weiter, während Du hier bist.')));
    this.dialog.classList.add('grouped');
  }

  /** The two ways to play with somebody else. */
  private pairPage(message = '', typed = ''): void {
    const form = document.createElement('form');
    const code = Object.assign(document.createElement('input'), { value: typed, maxLength: 12, required: true, placeholder: 'RTS-1234', ariaLabel: t('Code des Raums'), autocomplete: 'off', spellcheck: false });
    const go = Object.assign(document.createElement('button'), { textContent: t('Beitreten') });
    form.append(code, go);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      go.disabled = true;
      go.textContent = t('Verbinde …');
      void this.on.join(code.value).then((trouble) => { if (trouble) this.pairPage(trouble, code.value); });
    });
    const line = (textContent: string) => Object.assign(document.createElement('p'), { textContent, className: 'say' });
    this.show(t('Zu zweit'), [
      line(t('Eine Seite öffnet einen Raum. Die andere gibt den Code ein oder öffnet den Link.')),
      button(t('Gegeneinander: Raum öffnen'), () => { this.pair = true; this.newPage(); }), button(t('Zusammen bauen im Kreativmodus'), () => this.on.buildTogether()), Object.assign(line(t('Du hast einen Code bekommen?')), { className: 'say next' }), form,
      button(t('Zurück'), () => this.battlesPage()),
    ], message);
  }

  private start(message = ''): void {
    if (this.on.pair) return this.pairStart(this.on.pair, message);
    if (this.titled) return this.title(message);
    this.show(t('Pause'), [
      button(t('Weiterspielen'), () => this.dialog.close()),
      groups([
        [t('Diese Partie'), [
          button(t('Speichern'), () => this.savePage()),
          button(t('Laden'), () => this.loadPage()),
          ...(this.on.mission ? [button(t('Worum geht es?'), () => this.tell(this.on.mission!))] : []),
          ...(this.on.invite ? [button(t('Zusammen bauen'), this.on.invite)] : []),
          button(t('Banner'), () => this.bannerPage()),
          ...(this.on.scripts ? [button(t('Skripte'), () => { this.dialog.close(); this.on.scripts!(); })] : []),
        ]],
        [t('Spielen'), [
          button(t('Neue Partie'), () => this.battlesPage()),
          button(t('Feldzug'), () => this.campaignsPage()),
          button(this.on.creative.name, () => this.on.creative.go(), { ask: t('Partie wirklich beenden?') }),
          button(this.on.practice.name, () => this.on.practice.go(), { ask: t('Partie wirklich beenden?') }),
          button(t('Hauptmenü'), this.on.toTitle),
        ]],
        [t('Hilfe'), [
          ...(this.on.lessons ? [button(t('Erste Schritte'), () => { this.dialog.close(); this.on.lessons!(); })] : []),
          ...this.help(),
        ]],
        [t('Einrichten'), this.device()],
      ]),
      this.version(),
    ], message);
    this.dialog.classList.add('grouped');
  }

  private version(): HTMLElement {
    return Object.assign(button(t`Version ${VERSION}`, () => this.changesPage()), { className: 'version', title: t`Erstellt am ${when.format(BUILT)}` });
  }

  private changesPage(): void {
    const list = Object.assign(document.createElement('div'), { className: 'changes' });
    const date = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' });
    for (const { version, day, news } of CHANGES) {
      const items = document.createElement('ul');
      items.append(...news.map((textContent) => Object.assign(document.createElement('li'), { textContent })));
      const heading = Object.assign(document.createElement('h2'), { textContent: t`Version ${version}` });
      heading.append(Object.assign(document.createElement('small'), { textContent: date.format(new Date(`${day}T12:00`)) }));
      list.append(heading, items);
    }
    this.show(t('Was ist neu?'), [list, this.back()], t`Erstellt am ${when.format(BUILT)}`);
    this.dialog.scrollTop = 0; // the button to go back has the focus, and it is far below
  }

  private help(): HTMLElement[] {
    return [
      button(t('Nachschlagen'), () => { this.dialog.close(); this.on.guide(); }),
      button(t('Tasten und Maus'), () => { this.dialog.close(); this.on.keys(); }),
      button(t('FAQ'), () => { this.dialog.close(); this.on.guide('faq:name'); }),
    ];
  }

  private device(): HTMLElement[] {
    return [
      button(t('Einstellungen'), () => this.settingsPage()),
      ...(document.fullscreenEnabled ? [button(document.fullscreenElement ? t('Vollbild beenden') : t('Vollbild'), () => {
        this.dialog.close();
        void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined);
      })] : []),
      ...(installer ? [button(t('Als App installieren'), () => { this.dialog.close(); void installer?.prompt(); installer = null; })] : []),
    ];
  }

  /** Straight from the game, without the menu before it. */
  openBanner(): void {
    this.bannerPage(true);
    if (!this.dialog.open) this.dialog.showModal();
    this.on.paused(true);
  }

  private bannerPage(straight = false): void {
    const { now, usual, about, choose } = this.on.banner;
    this.show(t('Dein Banner'), [bannerEditor(now(), usual, about, choose), straight ? button(t('Fertig'), () => this.dialog.close()) : this.back()]);
    this.dialog.classList.add('wide');
  }

  private settingsPage(): void {
    const { sound, opponent, quality, options, edge } = this.on;
    const change = (act: () => void) => () => { act(); rows.forEach((row) => row.refresh()); };
    const PARTS: Part[] = ['music', 'effects', 'voices'];
    const loud = (label: string, part: Part) => slider(label, () => sound.levels[part], (level) => { sound.set(part, level); usual.refresh(); }, () => sound.sample(part),
      { now: () => sound.on[part], turn: (on) => { sound.turn(part, on); usual.refresh(); if (on) sound.sample(part); } });
    const isUsual = () => PARTS.every((part) => sound.levels[part] === USUAL_LEVELS[part] && sound.on[part]);
    const usual = choice<'usual'>(t('Lautstärke'), { usual: t('Auf Standard zurücksetzen') }, () => '' as 'usual', change(() => PARTS.forEach((part) => sound.set(part, USUAL_LEVELS[part]))), isUsual);
    const option = (label: string, what: keyof Options) =>
      toggle(label, () => options.now()[what], (on) => change(() => options.choose({ ...options.now(), [what]: on }))());
    const tone = [loud(t('Musik'), 'music'), loud(t('Geräusche'), 'effects'), loud(t('Stimmen'), 'voices'), usual];
    const looks = [
      choice<Language>(t('Sprache'), LANGUAGES, () => language, (wanted) => { if (wanted !== language) this.on.speak(wanted); }),
      choice<Theme>(t('Farben'), THEMES, theme, (wanted) => change(() => chooseTheme(wanted))()),
      choice<Edge>(t('Kartenrand'), { old: t('alte Karte'), plain: t('schlicht') }, () => edge.now(), (wanted) => change(() => edge.choose(wanted))()),
      choice<Wanted>(t('Grafik'), WANTED, () => quality.now(), (wanted) => change(() => quality.choose(wanted))()),
    ];
    const play = [
      ...(opponent ? [choice(t('Gegner'), opponent.names, () => opponent.now(), (level) => change(() => opponent.choose(level))())] : []),
      ...(options.settled() ? [] : [option(t('Bevölkerungslimit'), 'limit'), option(t('Wölfe im Wald'), 'wolves'), option(t('Tiere schützen'), 'spare'), option(t('Volle Rückerstattung'), 'whole')]), option(t('Nachfragen bei Entf'), 'sure'),
    ];
    const rows = [...tone, ...looks, ...play];
    const elements = (some: typeof rows) => some.map((row) => row.element);
    this.show(t('Einstellungen'), [panes('beside', [pane(t('Ton'), elements(tone)), pane(t('Anzeige'), elements(looks))], pane(t('Spiel'), elements(play))), this.back()],
      options.settled() ? t('Bevölkerungslimit, Wölfe, geschützte Tiere und Rückerstattung gelten so, wie sie beim Öffnen des Raums eingestellt waren.') : this.on.offline() ? t('Das Spiel ist auf diesem Gerät gespeichert und läuft auch ohne Internet.') : '');
    this.dialog.classList.add('setup');
  }

  private row(press: () => void, [title, side, about]: [string, string, string], options: Parameters<typeof button>[2] = {}): HTMLButtonElement {
    const row = button('', press, options);
    row.className = 'battle';
    const line = (tag: string, textContent: string) => Object.assign(document.createElement(tag), { textContent });
    row.append(line('b', title), line('span', side), line('small', about));
    return row;
  }

  private campaignsPage(): void {
    const won = progress();
    const earned = stars();
    const count = (c: Campaign) => c.missions.reduce((n, _, at) => n + Object.values(earned[nameOf({ campaign: c, at })] ?? {}).filter(Boolean).length, 0);
    this.show(t('Feldzug'), [
      columns(CAMPAIGNS.map((c) => this.row(() => this.campaignPage(c), [c.name, t`${won[c.id]} von ${c.missions.length} gewonnen${count(c) ? ` · ${count(c)} ★` : ''}`, c.about]))),
      this.back(),
    ]);
    this.dialog.classList.add('setup');
  }

  /** Won ones can be fought again, and the next one is open. */
  private campaignPage(campaign: Campaign): void {
    const won = progress()[campaign.id]!;
    const earned = stars();
    this.show(campaign.name, [
      ...campaign.missions.map(({ name, year, sides, play }, at) => this.row(() => this.on.fight({ campaign, at }),
        [`${at + 1}. ${name}, ${year}`, at < won ? drawStars(earned[nameOf({ campaign, at })] ?? { won: true, fast: false, spared: false, task: false }) : at === won ? t('als Nächstes') : t('noch gesperrt'),
          t`gegen ${inWords(allOf(sides).slice(1).map((civ) => this.on.civs[civ]))}${play === 'siege' ? t(' · Stadt halten') : play === 'storm' ? t(' · Stadt stürmen') : ''}`],
        { ask: t('Partie wirklich beenden?'), disabled: at > won })),
      button(t('Zurück'), () => this.campaignsPage()),
    ]);
  }

  /** Suggestions from history; who wants something else chooses it all. */
  private battlesPage(): void {
    this.pair = false;
    const battle = ({ name, year, about, sides, map, season, time, play, weather }: Battle) => {
      return this.row(() => this.on.restart(season, sides, map, time ?? 'day', play ?? 'battle', weather ?? 'fair', null, false, { year }),
        [`${name}, ${year}`, t`${this.on.civs[sides.own]} gegen ${inWords(allOf(sides).slice(1).map((civ) => this.on.civs[civ]))}`, about], { ask: t('Partie wirklich beenden?') });
    };
    const today = dailyFor(dayOf(new Date()));
    const wins = dailyWins();
    const row = streak(wins, today.day);
    const best = wins[today.day];
    const conditions = [today.season === 'winter' ? t('Winter') : t('Sommer'), { day: t('Tag'), evening: t('Abend'), night: t('Nacht'), turn: t('Tag und Nacht') }[today.time], ...(today.weather === 'showers' ? [t('Regenschauer')] : [])];
    const daily = this.row(() => this.on.daily(today), [t`Karte des Tages, ${dayName(today.day)}`, t`${this.on.civs[today.sides.own]} gegen ${inWords(allOf(today.sides).slice(1).map((civ) => this.on.civs[civ]))}`,
      `${conditions.join(', ')}. ${best ? t`Gewonnen in ${clock(best)} Minuten` : t('Heute für alle dieselbe Karte: Wie schnell gewinnst Du?')}${row > 1 ? t` · ${row} Tage in Folge` : ''}`], { ask: t('Partie wirklich beenden?') });
    daily.classList.add('daily');
    const ways = Object.assign(document.createElement('div'), { className: 'ways' });
    ways.append(button(t('Selbst wählen'), () => this.newPage()), button(t('Zu zweit über das Internet'), () => this.pairPage()), button(t('Fertige Karten'), () => this.readyPage()), button(t('Eigene Karten'), () => this.mapsPage()));
    const past = chapters().map(({ name, from, to, battles }) => {
      const part = Object.assign(document.createElement('details'), { name: 'chapter' });
      const head = document.createElement('summary');
      head.append(Object.assign(document.createElement('b'), { textContent: name }), Object.assign(document.createElement('span'), { textContent: t`${from}–${to} · ${battles.length} Schlachten` }));
      part.append(head, ...battles.map(battle));
      return part;
    });
    this.show(t('Neue Partie'), [ways, daily, Object.assign(document.createElement('h2'), { textContent: t('Schlachten aus der Geschichte') }), ...past, this.back()]);
  }

  private newPage(sides = { ...this.on.sides }, season = this.on.season, water: Exclude<WaterMap, 'off' | 'ground'> = this.on.water === 'off' || this.on.water === 'ground' ? 'lakes' : this.on.water, time = this.on.daytime, play = this.on.play, weather = this.on.weather, seed = isNumbered(this.on.water) ? mapSeed : readSeed(''), wonder = this.on.wonder, from = this.on.from, wantedSize = this.on.size, message = '', start = this.on.start): void {
    const { pair } = this;
    if (pair) [play, sides] = ['battle', { own: sides.own, rival: sides.rival }];
    const period = periodOf(sides.own);
    const civs = Object.fromEntries(PERIODS[period].civs.map((civ) => [civ, this.on.civs[civ]])) as Record<Civ, string>;
    const periods = Object.fromEntries(Object.entries(PERIODS).map(([key, { name }]) => [key, name])) as Record<Period, string>;
    const change = (now: Sides) => {
      sides = now;
      rows.forEach((row) => row.refresh());
    };
    const map = () => mapFor(water, allOf(sides).length, play !== 'battle', this.plan ? villagesOf(this.plan) : 0) as Exclude<WaterMap, 'off' | 'ground'>;
    /** No snow and no rain. */
    const hot = () => isHot(map()) || (map() === 'drawn' && readPlan(this.plan!)!.land !== 'green');
    const size = () => sizeFor(wantedSize, map());
    // only what all of them know, and an army that lays siege belongs to the castles
    const latest = () => (play === 'battle' ? Math.min(...allOf(sides).map((civ) => LAST_AGE[civ])) : 1);
    const begin = () => Math.min(from, latest()) as Age;
    const rows = [
      choice<Play>(t('Spielart'), { battle: t('Dorf gegen Dorf'), siege: t('Stadt halten'), storm: t('Stadt stürmen') }, () => play, (wanted) => {
        play = wanted;
        // one army is enough
        change(play !== 'battle' ? { own: sides.own, rival: sides.rival } : sides);
      }),
      choice<Period>(t('Zeitraum'), periods, () => period, (wanted) => {
        if (wanted === period) return;
        const own = PERIODS[wanted].civs[0]!;
        this.newPage({ own, rival: rivalFor(own) }, season, water, time, play, weather, seed, wonder, from, wantedSize, '', start);
      }),
      choice(t('Du spielst'), civs, () => sides.own, (civ) => change(withOwn(sides, civ))),
      several(pair ? t('Mitspieler') : t('Gegner'), civs, (civ) => allOf(sides).slice(1).includes(civ), (civ) => civ === sides.own, (civ) => change(play !== 'battle' || pair ? { own: sides.own, rival: civ } : withRival(sides, civ)), (civ) => (civ === sides.own ? t('Du selbst') : null)),
      choice<Exclude<WaterMap, 'off' | 'ground'>>(t('Karte'), { lakes: t('Seen'), river: t('Fluss'), strait: t('Meerenge'), pass: t('Gebirgspass'), oasis: t('Oase'), savanna: t('Savanne'), forest: t('Wälder'), islands: t('Inseln'), moor: t('Moor'), random: t('zufällig'), drawn: t('gezeichnet') }, map, (wanted) => { water = wanted; rows.forEach((row) => row.refresh()); }, (value) => value !== 'lakes' && mapFor(value, allOf(sides).length, play !== 'battle', this.plan ? villagesOf(this.plan) : 0) !== value),
      choice<MapSize>(t('Grösse'), { small: t('klein'), medium: t('mittel'), large: t('gross') }, size, (wanted) => { wantedSize = wanted; rows.forEach((row) => row.refresh()); }, (value) => map() === 'drawn' || sizeFor(value, map()) !== value),
      choice<Season>(t('Landschaft'), { summer: t('Sommer'), winter: t('Winter (karger)') }, () => (hot() ? 'summer' : season), (wanted) => { season = wanted; rows.forEach((row) => row.refresh()); }, (value) => hot() && value === 'winter'),
      choice<Daytime>(t('Tageszeit'), { day: t('Tag'), evening: t('Abend'), night: t('Nacht'), turn: t('Im Wechsel') }, () => time, (wanted) => { time = wanted; rows.forEach((row) => row.refresh()); }),
      choice<Weather>(t('Wetter'), { fair: t('Trocken'), showers: t('Regenschauer') }, () => weather, (wanted) => { weather = wanted; rows.forEach((row) => row.refresh()); }, undefined, (value) => (value === 'showers' ? (hot() ? t('Sandstürme') : season === 'winter' ? t('Schneestürme') : null) : null)),
      choice(t('Beginn'), { 1: t('im Mittelalter'), 2: t('mit Schiesspulver'), 3: t('Zeit der Revolutionen'), 4: t('Industriezeitalter') }, () => String(begin()) as '1' | '2' | '3' | '4', (wanted) => { from = Number(wanted) as Age; rows.forEach((row) => row.refresh()); }, (value) => Number(value) > latest()),
      choice<Start>(t('Anfang'), { centre: t('nur Stadtzentrum'), village: t('ganzes Dorf'), nothing: t('ohne Gebäude') }, () => (play === 'battle' ? start : 'village'), (wanted) => { start = wanted; rows.forEach((row) => row.refresh()); }, (value) => value !== 'village' && play !== 'battle'),
      choice(t('Wunder'), { off: t('geben Vorteile'), on: t('geben Vorteile und nach 10 Minuten den Sieg') }, () => (wonder && play === 'battle' ? 'on' : 'off'), (wanted) => { wonder = wanted === 'on'; rows.forEach((row) => row.refresh()); }, (value) => value === 'on' && play !== 'battle'),
    ];
    const colours = () => allOf(sides).map((civ) => this.on.colour(civ)).map((colour, i, all) => (all.indexOf(colour) < i ? '#ffffff' : colour));
    const preview = this.preview(() => (map() === 'drawn' ? { plan: this.plan!, seed, size: 0, kind: 'drawn', colours: colours(), winter: season === 'winter' } : isNumbered(map()) ? { seed, size: fieldsOf(size(), allOf(sides).length), kind: map(), colours: colours(), winter: season === 'winter' } : null), (wanted) => { seed = wanted; });
    const again = () => this.newPage(sides, season, water, time, play, weather, seed, wonder, from, wantedSize, '', start);
    const changes = countChanges(this.rules);
    rows.push(choice(t('Regeln'), { usual: t('wie üblich'), own: changes ? `angepasst (${changes})` : 'anpassen …' }, () => (this.rules ? 'own' : 'usual'), (wanted) => {
      if (wanted === 'own') return this.rulesPage(sides, again, map() === 'drawn');
      this.chooseRules('', map() === 'drawn');
      again();
    }));
    const script = () => { const its = map() === 'drawn' && !pair ? this.on.maps.list().find((m) => m.code === this.plan)?.script : null; return its && this.on.hasScript(its) ? its : null; };
    if (script()) {
      const row = choice(t('Skript'), { on: script()!, off: t('ohne') }, () => (this.withScript ? 'on' : 'off'), (wanted) => { this.withScript = wanted === 'on'; row.refresh(); });
      rows.push({ element: row.element, refresh: () => { row.refresh(); row.element.hidden = !script(); } });
    }
    rows.splice(6, 0, preview);
    /** The rows by what they are about, the names as they are read out. */
    const about = (title: string, ...names: string[]) => pane(title, rows.map((row) => row.element).filter((element) => names.includes(element.ariaLabel ?? '')));
    if (pair) rows.shift(); // it is always village against village
    const groups = panes('all', about(t('Wer spielt'), t('Spielart'), t('Zeitraum'), t('Du spielst'), t('Gegner'), t('Mitspieler')),
      [about(t('Schauplatz'), t('Karte'), t('Grösse'), t('Vorschau')), about(t('Jahreszeit und Wetter'), t('Landschaft'), t('Tageszeit'), t('Wetter'))],
      about(t('Ablauf und Regeln'), t('Beginn'), t('Anfang'), t('Wunder'), t('Regeln'), t('Skript')));
    const setup = (): Setup => ({
      sides, season, water: map(), time, play, weather, wonder: wonder && play === 'battle', from: begin(), size: size(),
      ...(start !== 'village' && play === 'battle' ? { start } : {}),
      ...(isNumbered(map()) ? { seed } : {}), ...(map() === 'drawn' ? { plan: this.plan! } : {}), ...(this.rules ? { rules: this.rules } : {}),
    });
    const end = bar(
      button(pair ? t('Raum öffnen') : t('Starten'), () => this.on.restart(season, sides, map(), time, play, weather, isNumbered(map()) ? seed : null, wonder && play === 'battle', { ...(begin() > 1 ? { from: begin() } : {}), ...(play === 'battle' ? { start } : {}) }, map() === 'drawn' ? 'small' : size(), pair, this.plan, this.rules, this.withScript ? script() : null), { ask: t('Partie wirklich beenden?') }),
      button(t('Zurück'), () => (pair ? this.pairPage() : this.battlesPage())),
    );
    end.firstElementChild!.classList.add('main');
    this.show(pair ? t('Raum öffnen') : t('Neue Partie'), [
      this.templatesRow(setup, again),
      groups,
      end,
    ], message);
    this.dialog.classList.add('setup');
  }

  /** A click takes over everything that was kept under this name. */
  private templatesRow(now: () => Setup, back: () => void): HTMLElement {
    const row = Object.assign(document.createElement('div'), { className: 'choice many kept', role: 'group', ariaLabel: t('Vorlagen') });
    row.append(Object.assign(document.createElement('span'), { textContent: t('Vorlagen') }),
      ...this.on.templates.list().map(({ name, setup }) => button(name, () => this.useTemplate(name, setup))),
      button(t('Speichern …'), () => this.templatesPage(now(), back)));
    return row;
  }
  private useTemplate(name: string, { sides, season, water, time, play, weather, seed, wonder, from, size, plan, rules, start }: Setup, saved = false): void {
    if (plan) this.plan = plan;
    this.rules = rules ?? null;
    this.newPage({ ...sides }, season, water === 'ground' ? 'lakes' : water, time, play, weather, seed ?? readSeed(''), wonder, from, size, saved ? t`Vorlage „${name}“ ist gespeichert.` : t`Vorlage „${name}“ übernommen.`, start ?? 'village');
  }
  /** Keeps the settings under a name, and tidies up. */
  private templatesPage(setup: Setup, back: () => void, message = ''): void {
    const { templates } = this.on;
    const all = templates.list();
    const form = document.createElement('form');
    const input = Object.assign(document.createElement('input'), { value: t`${this.on.civs[setup.sides.own]} gegen ${this.on.civs[setup.sides.rival]}`.slice(0, LONGEST_TEMPLATE), maxLength: LONGEST_TEMPLATE, required: true, ariaLabel: t('Name der Vorlage') });
    form.append(input, Object.assign(document.createElement('button'), { textContent: t('Speichern') }));
    const save = (name: string) => {
      if (templates.put(name, setup)) this.useTemplate(name, setup, true);
      else this.templatesPage(setup, back, all.length >= MOST_TEMPLATES ? t('Mehr Vorlagen gehen nicht. Überschreibe oder lösche eine.') : t('Kein Platz mehr im Browser.'));
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) return;
      if (all.some((t) => t.name === name)) return this.templatesPage(setup, back, t`„${name}“ gibt es schon. Nimm einen anderen Namen oder „Überschreiben“.`);
      save(name);
    });
    const list = document.createElement('ul');
    for (const { name } of all) {
      const row = document.createElement('li');
      row.append(Object.assign(document.createElement('span'), { textContent: name }), button(t('Überschreiben'), () => save(name), { ask: t('Wirklich?') }),
        button(t('Löschen'), () => { templates.remove(name); this.templatesPage(setup, back); }, { ask: t('Wirklich?') }));
      list.append(row);
    }
    this.show(t('Vorlage speichern'), [form, ...(all.length ? [list] : []), button(t('Zurück'), back)], message);
    input.select();
  }

  /** They stay with the drawn map one plays on. */
  private chooseRules(code: string, drawn: boolean): void {
    this.rules = code || null;
    const map = drawn && this.plan && this.on.maps.list().find((m) => m.code === this.plan);
    if (map) this.on.maps.put(map.name, map.code, code);
  }

  /** Costs, strength and speed, what everybody begins with, names and colours. */
  private rulesPage(sides: Sides, back: () => void, drawn: boolean): void {
    this.show(t('Regeln anpassen'), [rulesTable((this.rules && readCustom(this.rules)) || usual(), allOf(sides), this.on.civs, (now) => this.chooseRules(writeCustom(now), drawn)), bar(button(t('Fertig'), back), button(t('Alles wie üblich'), () => { this.chooseRules('', drawn); this.rulesPage(sides, back, drawn); }))]);
    this.dialog.classList.add('wide');
  }

  /** What a map made from a number looks like, its number, and another one. */
  private preview(now: () => { seed: number; colours: string[]; winter: boolean; size: number; kind: string; plan?: string } | null, choose: (seed: number) => void): { element: HTMLElement; refresh(): void } {
    const element = Object.assign(document.createElement('div'), { className: 'preview', role: 'group', ariaLabel: t('Vorschau') });
    const canvas = Object.assign(document.createElement('canvas'), { width: 600, height: 346 });
    const number = Object.assign(document.createElement('input'), { inputMode: 'numeric', maxLength: 7, ariaLabel: t('Nummer der Karte') });
    const refresh = () => {
      const wanted = now();
      element.hidden = !wanted;
      if (!wanted) return;
      side.hidden = !!wanted.plan;
      if (wanted.plan) return drawPlan(canvas, wanted.plan, wanted.colours, wanted.winter);
      number.value = String(wanted.seed);
      drawPreview(canvas, wanted.seed, wanted.colours, wanted.winter, wanted.size, wanted.kind);
    };
    const take = (seed: number) => { choose(seed); refresh(); };
    // something that is no number gives another map
    number.addEventListener('change', () => take(readSeed(`?seed=${number.value.replace(/\D/g, '')}`)));
    const side = document.createElement('div');
    side.append(Object.assign(document.createElement('label'), { textContent: t('Karte Nr.') }), number, button(t('Andere Karte'), () => take(readSeed(''))));
    element.append(canvas, side);
    refresh();
    return { element, refresh };
  }

  /** Maps that come with the game. Changing one makes an own map of it. */
  private readyPage(): void {
    const list = document.createElement('ul');
    list.className = 'maps';
    for (const { name, about, code } of READY_MAPS) {
      const picture = Object.assign(document.createElement('canvas'), { width: 280, height: 162 });
      drawPlan(picture, code, SIDE_DOTS.slice(0, villagesOf(code)), false);
      const text = document.createElement('span');
      text.append(Object.assign(document.createElement('b'), { textContent: name }), Object.assign(document.createElement('small'), { textContent: about }));
      const row = document.createElement('li');
      row.append(picture, text, button(t('Spielen'), () => this.playOn(code)), button(t('Ändern'), () => this.on.draw(code, this.on.maps.freeName())));
      list.append(row);
    }
    this.show(t('Fertige Karten'), [list, button(t('Zurück'), () => this.battlesPage())]);
  }

  /** What the player has drawn, to play on or to go on drawing. */
  private mapsPage(message = ''): void {
    const { maps } = this.on;
    const list = document.createElement('ul');
    list.className = 'maps';
    for (const { name, code, rules } of maps.list()) {
      const picture = Object.assign(document.createElement('canvas'), { width: 280, height: 162 });
      drawPlan(picture, code, SIDE_DOTS.slice(0, villagesOf(code)), false);
      const row = document.createElement('li');
      row.append(picture, Object.assign(document.createElement('span'), { textContent: name }), button(t('Spielen'), () => this.playOn(code)), button(t('Bauen'), () => this.on.build(code, rules), { ask: t('Partie beenden?') }), button(t('Ändern'), () => this.on.draw(code, name)),
        button(t('Löschen'), () => { maps.remove(name); this.mapsPage(); }, { ask: t('Wirklich?') }));
      list.append(row);
    }
    const { draft } = maps;
    this.show(t('Eigene Karten'), [
      ...(list.childElementCount ? [list] : [t('Zeichne Deine eigene Karte: Hügel, Wälder, Seen, Berge und Dörfer.')]),
      ...(draft && maps.list().every((m) => m.code !== draft) ? [button(t('Letzten Entwurf weiterzeichnen'), () => this.on.draw(draft, maps.freeName()))] : []),
      ...(this.on.plan && maps.list().every((m) => m.code !== this.on.plan) ? [button(t('Karte dieser Partie ändern'), () => this.on.draw(this.on.plan, maps.freeName()))] : []),
      button(t('Neue Karte zeichnen'), () => this.on.draw(null, maps.freeName())), button(t('Zurück'), () => this.battlesPage()),
    ], message);
  }

  /** The other settings are chosen as for any map. */
  private playOn(code: string): void {
    this.plan = code;
    this.rules = this.on.maps.list().find((m) => m.code === code)?.rules ?? null;
    const own = { ...this.on.sides };
    const sides = allOf(own).length > villagesOf(code) ? { own: own.own, rival: own.rival } : own;
    this.newPage(sides, this.on.season, 'drawn', this.on.daytime, 'battle');
  }

  private savePage(message = ''): void {
    const form = document.createElement('form');
    const input = Object.assign(document.createElement('input'), { value: this.on.suggestion(), maxLength: 40, required: true, ariaLabel: t('Name des Spielstands') });
    const submit = Object.assign(document.createElement('button'), { textContent: t('Speichern') });
    form.append(input, submit);
    const save = async (name: string, replace?: string) =>
      ((await this.on.save(name, replace)) ? this.start(t`„${name}“ ist gespeichert.`) : this.savePage(t('Kein Platz mehr im Browser. Lösche einen alten Spielstand.')));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (input.value.trim()) void save(input.value.trim());
    });
    this.show(t('Speichern'), [form, ...this.list((info) => button(t('Überschreiben'), () => void save(info.name, info.id), { ask: t('Wirklich?') }), () => this.savePage()), button(t('Alles in eine Datei sichern'), () => void this.on.backup.write()), this.back()], message);
    input.select();
  }

  private loadPage(message = ''): void {
    const list = this.list((info) => button(t('Laden'), () => this.on.load(info.id)), () => this.loadPage());
    this.show(t('Laden'), [...(list.length ? list : [t('Keine Spielstände vorhanden.')]), button(t('Sicherung einlesen'), () => this.askForFile()), this.back()], message);
  }

  /** What was saved in a file, here or on another device. */
  private askForFile(): void {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      const backup = await this.on.backup.read(file);
      if (!backup) return this.loadPage(t('Das ist keine Sicherung dieses Spiels.'));
      const say = (textContent: string) => Object.assign(document.createElement('p'), { className: 'say', textContent });
      this.show(backup.date ? t`Sicherung vom ${when.format(backup.date)}` : t('Sicherung'), [
        say(contentsOf(backup)), say(t('Was Du hier schon hast, bleibt, wie es ist.')),
        button(t('Übernehmen'), async () => this.loadPage(await this.on.backup.take(backup))), button(t('Abbrechen'), () => this.loadPage()),
      ]);
    });
    input.click();
  }

  private back(): HTMLElement {
    return button(t('Zurück'), () => this.start());
  }

  private list(action: (info: SaveInfo) => HTMLElement, again: () => void): HTMLElement[] {
    const saves = this.on.saves();
    if (!saves.length) return [];
    const list = document.createElement('ul');
    for (const info of saves) {
      const row = document.createElement('li');
      const text = document.createElement('span');
      // names are typed by the player, so never as HTML
      text.append(Object.assign(document.createElement('b'), { textContent: info.name }), Object.assign(document.createElement('small'), { textContent: `${when.format(info.date)} · ${info.details}` }));
      row.append(text, action(info), button(t('Löschen'), () => { this.on.remove(info.id); again(); }, { ask: t('Wirklich?') }));
      list.append(row);
    }
    return [list];
  }

  private show(title: string, content: (HTMLElement | string)[], message = ''): void {
    const heading = Object.assign(document.createElement('h1'), { textContent: title });
    const note = Object.assign(document.createElement('p'), { textContent: message, role: 'status' });
    this.dialog.classList.remove('wide', 'grouped', 'title', 'setup');
    // the way out always looks the same and stays in sight, however long the page is
    const last = content.at(-1);
    if (last instanceof HTMLButtonElement && [t('Zurück'), t('Fertig')].includes(last.textContent!)) content = [...content.slice(0, -1), bar(last)];
    this.dialog.replaceChildren(heading, ...(message ? [note] : []), ...content);
    if (this.dialog.open) this.dialog.querySelector<HTMLElement>('input, button')?.focus();
  }
}

/** Buttons at the end of a page, from right to left. */
function bar(...buttons: HTMLElement[]): HTMLElement {
  const element = Object.assign(document.createElement('div'), { className: 'bar' });
  element.append(...buttons);
  return element;
}
/** What belongs together, in a frame with its name. */
function pane(title: string, content: HTMLElement[]): HTMLElement {
  const element = document.createElement('section');
  element.setAttribute('aria-label', title);
  element.append(Object.assign(document.createElement('h2'), { textContent: title }), ...content);
  return element;
}
/** Frames in two columns, some of them below each other. `kind`: how it is laid out, see the style sheet. */
function panes(kind: string, ...all: (HTMLElement | HTMLElement[])[]): HTMLElement {
  const element = Object.assign(document.createElement('div'), { className: `panes ${kind}` });
  element.append(...all.map((one) => {
    if (!Array.isArray(one)) return one;
    const column = document.createElement('div');
    column.append(...one);
    return column;
  }));
  return element;
}
/** Two side by side if there is room. */
function columns(all: HTMLElement[]): HTMLElement {
  const element = Object.assign(document.createElement('div'), { className: 'columns' });
  element.append(...all);
  return element;
}

/** Buttons side by side in columns, each with its heading. */
function groups(all: [string, HTMLElement[]][]): HTMLElement {
  const element = Object.assign(document.createElement('div'), { className: 'groups' });
  element.append(...all.map(([title, buttons]) => {
    const group = document.createElement('section');
    group.setAttribute('aria-label', title);
    group.append(Object.assign(document.createElement('h2'), { textContent: title }), ...buttons);
    return group;
  }));
  return element;
}

/** A row of buttons of which one is pressed. */
function choice<T extends string>(label: string, names: Record<T, string>, current: () => T, choose: (value: T) => void, forbidden: (value: T) => boolean = () => false, /** Another name, as things are now. */ renamed: (value: T) => string | null = () => null): { element: HTMLElement; refresh(): void } {
  const element = Object.assign(document.createElement('div'), { className: 'choice', role: 'group', ariaLabel: label });
  const buttons = (Object.keys(names) as T[]).map((value) => ({ value, made: button(names[value], () => choose(value)) }));
  element.append(Object.assign(document.createElement('span'), { textContent: label }), ...buttons.map(({ made }) => made));
  element.classList.toggle('many', buttons.length > 4); // in rows of four
  const refresh = () => {
    for (const { value, made } of buttons) {
      made.setAttribute('aria-pressed', String(value === current()));
      made.disabled = forbidden(value);
      made.textContent = renamed(value) ?? names[value];
    }
  };
  refresh();
  return { element, refresh };
}

/** A row with a switch, on or off. */
function toggle(label: string, now: () => boolean, turn: (on: boolean) => void): { element: HTMLElement; refresh(): void } {
  const element = Object.assign(document.createElement('div'), { className: 'choice switch' });
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', role: 'switch' });
  const name = document.createElement('label');
  name.append(box, label);
  element.append(name);
  const refresh = () => { box.checked = now(); };
  box.addEventListener('change', () => turn(box.checked));
  refresh();
  return { element, refresh };
}

/** A row with something to pull from 0 to 100, and a switch to turn it off without moving that. `done`: when it is let go. */
function slider(label: string, now: () => number, pull: (value: number) => void, done: () => void, tick: { now(): boolean; turn(on: boolean): void }): { element: HTMLElement; refresh(): void } {
  const element = Object.assign(document.createElement('div'), { className: 'choice slider' });
  const input = Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '100', step: '5', ariaLabel: label });
  const says = document.createElement('output');
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', role: 'switch' });
  const name = document.createElement('label');
  name.append(box, label);
  const refresh = () => {
    input.value = String(now());
    says.textContent = `${now()} %`;
    box.checked = tick.now();
    element.classList.toggle('off', !box.checked);
    input.style.setProperty('--part', `${now()}%`);
  };
  input.addEventListener('input', () => { pull(Number(input.value)); refresh(); });
  input.addEventListener('change', done);
  box.addEventListener('change', () => { tick.turn(box.checked); refresh(); });
  element.append(name, input, says);
  refresh();
  return { element, refresh };
}

/** A row of buttons of which several may be pressed. */
function several<T extends string>(label: string, names: Record<T, string>, isOn: (value: T) => boolean, forbidden: (value: T) => boolean, toggle: (value: T) => void, renamed?: (value: T) => string | null): { element: HTMLElement; refresh(): void } {
  const row = choice<T>(label, names, () => '' as T, toggle, forbidden, renamed);
  const refresh = () => {
    row.refresh();
    (Object.keys(names) as T[]).forEach((value, i) => row.element.querySelectorAll('button')[i]!.setAttribute('aria-pressed', String(isOn(value))));
  };
  refresh();
  return { element: row.element, refresh };
}

/** In the main menu there is no game that could be lost. */
let carefree = false;

/** `ask`: what cannot be undone needs a second click. */
function button(text: string, press: () => void, { ask, disabled = false }: { ask?: string; disabled?: boolean } = {}): HTMLButtonElement {
  const made = Object.assign(document.createElement('button'), { type: 'button', textContent: text, disabled });
  let sure = !ask || carefree;
  let inside: Node[] = [];
  made.addEventListener('click', () => {
    if (sure) return press();
    sure = true;
    made.style.minHeight = `${made.offsetHeight}px`; // what is below stays where it is
    inside = [...made.childNodes];
    made.textContent = ask!;
    made.classList.add('sure');
  });
  made.addEventListener('blur', () => {
    if (!ask || !sure) return;
    sure = false;
    made.replaceChildren(...inside);
    made.classList.remove('sure');
  });
  return made;
}
