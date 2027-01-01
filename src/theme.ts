import { t } from './i18n';
/** The colours of the interface; the values are in theme.css. */
export const THEMES = { brown: t('braun'), blue: t('blau') };
export type Theme = keyof typeof THEMES;

export const theme = (): Theme => (document.documentElement.dataset.theme === 'blue' ? 'blue' : 'brown');

export function chooseTheme(wanted: Theme): void {
  document.documentElement.dataset.theme = wanted;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--panel').trim());
  try { localStorage.setItem('rts.theme', wanted); } catch { /* only for this visit */ }
}
