import { expect, test } from 'vitest';
import { cleanAddress } from '../net/room';
import { emptyPlan, nameZone, withZone, writePlan } from '../plan';
import { readingTime } from './speech';

test('long words stay longer', () => {
  expect(readingTime('Angriff!')).toBeGreaterThan(3);
  expect(readingTime('a'.repeat(300))).toBeGreaterThan(20);
});
test('a map with named areas can be sent to a friend', () => {
  const code = writePlan(nameZone(withZone(emptyPlan('small', 2), { x: 0, z: 0 }, 3), 0, 'Brücke'));
  expect(String(cleanAddress(`?map=drawn&plan=${code}`))).toContain(code);
});
