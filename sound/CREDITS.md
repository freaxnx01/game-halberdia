# Sound

**Music** (`music-*.mp3`): made with Suno (freaxnx01), Pro plan. The clip ids are in the files.

**Effects:** cut and evened out from CC0 recordings on OpenGameArt, no attribution required:

- [Sword clashes](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes) by StarNinjas: `sword-*`
- [Swishes](https://opengameart.org/content/swishes-sound-pack): `arrow-*`
- [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx): `hit-*`, `hammer-*`, `done`, `place`, parts of `collapse`
- [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx): `pick-*`, `trained`, `order`, `refused`, parts of `collapse`
- [Tree chop and fall](https://opengameart.org/content/tree-chop-fall-thud): `tree`, `chop`
- [Breaking rock](https://opengameart.org/content/breaking-rock): part of `collapse`
- [Gunshots](https://opengameart.org/content/gunshots) by Kurt, the black powder recording: `shot-*`
- [Cannon fire](https://opengameart.org/content/cannon-fire) and [Cannon hit wall](https://opengameart.org/content/cannon-hit-wall) by Thimras: `cannon`, `impact`
- [Sheep Baa](https://opengameart.org/content/sheep-baa): `sheep`
- [Solo Seagull Sound Effects](https://opengameart.org/content/solo-seagull-sound-effects) by Rango Mango: `gull-*`
- [Dog barking](https://opengameart.org/content/dog-barking-mono) by Brandon Morris: `dog`
- [Elephant trumpeting](https://commons.wikimedia.org/wiki/File:Elephant_voice_-_trumpeting.ogg), Wikimedia Commons, CC0: `elephant`
- [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2): `thunder`
- [Ambient Bird Sounds](https://opengameart.org/content/ambient-bird-sounds) by isaiah658: `birds`
- [Crickets Ambient Noise](https://opengameart.org/content/crickets-ambient-noise-loopable): `crickets`
- [Children voices](https://opengameart.org/content/children-voices) by Yaroslav_Novikov: `children-*`
- [Group giggling](https://opengameart.org/content/group-giggling) by Nocturnal_Vanguard: `laugh-1`, `laugh-2`, `giggle`
- [Laughter(s)](https://commons.wikimedia.org/wiki/File:Laughter(s).ogg), Wikimedia Commons, CC0: `laugh-3`

The talk of the townspeople is mixed in the browser from the voices below (`murmur` in `src/sound.ts`).

`maxim` and `armoured_car` are synthesized rounds (noise, a low thump and the lock that slams), our own.
`bell` is synthesized (sums of sines with the partials of a church bell), our own.
`howl`, the wolves, is synthesized as well: three gliding voices with an echo.

Nothing here comes from the original game.

## Voices

`voice-*.mp3`: synthetic speech, made with [Piper](https://github.com/OHF-Voice/piper1-gpl) from the lines in `scripts/voices.json`
(`scripts/voices.py`, then `scripts/voices-pack.sh`). Nobody of these people said the lines. The Swiss speak Zurich German: their lines were spoken for this game and turned into the voices Thorsten and Kerstin with [Chatterbox](https://github.com/resemble-ai/chatterbox) (MIT), then packed with `scripts/voices-spoken.py`. `name/name-de.mp3` and `name/name-en.mp3`, the name of the game, were made the same way. The voices were trained on:

- English: [VCTK](https://datashare.ed.ac.uk/handle/10283/3443), University of Edinburgh, CC BY 4.0
- French: [SIWIS](https://datashare.is.ed.ac.uk/handle/10283/2353), University of Edinburgh, CC BY 4.0; [CSS10 French](https://www.kaggle.com/datasets/bryanpark/french-single-speaker-speech-dataset), readings by Gilles G. Le Blanc for LibriVox, CC0
- Italian (Swiss from Ticino and the south of Graubünden): the women: Paola from [OHF voice datasets](https://github.com/OHF-Voice/voice-datasets), CC0; the men: Gilles, as in French, with Italian sounds. “Allegra!” and “Viva la Svizra!” are Romansh, with the same speakers
- German: [Thorsten-Voice](https://github.com/thorstenMueller/Thorsten-Voice), CC0; Kerstin from [OHF voice datasets](https://github.com/OHF-Voice/voice-datasets), CC0
- Icelandic (Vikings): [Talrómur](http://hdl.handle.net/20.500.12537/104), Reykjavik University, CC BY 4.0
- Welsh (Picts): [BU-TTS](https://huggingface.co/datasets/techiaith/bu-tts-cy-en), Bangor University, CC BY
- Czech (Hussites): Jirka from OHF voice datasets, CC0; [Kasandra](https://huggingface.co/ondrazarici/Cassandra-Kasandra-piper-cz) by Ondřej Šimek, CC BY 4.0
- Polish: Darkman and Gosia from OHF voice datasets, CC0; [MC Speech](https://www.kaggle.com/datasets/czyzi0/the-mc-speech-dataset), CC0
- Swedish: [NST](https://www.nb.no/sprakbanken/en/resource-catalogue/oai-nb-no-sbr-17/), CC0; the women: [NVCC](https://www.nb.no/sprakbanken/en/resource-catalogue/oai-nb-no-sbr-75/), Norwegian, CC0
- Turkish (Ottomans): the German speakers with Turkish sounds, CC0
`whistle`, the steam engine, too: a chord of five pipes with some breath, and an echo.
The field music (pipes, drums, fife, trumpets, horns and carnyx) is computed while playing, too: short tunes of our own in `src/fieldMusic.ts`.
