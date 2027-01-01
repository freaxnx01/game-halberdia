import type { Age } from './sim/rules';

/** The look for this age, or the one of the last age before it that has its own. */
export const lookOf = <T>(looks: Map<string, T>, key: string, age: Age): T | undefined =>
  (age > 3 ? looks.get(`${key}|steam`) : undefined) ?? (age > 2 ? looks.get(`${key}|modern`) : undefined) ?? (age > 1 ? looks.get(`${key}|later`) : undefined) ?? looks.get(key);
