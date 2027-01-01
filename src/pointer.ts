import type { Source } from './sim/rules';

/** What a right click would do here, shown beside the arrow of the mouse. Drawn in 24 by 24. */
export const SIGNS = {
  move: '<path d="M12 4v13M6.500 12 12 17.500 17.500 12" fill="none" stroke="#9be07a" stroke-width="3"/>',
  attack: '<path d="M19.500 4.500 18.800 8.300 10.600 16.500 7.500 13.400 15.700 5.200z" fill="#e8edf2" stroke="#8b949e" stroke-width=".6"/><path d="M5.800 12.300 11.700 18.200M8 16 4.600 19.400" stroke="#e0a83c" stroke-width="2.400"/>',
  repair: '<path d="M8 19 14.500 9" stroke="#b98a5a" stroke-width="2.800"/><path d="M9.500 6.500 18.500 11.500" stroke="#cfd6dd" stroke-width="5"/>',
  build: '<path d="M4.500 18.500h15M6 14h5.500v4H6zM12.500 14H18v4h-5.500zM9 9.500h6v4H9z" fill="#c9805a" stroke="#f3ead6" stroke-width="1"/>',
  bucket: '<path d="M7 9.500h10l-1.600 9.500H8.600z" fill="#5fa8e0" stroke="#e8edf2" stroke-width="1.300"/><path d="M7 9.500C8 4 16 4 17 9.500" fill="none" stroke="#e8edf2" stroke-width="1.300"/>',
  talk: '<path d="M4 4.500h16v10.500h-8.500l-4 4.500v-4.500H4z" fill="#f3ead6" stroke="#7a5a2a" stroke-width="1.600" stroke-linejoin="round"/><path d="M7.500 8.300h9M7.500 11.300h6" stroke="#7a5a2a" stroke-width="1.600"/>',
  mask: '<path d="M3.500 8.500C7 6.500 10 7 12 8.800 14 7 17 6.500 20.500 8.500c.300 5-2 8-5 8-1.800 0-2.700-1.700-3.500-2.700-.800 1-1.700 2.700-3.500 2.700-3 0-5.300-3-5-8z" fill="#2b2a33" stroke="#f3ead6" stroke-width="1.300"/><path d="M6.800 11.300c1.300-1 2.700-.800 3.600.500-1.300.900-2.700.800-3.600-.500zM17.200 11.300c-1.300-1-2.700-.800-3.600.500 1.300.900 2.700.800 3.600-.500z" fill="#f3ead6"/>',
  enter: '<path d="M12.500 4.500h6.500v15h-6.500" fill="none" stroke="#d9ae52" stroke-width="2.400"/><path d="M4 12h10M10.500 8l4 4-4 4" fill="none" stroke="#9be07a" stroke-width="2.600"/>',
  leave: '<path d="M11.500 4.500H5v15h6.500" fill="none" stroke="#d9ae52" stroke-width="2.400"/><path d="M9 12h10M15.500 8l4 4-4 4" fill="none" stroke="#9be07a" stroke-width="2.600"/>',
  axe: '<path d="M7.500 19.500 15 6" stroke="#b98a5a" stroke-width="2.600"/><path d="M12 5.500 18.500 5c1.500 3 .8 5.500-1 7.500L12.500 10z" fill="#cfd6dd"/>',
  pick: '<path d="M8 19.500 13.500 8" stroke="#b98a5a" stroke-width="2.600"/><path d="M5 8.500C10 4 16.500 6.500 19.500 13" fill="none" stroke="#cfd6dd" stroke-width="2.600"/>',
  sickle: '<path d="M7 19.500l3-4.500" stroke="#b98a5a" stroke-width="3"/><path d="M10 15C19 17 21 7.500 11.500 4.500 17 9 15 13 10 15z" fill="#cfd6dd"/>',
  berries: '<path d="M12 10C12 7 13.500 5 16 4" fill="none" stroke="#b98a5a" stroke-width="1.800"/><path d="M12 8C8.500 8.500 6 7 5 4.500 8.500 3.500 11.500 5 12 8z" fill="#8fcf6a"/><circle cx="8.500" cy="13" r="3.600" fill="#d8433a"/><circle cx="15.500" cy="13" r="3.600" fill="#d8433a"/><circle cx="12" cy="17.500" r="3.600" fill="#ec5a4a"/>',
  spear: '<path d="M5 19 15 9" stroke="#b98a5a" stroke-width="2.400"/><path d="M13 7.500 20 4l-3.500 7z" fill="#cfd6dd"/>',
  deliver: '<path d="M8 8.500h8c3.500 5 3 11 0 11H8c-3 0-3.500-6 0-11z" fill="#c9a86a" stroke="#f3ead6" stroke-width="1"/><path d="M8.500 8 7 4.500h10L15.500 8" fill="#c9a86a" stroke="#f3ead6" stroke-width="1"/>',
  fire: '<path d="M12 3.500c1 4 6 6 5.500 11-.4 3.600-3 5.500-5.500 5.500s-5.200-1.800-5.500-5C6.200 11.500 9 10.500 9 7c2 1 3 2.500 3 4.500 1.200-1.500 1-5 0-8z" fill="#ff9a2e" stroke="#ffd45c" stroke-width="1"/>',
  flag: '<path d="M7.500 20V4" stroke="#b98a5a" stroke-width="2.200"/><path d="M8.500 4.500 18.500 8l-10 4z" fill="#ffd45c"/>',
  no: '<circle cx="12" cy="12" r="7" fill="none" stroke="#ff6a4d" stroke-width="2.800"/><path d="M7.500 16.500l9-9" stroke="#ff6a4d" stroke-width="2.800"/>',
} as const;
export type Sign = keyof typeof SIGNS;

const GATHERS: Record<Source, Sign> = { wood: 'axe', gold: 'pick', stone: 'pick', farm: 'sickle', forage: 'berries', hunt: 'spear', fish: 'spear' };
export const signFor = (source: Source): Sign => GATHERS[source];

const made = new Map<Sign, string>();
/** The usual arrow with the sign on a dark disc below it, as a value for `cursor`. */
export function cursorOf(sign: Sign): string {
  let cursor = made.get(sign);
  if (!cursor) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="46" height="46"><path d="M2 2v18.500l4.800-4.300 3 6.800 3.200-1.400-3-6.700h6.500z" fill="#fff" stroke="#111" stroke-width="1.300"/>`
      + `<circle cx="30" cy="30" r="14.500" fill="#1d1a14" fill-opacity=".9" stroke="${sign === 'no' || sign === 'attack' ? '#ff6a4d' : '#d9ae52'}" stroke-width="1.500"/><g transform="translate(18 18)" stroke-linecap="round" stroke-linejoin="round">${SIGNS[sign]}</g></svg>`;
    cursor = `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 2, default`;
    made.set(sign, cursor);
  }
  return cursor;
}
