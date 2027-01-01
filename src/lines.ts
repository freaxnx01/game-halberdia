import SAID from '../scripts/voices.json';
import MARKS from '../sound/voices.json';
import { CIV_NAMES, heroName } from './hud';
import { language as spoken, t } from './i18n';
import { meaningOf } from './meanings';
import type { Civ } from './sim/rules';
import { voicesOf, type Marks, type Occasion, type Speaker } from './speech';

/** Where a line can be heard: the file, the second it begins and how many it takes. */
export interface Heard { voice: string; start: number; seconds: number; by?: string }
export interface Line { text: string; /** In the language of the player. */ means?: string; heard: Heard[] }
/** What one kind of people of a side says, in one language. */
export interface Saying { language: string; code: string; who: string; when: { name: string; lines: Line[] }[] }

const said = SAID as unknown as Record<string, { language: string; lines: Record<string, Partial<Record<Occasion, string[]>>> }>;
const marks = MARKS as unknown as Record<string, Marks>;

const WHEN: Record<Occasion, string> = { select: t('Beim Anklicken'), go: t('Auf dem Weg'), work: t('Bei der Arbeit'), attack: t('Beim Angriff'), cry: t('Für den besonderen Moment') };
const LANGUAGE: Record<string, string> = {
  en: t('Englisch'), fr: t('Französisch'), de: t('Deutsch'), is: t('Isländisch, das dem Altnordischen der Wikinger noch nahe ist'), cy: t('Walisisch, mit der Sprache der Pikten wohl verwandt'),
  tr: t('Türkisch'), cs: t('Tschechisch'), pl: t('Polnisch'), sv: t('Schwedisch'), swiss: t('Zürichdeutsch'), 'swiss-it': t('Italienisch, aus dem Tessin'), 'swiss-fr': t('Französisch, aus dem Welschland'), 'swiss-rm': t('Italienisch und Rätoromanisch, aus Graubünden'),
};

function nameOf(voice: string, who: string): string {
  if (who === 'citizen') return t('Bürgerinnen und Bürger');
  if (who === 'soldier') return voice === 'swiss-fr' ? t`Soldaten, ${heroName('swiss', 'marshal')} und ${heroName('swiss', 'general')}` : t('Soldaten');
  if (who === 'maid') return voice === 'france' ? heroName('france', 'hero') : voice === 'swiss-fr' ? heroName('swiss', 'royaume') : t('Schildmaiden');
  return heroName('swiss', who === 'winkelried' ? 'hero' : who);
}

/** Everything a people says, as it is written, with where to hear it. */
export function linesOf(civ: Civ): Saying[] {
  return voicesOf(civ).flatMap((voice) => {
    const { language, lines } = said[voice]!;
    return Object.entries(lines).map(([who, occasions]) => ({
      language: LANGUAGE[voice] ?? LANGUAGE[language]!, code: voice === 'swiss' ? 'gsw' : language, who: nameOf(voice, who),
      when: (Object.entries(occasions) as [Occasion, string[]][]).map(([occasion, texts]) => {
        const found = new Map<string, Heard[]>();
        const speakers: [Speaker, string?][] = who === 'citizen' ? [['woman', t('Bürgerin')], ['man', t('Bürger')]] : [[who as Speaker]];
        texts.forEach((full, i) => {
          // after a bar stands how it is pronounced, only for the machine
          const text = full.split('|')[0]!;
          const heard = speakers.flatMap(([speaker, by]) => {
            const mark = marks[voice]?.[speaker]?.[occasion]?.[i];
            return mark ? [{ voice, start: mark[0], seconds: mark[1], ...(by ? { by } : {}) }] : [];
          });
          found.set(text, [...(found.get(text) ?? []), ...heard]);
        });
        return { name: WHEN[occasion], lines: [...found].map(([text, heard]) => { const means = meaningOf(text, spoken); return { text, heard, ...(means ? { means } : {}) }; }) };
      }),
    }));
  });
}

export const titleOf = (civ: Civ): string => t`Sprüche: ${CIV_NAMES[civ]}`;
