import { LOCALE, t } from './i18n';
import { PROGRESS_KEY, readProgress, readStars, STARS_KEY, type Stars } from './campaign';
import { readCustom } from './custom';
import { BANNERS_KEY, readBanners, type OwnBanners } from './banner';
import { DAILY_KEY, readWins, withWin, type Wins } from './daily';
import { readTemplates, Templates, TEMPLATES_KEY, type Template } from './templates';
import { readStamps, Stamps, STAMPS_KEY, type Stamp } from './stamps';
import { isClean } from './net/clean';
import type { OwnMap, OwnMaps } from './ownMaps';
import { readPlan } from './plan';
import type { SaveInfo, Saves } from './saves';
import { LONGEST_SCRIPT, type OwnScript, type OwnScripts } from './script/store';

type Kept = Pick<Storage, 'getItem' | 'setItem'>;
/** A saved game as far as it matters here; what else is in it is not looked at. */
interface Game { format: number; script?: unknown }
interface SavedInFile { name: string; details: string; date: number; game: Game }

/** What a player has in the browser, in one file. */
export interface Backup {
  date: number;
  games: SavedInFile[];
  maps: OwnMap[];
  scripts: OwnScript[];
  progress: { battles: Record<string, number>; stars: Record<string, Stars>; days: Wins; banners?: OwnBanners; templates?: Template[]; stamps?: Stamp[] };
  /** So many things in the file could not be read. */
  damaged: number;
}
/** Where all of that is. */
export interface Shelf { saves: Saves<object>; maps: OwnMaps; scripts: OwnScripts; storage: Kept | null }

const KIND = 'rts-backup';
export const LARGEST_FILE = 300_000_000;
const LONGEST_NAME = 60;

const progressIn = (storage: Kept | null): Backup['progress'] => {
  const read = (key: string) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };
  return { battles: readProgress(read(PROGRESS_KEY)), stars: readStars(read(STARS_KEY)), days: readWins(read(DAILY_KEY)), banners: readBanners(read(BANNERS_KEY)), templates: readTemplates(read(TEMPLATES_KEY)), stamps: readStamps(read(STAMPS_KEY)) };
};

export async function writeBackup({ saves, maps, scripts, storage }: Shelf, date: number): Promise<string> {
  const games: SavedInFile[] = [];
  for (const { id, name, details, date: at } of saves.list()) {
    const game = await saves.open(id);
    if (game) games.push({ name, details, date: at, game: game as Game });
  }
  return JSON.stringify({ kind: KIND, version: 1, date, games, maps: maps.list(), scripts: scripts.list(), progress: progressIn(storage) });
}

const isText = (text: unknown, longest: number): text is string => typeof text === 'string' && text.length > 0 && text.length <= longest;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
/** Dates beyond these cannot be shown. */
const isDate = (date: unknown): date is number => Number.isInteger(date) && (date as number) >= 0 && (date as number) < 8e15;

function readGame(raw: unknown): SavedInFile | null {
  if (!isObject(raw) || !isText(raw.name, LONGEST_NAME) || typeof raw.details !== 'string' || raw.details.length > 300 || !isDate(raw.date) || !isObject(raw.game)) return null;
  const { script, ...rest } = raw.game;
  // a script is text of any kind; it only ever runs closed off, see script/engine.ts
  if (script !== undefined && !(isObject(script) && isText(script.name, LONGEST_NAME) && isText(script.text, LONGEST_SCRIPT) && typeof script.memory === 'string')) return null;
  return typeof rest.format === 'number' && isClean(rest) ? { name: raw.name, details: raw.details, date: raw.date, game: raw.game as unknown as Game } : null;
}
function readMap(raw: unknown): OwnMap | null {
  if (!isObject(raw) || !isText(raw.name, LONGEST_NAME) || !isText(raw.code, 100_000) || !readPlan(raw.code)) return null;
  return { name: raw.name, code: raw.code, ...(typeof raw.rules === 'string' && readCustom(raw.rules) ? { rules: raw.rules } : {}), ...(isText(raw.script, LONGEST_NAME) ? { script: raw.script } : {}) };
}
const readScript = (raw: unknown): OwnScript | null =>
  (isObject(raw) && isText(raw.name, LONGEST_NAME) && typeof raw.text === 'string' && raw.text.length <= LONGEST_SCRIPT ? { name: raw.name, text: raw.text } : null);

/** The file may come from anywhere, so only what is known to be right gets through. Null when it is something else altogether. */
export function readBackup(text: string): Backup | null {
  let file: unknown;
  try { file = JSON.parse(text); } catch { return null; }
  if (!isObject(file) || file.kind !== KIND || file.version !== 1) return null;
  let damaged = 0;
  const all = <T>(raw: unknown, read: (one: unknown) => T | null): T[] => (Array.isArray(raw) ? raw : []).flatMap((one) => {
    const good = read(one);
    if (good === null) damaged++;
    return good === null ? [] : [good];
  });
  const progress = isObject(file.progress) ? file.progress : {};
  const [games, maps, scripts] = [all(file.games, readGame), all(file.maps, readMap), all(file.scripts, readScript)];
  return {
    date: isDate(file.date) ? file.date : 0, games, maps, scripts, damaged,
    progress: { battles: readProgress(JSON.stringify(progress.battles ?? {})), stars: readStars(JSON.stringify(progress.stars ?? {})), days: readWins(JSON.stringify(progress.days ?? {})), banners: readBanners(JSON.stringify(progress.banners ?? {})), templates: readTemplates(JSON.stringify(progress.templates ?? [])), stamps: readStamps(JSON.stringify(progress.stamps ?? [])) },
  };
}

export interface Taken { games: number; maps: number; scripts: number; /** Those were here already. */ known: number; /** For those there was no room. */ failed: number }

/** Adds what is not here yet. Nothing that is here is changed: another map with the same name gets a number behind its name. */
export async function takeIn(backup: Backup, { saves, maps, scripts, storage }: Shelf): Promise<Taken> {
  const taken: Taken = { games: 0, maps: 0, scripts: 0, known: 0, failed: 0 };
  const count = (what: 'games' | 'maps' | 'scripts', done: boolean) => { taken[done ? what : 'failed']++; };
  for (const { name, details, date, game } of backup.games) {
    const isSame = (s: SaveInfo) => s.date === date && s.details === details;
    if (saves.list().some(isSame)) taken.known++;
    else count('games', (await saves.save(name, details, game, date)) !== null);
  }
  const nameFor = (name: string, used: string[]) => {
    let free = name;
    for (let n = 2; used.includes(free); n++) free = `${name} (${n})`;
    return free;
  };
  /** Under which names the scripts are here now. */
  const names = new Map<string, string>();
  for (const one of backup.scripts) {
    const isKnown = scripts.list().some((s) => s.text === one.text);
    const name = scripts.adopt(one);
    if (name) names.set(one.name, name);
    if (isKnown) taken.known++;
    else count('scripts', name !== null);
  }
  for (const { name, code, rules, script } of backup.maps) {
    const here = maps.list();
    if (here.some((m) => m.code === code && m.rules === rules)) { taken.known++; continue; }
    const free = nameFor(name, here.map((m) => m.name));
    count('maps', maps.put(free, code, rules));
    if (script && names.has(script)) maps.bind(free, names.get(script)!);
  }
  keepBest(backup.progress, storage);
  return taken;
}

/** Whatever was won on either of the two devices counts. */
function keepBest(theirs: Backup['progress'], storage: Kept | null): void {
  const ours = progressIn(storage);
  const battles = Object.fromEntries(Object.entries(ours.battles).map(([id, won]) => [id, Math.max(won, theirs.battles[id] ?? 0)]));
  const stars = { ...ours.stars };
  for (const [name, won] of Object.entries(theirs.stars)) {
    const had = stars[name];
    stars[name] = had ? { won: had.won || won.won, fast: had.fast || won.fast, spared: had.spared || won.spared, task: had.task || won.task } : won;
  }
  let { days } = ours;
  for (const [day, seconds] of Object.entries(theirs.days)) days = withWin(days, day, seconds).wins;
  const kept = new Templates(storage);
  const known = kept.list().map((t) => t.name);
  for (const { name, setup } of theirs.templates ?? []) if (!known.includes(name)) kept.put(name, setup);
  const shelf = new Stamps(storage);
  const same = (parts: unknown) => shelf.list().some((s) => JSON.stringify(s.parts) === JSON.stringify(parts));
  for (const { name, parts } of theirs.stamps ?? []) if (!same(parts)) shelf.add(parts, name);
  const banners = { ...theirs.banners, ...ours.banners };
  try {
    for (const [key, value] of [[PROGRESS_KEY, battles], [STARS_KEY, stars], [DAILY_KEY, days], ...(Object.keys(banners).length ? [[BANNERS_KEY, banners]] : [])] as [string, unknown][]) storage?.setItem(key, JSON.stringify(value));
  } catch { /* no room: then what was here stays */ }
}

const counted = (n: number, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : []);
const things = (games: number, maps: number, scripts: number) => [...counted(games, t('Spielstand'), t('Spielstände')), ...counted(maps, t('Karte'), t('Karten')), ...counted(scripts, t('Skript'), t('Skripte'))];
const list = new Intl.ListFormat(LOCALE, { type: 'conjunction' });
const inWords = (parts: string[]) => list.format(parts);

/** What is in the file. */
export function contentsOf({ games, maps, scripts, damaged, progress }: Backup): string {
  const parts = things(games.length, maps.length, scripts.length);
  if (Object.values(progress.battles).some(Boolean) || Object.keys(progress.days).length) parts.push(t('Fortschritt im Feldzug und in den täglichen Partien'));
  const bad = damaged ? t` ${damaged === 1 ? t('Ein Eintrag ist') : t`${damaged} Einträge sind`} beschädigt und ${damaged === 1 ? t('bleibt') : t('bleiben')} weg.` : '';
  return `${parts.length ? t`Darin: ${inWords(parts)}.` : t('Darin ist nichts, was sich übernehmen lässt.')}${bad}`;
}
/** What has come of it. */
export function resultOf({ games, maps, scripts, known, failed }: Taken): string {
  const parts = things(games, maps, scripts);
  return [
    parts.length ? t`Übernommen: ${inWords(parts)}.` : failed ? '' : t('Alles war schon da.'),
    parts.length && known ? t`${known} ${known === 1 ? t('war') : t('waren')} schon da.` : '',
    failed ? t`Für ${failed} war kein Platz mehr im Browser.` : '',
  ].filter(Boolean).join(' ');
}
export const fileName = (date: Date): string => `halberdia-sicherung-${date.toLocaleDateString('sv-SE')}.json`;
