/** Music, effects and voices. The simulation knows nothing about them. */
import { marchLoop, type Band } from './fieldMusic';
import VOICE_MARKS from '../sound/voices.json';
import { battleMusic, isBattle, nextTrack, villageMusic, type Scene, type Track } from './music';
import { isBand, wavOf } from './songs';
import { Manners, type Marks, type Occasion, type Speaker } from './speech';
const FILES = import.meta.glob<string>('../sound/*.mp3', { query: '?url', import: 'default', eager: true });
const urls = new Map(Object.entries(FILES).map(([path, url]) => [path.split('/').at(-1)!.replace('.mp3', ''), url]));

export type Effect = 'maxim' | 'armoured_car' | 'sword' | 'arrow' | 'hit' | 'chop' | 'pick' | 'hammer' | 'tree' | 'collapse' | 'done' | 'trained' | 'order' | 'place' | 'refused' | 'shot' | 'cannon' | 'impact' | 'fire' | 'bell' | 'sheep' | 'dog' | 'gull' | 'howl' | 'elephant' | 'thunder' | 'children' | 'giggle' | 'laugh' | 'whistle';

/** Pieces that could not be loaded, for example without internet. */
const broken = new Set<Track>();
/** A piece without a file is left out. */
function available(list: Track[]): Track[] {
  const there = list.filter((name) => urls.has(`music-${name}`) && !broken.has(name));
  return there.length ? there : ['aufbau'];
}

/** Loudness by ear: these are the numbers to change. */
const MUSIC_VOLUME = 0.22;
const EFFECTS_VOLUME = 0.6;
const SPEECH_VOLUME = 0.75;
const MARKS = VOICE_MARKS as unknown as Record<string, Marks>;
const VOLUME: Record<Effect, number> = {
  sword: 0.4, arrow: 0.35, hit: 0.45, chop: 0.4, pick: 0.35, hammer: 0.3, tree: 0.6, collapse: 1,
  done: 0.5, trained: 0.4, order: 0.4, place: 0.5, refused: 0.5,
  shot: 0.6, maxim: 0.45, armoured_car: 0.4, cannon: 0.8, impact: 0.5, fire: 0.55, bell: 0.55, sheep: 0.3, dog: 0.3, gull: 0.22, howl: 0.4, elephant: 0.35, thunder: 0.9, children: 0.16, giggle: 0.3, laugh: 0.2, whistle: 0.22,
};
/** One burst of a machine gun follows the other without a gap: at another speed it would limp. */
const STEADY: Effect[] = ['maxim', 'armoured_car'];
const FADE = 1.2;
export type Part = 'music' | 'effects' | 'voices';
export type Levels = Record<Part, number>;
/** What the sliders show at first, from 0 (off) to 100: people should be understood above everything else. */
export const USUAL_LEVELS: Levels = { music: 60, effects: 60, voices: 80 };
/** With these the numbers above are heard as they are. */
const PLAIN: Levels = { music: 70, effects: 70, voices: 80 };
const partGain = (part: Part, level: number): number => level / PLAIN[part];
/** What was kept in the browser; earlier there were only switches. */
export function readLevel(part: Part, stored: string | null, wasOn = true): number {
  const level = stored === null || stored.trim() === '' ? NaN : Number(stored);
  return Number.isFinite(level) ? Math.max(0, Math.min(100, Math.round(level))) : wasOn ? USUAL_LEVELS[part] : 0;
}
function levelOf(part: Part): number {
  try { return readLevel(part, localStorage.getItem(`rts.${part}.level`), remembered(`rts.${part}`)); } catch { return USUAL_LEVELS[part]; }
}
/** Switched off, while the slider stays where it is. */
function isOff(part: Part): boolean {
  try { return localStorage.getItem(`rts.${part}.off`) === '1'; } catch { return false; }
}
/** The same effect not more often than this (seconds), and never more than so many at once. */
const GAP = 0.07;
const VOICES = 14;

/** Volume and side of something at (right, up) map units from the middle of the view. */
export function loudness(right: number, up: number, viewHeight: number): { gain: number; pan: number } {
  const near = Math.min(1, 14 / viewHeight) ** 0.7;
  const away = Math.hypot(right, up) / (viewHeight * 0.9 + 6);
  return { gain: near * Math.max(0, 1 - away), pan: Math.max(-0.8, Math.min(0.8, right / viewHeight)) };
}

interface Reader { context: AudioContext; pieces: Map<string, Promise<AudioBuffer>>; now?: AudioBufferSourceNode; wanted: number }

/** Battle music starts when several units fight for a moment, and stays until it has been quiet for a while. */
export class Tension {
  private heat = 0;
  private quiet = 0;
  private battle = false;

  update(fighters: number, dt: number): boolean {
    const fight = fighters >= 3;
    this.heat = fight ? this.heat + dt : 0;
    this.quiet = fight ? 0 : this.quiet + dt;
    if (this.heat > 1.5) this.battle = true;
    if (this.quiet > 8) this.battle = false;
    return this.battle;
  }
}

function remembered(key: string): boolean {
  try { return localStorage.getItem(key) !== 'off'; } catch { return true; }
}

/** What is there quietly: now and then a bird by day, crickets in the evening and at night. */
export type Mood = 'birds' | 'crickets';
const MOOD_VOLUME: Record<Mood, number> = { birds: 0.1, crickets: 0.1 };
/** Every so many seconds somewhere a bird begins, and sings for a while. */
const [SONG_EVERY, SONG_SHORT, SONG_LONG] = [45, 6, 13];
/** Is one singing now? Never at the same distance, but always the same for the same second. */
export function birdsong(seconds: number): 0 | 1 {
  const round = Math.floor(seconds / SONG_EVERY);
  const chance = (what: number) => { const v = Math.sin(round * 91.7 + what * 47.3) * 24634.63; return v - Math.floor(v); };
  const long = SONG_SHORT + (SONG_LONG - SONG_SHORT) * chance(1);
  const from = (SONG_EVERY - long) * chance(2);
  const at = seconds - round * SONG_EVERY;
  return at >= from && at < from + long ? 1 : 0;
}
export function moodOf(time: 'day' | 'evening' | 'night', winter: boolean, rain: number, viewHeight: number, { desert = false, song = 1 } = {}): Record<Mood, number> {
  const heard = winter ? 0 : Math.max(0, 1 - rain * 1.6) * Math.min(1, 14 / viewHeight) ** 0.7;
  return { birds: desert ? 0 : song * (time === 'day' ? heard : time === 'evening' ? heard * 0.35 : 0), crickets: time === 'night' ? heard : time === 'evening' ? heard * 0.6 : 0 };
}

/** How loud the talk of these groups is together, and from which side: only heard from near, twice as many are not twice as loud. */
export function murmurOf(groups: { right: number; up: number; count: number }[], viewHeight: number): { gain: number; pan: number } {
  const near = Math.min(1, 9 / viewHeight) ** 1.6;
  let [sum, side] = [0, 0];
  for (const { right, up, count } of groups) {
    const { gain, pan } = loudness(right, up, viewHeight);
    sum += gain * count;
    side += gain * count * pan;
  }
  return { gain: near * Math.min(1, Math.sqrt(sum / 8)), pan: sum ? side / sum : 0 };
}
const MURMUR_VOLUME = 0.55;
/** Seconds until it repeats, how many talk at once, and what of the voices they say. */
const [MURMUR, TALKERS] = [14, 7];
const TALK: Occasion[] = ['select', 'go', 'work'];

const RAIN_VOLUME = 0.12;
const WIND_VOLUME = 0.3;

/** Motors, by ear like all the others. `fires`: so often in a second it bangs, `bank`: every so many bangs sound alike. */
export type Motor = 'monoplane' | 'airship' | 'armoured_car';
const MOTORS: Record<Motor, { volume: number; fires: number; bank: number; tone: number; rough: number; cut: number }> = {
  // a rotary engine with seven cylinders, and two slow ones in the gondolas
  monoplane: { volume: 0.13, fires: 70, bank: 7, tone: 140, rough: 0.55, cut: 1500 },
  airship: { volume: 0.12, fires: 37, bank: 4, tone: 74, rough: 0.25, cut: 520 },
  // four big cylinders that turn slowly
  armoured_car: { volume: 0.1, fires: 27, bank: 4, tone: 62, rough: 0.4, cut: 700 },
};
const MARCH_RATE = 22_050;
const MARCH_VOLUME = 0.2;
/** Only who looks from near hears the field music: from `near` map units of view height it gets softer, at `far` it is silent. */
export function marchOf(places: { right: number; up: number }[], viewHeight: number, near = 9, far = 17): { gain: number; pan: number } {
  const { gain, pan } = motorsOf(places, viewHeight);
  // several play the same tune in step
  return { gain: Math.min(1, gain) * Math.min(1, Math.max(0, (far - viewHeight) / (far - near))), pan };
}
/** Two seconds of it, whose end fits its beginning; `chance` from 0 to 1. */
export function motorLoop(kind: Motor, rate: number, chance = Math.random): Float32Array {
  const { fires, bank, tone, rough } = MOTORS[kind];
  const out = new Float32Array(rate * 2);
  const [bangs, long] = [fires * 2, Math.round((rate / fires) * 3)];
  for (let i = 0; i < bangs; i++) {
    const start = Math.round((i * out.length) / bangs + (chance() - 0.5) * rate * 0.0006);
    const loud = 0.75 + 0.25 * Math.sin((i % bank) * 2.4) + (chance() - 0.5) * 0.12;
    for (let k = 0; k < long; k++) {
      const s = k / rate;
      const fade = Math.exp(-s * fires * 1.6) * Math.min(1, k / (rate * 0.0008));
      out[(start + k + out.length) % out.length]! += loud * fade * ((1 - rough) * Math.sin(2 * Math.PI * tone * s) + rough * (chance() * 2 - 1));
    }
  }
  const peak = out.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  return out.map((v) => v / peak);
}
/** All of one kind together, and from which side; two are not twice as loud as one. */
export function motorsOf(places: { right: number; up: number }[], viewHeight: number): { gain: number; pan: number } {
  let [power, side, sum] = [0, 0, 0];
  for (const { right, up } of places) {
    const { gain, pan } = loudness(right, up, viewHeight);
    power += gain * gain;
    side += gain * pan;
    sum += gain;
  }
  return { gain: Math.min(1.4, Math.sqrt(power)), pan: sum ? side / sum : 0 };
}
export class Sound {
  readonly levels: Levels = { music: levelOf('music'), effects: levelOf('effects'), voices: levelOf('voices') };
  private readonly off: Record<Part, boolean> = { music: isOff('music'), effects: isOff('effects'), voices: isOff('voices') };
  /** What is neither switched off nor turned down to nothing. */
  get on(): Record<Part, boolean> {
    const heard = (part: Part) => !this.off[part] && this.levels[part] > 0;
    return { music: heard('music'), effects: heard('effects'), voices: heard('voices') };
  }
  /** While somebody listens to a piece in the reference book. */
  private hushed = false;
  private gainOf(part: Part): number { return this.on[part] && !(part === 'music' && this.hushed) ? partGain(part, this.levels[part]) : 0; }
  private context: AudioContext | null = null;
  /** All of it goes through here. */
  private master!: GainNode;
  private musicGain!: GainNode;
  private effectsGain!: GainNode;
  /** Past the switch for the effects: voices have their own. */
  private speechOut!: GainNode;
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly tracks = new Map<Track, { audio: HTMLAudioElement; gain: GainNode }>();
  private readonly played: Track[] = ['titel'];
  /** Whose village it is, and when. */
  private scene: Scene = { civ: 'england', age: 1, time: 'day' };
  private readonly latest = new Map<Effect, number>();
  private voices = 0;
  private readonly tunes = new Map<Band, AudioBuffer>();
  private readonly marches = new Map<Band, { source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode; /** Since when nobody hears it, 0 if somebody does. */ still: number }>();
  private battle = false;
  private readonly tension = new Tension();

  /** Browsers only allow sound after a click or a key. `loud`: from 0 to 1, how loud it begins; `piece`: the first music. */
  start(loud = 1, piece?: Track): void {
    if (this.context) {
      if (this.context.state === 'suspended' && !document.hidden) void this.context.resume();
      return;
    }
    const context = (this.context = new AudioContext());
    this.master = new GainNode(context, { gain: loud });
    this.master.connect(context.destination);
    if (piece) this.played.splice(0, Infinity, ...available([piece]));
    const limiter = new DynamicsCompressorNode(context, { threshold: -10, ratio: 12 });
    this.musicGain = new GainNode(context, { gain: MUSIC_VOLUME * this.gainOf('music') });
    this.effectsGain = new GainNode(context, { gain: EFFECTS_VOLUME * this.gainOf('effects') });
    this.speechOut = new GainNode(context, { gain: this.gainOf('voices') });
    this.speechOut.connect(limiter);
    this.effectsGain.connect(limiter).connect(this.master);
    this.musicGain.connect(this.master);
    document.addEventListener('visibilitychange', () => void (document.hidden ? context.suspend() : context.resume()));
    for (const [name, url] of urls) if (!/^(music|voice)-/.test(name)) void this.load(name, url);
    if (this.on.music) this.fadeTo(this.current());
  }

  /** Everything together becomes louder or quieter, 0 is silence. */
  fade(to: number, seconds: number): void {
    if (this.context) this.ramp(this.master, to, seconds);
  }

  /** Called for every picture with the number of fighting units. Another age or time of the day is heard with the next piece. */
  update(fighters: number, dt: number, scene = this.scene): void {
    this.scene = scene;
    const battle = this.tension.update(fighters, dt);
    if (!this.context || battle === this.battle) return;
    this.battle = battle;
    if (this.on.music) this.fadeTo(this.current());
  }

  /** From 0 to 100, at once and for the next time. Whoever pulls here wants to hear it, so it is on again. */
  set(part: Part, level: number): void { this.become(part, level, false); }

  /** Off and on again, just as loud as before. */
  turn(part: Part, on: boolean): void { this.become(part, on ? this.levels[part] || USUAL_LEVELS[part] : this.levels[part], !on); }

  private become(part: Part, level: number, off: boolean): void {
    const was = this.on[part];
    this.levels[part] = level;
    this.off[part] = off;
    try {
      localStorage.setItem(`rts.${part}.level`, String(level));
      if (off) localStorage.setItem(`rts.${part}.off`, '1');
      else localStorage.removeItem(`rts.${part}.off`);
    } catch { /* only for this visit */ }
    if (!this.context) return;
    const gain = this.gainOf(part);
    if (part === 'voices') return this.ramp(this.speechOut, gain, 0.1);
    if (part === 'effects') return this.ramp(this.effectsGain, EFFECTS_VOLUME * gain, 0.1);
    this.ramp(this.musicGain, MUSIC_VOLUME * gain, 0.1);
    if (!was && gain) this.fadeTo(this.current());
    else if (was && !gain) for (const { audio } of this.tracks.values()) audio.pause();
  }

  /** So that one hears how loud it is now; music plays anyway. */
  sample(part: Part): void {
    if (part === 'effects') this.play('sword');
    else if (part === 'voices') this.speak(this.scene.civ, 'man', 'select');
  }

  /** `delay` in seconds; without `place` it sounds in the middle, like everything of the bar. */
  play(effect: Effect, place = { gain: 1, pan: 0 }, delay = 0): void {
    const { context } = this;
    if (!context || !this.on.effects || place.gain < 0.03 || this.voices >= VOICES) return;
    const now = context.currentTime;
    if (now - (this.latest.get(effect) ?? -1) < GAP) return;
    const variants = [...this.buffers.keys()].filter((name) => name === effect || name.startsWith(`${effect}-`));
    const buffer = this.buffers.get(variants[Math.floor(Math.random() * variants.length)] ?? '');
    if (!buffer) return;
    this.latest.set(effect, now);
    this.voices++;
    const source = new AudioBufferSourceNode(context, { buffer, playbackRate: STEADY.includes(effect) ? 1 : 0.93 + Math.random() * 0.14 });
    source.connect(new GainNode(context, { gain: VOLUME[effect] * place.gain }))
      .connect(new StereoPannerNode(context, { pan: place.pan })).connect(this.effectsGain);
    source.onended = () => { this.voices--; };
    source.start(now + delay);
  }

  private readonly manners = new Manners();
  private readonly asked = new Set<string>();
  private speaking = '';
  /** Somebody of a people says something; the file of the people is fetched at the first word. */
  speak(civ: string, who: Speaker, occasion: Occasion, place = { gain: 1, pan: 0 }): void {
    const { context } = this;
    const lines = MARKS[civ]?.[who]?.[occasion];
    if (!context || !this.on.voices || !lines || place.gain < 0.05) return;
    const name = `voice-${civ}`;
    const buffer = this.buffers.get(name);
    if (!buffer) {
      const url = urls.get(name);
      if (url && !this.asked.has(name)) void this.load(name, url);
      this.asked.add(name);
      return;
    }
    const line = this.manners.choose(`${civ} ${who}`, occasion, lines.map(([, length]) => length), context.currentTime, Math.random());
    if (line < 0) return;
    this.speaking = `${civ} ${who} ${occasion} ${line}`;
    const source = new AudioBufferSourceNode(context, { buffer });
    source.connect(new GainNode(context, { gain: SPEECH_VOLUME * place.gain })).connect(new StereoPannerNode(context, { pan: place.pan })).connect(this.speechOut);
    // a little silence before and after, since an mp3 shifts everything by a moment
    source.start(0, Math.max(0, lines[line]![0] - 0.03), lines[line]![1] + 0.08);
  }

  hush(on: boolean): void {
    this.hushed = on;
    if (this.context) this.ramp(this.musicGain, MUSIC_VOLUME * this.gainOf('music'), 0.5);
  }

  private readonly computed = new Map<Band, string>();
  /** The address of a piece; what the field musicians play is computed first. */
  song(id: string): string {
    if (!isBand(id)) return urls.get(`music-${id}`) ?? '';
    if (!this.computed.has(id)) this.computed.set(id, URL.createObjectURL(wavOf(marchLoop(id, MARCH_RATE), MARCH_RATE)));
    return this.computed.get(id)!;
  }

  private reader: Reader | null = null;
  /** For the reference book: one line, however the sounds of the game are set. Without a voice it only stops. */
  async recite(voice: string, start: number, seconds: number): Promise<void> {
    if (this.reader) { this.reader.now?.stop(); delete this.reader.now; }
    const url = urls.get(`voice-${voice}`);
    if (!url) { if (this.reader) this.reader.wanted++; return; }
    const reader: Reader = this.reader ??= { context: new AudioContext(), pieces: new Map(), wanted: 0 };
    const mine = ++reader.wanted;
    try {
      void reader.context.resume();
      if (!reader.pieces.has(voice)) reader.pieces.set(voice, fetch(url).then((r) => r.arrayBuffer()).then((bytes) => reader.context.decodeAudioData(bytes)));
      const buffer = await reader.pieces.get(voice)!;
      if (mine !== reader.wanted) return;
      const source = reader.now = new AudioBufferSourceNode(reader.context, { buffer });
      source.connect(reader.context.destination);
      source.start(0, Math.max(0, start - 0.03), seconds + 0.08);
    } catch (error) {
      reader.pieces.delete(voice);
      console.warn('voice', voice, error);
    }
  }

  /** So that the first word of the own people is not lost. */
  prepare(civ: string): void {
    const name = `voice-${civ}`;
    const url = urls.get(name);
    if (!this.context || !this.on.voices || !url || this.asked.has(name)) return;
    this.asked.add(name);
    void this.load(name, url);
  }

  private readonly moods = new Map<Mood, GainNode>();
  /** Birds and crickets, each from 0 to 1. */
  mood(wanted: Record<Mood, number>): void {
    const { context } = this;
    if (!context) return;
    for (const [name, strength] of Object.entries(wanted) as [Mood, number][]) {
      const buffer = this.buffers.get(name);
      if (!this.moods.has(name)) {
        if (!strength || !buffer) continue;
        const gain = new GainNode(context, { gain: 0 });
        // the ends of an mp3 are silent for a moment
        const source = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart: 0.06, loopEnd: buffer.duration - 0.06 });
        source.connect(gain).connect(this.effectsGain);
        source.start();
        this.moods.set(name, gain);
      }
      this.moods.get(name)!.gain.setTargetAtTime(strength * MOOD_VOLUME[name], context.currentTime, 0.6);
    }
  }

  private crowd: { civ: string; gain: GainNode; pan: StereoPannerNode; source: AudioBufferSourceNode } | null = null;
  private mixing = '';
  /** People talk to each other, in the language of their people, from 0 to 1. It is mixed from their voices, so there is no file for it. */
  murmur(civ: string, { gain, pan }: { gain: number; pan: number }): void {
    const { context } = this;
    if (!context) return;
    const loud = this.on.voices ? gain * MURMUR_VOLUME : 0;
    if (loud && this.crowd?.civ !== civ && this.mixing !== civ) {
      const buffer = this.buffers.get(`voice-${civ}`);
      if (buffer) {
        this.mixing = civ;
        void this.mix(civ, buffer);
      } else this.prepare(civ);
    }
    if (!this.crowd) return;
    this.crowd.gain.gain.setTargetAtTime(this.crowd.civ === civ ? loud : 0, context.currentTime, 0.8);
    this.crowd.pan.pan.setTargetAtTime(pan * 0.7, context.currentTime, 0.5);
  }

  /** Many lines over each other, higher and lower, and dull as from some way off: nobody can tell what they say. */
  private async mix(civ: string, voices: AudioBuffer): Promise<void> {
    const rate = 22_050;
    const mixed = new OfflineAudioContext(1, MURMUR * rate, rate);
    const out = new GainNode(mixed, { gain: 0.5 });
    out.connect(new BiquadFilterNode(mixed, { type: 'highpass', frequency: 180 })).connect(new BiquadFilterNode(mixed, { type: 'lowpass', frequency: 1500 })).connect(mixed.destination);
    const lines = (['man', 'woman'] as const).flatMap((who) => TALK.flatMap((occasion) => MARKS[civ]?.[who]?.[occasion] ?? []));
    if (!lines.length) return;
    for (let k = 0; k < TALKERS; k++) {
      // each has a voice, and pauses to listen
      const pitch = 0.84 + (k / TALKERS) * 0.34;
      for (let at = Math.random() * 1.5; at < MURMUR;) {
        const [from, long] = lines[Math.floor(Math.random() * lines.length)]!;
        // what goes on past the end is heard at the beginning
        for (const start of [at, at - MURMUR]) {
          const skipped = Math.max(0, -start) * pitch;
          if (skipped >= long) continue;
          const source = new AudioBufferSourceNode(mixed, { buffer: voices, playbackRate: pitch });
          source.connect(new GainNode(mixed, { gain: 0.5 + (k % 3) * 0.2 })).connect(out);
          source.start(Math.max(0, start), from + skipped, long - skipped);
        }
        at += long / pitch + 0.15 + Math.random() * 0.9;
      }
    }
    const buffer = await mixed.startRendering();
    const context = this.context!;
    this.crowd?.source.stop();
    const [gain, pan] = [new GainNode(context, { gain: 0 }), new StereoPannerNode(context)];
    const source = new AudioBufferSourceNode(context, { buffer, loop: true });
    source.connect(gain).connect(pan).connect(this.speechOut);
    source.start();
    this.crowd = { civ, gain, pan, source };
  }

  private shower: GainNode | null = null;
  /** The noise of rain, from 0 to 1; made here, there is no file for it. */
  rain(hard: number): void {
    const { context } = this;
    if (!context || (!hard && !this.shower)) return;
    if (!this.shower) {
      const buffer = new AudioBuffer({ length: context.sampleRate * 3, sampleRate: context.sampleRate });
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.004 ? 1 : 0.35);
      const source = new AudioBufferSourceNode(context, { buffer, loop: true });
      this.shower = new GainNode(context, { gain: 0 });
      source.connect(new BiquadFilterNode(context, { type: 'highpass', frequency: 500 })).connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: 5200 })).connect(this.shower).connect(this.effectsGain);
      source.start();
    }
    this.shower.gain.setTargetAtTime(hard * RAIN_VOLUME, context.currentTime, 0.4);
  }

  private gale: GainNode | null = null;
  /** The howling of a storm, from 0 to 1; made here, there is no file for it. */
  wind(hard: number): void {
    const { context } = this;
    if (!context || (!hard && !this.gale)) return;
    if (!this.gale) {
      const buffer = new AudioBuffer({ length: context.sampleRate * 5, sampleRate: context.sampleRate });
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = new AudioBufferSourceNode(context, { buffer, loop: true });
      this.gale = new GainNode(context, { gain: 0 });
      // a deep roar, and above it a howl that rises and falls with the gusts
      const howl = new BiquadFilterNode(context, { type: 'bandpass', frequency: 520, Q: 7 });
      const gusts = new GainNode(context, { gain: 0.5 });
      for (const [frequency, depth, goal] of [[0.13, 190, howl.frequency], [0.31, 70, howl.frequency], [0.19, 0.35, gusts.gain]] as const) {
        const sway = new OscillatorNode(context, { frequency });
        sway.connect(new GainNode(context, { gain: depth })).connect(goal);
        sway.start();
      }
      source.connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: 260 })).connect(this.gale);
      source.connect(howl).connect(gusts).connect(this.gale);
      this.gale.connect(this.effectsGain);
      source.start();
    }
    this.gale.gain.setTargetAtTime(hard * WIND_VOLUME, context.currentTime, 0.8);
  }

  private readonly motors = new Map<Motor, { gain: GainNode; pan: StereoPannerNode }>();
  /** The motor of an aeroplane or an airship, from 0 to a bit over 1; made here, there is no file for it. */
  motor(kind: Motor, { gain, pan }: { gain: number; pan: number }): void {
    const { context } = this;
    if (!context || (!gain && !this.motors.has(kind))) return;
    if (!this.motors.has(kind)) {
      const wave = motorLoop(kind, context.sampleRate);
      const buffer = new AudioBuffer({ length: wave.length, sampleRate: context.sampleRate });
      buffer.getChannelData(0).set(wave);
      const source = new AudioBufferSourceNode(context, { buffer, loop: true });
      // it never runs quite evenly
      const sway = new OscillatorNode(context, { frequency: kind === 'monoplane' ? 0.37 : 0.21 });
      sway.connect(new GainNode(context, { gain: kind === 'monoplane' ? 35 : 18 })).connect(source.detune);
      const made = { gain: new GainNode(context, { gain: 0 }), pan: new StereoPannerNode(context) };
      source.connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: MOTORS[kind].cut })).connect(made.gain).connect(made.pan).connect(this.effectsGain);
      source.start();
      sway.start();
      this.motors.set(kind, made);
    }
    const made = this.motors.get(kind)!;
    made.gain.gain.setTargetAtTime(gain * MOTORS[kind].volume, context.currentTime, 0.35);
    made.pan.pan.setTargetAtTime(pan, context.currentTime, 0.2);
  }

  /** What the field musicians play who are near the middle of the picture; it begins anew each time one comes near. */
  march(band: Band, { gain, pan }: { gain: number; pan: number }): void {
    const { context } = this;
    let made = this.marches.get(band);
    if (!context || (!gain && !made)) return;
    if (!made) {
      if (!this.tunes.has(band)) {
        const wave = marchLoop(band, MARCH_RATE);
        const buffer = new AudioBuffer({ length: wave.length, sampleRate: MARCH_RATE });
        buffer.getChannelData(0).set(wave);
        this.tunes.set(band, buffer);
      }
      const source = new AudioBufferSourceNode(context, { buffer: this.tunes.get(band)!, loop: true });
      made = { source, gain: new GainNode(context, { gain: 0 }), pan: new StereoPannerNode(context), still: 0 };
      source.connect(made.gain).connect(made.pan).connect(this.effectsGain);
      source.start();
      this.marches.set(band, made);
    }
    made.gain.gain.setTargetAtTime(gain * MARCH_VOLUME, context.currentTime, 0.3);
    made.pan.pan.setTargetAtTime(pan, context.currentTime, 0.2);
    // out of hearing for a while: he puts it down
    if (gain) made.still = 0;
    else if (!made.still) made.still = context.currentTime;
    else if (context.currentTime - made.still > 3) {
      made.source.stop();
      made.pan.disconnect();
      this.marches.delete(band);
    }
  }

  /** For the automated test. */
  state(): object {
    const playing = [...this.tracks].filter(([, t]) => !t.audio.paused).map(([name, t]) => ({ name, time: t.audio.currentTime, gain: t.gain.gain.value }));
    return { started: this.context?.state ?? null, buffers: this.buffers.size, voices: this.voices, latest: [...this.latest.keys()], playing, speaking: this.speaking, moods: [...this.moods.keys()], wind: this.gale?.gain.value ?? 0, marches: Object.fromEntries([...this.marches].map(([band, { gain }]) => [band, gain.gain.value])), motors: Object.fromEntries([...this.motors].map(([kind, { gain, pan }]) => [kind, { gain: gain.gain.value, pan: pan.pan.value }])), murmur: this.crowd && { civ: this.crowd.civ, gain: this.crowd.gain.gain.value, pan: this.crowd.pan.pan.value } };
  }

  private current(): Track {
    return this.battle ? available([battleMusic(this.scene), 'schlacht'])[0]! : this.played.at(-1)!;
  }

  private async load(name: string, url: string): Promise<void> {
    try {
      this.buffers.set(name, await this.context!.decodeAudioData(await (await fetch(url)).arrayBuffer()));
    } catch (error) {
      console.warn(`sound ${name}`, error);
    }
  }

  private track(name: Track): { audio: HTMLAudioElement; gain: GainNode } {
    let track = this.tracks.get(name);
    if (!track) {
      const audio = new Audio(urls.get(`music-${name}`));
      audio.loop = isBattle(name);
      const gain = new GainNode(this.context!, { gain: 0 });
      this.context!.createMediaElementSource(audio).connect(gain).connect(this.musicGain);
      audio.addEventListener('ended', () => {
        this.played.push(nextTrack(this.played, available(villageMusic(this.scene))));
        audio.currentTime = 0;
        if (!this.battle && this.on.music) this.fadeTo(this.current());
      });
      audio.addEventListener('error', () => {
        const wanted = this.current() === name;
        broken.add(name);
        if (!wanted || name === 'aufbau' || name === 'schlacht') return;
        if (!this.battle) this.played.push(nextTrack(this.played, available(villageMusic(this.scene))));
        if (this.on.music) this.fadeTo(this.current());
      });
      track = { audio, gain };
      this.tracks.set(name, track);
    }
    return track;
  }

  private fadeTo(name: Track): void {
    const wanted = this.track(name);
    wanted.audio.play().catch((error: unknown) => console.warn(`music ${name}`, error));
    for (const [other, { audio, gain }] of this.tracks) {
      this.ramp(gain, other === name ? 1 : 0, FADE);
      if (other === name) continue;
      // the calm piece goes on later where it stopped, the battle starts anew
      setTimeout(() => {
        if (this.current() === other) return;
        audio.pause();
        if (isBattle(other)) audio.currentTime = 0;
      }, FADE * 1000);
    }
  }

  private ramp({ gain }: GainNode, value: number, seconds: number): void {
    const now = this.context!.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(value, now + seconds);
  }
}
