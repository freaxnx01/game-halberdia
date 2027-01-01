/** A place for long texts. Nothing here ever throws: without room or without permission the answer is null or false. */
export interface Vault {
  get(key: string): Promise<string | null>;
  /** True once it is really written. */
  set(key: string, text: string): Promise<boolean>;
  remove(key: string): Promise<boolean>;
}

const [NAME, TEXTS] = ['rts', 'texts'];
/** Some browsers never answer; the game must start all the same. */
const PATIENCE_MS = 4000;

/** The database of the browser: hundreds of megabytes, where the storage has room for five. */
export function browserVault(): Vault | null {
  let factory: IDBFactory | undefined;
  try { factory = globalThis.indexedDB; } catch { /* forbidden */ }
  if (!factory) return null;
  let opened: Promise<IDBDatabase> | null = null;
  const open = () => opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open(NAME, 1);
    const late = setTimeout(() => reject(new Error('keine Antwort')), PATIENCE_MS);
    request.onupgradeneeded = () => request.result.createObjectStore(TEXTS);
    request.onerror = () => { clearTimeout(late); reject(request.error); };
    request.onsuccess = () => {
      clearTimeout(late);
      const db = request.result;
      db.onversionchange = () => { db.close(); opened = null; };
      db.onclose = () => { opened = null; };
      resolve(db);
    };
  });
  const work = async <V>(mode: IDBTransactionMode, act: (texts: IDBObjectStore) => IDBRequest<V>): Promise<V> => {
    const db = await open();
    return new Promise<V>((resolve, reject) => {
      const all = db.transaction(TEXTS, mode);
      const request = act(all.objectStore(TEXTS));
      all.oncomplete = () => resolve(request.result);
      all.onabort = all.onerror = () => reject(all.error);
    });
  };
  return {
    get: (key) => work<unknown>('readonly', (texts) => texts.get(key)).then((text) => (typeof text === 'string' ? text : null), () => null),
    set: (key, text) => work('readwrite', (texts) => texts.put(text, key)).then(() => true, () => false),
    remove: (key) => work('readwrite', (texts) => texts.delete(key)).then(() => true, () => false),
  };
}

/** Asks the browser not to throw anything away when it needs room. */
export function stayHere(): void {
  try { void navigator.storage?.persist?.().catch(() => false); } catch { /* it decides by itself */ }
}
