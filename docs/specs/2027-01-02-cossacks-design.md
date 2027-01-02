# The Ukrainian Cossacks: design

Status: approved on 2 January 2027.

## Intent

A fourteenth people for Halberdia. Success means that somebody who knows the history and the language of
Ukraine finds them right, and that they play like nobody else in the game. Questions of history that stay open
are collected at the end and checked later. Work does not wait for that.

## Goals

- A complete playable people, also for the computer opponent, in German and English.
- A way to play that no other people has: raids by boat and scouts in the grass.
- Ukrainian voices from the start, which can be replaced by spoken lines without changing code.

## Non-goals

- A campaign. It comes later, as a separate piece of work. One battle, Caffa 1616, is part of this, because every
  people needs one (`src/battles.test.ts`), and so is a place in the demo (`src/demo.test.ts`).
- The ages of revolutions and of industry.
- The timeline (issue #12).

## Anti-goals

- A folklore cliché, or Cossacks shown as a kind of Russians or Poles.
- A second Hussites: the wagon must not be a gun platform, and must not be chained.
- Open questions of history settled silently. They go on the list at the end.

## Constraints

- `docs/working-on-halberdia.md` applies: whole numbers and no chance in the simulation, new state in
  `checksum()` and saved games, lists for links append only, balance about equal.
- Merging publishes the game. Nothing is merged before rules, figures, texts and voices are complete.
- The repo is public: no names of people who help, and no recordings of them, unless they want to be credited.

## Approaches

1. **Boats and scouts (chosen).** Most work and the most distinct. Needs something to offer on maps without water.
2. **Wagon fort.** Quickest, since the rules of the Hussites exist, but feels like them.
3. **Steppe riders.** Close to Poland and the Ottomans, and the Cossacks of that time fought mostly on foot.

## The people

- Id `cossacks`, shown as „Kosaken“ / "Cossacks"; the description says Ukrainian, of the Zaporizhian Sich.
- Period `late`, last age 2 (gunpowder), like Poland, the Ottomans and the Hussites. Usual opponent: the Ottomans.
- **First age:** early people of the borderland, with bow, spear and sabre. The guns come with the second age.
- **Weak at:** heavy riders (none), big warships (no carrack), walls. They lose an open battle against winged hussars.
- **Names** are transliterated from Ukrainian, not from Russian: Kyjiw / Kyiv, Saporischschja / Zaporizhzhia.

### Units of their own

| Unit | Age | Behaviour |
|---|---|---|
| **Chaika** (boat) | 1 | Takes the place of the transport and the warship. Fast, cheap, fragile. Carries 10 on foot, no riders or engines. Whoever on board has a bow or a gun shoots from there, with his own range and damage; an empty boat cannot shoot. The crew fires at will, as from a tower; the boat itself takes no order to attack. If it sinks, those on board are lost, as with a transport. |
| **Plastun** (scout with a gun) | 2 | Unseen after lying still for 3 seconds, anywhere on land, not only among trees. Otherwise the rules of `HIDING`: a shot gives him away, whoever comes close or a scout finds him. Few hit points, slow to load, costly enough that an army of them does not pay. |
| **Tabor wagon** | 1 | Has no weapon. Whoever stands on foot close to it takes less damage from arrows and bullets, not from blows. Several wagons do not add up. |

Also: citizen, spearman, sabre fighter, archer, musketeer (age 2), one light rider, cannon, the usual siege
engines, fishing boat, fireship, musician (kobzar), priest (Orthodox).

### Hero: Petro Sahaidachnyi

- Hetman; took Caffa in 1616, fought at Khotyn in 1621, died in 1622.
- Near him: soldiers move faster (`pace`).
- **Loading chain:** for about 8 seconds, musketeers and plastuny near him load in about half the time, as the
  rear ranks hand loaded guns forward. Works for men in a chaika, too. In the first age it works for archers.

### Look

- Houses whitewashed with thatched roofs; palisades as in the Sich. Wonder: Saint Sophia in Kyiv, with
  one of the existing blessings.
- Banner: a Cossack with a musket on his shoulder, appended to the charges.
- Animals realistic, decoration restrained.

### Voices

The Piper voice `uk_UA-ukrainian_tts-medium` (three speakers, data set listed as CC0), through
`scripts/voices.json` like all others. Spoken lines can later take the same path as those in Zurich German.
The licence is checked again when the files are made, and goes into `sound/CREDITS.md`.

## The computer opponent

Plays them sensibly on land and water: lands from chaikas where there is water, puts plastuny near the paths
of the enemy, and uses wagons as cover. On land maps it must be about as strong as the other peoples.

## How we know it works

- Tests for each new rule: shooting from the boat, hiding without trees, cover of the wagon, the loading chain.
- Saved games and the checksum hold all new state. Games saved before still load.
- Computer against computer, both sides changed over, on a land map and a water map, against Poland, the
  Ottomans and the Hussites: no pairing lopsided. The numbers go into the pull request.
- Screenshots of all figures and buildings for a person to look at.

## Steps

1. Rules, tests and the computer opponent, with borrowed figures.
2. Figures, boats, buildings, banner.
3. Texts in both languages, tales, voices, reference book, news entry.

All on one branch, merged once.

## Left to the builder

All numbers, costs and times; which light rider; the colours; which blessing the wonder gives; the order of
work within a step.

## History to be checked

- When plastuny are first mentioned, and whether they fit the 17th century.
- Whether the loading chain is attested.
- The oldest form of the banner with the musketeer.
- Whether people of the borderland before 1500 may be called Cossacks in the game.
- Sahaidachnyi as hero, rather than Khmelnytskyi or Vyshnevetsky.
- The lines: wording, greetings, battle cries.
- The name of the wonder, and the spelling of all names.

## Sources

- [Encyclopedia of Ukraine: Chaika](https://www.encyclopediaofukraine.com/pages%5CC%5CH%5CChaikaIT.htm): 18 to 20 m long, 50 to 60 men
- [Wikipedia: Chaika](https://en.wikipedia.org/wiki/Chaika_(boat)): Caffa 1616
- [Wikipedia: Plastun](https://en.wikipedia.org/wiki/Plastun)
- [Model card of the voice](https://huggingface.co/rhasspy/piper-voices/blob/5227e415beb85e92d953cfba376bfc72104bc7ff/uk/uk_UK/ukrainian_tts/medium/MODEL_CARD)
