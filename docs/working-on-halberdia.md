# Working on Halberdia

What is particular to this repo. General rules are in `CLAUDE.md`.

## Who implements what

The label on the issue decides:

| Task | Labels | Implemented by |
|---|---|---|
| **Clearly defined**: a bug, a text, a setting | `ai-implement` | pipeline, default model |
| **Demanding, but it can be described**: a new battle, a rule of the game | `ai-implement`, `agent:claude`, `model:opus` | pipeline, Claude Opus |
| **Designing and trying out**: figures, flags, sound, balance | `needs-session` | a session with a person |

The label `needs-session` keeps an issue away from the pipeline, even if somebody adds `ai-implement`:
`.github/workflows/agent.yml` checks for it. Issues about design and balance get it when they are written.

If the pipeline gets an issue that turns out to be a matter of taste, it says so in the issue and stops.
A person approves every pull request of the pipeline. Merging publishes the game.

## Layout

- `src/sim/`: the game itself. Ten equal ticks a second, whole numbers only (`SCALE` = 10000), changed
  only through commands. No graphics, no clock, no `Math.random`: in multiplayer every browser computes
  the same state.
- `src/main.ts`, `src/buildings.ts`, `src/unitBatch.ts`, `src/hud.ts`: draw what the simulation says.
- `src/own/`: models and figures, built in code. `src/own/figures.ts` holds the people, animals with them, ships and machines.
- `src/net/`: playing together. `src/script/`: the players' own scripts. `src/en/`: English texts.
- `public/own/`, `public/cc0/`: textures and the second look. `sound/`: music, effects, voices, credits.
- `app/`: loading page, icons, offline use.

## Rules that are easy to miss

- **Texts:** German inside `t('…')`, and the English in `src/en/{ui,play,book,script}.ts`. A missing,
  duplicate or left-over entry fails the tests. Real umlauts, Swiss `ss`, never `ß`.
- **Version:** the top entry of `src/changelog.ts` is the version of the game and its news for players,
  in both languages. Every change a player notices gets an entry.
  `CHANGELOG.md` is the list from before that and gets no new entries, and there is no `version.js`.
- **New state in the simulation** goes into `checksum()` and into saved games.
- **New commands** need their shape in `src/net/commands.ts`. New reasons to refuse one need a text in `src/hud.ts`.
- **Lists in `src/custom.ts`, `src/banner.ts` and `src/charges.ts`:** append only, links and saved games refer to the position.
- **Balance:** campaigns have to stay winnable and the peoples about equally strong. Say in the pull request how you checked it.
- **Nothing from the game that inspired this one:** no graphics, sounds, texts or code, and no instructions for getting at them.
- **Own recordings** of people never go into the repo, only the finished synthetic voices.

## Taste

- Animals look realistic. Decoration is restrained and fits the period.
- The screen stays uncluttered: on/off is a switch, buttons do not touch, nothing moves away under the pointer.
- It works with mouse, keyboard and fingers. Computer and tablet in landscape are supported.

## Looking at it

Useful in the address: `?own=swiss&rival=france`, `&opponent=off` (command both sides), `&fog=off`,
`&map=lakes|river|strait|pass|oasis|savanna|forest|islands|moor`, `&season=winter`, `&time=day|evening|night`,
`&weather=fair`, `&from=1..4` (starting age), `?mode=creative|practice|draw`, `?demo=1..14`, `&still` (no render loop).

In the console: `poc.ready`, `poc.sim`, `poc.view.jump(x, z, height)`, `poc.spawn(people, kind, { x, z }, heading)`,
`poc.allUnits()`, `poc.advance(seconds, frames)`.
