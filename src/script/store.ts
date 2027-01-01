import { t } from '../i18n';

export interface OwnScript { name: string; text: string }
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'rts.scripts';
export const LONGEST_SCRIPT = 40_000;

/** The scripts of a player, kept in the browser. */
export class OwnScripts {
  constructor(private readonly store: Store | null) {}

  list(): OwnScript[] {
    try {
      const all: unknown = JSON.parse(this.store?.getItem(KEY) ?? '[]');
      return Array.isArray(all) ? all.filter((s): s is OwnScript => typeof s?.name === 'string' && typeof s.text === 'string' && s.text.length <= LONGEST_SCRIPT) : [];
    } catch { return []; }
  }

  get(name: string | null): OwnScript | null { return this.list().find((s) => s.name === name) ?? null; }

  /** False when there is no room. */
  put(name: string, text: string): boolean {
    if (text.length > LONGEST_SCRIPT) return false;
    const all = this.list();
    const old = all.find((s) => s.name === name);
    if (old) old.text = text;
    else all.push({ name, text });
    return this.keep(all);
  }

  remove(name: string): void { this.keep(this.list().filter((s) => s.name !== name)); }

  /** One that came from somewhere else. The same text is not kept twice; says under which name it is here, null without room. */
  adopt({ name, text }: OwnScript): string | null {
    const known = this.list().find((s) => s.text === text);
    if (known) return known.name;
    const names = this.list().map((s) => s.name);
    let free = name;
    for (let n = 2; names.includes(free); n++) free = `${name} (${n})`;
    return this.put(free, text) ? free : null;
  }

  freeName(wanted = t('Skript')): string {
    const names = this.list().map((s) => s.name);
    if (wanted !== t('Skript') && !names.includes(wanted)) return wanted;
    let n = 1;
    while (names.includes(`${wanted} ${n}`)) n++;
    return `${wanted} ${n}`;
  }

  private keep(all: OwnScript[]): boolean {
    try { this.store?.setItem(KEY, JSON.stringify(all)); return this.store !== null; } catch { return false; }
  }
}
