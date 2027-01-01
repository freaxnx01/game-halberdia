/** What pipers, drummers and trumpeters play: short tunes of our own, made here like the motors, without any recording. */
export const BANDS = ['pipes', 'fife', 'drum', 'davul', 'trumpet', 'horn', 'carnyx'] as const;
export type Band = (typeof BANDS)[number];
const OF: Record<string, Band> = { scots: 'pipes', irish: 'pipes', swiss: 'fife', england: 'trumpet', france: 'trumpet', poland: 'trumpet', ottomans: 'davul', picts: 'carnyx', vikings: 'horn', saxons: 'horn' };
export const bandOf = (civ: string): Band => OF[civ] ?? 'drum';

type Note = [pitch: number | null, beats: number];
/** Half tones above the lowest note; null is a rest. */
const TUNES: Partial<Record<Band, { base: number; beat: number; notes: Note[] }>> = {
  // a march in the scale of the bagpipe, over its drones
  pipes: { base: 233.1, beat: 0.3, notes: [[0, 2], [4, 1], [7, 2], [4, 1], [9, 2], [7, 1], [4, 2], [2, 1], [0, 2], [4, 1], [7, 2], [9, 1], [12, 2], [10, 1], [7, 3], [10, 2], [9, 1], [7, 2], [4, 1], [9, 2], [7, 1], [4, 2], [0, 1], [2, 2], [4, 1], [2, 2], [-2, 1], [0, 6]] },
  fife: { base: 587.3, beat: 0.27, notes: [[0, 1], [2, 1], [4, 2], [7, 2], [4, 1], [5, 1], [7, 2], [12, 2], [11, 1], [9, 1], [7, 2], [5, 2], [4, 1], [2, 1], [4, 4], [0, 1], [2, 1], [4, 2], [7, 2], [9, 1], [7, 1], [5, 2], [4, 2], [2, 1], [4, 1], [2, 2], [-1, 2], [0, 4]] },
  // only the tones that a trumpet without valves has
  trumpet: { base: 293.7, beat: 0.2, notes: [[0, 2], [0, 1], [0, 1], [5, 3], [0, 1], [5, 2], [9, 2], [12, 4], [9, 2], [5, 2], [9, 2], [12, 6], [null, 14]] },
  horn: { base: 138.6, beat: 0.5, notes: [[0, 3], [7, 4], [null, 1], [0, 2], [7, 1], [7, 4], [null, 7]] },
  carnyx: { base: 92.5, beat: 0.5, notes: [[0, 2], [7, 3], [12, 2], [7, 1], [0, 3], [null, 5]] },
};
/** Strokes in sixteenths: 3 a hard one, 2 a usual one, 1 a soft one, 0 none. */
const STROKES = {
  drum: { step: 0.125, bars: '3000101020001010300010103011201130001010200010103020302030111100' },
  fife: { step: 0.135, bars: '3000101120001011300010113010201130001011200010113010301030111110' },
  davul: { step: 0.16, bars: '3001100130102010300110013010301030011001301020103011301030003000' },
};

/** A whole round, whose end fits its beginning; `chance` from 0 to 1. */
export function marchLoop(band: Band, rate: number, chance = Math.random): Float32Array {
  const tune = TUNES[band];
  const strokes = band in STROKES ? STROKES[band as keyof typeof STROKES] : undefined;
  const beats = tune?.notes.reduce((sum, [, n]) => sum + n, 0) ?? 0;
  const seconds = tune ? beats * tune.beat : strokes!.bars.length * strokes!.step;
  const out = new Float32Array(Math.round(seconds * rate));
  const add = (i: number, v: number) => { out[((i % out.length) + out.length) % out.length]! += v; };
  if (tune) {
    let at = 0;
    for (const [i, [pitch, n]] of tune.notes.entries()) {
      const long = n * tune.beat;
      if (pitch !== null) sing(band, tune.base * 2 ** (pitch / 12), long, (k, v) => add(Math.round(at * rate) + k, v), rate, chance, i);
      at += long;
    }
  }
  if (band === 'pipes') drones(out, rate, tune!.base);
  if (strokes) {
    // the drum of the fifer goes round as often as fits into his tune
    const count = tune ? Math.round(seconds / strokes.step) : strokes.bars.length;
    for (let i = 0; i < count; i++) {
      const hard = Number(strokes.bars[i % strokes.bars.length]);
      if (hard) beat(band, hard, (k, v) => add(Math.round((i * seconds * rate) / count) + k, v * (tune ? 0.55 : 1)), rate, chance);
    }
  }
  const peak = out.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  return out.map((v) => v / peak);
}

const TAU = 2 * Math.PI;
/** How loud each overtone is: a reed is sharp, a flute nearly pure, brass gets brighter the harder one blows. */
const TONES: Partial<Record<Band, { parts: number; fall: number; rise: number; sway: number; loud: number; breath: number }>> = {
  pipes: { parts: 14, fall: 0.75, rise: 0.012, sway: 0, loud: 0.34, breath: 0 },
  fife: { parts: 3, fall: 2.4, rise: 0.025, sway: 0.004, loud: 0.5, breath: 0.03 },
  trumpet: { parts: 12, fall: 0.95, rise: 0.035, sway: 0.003, loud: 0.5, breath: 0.004 },
  horn: { parts: 8, fall: 1.35, rise: 0.12, sway: 0.004, loud: 0.6, breath: 0.01 },
  carnyx: { parts: 16, fall: 0.7, rise: 0.14, sway: 0.012, loud: 0.5, breath: 0.012 },
};
type Put = (sample: number, value: number) => void;

function sing(band: Band, pitch: number, seconds: number, put: Put, rate: number, chance: () => number, number: number): void {
  const { parts, fall, rise, sway, loud, breath } = TONES[band]!;
  const [tail, high] = [0.05, Math.min(parts, Math.floor((rate * 0.45) / pitch))];
  // a piper cannot stop between two notes: he puts a very short high one there instead
  const grace = band === 'pipes' && number % 2 === 0 ? 0.035 : 0;
  let phase = 0;
  for (let k = 0; k < (seconds + tail) * rate; k++) {
    const s = k / rate;
    const shake = 1 + sway * Math.sin(TAU * 5.2 * s) * Math.min(1, s * 3);
    phase += (TAU * (s < grace ? pitch * 1.5 : pitch) * shake) / rate;
    const env = Math.min(1, s / rise) * Math.min(1, Math.max(0, seconds + tail - s) / tail) * (band === 'pipes' ? 1 : 0.75 + 0.25 * Math.exp(-s * 3));
    let v = 0;
    for (let h = 1; h <= high; h++) v += Math.sin(phase * h) / h ** (fall + (band === 'trumpet' || band === 'carnyx' ? 0.9 * (1 - env) : 0));
    // it growls
    if (band === 'carnyx') v *= 0.8 + 0.2 * Math.sin(TAU * 27 * s);
    put(k, env * (loud * v + breath * (chance() * 2 - 1)));
  }
}

/** The two long pipes: always the same note, one octave apart. */
function drones(out: Float32Array, rate: number, base: number): void {
  const seconds = out.length / rate;
  for (const [below, loud] of [[2, 0.13], [4, 0.17]] as const) for (let h = 1; h <= 10; h++) {
    // a whole number of waves, so that the end fits the beginning
    const pitch = Math.round((base / below) * h * seconds) / seconds;
    if (pitch < rate * 0.45) for (let i = 0; i < out.length; i++) out[i]! += (loud / h ** 0.8) * Math.sin((TAU * pitch * i) / rate + h);
  }
}

function beat(band: Band, hard: number, put: Put, rate: number, chance: () => number): void {
  const large = band === 'davul';
  // the thin switch on the other side of the davul
  const thin = large && hard < 3;
  const [tone, fade, noise] = thin ? [310, 38, 0.7] : large ? [68, 7, 0.12] : [128, 15, 0.42];
  const loud = [0, 0.32, 0.6, 1][hard]! * (0.92 + 0.16 * chance());
  let [phase, soft] = [0, 0];
  for (let k = 0; k < rate * (large ? 0.6 : 0.32); k++) {
    const s = k / rate;
    // the skin is tight in the first moment
    phase += (TAU * tone * (1 + 0.5 * Math.exp(-s * 45))) / rate;
    soft += (chance() * 2 - 1 - soft) * 0.55;
    put(k, loud * Math.min(1, k / (rate * 0.0012)) * (Math.sin(phase) * Math.exp(-s * fade) + noise * soft * Math.exp(-s * (thin ? 45 : 22))));
  }
}
