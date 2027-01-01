import { BOOK } from './book';
import { PLAY } from './play';
import { SCRIPT } from './script';
import { UI } from './ui';

/** From the German text to the English one, see i18n.ts. */
export const EN: Record<string, string> = { ...UI, ...PLAY, ...BOOK, ...SCRIPT };

export { EMPTY, SAMPLES } from './long/samples';
export { mapBriefing, scriptBriefing } from './long/briefings';
