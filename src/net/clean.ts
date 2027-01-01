/** Names, colours, dates and packed maps; nothing that means something in HTML. */
const PLAIN = /^[\w :+./=|,#-]*$/;
const LONGEST = 500_000; // what somebody knows of a large map is one long text
const DEEPEST = 40;
const BANNED = ['__proto__', 'constructor', 'prototype'];

/**
 * A game that comes from another browser is shown on this page, so no text in it may be able to become a part of the
 * page: neither as a value nor as a name, no matter where a number was expected.
 */
export function isClean(value: unknown, depth = 0): boolean {
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return isPlain(value);
  if (typeof value !== 'object' || depth > DEEPEST) return false;
  if (Array.isArray(value)) return value.every((one) => isClean(one, depth + 1));
  return Object.entries(value).every(([key, one]) => isPlain(key) && !BANNED.includes(key) && isClean(one, depth + 1));
}
const isPlain = (text: string) => text.length <= LONGEST && PLAIN.test(text);
