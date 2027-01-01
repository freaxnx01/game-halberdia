import { readBackup, takeIn, writeBackup, type Shelf } from './backup';
import { OwnMaps } from './ownMaps';
import { Saves } from './saves';
import { OwnScripts } from './script/store';
import type { Vault } from './vault';

/**
 * The game has moved to another address, and a browser keeps what it stores for each address apart. The old one still has a page
 * that hands over what lies there, see old-address/. Both belong to freax.games, otherwise the browser would not let it.
 */
export const NEW_HOST = 'halberdia.freax.games';
export const OLD_ADDRESS = 'https://rts-poc.freax.games';
/** Once this is set, nobody asks the old address any more; until then it counts the attempts. */
const DONE = 'rts.moved';
const ATTEMPTS = 3;
const PATIENCE_MS = 5000;

type Kept = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
/** All that lay there: the short texts and the long ones. */
export interface Load { kept: Record<string, string>; texts: Record<string, string> }

const textsIn = (raw: unknown): Record<string, string> =>
  Object.fromEntries(typeof raw === 'object' && raw !== null ? Object.entries(raw).filter(([key, text]) => key.startsWith('rts.') && key !== DONE && typeof text === 'string') : []);
export function readLoad(raw: unknown): Load | null {
  if (typeof raw !== 'object' || raw === null || (raw as { kind?: unknown }).kind !== 'rts-load') return null;
  return { kept: textsIn((raw as { kept?: unknown }).kept), texts: textsIn((raw as { texts?: unknown }).texts) };
}

/** In here nothing is written that lasts. */
function memory(texts: Record<string, string>): { storage: Storage; vault: Vault } {
  const all = new Map(Object.entries(texts));
  return {
    storage: { getItem: (key: string) => all.get(key) ?? null, setItem: (key: string, text: string) => void all.set(key, text), removeItem: (key: string) => void all.delete(key) } as unknown as Storage,
    vault: { get: async (key) => all.get(key) ?? null, set: async (key, text) => (all.set(key, text), true), remove: async (key) => all.delete(key) },
  };
}

const COLLECTED = ['rts.saves', 'rts.maps', 'rts.scripts', 'rts.templates', 'rts.banners', 'rts.campaigns', 'rts.stars', 'rts.daily'];
/** Puts everything where it belongs. What is here already stays as it is. True when something new has come; throws when there is no room. */
export async function unpack({ kept, texts }: Load, storage: Storage, vault: Vault | null): Promise<boolean> {
  const missing = Object.entries(kept).filter(([key]) => storage.getItem(key) === null);
  if (COLLECTED.some((key) => storage.getItem(key) !== null && kept[key] !== undefined)) {
    // somebody has played here already: then the two are put together, like a file from another device
    const [old, long] = [memory(kept), memory(texts)];
    const from: Shelf = { saves: new Saves<object>(old.storage, long.vault), maps: new OwnMaps(old.storage), scripts: new OwnScripts(old.storage), storage: old.storage };
    const to: Shelf = { saves: new Saves<object>(storage, vault), maps: new OwnMaps(storage), scripts: new OwnScripts(storage), storage };
    const { failed } = await takeIn(readBackup(await writeBackup(from, 0))!, to);
    if (failed) throw new Error('no room');
    for (const [key, text] of missing) if (!COLLECTED.includes(key) && !key.startsWith('rts.save.')) storage.setItem(key, text);
    return true;
  }
  // the long ones first, so that the list never names a game that is not there
  for (const [key, text] of Object.entries(texts)) if (!(await vault?.set(key, text))) storage.setItem(key, text);
  for (const [key, text] of missing.sort(([a], [b]) => Number(a === 'rts.saves') - Number(b === 'rts.saves'))) storage.setItem(key, text);
  return missing.length > 0;
}

/** Asks the page at the old address. Null when it does not answer. */
function fetchOld(): Promise<Load | null> {
  return new Promise((resolve) => {
    const frame = Object.assign(document.createElement('iframe'), { hidden: true, src: `${OLD_ADDRESS}/umzug.html` });
    const end = (load: Load | null) => { clearTimeout(late); removeEventListener('message', hear); frame.remove(); resolve(load); };
    const hear = (e: MessageEvent) => { if (e.origin === OLD_ADDRESS && e.source === frame.contentWindow) end(readLoad(e.data)); };
    const late = setTimeout(() => end(null), PATIENCE_MS);
    addEventListener('message', hear);
    document.body.append(frame);
  });
}

/** Is it still to be asked? */
export const isDue = (host: string, storage: Kept | null): boolean => host === NEW_HOST && storage !== null && storage.getItem(DONE) !== 'yes' && Number(storage.getItem(DONE) ?? 0) < ATTEMPTS;

/** On the first visit here. True when the page has to be loaded again, because the language and the like are read right at the beginning. */
export async function carryOver(storage: Storage | null, vault: Vault | null, ask = fetchOld, host = location.hostname, online = navigator.onLine): Promise<boolean> {
  try {
    if (!isDue(host, storage) || !online) return false;
    storage!.setItem(DONE, String(Number(storage!.getItem(DONE) ?? 0) + 1));
    const load = await ask();
    if (!load) return false;
    const isNew = await unpack(load, storage!, vault);
    storage!.setItem(DONE, 'yes');
    return isNew;
  } catch (error) {
    console.warn('Umzug:', error);
    return false;
  }
}
