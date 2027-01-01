import { BUILDINGS, orderRule, RESEARCH, SCALE, TICKS_PER_SECOND, type Civ } from '../sim/rules';
import type { Command, Sim } from '../sim/sim';
import { t } from '../i18n';

interface Step { time: number; /** What it says in the script. */ code: string; /** Who it is for, and of what sort: a new one soon after takes its place. */ who?: string; train?: { kind: string; count: number } }
/** In seconds: whoever is sent twice in this time was only meant to go the second time. */
const AGAIN = 1.2;
const MOST = 250;
const NAMES: Partial<Record<Command['type'], string>> = { guard: t('bewachen'), stance: t('Stellung halten'), torches: t('Fackeln'), board: t('einsteigen'), unload: t('aussteigen'), special: t('die Tat des Helden'), demolish: t('abreissen'), kill: t('entlassen'), roll: t('Feuerkugel'), light: t('Lunte'), pour: t('Pech'), bell: t('die Glocke'), market: t('der Markt'), trade: t('tauschen'), tribute: t('schenken'), treaty: t('Verträge'), make: t('die Fabrik'), stalk: t('jagen') };

const quoted = (text: string) => `'${text.replace(/[\\']/g, '\\$&').replace(/\s+/g, ' ')}'`;
const list = (all: Record<string, number>) => `{ ${Object.entries(all).map(([kind, n]) => `${kind}: ${n}`).join(', ')} }`;

/** Listens to what somebody orders and writes a script that does the same again: not with the same people and trees, but with such as these. */
export class Recorder {
  private readonly all: Step[] = [];
  /** Who was sent together, by the name they have in the script. */
  private readonly groups = new Map<string, { name: string; taken: boolean }>();
  private readonly missed = new Set<string>();
  private readonly began: number;

  constructor(private readonly sim: Sim, private readonly stage: { own: Civ; sides: Civ[]; home(side: Civ): { x: number; z: number } }) { this.began = sim.time; }

  get steps(): number { return this.all.length; }
  get seconds(): number { return (this.sim.time - this.began) / TICKS_PER_SECOND; }
  get isFull(): boolean { return this.all.length >= MOST; }

  /** Before the order reaches the simulation. */
  hear(command: Command): void {
    if (!('owner' in command) || command.owner !== this.stage.own || this.isFull) return;
    const { sim } = this;
    const own = command.owner;
    switch (command.type) {
      case 'place': {
        const { building: type, x, z, turns, units } = command;
        if (!sim.canPlace(own, type, x, z, turns) || !sim.affordable(own, type) || !sim.knows(own, BUILDINGS[own][type])) return;
        const crew = this.crew(units);
        return this.add(`build(own, '${type}', ${this.near(x, z)}${crew || turns ? `, ${crew || '[]'}` : ''}${turns ? `, ${turns}` : ''})`);
      }
      case 'wall': {
        const cells = command.cells;
        if (!cells.length) return;
        const crew = this.crew(command.units);
        const piece = command.piece === 'trench' ? ", 'trench'" : '';
        return this.add(`wall(own, ${this.near(...cells[0]!)}, ${this.near(...cells.at(-1)!)}${crew || piece ? `, ${crew || '[]'}` : ''}${piece})`);
      }
      case 'train': {
        const { kind, count } = command;
        const rule = orderRule(own, kind);
        if (!rule || !sim.knows(own, rule)) return;
        const last = this.all.at(-1);
        // clicked several times
        if (last?.train?.kind === kind && this.seconds - last.time < 3 && last.train.count + count <= 5 && !RESEARCH[kind]) {
          last.train.count += count;
          last.code = `train(own, '${kind}', ${last.train.count})`;
          return;
        }
        return this.add(`train(own, '${kind}'${count > 1 ? `, ${count}` : ''})`, { train: { kind, count } });
      }
      case 'rally': {
        const type = sim.buildings.get(command.building)?.type;
        return type && this.add(`rally(own, '${type}', ${this.near(command.x, command.z)})`, { who: `rally ${type}` }) || undefined;
      }
      case 'serve': return this.add('serve(own)', { who: 'serve' });
      case 'gather': {
        const source = sim.deposits.get(command.deposit)?.source;
        return source && this.send(command.units, (g) => `gather(${g}, '${source}')`) || undefined;
      }
      case 'move': {
        const { units, targets, fight, queue, round } = command;
        if (!targets.length) return;
        const at = this.near(targets.reduce((s, t) => s + t[0], 0) / targets.length, targets.reduce((s, t) => s + t[1], 0) / targets.length);
        const how = [queue && 'queue: true', round && 'round: true'].filter(Boolean).join(', ');
        return this.send(units, (g) => `${fight ? 'attack' : 'move'}(${g}, ${at}${how ? `, { ${how} }` : ''})`, !!queue);
      }
      case 'attack': {
        const foe = sim.units.get(command.target) ?? sim.buildings.get(command.target);
        return foe && this.send(command.units, (g) => `attack(${g}, ${this.near(foe.x, foe.z)})`) || undefined;
      }
      case 'construct': {
        const site = sim.buildings.get(command.building);
        return site && this.send(command.units, (g) => `repair(${g}, ${this.near(site.x, site.z)})`, true) || undefined;
      }
      case 'form': return this.send(command.units, (g) => `form(${g}, ${command.shape ? `'${command.shape}'` : 'null'})`, true);
      case 'explore': return this.send(command.units, (g) => `explore(${g})`);
      case 'stop': return this.send(command.units, () => '', false);
      default: if (NAMES[command.type]) this.missed.add(NAMES[command.type]!);
    }
  }

  text(name: string): string {
    let before = 0;
    const steps = this.all.filter((s) => s.code).map(({ time, code }) => {
      const gap = Math.max(0, Math.round((time - before) * 2) / 2);
      before = time;
      const [take, order] = code.includes('; ') ? code.split('; ') : [null, code];
      return `  [${gap}, () => ${take ? `{ ${take}; return ${order}; }` : order}],`;
    });
    return `// ${t`Aufgezeichnet: ${steps.length} ${steps.length === 1 ? t('Schritt') : t('Schritte')}. Im Spiel erscheint dafür ein Knopf.`}
// ${t('Vorne steht, wie viele Sekunden nach dem vorigen Schritt es weitergeht.')}
// ${t('Fehlt etwas, zum Beispiel Holz, wartet der Ablauf.')}
// ${t('near(own, x, z) ist ein Ort, vom eigenen Dorf aus gemessen.')}
${this.missed.size ? `// ${t`Nicht aufgezeichnet: ${[...this.missed].join(', ')}.`}\n` : ''}
const ${t('ablauf')} = routine(${quoted(name)}, [
${steps.join('\n')}
]);

// ${t('Soll er von selbst beginnen? Dann die beiden // hier entfernen:')}
// on('start', () => press(${t('ablauf')}));
`;
  }

  private add(code: string, more: Partial<Step> = {}): void {
    if (more.who) {
      const old = this.all.map((s) => s.who).lastIndexOf(more.who);
      if (old >= 0 && this.seconds - this.all[old]!.time < AGAIN) this.all.splice(old, 1);
    }
    this.all.push({ time: this.seconds, code, ...more });
  }

  /** `more`: it comes on top of what they do, and does not take its place. */
  private send(units: number[], write: (group: string) => string, more = false): void {
    const ids = units.filter((id) => this.sim.units.get(id)?.owner === this.stage.own);
    if (!ids.length) return;
    const key = this.key(ids);
    const known = this.groups.get(key);
    if (!more) {
      // the step before may be the one in which they are chosen
      for (let i = this.all.length - 1; i >= 0 && this.seconds - this.all[i]!.time < AGAIN; i--) {
        const { who, code } = this.all[i]!;
        // something that needs them came after it
        if (who !== key && known && new RegExp(`${known.name.replace('.', '\\.')}\\b`).test(code)) break;
        if (who !== key) continue;
        if (code.includes(' = take(')) known!.taken = false;
        this.all.splice(i, 1);
      }
    }
    const group = known ?? { name: `state.group${this.groups.size + 1}`, taken: false };
    this.groups.set(key, group);
    const order = write(group.name);
    if (!order) return;
    this.all.push({ time: this.seconds, code: group.taken ? order : `${group.name} = ${this.choose(ids)}; ${order}`, ...(more ? {} : { who: key }) });
    group.taken = true;
  }
  private key(ids: number[]): string { return [...ids].sort((a, b) => a - b).join(' '); }
  private choose(ids: number[]): string {
    const kinds: Record<string, number> = {};
    for (const id of ids) { const { kind } = this.sim.units.get(id)!; kinds[kind] = (kinds[kind] ?? 0) + 1; }
    return `take(own, ${list(kinds)})`;
  }
  /** Builders are only named when they were sent together before; otherwise whoever is free will do. */
  private crew(ids: number[]): string {
    const group = this.groups.get(this.key(ids));
    if (group?.taken) return group.name;
    return ids.length > 2 ? `take(own, { citizen: ${ids.length} })` : '';
  }

  /** From the village that is nearest. */
  private near(x: number, z: number): string {
    const [px, pz] = [x / SCALE, z / SCALE];
    const { own, sides, home } = this.stage;
    // from the own one if in doubt
    const away = (side: Civ) => Math.hypot(home(side).x - px, home(side).z - pz) * (side === own ? 0.8 : 1);
    const side = sides.reduce((a, b) => (away(b) < away(a) ? b : a), own);
    const round = (n: number) => Math.round(n * 10) / 10 + 0;
    const rival = sides.find((s) => s !== own);
    return `near(${side === own ? 'own' : side === rival ? 'rival' : `'${side}'`}, ${round(px - home(side).x)}, ${round(pz - home(side).z)})`;
  }
}
