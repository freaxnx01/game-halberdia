import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant, type QuickJSContext, type QuickJSHandle, type QuickJSRuntime, type QuickJSWASMModule } from 'quickjs-emscripten-core';
import prelude from './prelude.js?raw';
import { t } from '../i18n';

/** Something is wrong with the script; `line` is 0 if nobody knows where. */
export interface Trouble { message: string; line: number }
/** What the script asks of the game: a name and what comes with it. What it throws, the script gets to see. */
export type Answer = (what: string, more: unknown[]) => unknown;
/** Once the engine asks if it may go on, about ten thousand steps have passed. So a script that never ends is stopped after the same step in every browser. */
const PATIENCE = 200;
/** And in milliseconds, for what is slow without many steps. */
const LONGEST = 700;
const MEMORY = 16 * 1024 * 1024;

/** Every script gets one of its own: one that has run out of memory leaves it damaged. */
export const loadEngine = (): Promise<QuickJSWASMModule> => newQuickJSWASMModuleFromVariant(variant);

const lineIn = (text: string) => Number(/skript\.js:(\d+)/.exec(text)?.[1] ?? 0);
/** What beginners get to see most often. */
export function inGerman({ name = '', message = '', stack = '' }: { name?: string; message?: string; stack?: string }): Trouble {
  const unknown = /^'?([^' ]+)'? is not defined$/.exec(message);
  const known: [RegExp, string][] = [
    [/^interrupted$/, t('Zu viel Arbeit auf einmal: Endet eine Schleife nie?')], [/out of memory/, t('Das Skript braucht zu viel Speicher')], [/stack (size )?exceeded|stack overflow/i, t('Eine Funktion ruft sich endlos selbst auf')],
    [/^unexpected token.*: ''$/, t('Hier fehlt noch etwas, vielleicht } oder )')], [/^unexpected (end of string|token in string)/, t('Ein Text hört nicht auf: Fehlt ein Anführungszeichen?')],
    [/^not a function$/, t('Das ist keine Funktion')], [/cannot read propert(?:y|ies) (.*)of (undefined|null)/, t('Hier ist nichts da (undefined), von dem etwas gelesen werden könnte')],
  ];
  const text = unknown ? t`Unbekannt: ${unknown[1]}` : known.find(([sign]) => sign.test(message))?.[1] ?? (name === 'SyntaxError' ? t`Schreibfehler: ${message}` : message);
  return { message: text || t('Fehler'), line: lineIn(stack) };
}

/** The script of a player, closed off: it sees neither the page nor the net, and only what `answer` gives it. */
export class Engine {
  private readonly runtime: QuickJSRuntime;
  private readonly vm: QuickJSContext;
  private readonly inner: QuickJSHandle;
  private asked = 0;
  private since = 0;
  /** It has gone wrong in a way it does not come back from. */
  broken: Trouble | null = null;

  constructor(quick: QuickJSWASMModule, text: string, answer: Answer) {
    this.runtime = quick.newRuntime();
    this.runtime.setMemoryLimit(MEMORY);
    this.runtime.setMaxStackSize(256 * 1024);
    this.runtime.setInterruptHandler(() => ++this.asked > PATIENCE || performance.now() - this.since > LONGEST);
    // what we bring along ourselves may take its time on a slow device
    this.since = Infinity;
    const vm = this.vm = this.runtime.newContext();
    vm.newFunction('ask', (what, more) => {
      let result: string;
      try { result = JSON.stringify({ ok: answer(vm.getString(what), JSON.parse(vm.getString(more)) as unknown[]) ?? null }); } catch (e) { result = JSON.stringify({ error: e instanceof Error ? e.message : String(e) }); }
      return vm.newString(result);
    }).consume((ask) => vm.setProp(vm.global, 'ask', ask));
    this.inner = vm.unwrapResult(vm.evalCode(prelude, 'spiel.js'));
    [this.asked, this.since] = [0, performance.now()];
    const read = vm.evalCode(text, 'skript.js', { type: 'global', strict: true });
    if (read.error) this.fail(read.error);
    else read.value.dispose();
    this.call('read');
  }

  /** Some mistakes can be caught inside, but not healed. */
  private static readonly fatal = /out of memory/;

  /** One hook has gone wrong. */
  failed(message: string, line: number): Trouble {
    const trouble = { ...inGerman({ message }), line };
    if (Engine.fatal.test(message)) this.broken ??= trouble;
    return trouble;
  }

  private fail(error: QuickJSHandle): void {
    const what = this.vm.dump(error) as unknown;
    error.dispose();
    this.broken ??= inGerman(typeof what === 'object' && what ? what : { message: String(what) });
  }

  /** Null when it went wrong. */
  call(name: 'read' | 'run' | 'save' | 'load', json?: string): unknown {
    if (this.broken) return null;
    const { vm } = this;
    [this.asked, this.since] = [0, performance.now()];
    const run = vm.getProp(this.inner, name);
    const more = json === undefined ? [] : [vm.newString(json)];
    const result = vm.callFunction(run, vm.undefined, ...more);
    for (const handle of [run, ...more]) handle.dispose();
    if (result.error) { this.fail(result.error); return null; }
    return result.value.consume((value) => vm.dump(value) as unknown);
  }

  dispose(): void {
    this.inner.dispose();
    this.vm.dispose();
    this.runtime.dispose();
  }
}

/** Only read, not run: for the mark while one is typing. */
export function findMistake(quick: QuickJSWASMModule, text: string): Trouble | null {
  const vm = quick.newContext();
  const read = vm.evalCode(text, 'skript.js', { type: 'global', strict: true, compileOnly: true });
  let wrong: Trouble | null = null;
  if (read.error) wrong = inGerman(vm.dump(read.error) as object);
  (read.error ?? read.value).dispose();
  vm.dispose();
  return wrong;
}
