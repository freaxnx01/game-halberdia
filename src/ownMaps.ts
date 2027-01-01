import { readPlan } from './plan';
import { t } from './i18n';

/** `rules`: how one plays on it, see custom.ts; `script`: the name of the script that belongs to it. */
export interface OwnMap { name: string; code: string; rules?: string; script?: string }
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const [KEY, DRAFT] = ['rts.maps', 'rts.mapDraft'];

/** The maps a player has drawn, kept in the browser. */
export class OwnMaps {
  constructor(private readonly store: Store | null) {}

  list(): OwnMap[] {
    try {
      const all: unknown = JSON.parse(this.store?.getItem(KEY) ?? '[]');
      return Array.isArray(all) ? all.filter((m): m is OwnMap => typeof m?.name === 'string' && typeof m.code === 'string' && !!readPlan(m.code)) : [];
    } catch { return []; }
  }

  /** False when there is no room. */
  put(name: string, code: string, rules?: string): boolean {
    const all = this.list();
    const old = all.find((m) => m.name === name);
    const map = old ?? { name, code };
    map.code = code;
    // drawing on does not change the rules
    if (rules) map.rules = rules;
    else if (rules === '') delete map.rules;
    if (!old) all.push(map);
    return this.keep(KEY, JSON.stringify(all));
  }

  /** From now on this script belongs to the map, or none. */
  bind(name: string, script: string | null): boolean {
    const all = this.list();
    const map = all.find((m) => m.name === name);
    if (!map) return false;
    if (script) map.script = script;
    else delete map.script;
    return this.keep(KEY, JSON.stringify(all));
  }

  /** The script has another name now, or is gone. */
  scriptRenamed(from: string, to: string | null): void {
    for (const { name } of this.list().filter((m) => m.script === from)) this.bind(name, to);
  }

  remove(name: string): void {
    this.keep(KEY, JSON.stringify(this.list().filter((m) => m.name !== name)));
  }

  freeName(): string {
    const names = this.list().map((m) => m.name);
    let n = names.length + 1;
    while (names.includes(t`Karte ${n}`)) n++;
    return t`Karte ${n}`;
  }

  get draft(): string | null {
    try { const code = this.store?.getItem(DRAFT); return code && readPlan(code) ? code : null; } catch { return null; }
  }
  set draft(code: string | null) { this.keep(DRAFT, code ?? ''); }

  private keep(key: string, value: string): boolean {
    if (!this.store) return false;
    try { this.store.setItem(key, value); return true; } catch { return false; }
  }
}
