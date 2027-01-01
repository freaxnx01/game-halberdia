/** Switches that are remembered in this browser. */
export interface Options {
  /** Is there a limit to the population? */
  limit: boolean;
  /** Does the delete key ask first? */
  sure: boolean;
  /** Do packs of wolves live in the woods? */
  wolves: boolean;
  /** Does a building that is torn down give back all it cost, not only half? */
  whole: boolean;
  /** Are the animals protected? */
  spare: boolean;
}
const USUAL: Options = { limit: true, sure: false, wolves: true, whole: false, spare: false };
const KEY = 'rts.options';

export function readOptions(stored: string | null): Options {
  try {
    const read = JSON.parse(stored ?? '') as Partial<Options>;
    const get = (key: keyof Options) => (typeof read[key] === 'boolean' ? read[key]! : USUAL[key]);
    return { limit: get('limit'), sure: get('sure'), wolves: get('wolves'), whole: get('whole'), spare: get('spare') };
  } catch { return { ...USUAL }; }
}
export function rememberedOptions(): Options {
  try { return readOptions(localStorage.getItem(KEY)); } catch { return { ...USUAL }; }
}
export function rememberOptions(options: Options): void {
  try { localStorage.setItem(KEY, JSON.stringify(options)); } catch { /* only for this visit */ }
}
