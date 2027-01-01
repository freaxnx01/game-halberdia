import { expect, test } from 'vitest';
import { emptyPlan, readPlan, writePlan } from './plan';
import { mapBriefing, planFromText, planToText } from './planText';
import { READY_MAPS } from './readyMaps';

const TEXT = `Grösse: mittel
Landschaft: grün
Dörfer: [-30, 10] [30, -10]
Für alle gleich: ja

# in der Mitte
See 0 0 6
Fische 2 1
Berg -10 25 4
Wald -40 10 5
Gold -38 -4
Hirsche -20 -25
Gebiet "Alte Furt" 0 10 4`;

test('a map can be described in words', () => {
  const { plan, said } = planFromText(TEXT);
  expect(said).toEqual([]);
  expect(plan!.size).toBe('medium');
  expect(plan!.villages).toEqual([{ x: -30, z: 10 }, { x: 30, z: -10 }]);
  const of = (kind: string) => plan!.items.filter((i) => i.kind === kind).map(({ x, z }) => [x, z]);
  expect(of('water')).toEqual([[0, 0]]); // in the middle it is there once
  expect(of('gold')).toEqual([[-38, -4], [38, 4]]);
  expect(of('rock')).toEqual([[-10, 25], [10, -25]]);
  expect(plan!.zones).toEqual([{ name: 'Alte Furt', x: 0, z: 10, r: 4 }]);
  expect(readPlan(writePlan(plan!))).toEqual(plan);
});

test.each(READY_MAPS.map((m) => [m.name, m.code] as const))('%s is the same after being put into words and read again', (_, code) => {
  const { plan, said } = planFromText(planToText(readPlan(code)!));
  expect(said).toEqual([]);
  const sorted = (c: string) => readPlan(c)!.items.map((i) => JSON.stringify(i)).sort();
  expect(sorted(writePlan(plan!))).toEqual(sorted(code));
  expect(plan!.villages).toEqual(readPlan(code)!.villages);
});

test('it reads what an AI makes of it', () => {
  const { plan, said } = planFromText('Hier ist Deine Karte:\n```text\nGroesse: gross\nLandschaft: Wüste\nDörfer: 3\nFür alle gleich: nein\n- See: (0, 0), 5.5\n* WASSER 4, 3, 4\n- Gold 0 20\n```\n');
  expect(said).toEqual(['Zeile 1 verstehe ich nicht: „Hier ist Deine Karte:“']);
  expect([plan!.size, plan!.land, plan!.villages.length]).toEqual(['large', 'sand', 3]);
  expect(plan!.items).toEqual([{ kind: 'water', x: 0, z: 0, r: 5.5 }, { kind: 'water', x: 4, z: 3, r: 4 }, { kind: 'gold', x: 0, z: 20, r: 1 }]);
});

test('a bridge is as long as the water is wide', () => {
  const river = Array.from({ length: 25 }, (_, i) => `See 0 ${i * 2 - 24} 2`).join('\n');
  const { plan, said } = planFromText(`Dörfer: [-18, 0] [18, 0]\n${river}\nBrücke 0 12\nBrücke 15 25`);
  expect(plan!.items.filter((i) => i.kind === 'bridge')).toHaveLength(1);
  expect(said).toEqual(['Zeile 28: Eine Brücke braucht schmales Wasser mit flachem Ufer']);
});

test('what does not work is said with its line, and the rest is still there', () => {
  const { plan, said } = planFromText('Dörfer: [-20, 0] [20, 0]\nBerg -20 2 3\nSee 0 0 30\nDrache 1 2 3\nFische 0 25\nWald 0\nGebiet "a" 0 0 3\nGebiet "a" 9 9 3');
  expect(said).toEqual([
    'Zeile 2: Ein Dorf braucht hier Platz', 'Zeile 3: Ein Kreis hat höchstens Radius 8.75. Grösseres besteht aus mehreren Kreisen', 'Zeile 4 verstehe ich nicht: „Drache 1 2 3“',
    'Zeile 5: Fische brauchen Wasser', 'Zeile 6: Hier fehlen Zahlen: x, z und Radius', 'Zeile 8: Dieser Name ist leer, zu lang oder schon vergeben',
  ]);
  expect(plan!.items).toEqual([{ kind: 'water', x: 0, z: 0, r: 8.75 }]);
});

test('without room for the villages there is no map', () => {
  for (const villages of ['[0, 0]', '[0, 0] [5, 5]', '[-31, 0] [31, 0]', '7']) {
    const { plan, said } = planFromText(`Dörfer: ${villages}\nSee 0 0 3`);
    expect(plan).toBeNull();
    expect(said).toEqual(['Zeile 1: Es braucht 2 bis 4 Dörfer, mindestens 24 voneinander und 12 vom Rand entfernt']);
  }
});

test('nothing that comes from outside makes it slow or breaks it', () => {
  const start = performance.now();
  const { plan, said } = planFromText('Wald 0 0 8\n'.repeat(50_000));
  expect(plan!.items.length).toBeLessThanOrEqual(900);
  expect(said.length).toBeLessThanOrEqual(31);
  expect(performance.now() - start).toBeLessThan(5000);
  expect(planFromText('See NaN 1e999 3\nSee __proto__ 1 2\nconstructor 1 2 3').said).toHaveLength(3);
});

test('an AI is told the wish, the format, the map so far and the mistakes', () => {
  const said = mapBriefing(emptyPlan('small', 2), 'ein Fluss mit zwei Furten', 'Drache 1 2', ['Zeile 1 verstehe ich nicht']);
  for (const part of ['ein Fluss mit zwei Furten', 'Grösse: klein', 'Drache 1 2', 'Zeile 1 verstehe ich nicht', 'Wildsau', 'Furt']) expect(said).toContain(part);
  // the example in it can be read
  const example = /BEISPIEL\n([\s\S]*?)\n\n/.exec(said)![1]!;
  expect(planFromText(example).said).toEqual([]);
});

test('the same map can be written in English', () => {
  const german = planFromText('Grösse: mittel\nLandschaft: Savanne\nDörfer: [-30, 6] [30, -6]\nFür alle gleich: ja\nSee 0 0 4\nHirsche -20 -20\nErdmännchen 3 9\nGebiet "Mitte" 0 0 6');
  const english = planFromText('Size: medium\nLandscape: savanna\nVillages: [-30, 6] [30, -6]\nSame for all: yes\nLake 0 0 4\nDeer -20 -20\nMeerkats 3 9\nArea "Mitte" 0 0 6');
  expect(german.said).toEqual([]);
  expect(english).toEqual(german);
});
