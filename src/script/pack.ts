import { LONGEST_SCRIPT, type OwnScript } from './store';

/** In front of it, so that a later way of packing can be told apart. */
const VERSION = '1';
const LONGEST_NAME = 60;
/** It stands behind the #, so it is never sent to a server, and may be as long as it likes. */
const SIGN = '#script=';

const squeeze = (data: Uint8Array<ArrayBuffer>, by: GenericTransformStream): ReadableStream<Uint8Array> => new Blob([data]).stream().pipeThrough(by as ReadableWritablePair<Uint8Array, Uint8Array<ArrayBuffer>>);
/** Null when more than this comes out: a few bytes can become gigabytes. */
async function collect(from: ReadableStream<Uint8Array>, most: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = from.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > most) { void reader.cancel().catch(() => undefined); return null; }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return all;
}

/** The end of a link that brings this script along. */
export async function packScript({ name, text }: OwnScript): Promise<string> {
  const packed = (await collect(squeeze(new TextEncoder().encode(JSON.stringify([name, text])), new CompressionStream('deflate-raw')), Infinity))!;
  let letters = '';
  for (const byte of packed) letters += String.fromCharCode(byte);
  return `${SIGN}${VERSION}${btoa(letters).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}

export const hasScript = (hash: string): boolean => hash.startsWith(SIGN);
/** Null for whatever is not a script; the link may come from anybody. */
export async function unpackScript(hash: string): Promise<OwnScript | null> {
  if (!hasScript(hash) || hash[SIGN.length] !== VERSION) return null;
  try {
    const packed = Uint8Array.from(atob(hash.slice(SIGN.length + 1).replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    // a letter has up to three bytes, and in JSON up to six signs
    const data = await collect(squeeze(packed, new DecompressionStream('deflate-raw')), LONGEST_SCRIPT * 6);
    const [name, text] = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data!)) as unknown[];
    return typeof name === 'string' && name.trim() && name.length <= LONGEST_NAME && typeof text === 'string' && text.trim() && text.length <= LONGEST_SCRIPT ? { name: name.trim(), text } : null;
  } catch { return null; }
}
