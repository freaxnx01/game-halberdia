import { t } from './i18n';
import type { Vault } from './vault';

export interface SaveInfo { id: string; name: string; details: string; /** Milliseconds since 1970. */ date: number }

const LIST = 'rts.saves';
/** The game that saved itself, and the one before it. */
const [AUTO, BEFORE] = ['auto', 'auto-before'];
const key = (id: string) => `rts.save.${id}`;

/**
 * Saved games in this browser. The list is kept apart from the games, so that it is quick to read. What the player saves goes into the
 * vault, where there is much room; the game that saves itself stays in the storage, because a page that is being closed cannot wait.
 */
export class Saves<T> {
  constructor(private readonly storage: Storage | null, private readonly vault: Vault | null = null) {}

  list(): SaveInfo[] {
    const all = this.read<SaveInfo[]>(LIST);
    return Array.isArray(all) ? all.sort((a, b) => b.date - a.date) : [];
  }

  get(id: string): T | null {
    return this.read<T>(key(id));
  }

  /** Wherever it is. */
  async open(id: string): Promise<T | null> {
    const here = this.get(id);
    if (here) return here;
    try { return JSON.parse((await this.vault?.get(key(id))) ?? 'null') as T | null; } catch { return null; }
  }

  /** The game as it is right now. The id, or null when there is no room anywhere. `replace` overwrites this one. */
  async save(name: string, details: string, game: T, date: number, replace?: string): Promise<string | null> {
    if (!this.storage) return null;
    const id = replace ?? this.freeId(date);
    const text = JSON.stringify(game);
    if (!(await this.vault?.set(key(id), text))) return this.put(name, details, JSON.parse(text) as T, date, replace);
    try {
      this.enlist({ id, name, details, date });
    } catch {
      if (!replace) void this.vault!.remove(key(id));
      return null;
    }
    this.storage.removeItem(key(id));
    return id;
  }

  /** Games from before there was a vault move there; each stays where it was until it has arrived. */
  async settle(): Promise<void> {
    for (const { id } of this.list()) {
      const text = id === AUTO || id === BEFORE ? null : this.storage!.getItem(key(id));
      if (text && (await this.vault?.set(key(id), text)) && this.storage!.getItem(key(id)) === text) this.storage!.removeItem(key(id));
    }
  }

  /** At once and into the storage. The id, or null when there is no room. `replace` overwrites this one. */
  put(name: string, details: string, game: T, date: number, replace?: string): string | null {
    if (!this.storage) return null;
    const id = replace ?? this.freeId(date);
    try {
      // the browser keeps the old value when the new one does not fit
      this.storage.setItem(key(id), JSON.stringify(game));
    } catch {
      return null;
    }
    try {
      this.enlist({ id, name, details, date });
    } catch {
      if (!replace) this.storage.removeItem(key(id));
      return null;
    }
    return id;
  }

  /** Saves by itself in a place of its own. `first`: another game than the last time, so that one moves on. */
  keep(details: string, game: T, date: number, first: boolean): boolean {
    const old = first ? this.last() : null;
    const its = old && this.get(AUTO);
    if (!this.put(t('Automatisch'), details, game, date, AUTO)) return false;
    if (old && its) this.put(t('Automatisch, Partie davor'), old.details, its, old.date, BEFORE);
    return true;
  }
  /** The last game that saved itself. */
  last(): SaveInfo | null {
    return this.list().find((s) => s.id === AUTO) ?? null;
  }
  /** That one is over. */
  forget(): void {
    if (this.last()) this.remove(AUTO);
  }
  /** Those that the player has named. */
  named(): number {
    return this.list().filter((s) => s.id !== AUTO && s.id !== BEFORE).length;
  }

  remove(id: string): void {
    this.storage?.setItem(LIST, JSON.stringify(this.list().filter((s) => s.id !== id)));
    this.storage?.removeItem(key(id));
    void this.vault?.remove(key(id));
  }

  private freeId(date: number): string {
    const taken = new Set(this.list().map((s) => s.id));
    let n = taken.size;
    while (taken.has(`${date.toString(36)}-${n}`)) n++;
    return `${date.toString(36)}-${n}`;
  }
  private enlist(info: SaveInfo): void {
    this.storage!.setItem(LIST, JSON.stringify([...this.list().filter((s) => s.id !== info.id), info]));
  }

  private read<V>(name: string): V | null {
    try {
      return JSON.parse(this.storage?.getItem(name) ?? 'null') as V | null;
    } catch {
      return null;
    }
  }
}
