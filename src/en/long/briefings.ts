import type { Facts } from '../../script/words';
import type { MapFacts } from '../../planText';

/** The letter to an AI that is to write a script. The German one is in script/words.ts. */
export const scriptBriefing = ({ own, half, commands, sides, water, rocks, areas, units, buildings, text, mistakes }: Facts): string => `Write a script for my real-time strategy game (Middle Ages, village against village). It runs sealed off in QuickJS: only JavaScript and the commands below, no DOM, no setTimeout, no import, no promises.

MY WISH: (describe here what should happen)

COMMANDS
${commands}

RULES
- on(event, filter, function): the filter may be left out. Its values may be lists: { kind: ['archer', 'infantry'] }.
- build, train, gather and wall answer false when it is not possible at the moment.
- on, every, after, button and routine belong on the outside, not in other functions: otherwise they are missing after a saved game has been loaded.
- Remember things only in state (simple values and lists). Times in seconds, places as [x, z].
- Texts for the players in English.
- Add two or three check(…) that show in the test run that it works.
- Answer with the script only.

MAP
- From ${-half} to ${half} in x and z. I play ${own}, all sides: ${sides.map(({ side, at }) => `${side} (village at ${at})`).join(', ')}
- Water [x, z, radius]: ${water || 'none'}
- Mountains [x, z, radius]: ${rocks || 'none'}
- Areas with names: ${areas || 'none'}

UNITS
${units}

BUILDINGS
${buildings}

MY SCRIPT SO FAR
${text || '(still empty)'}
${mistakes && `\nMISTAKES IN THE TEST RUN, please correct\n${mistakes}\n`}`;

/** The letter to an AI that is to draw a map. The German one is in planText.ts. */
export const mapBriefing = ({ wish, widest, herds, most, example, text, mistakes }: MapFacts): string => `Draw a map for my real-time strategy game (Middle Ages, village against village). The map is a text, one line for each thing.

MY WISH: ${wish || '(describe here what the map should be like)'}

HEAD
- Size: small (x and z from -32 to 32), medium (-48 to 48) or large (-64 to 64)
- Landscape: green, desert or savanna
- Villages: 2 to 4 places as [x, z], at least 24 from each other and 12 from the edge
- Same for all: yes or no. With “yes” you write each thing only for the first village, and the game mirrors it for the others. That is fair and shorter.

THINGS
- With a radius (circle, no more than ${widest}): Hill x z r, Lake x z r, Swamp x z r (only on green land, slows everybody down), Brook x z r (radius 0.5 to 1, a chain of circles no more than 0.5 apart, only on green land, can be waded through), Mountain x z r, Forest x z r
- Without a radius: Gold x z, Stone x z, Fish x z (only in water), Deer x z, Roe deer x z, Sheep x z, Wild boar x z (roe deer and wild boar only on green land)
- Only to look at, no more than ${herds} of each kind, also name x z: Goats everywhere; Wolves, Fox, Lynx, Frogs (at the water) on green land; Giraffes, Elephants, Zebras in the savanna; Camels, Fennec foxes in the desert; Meerkats in desert and savanna
- Bridge x z, Ford x z: in the middle of a narrow river that flows exactly along the x or the z axis there, radius of the circles 1.5 to 2
- Area "Name" x z r: invisible, only for scripts

RULES
- On the screen the map stands on its corner. The corners in [x, z], if R is the edge: north (top) [-R, -R], east (right) [R, -R], south (bottom) [R, R], west (left) [-R, R]. The middle is [0, 0].
- Distances count from centre to centre.
- Around every village a circle with radius 10 stays free; for lake, swamp, brook, mountain and hill their own radius is added.
- Every village needs plenty of forest less than 22 away (at least two circles with radius 4) and gold and stone 12 to 25 away.
- It looks natural when lakes and mountains are made of several circles of different sizes that clearly overlap. There is no word of its own for a river: it is a chain of lake circles no more than 1.5 apart, from one edge or lake to the other. A mountain range is a curved chain of 5 to 12 mountain circles with radius 2.5 to 4.5, each no more than 3 from the next: the game turns it into a ridge with peaks of different heights. A passage divides it into two chains: between the last circle of the one and the first of the other 4 to 6 stay free, from edge to edge. No straight rows, no single round mountains.
- A way over land, a bridge or a ford leads to every village, unless I wish for islands.
- No more than ${most} things. Lines with # are remarks.
- Answer with the text of the map only.

EXAMPLE
${example}

MY MAP SO FAR
${text}
${mistakes && `\nMISTAKES, please correct\n${mistakes}\n`}`;
