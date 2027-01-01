// Runs inside the closed-off engine, before the script of the player; see engine.ts. What it returns is only seen by the game.
(() => {
  const ask = globalThis.ask;
  delete globalThis.ask;
  delete globalThis.eval;
  const call = (what, ...more) => {
    const answer = JSON.parse(ask(what, JSON.stringify(more)));
    if (answer.error) throw new Error(answer.error);
    return answer.ok;
  };
  const lineOf = (stack) => Number(/skript\.js:(\d+)/.exec(stack ?? '')?.[1] ?? 0);
  const hooks = [];
  /** So many were made while the script was read; the others are made by hooks, and a saved game does not know them. */
  let fixed = 0;
  let now = 0;
  const add = (hook) => {
    if (hooks.filter((h) => !h.over).length >= 200) throw new Error('Mehr als 200 Ereignisse und Zeitgeber gleichzeitig');
    const line = lineOf(new Error().stack);
    hooks.push({ line, ...hook });
    call('made', line, hook.name);
    return hooks.length - 1;
  };
  const fire = (hook, what) => {
    call('fired', hook.line, hook.name);
    try { return hook.run(what); } catch (e) {
      call('failed', String(e?.message ?? e), lineOf(e?.stack) || hook.line);
    }
  };
  const need = (run) => { if (typeof run !== 'function') throw new Error('Am Schluss fehlt die Funktion: () => { … }'); return run; };
  const lasts = (seconds, least) => {
    if (typeof seconds !== 'number' || !(seconds >= least)) throw new Error(`Hier gehört eine Zahl von Sekunden hin, mindestens ${least}`);
    return seconds;
  };
  const fits = (filter, e) => Object.entries(filter).every(([key, wanted]) => key === 'area' || (Array.isArray(wanted) ? wanted.includes(e[key]) : wanted === e[key]));

  const called = (label) => { if (typeof label !== 'string' || !label.trim()) throw new Error('Zuerst kommt der Name, der auf dem Knopf steht'); return label; };
  const rest = (hook) => { if (hook.step !== null) call('runs', hooks.indexOf(hook), false); hook.step = null; };
  /** A routine that runs already is stopped by it. */
  const push = (hook) => {
    if (!hook.steps) return void fire(hook);
    if (hook.step !== null) return rest(hook);
    Object.assign(hook, { step: 0, due: now + hook.steps[0][0], tries: 0 });
    call('runs', hooks.indexOf(hook), true);
  };
  /** One step at a time. One that says no is tried again, but not for ever. */
  const goOn = (hook) => {
    if (hook.step === null || hook.due > now) return;
    const done = fire({ ...hook, run: hook.steps[hook.step][1] });
    if (done === false && ++hook.tries < 120) return void (hook.due = now + 1);
    if (done === false) call('say', `${hook.label}: Schritt ${hook.step + 1} ging nicht und wird ausgelassen`);
    hook.step++;
    if (hook.step >= hook.steps.length) return rest(hook);
    Object.assign(hook, { due: now + hook.steps[hook.step][0], tries: 0 });
  };

  const api = {
    on(name, filter, run) {
      if (typeof filter === 'function') [filter, run] = [{}, filter];
      need(run);
      call('checkHook', name, filter ?? {});
      return add({ name, filter: filter ?? {}, run, ...(filter?.area ? { inside: null } : {}) });
    },
    every(seconds, run) { return add({ name: 'every', gap: lasts(seconds, 0.5), next: now + seconds, run: need(run) }); },
    after(seconds, run) { return add({ name: 'after', next: now + lasts(seconds, 0), run: need(run) }); },
    stop(hook) {
      if (!hooks[hook]) return;
      if (hooks[hook].steps) rest(hooks[hook]);
      else hooks[hook].over = true;
    },
    button(label, run) {
      const hook = add({ name: 'button', label: called(label), run: need(run) });
      call('knob', hook, label);
      return hook;
    },
    routine(label, steps) {
      if (!Array.isArray(steps) || !steps.length || steps.some((s) => !Array.isArray(s) || typeof s[0] !== 'number' || typeof s[1] !== 'function')) throw new Error("Ein Schritt sieht so aus: [Sekunden, () => …]. Beispiel: routine('Holz', [[0, () => gather(take(own, 'citizen', 2), 'wood')]])");
      const hook = add({ name: 'button', label: called(label), steps, step: null, due: 0, tries: 0 });
      call('knob', hook, label);
      return hook;
    },
    press(which) {
      const hook = hooks[typeof which === 'string' ? hooks.findIndex((h) => h.label === which) : which];
      if (!hook?.label) throw new Error('Diesen Knopf gibt es nicht');
      push(hook);
    },
    check(seconds, text, run) { if (call('testing')) add({ name: 'check', next: lasts(seconds, 0), run: () => call('checked', String(text), !!need(run)()) }); },
    time: () => now,
    state: {},
  };
  for (const name of ['say', 'log', 'give', 'spawn', 'units', 'buildings', 'stock', 'population', 'home', 'move', 'attack', 'win', 'lose', 'random', 'talk', 'goal', 'progress', 'done', 'failGoal', 'isDone', 'area', 'mark', 'near', 'build', 'wall', 'train', 'gather', 'repair', 'rally', 'roll', 'serve', 'form', 'explore']) api[name] = (...more) => call(name, ...more);
  api.take = (side, wanted, count) => call('take', side, typeof wanted === 'string' ? { [wanted]: count ?? 1 } : wanted);
  const spot = (p) => (typeof p === 'string' ? api.area(p) : p);
  api.distance = (a, b) => { [a, b] = [spot(a), spot(b)]; return Math.hypot((a.x ?? a[0]) - (b.x ?? b[0]), (a.z ?? a[1]) - (b.z ?? b[1])); };
  const { own, rival, sides } = call('who');
  Object.assign(globalThis, api, { own, rival, sides, console: { log: api.log } });

  return {
    read() { fixed = hooks.length; },
    run(json) {
      const { time, events } = JSON.parse(json);
      now = time;
      for (const e of events) if (e.name === 'press') { if (hooks[e.id]?.label) push(hooks[e.id]); } else for (const hook of [...hooks]) if (!hook.over && hook.name === e.name && fits(hook.filter ?? {}, e)) fire(hook, e);
      for (const hook of [...hooks]) {
        if (hook.over || !hook.filter?.area) continue;
        const { area, ...who } = hook.filter;
        const here = call('units', { ...who, area });
        const before = hook.inside;
        hook.inside = here.map((u) => u.id);
        // who stands there when it begins has not come in
        if (!before) continue;
        if (hook.name === 'enters') { for (const u of here) if (!before.includes(u.id) && !hook.over) fire(hook, u); }
        else for (const id of before) if (!hook.inside.includes(id) && !hook.over) fire(hook, { id });
      }
      for (const hook of [...hooks]) {
        if (hook.over || hook.next === undefined || hook.next > now) continue;
        if (hook.gap) hook.next += hook.gap;
        else hook.over = true;
        fire(hook);
      }
      for (const hook of [...hooks]) if (hook.steps) goOn(hook);
    },
    save() {
      return JSON.stringify({ state: globalThis.state ?? {}, hooks: hooks.slice(0, fixed).map(({ next, over, inside, step, due, tries }) => ({ next, over, inside, step, due, tries })), loose: hooks.slice(fixed).filter((h) => !h.over).length });
    },
    load(json) {
      const saved = JSON.parse(json);
      Object.assign(globalThis.state, saved.state);
      if (saved.hooks.length === hooks.length) saved.hooks.forEach((one, i) => Object.assign(hooks[i], one));
      for (const hook of hooks) if (hook.steps && hook.step !== null) call('runs', hooks.indexOf(hook), true);
      return saved.loose;
    },
  };
})()
