"""Packs lines that somebody spoke and Chatterbox turned into another voice: `python3 voices-spoken.py CIV WAV_DIR`.
WAV_DIR holds one file per line of scripts/voices.json, named man-select-0.wav, woman-go-1.wav, soldier-attack-2.wav …
Writes sound/voice-CIV.mp3 and the marks of that people in sound/voices.json. Recordings never go into the repository."""
import array, json, subprocess, sys
from pathlib import Path

civ, given = sys.argv[1], Path(sys.argv[2])
root = Path(__file__).parent.parent
lines = json.loads((root / 'scripts/voices.json').read_text())[civ]['lines']
RATE, GAP, LEVEL = 24000, 0.16, 0.11

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    wave = array.array('f', raw)
    # what is louder than a breath, with a little before and after
    top, step = max(map(abs, wave)), RATE // 100
    level = [max(map(abs, wave[i:i + step])) / top for i in range(0, len(wave), step)]
    # a hiss at the end (marsch) is much quieter than the beginning of a word
    first, last = next(i for i, v in enumerate(level) if v > 0.06), max(i for i, v in enumerate(level) if v > 0.012)
    wave = wave[max(0, first - 2) * step:(last + 6) * step]
    power = (sum(v * v for v in wave) / len(wave)) ** 0.5
    fade = 4 * step
    return [v * LEVEL / power * min(1, (i + 1) / step, (len(wave) - i) / fade) for i, v in enumerate(wave)]

sprite, marks = array.array('f'), {}
for who in ('man', 'woman', *(w for w in lines if w != 'citizen')):
    marks[who] = {}
    for deed, said in lines['citizen' if who in ('man', 'woman') else who].items():
        marks[who][deed] = []
        for i in range(len(said)):
            wave = load(given / f'{who}-{deed}-{i}.wav')
            marks[who][deed].append([round(len(sprite) / RATE, 3), round(len(wave) / RATE, 3)])
            sprite.extend(max(-0.98, min(0.98, v)) for v in wave)
            sprite.extend([0.0] * int(GAP * RATE))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                '-af', 'highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,alimiter=limit=0.9',
                '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', str(root / f'sound/voice-{civ}.mp3')], input=sprite.tobytes(), check=True)
table = root / 'sound/voices.json'
everybody = json.loads(table.read_text())
everybody[civ] = marks
table.write_text(json.dumps(everybody, separators=(',', ':')) + '\n')
print(civ, round(len(sprite) / RATE, 1), 'seconds')
