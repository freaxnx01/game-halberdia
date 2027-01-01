import { cleanName, COLOURS, LONGEST_NAME, NEEDED, PERCENT, SUPPLIES, type Change, type Custom, type Pace, type Trait } from './custom';
import { heroName, buildingName, unitNames } from './hud';
import { isChosen, BUILDINGS, FIGHTERS, isHero, LAST_AGE, TRAINING, USELESS, type BuildingType, type Civ, type Resource } from './sim/rules';
import { t } from './i18n';

const USUAL_SUPPLIES: Record<Resource, number> = { food: 400, wood: 300, gold: 100, stone: 200 };
const RESOURCES: Record<Resource, string> = { food: t('Nahrung'), wood: t('Holz'), gold: t('Gold'), stone: t('Stein') };
const PACES: Record<Pace, string> = { gather: t('Sammeln'), build: t('Bauen'), train: t('Ausbilden') };
const TRAITS: Record<Trait, string> = { cost: t('Kosten'), health: t('Leben'), attack: t('Schaden'), pace: t('Tempo') };

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] => {
  const made = Object.assign(document.createElement(tag), more);
  made.append(...inside);
  return made;
};
/** What is not as usual stands out. */
function select(label: string, options: [value: number, name: string][], now: number, usual: number, choose: (value: number) => void): HTMLSelectElement {
  const made = make('select', { ariaLabel: label, title: label }, ...options.map(([value, name]) => make('option', { value: String(value), textContent: name })));
  made.value = String(now);
  const mark = () => made.classList.toggle('changed', Number(made.value) !== usual);
  made.addEventListener('change', () => { choose(Number(made.value)); mark(); });
  mark();
  return made;
}
const percents = PERCENT.map((n): [number, string] => [n, `${n} %`]);

/** All that can be changed, for the sides that play; tells every change at once. */
export function rulesTable(custom: Custom, civs: Civ[], names: Record<Civ, string>, changed: (custom: Custom) => void): HTMLElement {
  const tell = () => changed(custom);
  const line = (title: string, ...parts: HTMLElement[]) => make('section', {}, make('h2', { textContent: title }), make('div', { className: 'fields' }, ...parts));
  const field = (label: string, control: HTMLElement) => make('label', {}, make('span', { textContent: label }), control);

  const supplies = (Object.keys(RESOURCES) as Resource[]).map((r) => field(RESOURCES[r], select(RESOURCES[r], SUPPLIES.map((n) => [n, String(n)]), custom.stock[r] ?? USUAL_SUPPLIES[r], USUAL_SUPPLIES[r], (n) => {
    if (n === USUAL_SUPPLIES[r]) delete custom.stock[r]; else custom.stock[r] = n;
    tell();
  })));
  const paces = (Object.keys(PACES) as Pace[]).map((p) => field(PACES[p], select(PACES[p], percents, custom.work[p] ?? 100, 100, (n) => {
    if (n === 100) delete custom.work[p]; else custom.work[p] = n;
    tell();
  })));
  const people = civs.flatMap((civ) => {
    const name = make('input', { value: custom.names[civ] ?? '', placeholder: names[civ], maxLength: LONGEST_NAME, ariaLabel: t`Name für ${names[civ]}` });
    name.addEventListener('change', () => {
      name.value = cleanName(name.value);
      if (name.value) custom.names[civ] = name.value; else delete custom.names[civ];
      tell();
    });
    const colour = select(t`Farbe für ${names[civ]}`, [[-1, t('übliche Farbe')], ...COLOURS.map(([n], i): [number, string] => [i, n])], custom.colours[civ] ?? -1, -1, (n) => {
      if (n < 0) delete custom.colours[civ]; else custom.colours[civ] = n;
      tell();
    });
    return [make('div', { className: 'side' }, name, colour)];
  });

  const table = (title: string, rows: [key: string, name: string, traits: Trait[]][], all: Record<string, Change>, columns: Trait[]) => {
    const body = rows.map(([key, name, traits]) => {
      const change = (then: (one: Change) => void) => {
        const one = all[key] ?? {};
        then(one);
        if (Object.keys(one).length) all[key] = one; else delete all[key];
        tell();
      };
      const row = make('tr', {});
      const have = make('input', { type: 'checkbox', checked: !all[key]?.off, disabled: NEEDED.includes(key), ariaLabel: t`${name} erlaubt` });
      const show = () => { row.classList.toggle('off', !have.checked); for (const s of row.querySelectorAll('select')) s.disabled = !have.checked; };
      have.addEventListener('change', () => { change((one) => { if (have.checked) delete one.off; else one.off = true; }); show(); });
      row.append(make('th', { scope: 'row' }, make('label', {}, have, name)), ...columns.map((trait) => make('td', {}, ...(traits.includes(trait) ? [select(`${name}: ${TRAITS[trait]}`, percents, all[key]?.[trait] ?? 100, 100, (n) => change((one) => { if (n === 100) delete one[trait]; else one[trait] = n; }))] : []))));
      show();
      return row;
    });
    return make('section', {}, make('h2', { textContent: title }), make('table', {}, make('thead', {}, make('tr', {}, make('th', { scope: 'col', textContent: t('erlaubt') }), ...columns.map((t) => make('th', { scope: 'col', textContent: TRAITS[t] })))), make('tbody', {}, ...body)));
  };
  // each kind once, called as by the first side that has it
  const once = <T extends string>(of: (civ: Civ) => T[]): [T, Civ][] => [...civs.flatMap((civ) => of(civ).map((key): [T, Civ] => [key, civ])).reduce((all, [key, civ]) => (all.has(key) ? all : all.set(key, civ)), new Map<T, Civ>())];
  const units = once((civ) => Object.keys(TRAINING[civ])).map(([kind, civ]): [string, string, Trait[]] =>
    [kind, isHero(kind) ? (kind === 'hero' ? t('Helden') : isChosen(kind) ? heroName(civ, kind) : t('Helden der Neuzeit')) : unitNames(civ, kind)[1], FIGHTERS[civ][kind]?.attack ? ['cost', 'health', 'attack', 'pace'] : ['cost', 'health', 'pace']]);
  const buildings = once((civ) => (Object.keys(BUILDINGS[civ]) as BuildingType[]).filter((type) => type !== 'bridge' && !USELESS[civ].includes(type) && [1, 2, 3, 4].slice(0, LAST_AGE[civ]).includes(Math.min(4, BUILDINGS[civ][type].age ?? 1))))
    .map(([type, civ]): [string, string, Trait[]] => [type, type === 'wonder' ? t('Wunder') : buildingName(type, civ), ['cost', 'health']]);

  return make('div', { className: 'rules' },
    make('div', {}, line(t('Vorräte am Anfang'), ...supplies), line(t('Arbeitstempo'), ...paces), line(t('Namen und Farben'), ...people), make('p', { className: 'note', textContent: t('Vorräte, Tempo, Einheiten und Gebäude gelten für alle Seiten gleich.') })),
    table(t('Einheiten'), units, custom.units, ['cost', 'health', 'attack', 'pace']), table(t('Gebäude'), buildings, custom.buildings, ['cost', 'health']));
}
