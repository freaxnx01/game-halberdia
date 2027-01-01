import { FORTIFICATIONS, SCALE, TRAINING, type BuildingType, type Civ, type Source } from './sim/rules';
import type { Ornament, Sim, SimDeposit } from './sim/sim';
import { DECORATION, HAS_REINDEER, RADII, sourceOf, villagePlacements } from './layout';
import { SUMMERY, KINDS, type PetKind } from './petLife';
import { isBoat } from './sim/rules';
import { isDry } from './water';
import { t } from './i18n';

/** So many of a kind can be drawn. */
export const PET_LIMIT = 80;

/** What the panel of the creative mode offers, page by page. */
export const PAGES = { houses: t('Häuser'), walls: t('Mauern'), people: t('Leute'), machines: t('Geräte'), nature: t('Natur'), animals: t('Tiere'), ornaments: t('Schmuck') } as const;
export type Page = keyof typeof PAGES;

const NAMES: Record<string, string> = {
  gold: t('Gold'), stone: t('Stein'), berries: t('Beeren'), mushroom: t('Pilze'), duck: t('Ente'), stork: t('Storch'), deer: isDry ? t('Gazelle') : HAS_REINDEER ? t('Rentier') : t('Hirsch'), roe: t('Reh'), goat: t('Ziege'), boar: t('Wildschwein'), fish: t('Fische'), birch: t('Birke'), oak: t('Eiche'),
  tree_round: t('Runder Baum'), tree_tall: t('Hoher Baum'), tree_wide: t('Breiter Baum'), tree: t('Baum'), palm: t('Palme'), acacia: t('Akazie'),
  cow: t('Kuh'), sheep: t('Schaf'), hen: t('Huhn'), dog: t('Hund'), cat: t('Katze'), hare: t('Hase'), zebra: t('Zebra'), elephant: t('Elefant'), baobab: t('Affenbrotbaum'), fox: t('Fuchs'), squirrel: t('Eichhörnchen'), wolf: t('Wolf'), donkey: t('Esel'), meerkat: t('Erdmännchen'), frog: t('Frosch'), fennec: t('Wüstenfuchs'), lynx: t('Luchs'),
  paving: t('Pflaster'), fountain: t('Stadtbrunnen'), statue: t('Statue'), lantern: t('Laterne'), well: t('Brunnen'), haystack: t('Heuhaufen'), woodpile: t('Holzstapel'), fence: t('Zaun'), christmas_tree: t('Weihnachtsbaum'), snowman: t('Schneemann'), stonehenge: t('Stonehenge'), flowers: t('Blumen'), brazier: t('Feuerkorb'), trough: t('Wassertrog'),
};
/** Null for buildings and units, which have their names already. */
export const creativeName = (key: string): string | null => NAMES[key] ?? NAMES[key.replace(/_\d+$/, '')] ?? null;

const MACHINES = ['ram', 'catapult', 'trebuchet', 'ballista', 'wagon', 'siege_tower', 'cannon', 'organ_gun', 'fieldgun', 'horsegun', 'mortar', 'maxim', 'quickgun', 'armoured_car', 'skygun', 'howitzer', 'searchlight', 'balloon', 'monoplane', 'airship'];

export interface Offer { buildings: BuildingType[]; units: string[]; trees: string[]; water: boolean; winter: boolean }

export function itemsOf(page: Page, { buildings, units, trees, water, winter }: Offer): string[] {
  const dry = (key: string) => water || (key !== 'dock' && !isBoat(key));
  const isMachine = (kind: string) => MACHINES.includes(kind) || isBoat(kind);
  switch (page) {
    case 'houses': return buildings.filter((b) => !FORTIFICATIONS.includes(b) && dry(b));
    case 'walls': return buildings.filter((b) => FORTIFICATIONS.includes(b));
    case 'people': return units.filter((u) => !isMachine(u));
    case 'machines': return units.filter((u) => isMachine(u) && dry(u));
    case 'nature': return [...trees, 'berries', ...(winter ? [] : ['mushroom']), 'gold', 'stone'];
    case 'animals': return [...KINDS.filter((kind) => (kind !== 'duck' || water) && !(winter && SUMMERY.includes(kind))), 'deer', 'roe', 'boar', ...(water ? ['fish'] : [])];
    case 'ornaments': return ['paving', ...Object.keys(DECORATION).filter((name) => name !== (winter ? 'flowers' : 'snowman'))];
  }
}

export const unitsOf = (civ: Civ): string[] => Object.keys(TRAINING[civ]);

export const isPet = (name: string): name is PetKind => (KINDS as readonly string[]).includes(name);

/** One tree, animal or ore at this place in map units; null where nothing can be. */
export function plantAt(sim: Sim, name: string, at: { x: number; z: number }): SimDeposit | { id: number } | null {
  if (isPet(name)) return [...sim.pets.values()].filter((p) => p.kind === name).length < PET_LIMIT ? sim.keep(name, Math.round(at.x * SCALE), Math.round(at.z * SCALE)) : null;
  const source: Exclude<Source, 'farm'> = sourceOf(name);
  return sim.plant(name, source, Math.round(at.x * SCALE), Math.round(at.z * SCALE), Math.round(RADII[source] * SCALE));
}

/** Ornaments keep to half steps, so that fences meet. */
export const ornamentSpot = ({ x, z }: { x: number; z: number }) => ({ x: Math.round(x * 2) / 2, z: Math.round(z * 2) / 2 });

export function adornAt(sim: Sim, name: string, { x, z }: { x: number; z: number }, turns: number): Ornament | null {
  const [w, d] = DECORATION[name]!;
  return sim.adorn(name, Math.round(x * SCALE), Math.round(z * SCALE), Math.round(w * SCALE), Math.round(d * SCALE), turns);
}

/** The small things of the village, here as ornaments that can be taken away. */
export function adornVillage(sim: Sim, civ: Civ, shown: string[]): void {
  for (const { name, x, z, turns } of villagePlacements(civ)) if (shown.includes(name)) adornAt(sim, name, { x, z }, turns);
}

/** Size and direction of a planted tree, always the same for the same one. */
export const shapeOfPlant = (id: number) => ({ size: 0.85 + ((id * 37) % 36) / 100, turn: id * 2.39996 });
