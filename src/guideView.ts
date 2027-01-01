import { closeBeside } from './beside';
import { articles, battlesOf, GROUPS, listFor, search, type Article } from './guide';
import { CIV_NAMES, priceOf } from './hud';
import { ALL_CIVS, isHero, type Civ } from './sim/rules';
import { forFingers } from './touch';
import { t } from './i18n';
import type { Saying } from './lines';
import { clock, type SONGS } from './songs';
import GERMAN from '../sound/name/name-de.mp3?url';
import ENGLISH from '../sound/name/name-en.mp3?url';

const SPOKEN = { de: GERMAN, en: ENGLISH };

export interface GuideActions {
  own: Civ;
  /** Opened or closed; the game stands still while it is open. */
  paused(on: boolean): void;
  /** A picture of a model, taken when it is first wanted. */
  /** A piece of a file with voices, from a second on. */
  speak(voice: string, start: number, seconds: number): void;
  /** The file of a piece of music, and silence for the music of the game meanwhile. */
  song(id: string): string;
  hush(on: boolean): void;
  picture(of: { civ: Civ; key: string; age: number } | { animal: string }): Promise<string | null>;
}

/** Every line as it is written, with a button for everybody who says it. */
const sayingsOf = (sayings: Saying[]): string => sayings.map(({ language, code, who, when }, i) => `${sayings[i - 1]?.language === language ? '' : `<h2>${language}</h2>`}<h3>${who}</h3>${when.map(({ name, lines }) =>
  `<h4>${name}</h4><ul class="lines">${lines.map(({ text, means, heard }) => `<li><span><q lang="${code}">${text}</q>${means ? `<small>${means}</small>` : ''}</span>${heard.map((h) => `<button type="button" data-line="${h.voice} ${h.start} ${h.seconds}" aria-label="${text} ${t('Anhören')}">▶${h.by ? ` ${h.by}` : ''}</button>`).join('')}</li>`).join('')}</ul>`).join('')}`).join('');

const songsOf = (songs: typeof SONGS): string => songs.map(([heading, list]) => `<h2>${heading}</h2><ul class="songs">${list.map(({ id, name, where }) =>
  `<li><button type="button" data-song="${id}" aria-label="${t('Anhören')}: ${name}">▶</button><span><b>${name}</b><small>${where}</small></span><div hidden><input type="range" min="0" max="1" step="any" value="0" aria-label="${t('Stelle im Stück')}"><output></output></div></li>`).join('')}</ul>`).join('');
/** Pieces are played not quite as loud as somebody speaks. */
const SONG_VOLUME = 0.6;

/** The reference book: a list on the left, a page on the right. Made as a dialog, so Escape closes it. */
export class Guide {
  private civ: Civ;
  private now: Article;
  private readonly past: string[] = [];
  private words = '';
  private voice: HTMLAudioElement | null = null;
  private song: { id: string; audio: HTMLAudioElement } | null = null;

  constructor(private readonly dialog: HTMLDialogElement, private readonly on: GuideActions) {
    this.civ = on.own;
    this.now = articles().get(`civ:${on.own}`)!;
    dialog.innerHTML = `<header><h1>${t('Nachschlagen')}</h1>
      <label>${t('Volk')} <select>${ALL_CIVS.map((civ) => `<option value="${civ}">${CIV_NAMES[civ]}</option>`).join('')}</select></label>
      <input type="search" placeholder="${t('Suchen, zum Beispiel Turm')}" aria-label="${t('Suchen')}" autocomplete="off">
      <button type="button" data-close aria-label="${t('Schliessen')}">✕</button></header><nav></nav><article tabindex="-1"></article>`;
    closeBeside(dialog);
    dialog.addEventListener('close', () => { this.voice?.pause(); this.silence(); on.speak('', 0, 0); on.paused(false); });
    dialog.addEventListener('contextmenu', (e) => e.preventDefault());
    this.select.addEventListener('change', () => this.follow(this.select.value as Civ));
    this.input.addEventListener('input', () => { this.words = this.input.value; this.list(); this.reading(false); });
    this.input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      dialog.querySelector<HTMLElement>('nav [data-page]')?.click();
    });
    dialog.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-close]')) return dialog.close();
      const say = target.closest<HTMLElement>('[data-say]')?.dataset.say;
      if (say) return this.say(SPOKEN[say as keyof typeof SPOKEN]);
      const line = target.closest<HTMLElement>('[data-line]')?.dataset.line?.split(' ');
      if (line || say) this.silence();
      if (line) return this.on.speak(line[0]!, Number(line[1]), Number(line[2]));
      const song = target.closest<HTMLElement>('[data-song]')?.dataset.song;
      if (song) return this.listen(song);
      if (target.closest('[data-list]')) return this.reading(false);
      if (target.closest('[data-back]')) return this.back();
      const page = target.closest<HTMLElement>('[data-page]')?.dataset.page;
      if (page) this.go(page);
    });
  }

  private get select() { return this.dialog.querySelector('select')!; }
  private get input() { return this.dialog.querySelector('input')!; }
  get isOpen(): boolean { return this.dialog.open; }

  /** With an id right to that page. */
  open(id?: string): void {
    if (this.dialog.open) return;
    const page = id === undefined ? undefined : articles().get(id);
    this.words = this.input.value = '';
    this.dialog.showModal();
    this.on.paused(true);
    if (page) this.go(page.id);
    else { this.show(); this.reading(false); }
  }

  /** On a narrow screen either the list or the page is seen. */
  private reading(on: boolean): void { this.dialog.classList.toggle('reading', on); }

  private go(id: string, keep = true): void {
    const page = articles().get(id);
    if (!page) return;
    if (keep && page !== this.now) this.past.push(this.now.id);
    this.now = page;
    if (page.civ) this.civ = page.civ;
    this.show();
    this.reading(true);
    this.dialog.querySelector('article')!.scrollTop = 0;
  }

  private back(): void {
    const id = this.past.pop();
    if (id) this.go(id, false);
  }

  /** Another people: the same kind of page there, if it has one. */
  private follow(civ: Civ): void {
    const [group, , key] = this.now.id.split(':');
    this.civ = civ;
    const same = key && articles().has(`${group}:${civ}:${key}`) ? `${group}:${civ}:${key}` : this.now.civ ? `civ:${civ}` : this.now.id;
    this.go(same);
    this.reading(false);
  }

  private show(): void {
    this.select.value = this.civ;
    this.list();
    this.page();
  }

  private list(): void {
    const nav = this.dialog.querySelector('nav')!;
    const row = (a: Article, whose: boolean) => `<button type="button" data-page="${a.id}"${a === this.now ? ' aria-current="page"' : ''}>${!whose && a.sayings ? CIV_NAMES[a.civ!] : a.title}${whose && a.civ && !a.sayings && a.group !== t('Völker') ? ` <small>${CIV_NAMES[a.civ]}</small>` : ''}</button>`;
    if (this.words.trim()) {
      const found = search(this.words, this.civ);
      nav.innerHTML = found.length ? found.map((a) => row(a, true)).join('') : t('<p>Nichts gefunden.</p>');
      return;
    }
    const groups = listFor(this.civ);
    nav.innerHTML = GROUPS.filter((group) => groups[group]?.length).map((group) => `<h2>${group}</h2>${groups[group]!.map((a) => row(a, false)).join('')}`).join('');
    nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }

  /** One picture after the other, so that the page is there at once. */
  private async hang(tiles: HTMLElement[]): Promise<void> {
    for (const tile of tiles) {
      if (!tile.isConnected) return;
      const { picture } = articles().get(tile.dataset.page!)!;
      const source = picture && !('icon' in picture) ? await this.on.picture(picture).catch(() => null) : null;
      if (source) tile.querySelector('img')!.src = source;
      await new Promise((next) => requestAnimationFrame(next));
    }
  }

  /** One at a time, from the beginning. */
  private say(url: string): void {
    this.voice?.pause();
    this.voice = new Audio(url);
    this.voice.play().catch((error: unknown) => console.warn('name', error));
  }

  /** A piece from the beginning, or a rest and on again. */
  private listen(id: string): void {
    if (this.song?.id === id) {
      const { audio } = this.song;
      if (audio.paused) void audio.play().catch(() => this.silence());
      else audio.pause();
      return;
    }
    this.silence();
    this.on.speak('', 0, 0);
    this.voice?.pause();
    const row = this.dialog.querySelector(`[data-song="${id}"]`)!.closest('li')!;
    const [button, box, bar, time] = [row.querySelector('button')!, row.querySelector('div')!, row.querySelector('input')!, row.querySelector('output')!];
    const audio = new Audio(this.on.song(id));
    audio.volume = SONG_VOLUME;
    this.song = { id, audio };
    const show = () => {
      const long = Number.isFinite(audio.duration) ? audio.duration : 0;
      button.textContent = audio.paused ? '▶' : '❚❚';
      bar.value = String(long ? audio.currentTime / long : 0);
      bar.style.setProperty('--part', `${Number(bar.value) * 100}%`);
      time.textContent = long ? `${clock(audio.currentTime)} / ${clock(long)}` : '';
    };
    for (const type of ['play', 'pause', 'timeupdate', 'loadedmetadata']) audio.addEventListener(type, () => { if (this.song?.audio === audio) show(); });
    audio.addEventListener('ended', () => { if (this.song?.audio === audio) this.silence(); });
    bar.oninput = () => { if (Number.isFinite(audio.duration)) audio.currentTime = Number(bar.value) * audio.duration; };
    box.hidden = false;
    this.on.hush(true);
    audio.play().catch((error: unknown) => { console.warn(`music ${id}`, error); if (this.song?.audio === audio) this.silence(); });
  }

  /** No piece any more: the game has its own music again. */
  private silence(): void {
    if (!this.song) return;
    const { id, audio } = this.song;
    this.song = null;
    audio.pause();
    this.on.hush(false);
    const row = this.dialog.querySelector(`[data-song="${id}"]`)?.closest('li');
    if (!row) return;
    row.querySelector('button')!.textContent = '▶';
    row.querySelector('div')!.hidden = true;
  }

  private page(): void {
    this.silence();
    const a = this.now;
    const link = (id: string) => { const to = articles().get(id)!; return `<button type="button" data-page="${id}">${to.title}</button>`; };
    const battles = a.group === t('Völker') ? battlesOf(a.civ!) : [];
    const icon = a.picture && 'icon' in a.picture ? a.picture.icon : null;
    this.dialog.querySelector('article')!.innerHTML = forFingers(`<div class="ways"><button type="button" data-list>${t('☰ Liste')}</button><button type="button" data-back${this.past.length ? '' : ' disabled'}>${t('← Zurück')}</button></div>
      <h1>${a.title}</h1><p class="about">${a.about}</p>
      ${icon ? `<svg class="icon" viewBox="0 0 60 42" aria-hidden="true">${icon}</svg>` : a.picture ? '<img alt="">' : ''}
      ${a.cost ? `<p class="cost">${priceOf(a.cost as Record<string, number>) || t('kostenlos')}<span>${a.seconds} s</span></p>` : ''}
      ${a.facts.length ? `<dl>${a.facts.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join('')}</dl>` : ''}
      ${a.text.map((t) => `<p>${t}</p>`).join('')}
      ${a.spoken ? `<h2>${t('So klingt der Name')}</h2><div class="links"><button type="button" data-say="de">▶ ${t('Auf Deutsch anhören')}</button><button type="button" data-say="en">▶ ${t('Auf Englisch anhören')}</button></div>` : ''}
      ${a.sayings ? sayingsOf(a.sayings) : ''}${a.songs ? songsOf(a.songs) : ''}
      ${a.strong.length ? `<p class="strong"><b>${t('Stark gegen')}</b> ${a.strong.join(', ')}</p>` : ''}${a.weak.length ? `<p class="weak"><b>${t('Schwach gegen')}</b> ${a.weak.join(', ')}</p>` : ''}
      ${(a.gallery ?? []).map(([heading, ids]) => `${heading ? `<h2>${heading}</h2>` : ''}<div class="gallery">${ids.map((id) => `<button type="button" data-page="${id}"${isHero(id.split(':')[2] ?? '') ? ' data-hero' : ''}><img alt="">${articles().get(id)!.title}</button>`).join('')}</div>`).join('')}
      ${a.tale ? `<h2>${a.id.startsWith('animal:') ? t('In der Natur') : t('Wie es wirklich war')}</h2><p class="tale">${a.tale}</p>` : ''}
      ${battles.length ? `<h2>${t('Schlachten im Spiel')}</h2><p>${battles.join(' · ')}</p>` : ''}
      ${a.links.length ? `<h2>${t('Siehe auch')}</h2><div class="links">${a.links.map(link).join('')}</div>` : ''}`);
    if (a.gallery) void this.hang([...this.dialog.querySelectorAll<HTMLElement>('.gallery [data-page]')]);
    if (!a.picture || 'icon' in a.picture) return;
    const img = this.dialog.querySelector<HTMLImageElement>('article img')!;
    void this.on.picture(a.picture).catch(() => null).then((source) => {
      if (!img.isConnected) return;
      if (source) img.src = source;
      else img.remove();
    });
  }
}
