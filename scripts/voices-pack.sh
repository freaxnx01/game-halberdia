#!/bin/bash
# voices-pack.sh WAV_DIR: packs what voices.py made into sound/ (mp3 and one voices.json)
set -e
cd "$(dirname "$0")/.."
for f in "$1"/voice-*.wav; do
  ffmpeg -v error -y -i "$f" -af "highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,alimiter=limit=0.9" -ar 24000 -ac 1 -c:a libmp3lame -b:a 48k -map_metadata -1 "sound/$(basename "${f%.wav}").mp3"
done
python3 - "$1" <<'P'
import json, sys, pathlib
files = sorted(p for p in pathlib.Path(sys.argv[1]).glob('*.json'))
table = pathlib.Path('sound/voices.json')
old = json.loads(table.read_text())  # whoever is not made here keeps the lines, like the Swiss
table.write_text(json.dumps({**old, **{p.stem: json.loads(p.read_text()) for p in files}}, separators=(',', ':')) + '\n')
P
