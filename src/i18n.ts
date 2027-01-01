/**
 * German is written in the code, marked with t; every other language is a list from the German text to its own, see en/.
 * A language is chosen once, when the page loads: another one loads the page again.
 */
export const LANGUAGES = { de: 'Deutsch', en: 'English' };
export type Language = keyof typeof LANGUAGES;
const KEY = 'rts.language';

function chosen(): Language {
  try {
    const kept = localStorage.getItem(KEY);
    if (kept && kept in LANGUAGES) return kept as Language;
  } catch { /* private mode */ }
  return 'de';
}
export const language: Language = chosen();
/** For dates and numbers. */
export const LOCALE = language === 'en' ? 'en-GB' : 'de-CH';

/** Whole pieces of text that are written anew in English instead of being looked up line by line. Null in German. */
export const english = language === 'en' ? await import('./en') : null;
const words: Record<string, string> = english?.EN ?? {};

/** `{0}`, `{1}` … stand for what is filled in. */
export function fill(text: string, values: readonly unknown[]): string {
  return text.replace(/\{(\d)\}/g, (_, i: string) => String(values[Number(i)]));
}
export const keyOf = (strings: readonly string[]): string => strings.reduce((all, part, i) => `${all}{${i - 1}}${part}`);

/** A mark at the end tells apart what is one word in German but several elsewhere, like 'Bürger' and 'Bürger~many'. */
const german = (key: string): string => key.replace(/~\w+$/, '');

/** t('Speichern') or t`Noch ${n} Holz`. What is missing stays German. */
export function t(text: string | TemplateStringsArray, ...values: unknown[]): string {
  const key = typeof text === 'string' ? text : keyOf(text);
  return typeof text === 'string' ? words[key] ?? german(key) : fill(words[key] ?? german(key), values);
}

export function chooseLanguage(wanted: Language): void {
  try { localStorage.setItem(KEY, wanted); } catch { /* stays as it is */ }
}

/** The texts that stand in the page itself. */
export function translatePage(): void {
  document.documentElement.lang = language;
  if (language === 'de') return;
  for (const element of document.querySelectorAll('body *')) {
    for (const name of ['data-hint', 'data-name', 'data-key-name', 'aria-label', 'title']) {
      const text = element.getAttribute(name);
      if (text) element.setAttribute(name, t(text));
    }
    for (const node of element.childNodes) if (node.nodeType === Node.TEXT_NODE && node.nodeValue!.trim()) node.nodeValue = t(node.nodeValue!.trim());
  }
}
