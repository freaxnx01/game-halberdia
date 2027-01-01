"""Makes the voices of the peoples with Piper: `python3 voices.py MODELS_DIR OUT_DIR [civ ...]`.
Writes per people one sprite (wav) and a json with [start, seconds] of every line. See sound/CREDITS.md."""
import json, sys, wave
from pathlib import Path
import numpy as np
import onnxruntime as ort
from piper_tts import PiperVoice, SynthesisConfig
from piper_tts.phonemize_espeak import EspeakPhonemizer

here, models, out = Path(__file__).parent, Path(sys.argv[1]), Path(sys.argv[2])
table = json.loads((here / 'voices.json').read_text())
out.mkdir(exist_ok=True)
voices, espeak = {}, EspeakPhonemizer()
RATE, GAP = 22050, 0.16

def voice(name):
    if name not in voices:
        voices[name] = PiperVoice.load(str(models / f'{name}.onnx'))
        one = ort.SessionOptions()  # one thread is enough, the machine has other work too
        one.intra_op_num_threads = one.inter_op_num_threads = 1
        voices[name].session = ort.InferenceSession(str(models / f'{name}.onnx'), sess_options=one, providers=['CPUExecutionProvider'])
    return voices[name]

def say(name, speaker, text, language, slow=1.0):
    v = voice(name)
    # the sounds of the language itself, also when the speaker comes from next door
    code = {'en': v.config.espeak_voice, 'fr': 'fr'}.get(language, language)
    ids = []
    # after a bar: the sounds themselves, where they would be guessed wrong
    text, _, sounds = text.partition('|')
    if sounds: ids = v.phonemes_to_ids(list(sounds))
    for sentence in [] if sounds else espeak.phonemize(code, text):
        swap = {'ɯ': 'ɪ', 'ɾ': 'r'} if language == 'tr' else {'ɾ': 'r', 'ʎ': 'j'} if language == 'it' and not name.startswith('it') else {}
        ids += v.phonemes_to_ids([swap.get(p, p) for p in sentence])
    audio = v.phoneme_ids_to_audio(ids, SynthesisConfig(speaker_id=speaker, length_scale=slow, noise_scale=0.5, noise_w_scale=0.6))
    audio = np.asarray(audio[0] if isinstance(audio, tuple) else audio, dtype=np.float32).flatten()
    rate = v.config.sample_rate
    if rate != RATE: audio = np.interp(np.arange(0, len(audio), rate / RATE), np.arange(len(audio)), audio)
    loud = np.flatnonzero(np.abs(audio) > 0.02 * np.abs(audio).max())
    audio = audio[max(0, loud[0] - 300):loud[-1] + 900]
    audio[-600:] *= np.linspace(1, 0, 600)
    return audio * (0.11 / max(1e-4, np.sqrt(np.mean(audio ** 2))))

def pitch(audio):
    """Median pitch in Hz."""
    found = []
    for i in range(0, len(audio) - 1024, 512):
        part = audio[i:i + 1024] - audio[i:i + 1024].mean()
        if np.sqrt(np.mean(part ** 2)) < 0.05: continue
        c = np.correlate(part, part, 'full')[1023:]
        k = np.argmax(c[RATE // 330:RATE // 65]) + RATE // 330
        if c[k] > 0.45 * c[0]: found.append(RATE / k)
    return float(np.median(found)) if len(found) > 3 else 0.0

chosen = {}
def speaker_of(name, wanted):
    ids = voice(name).config.num_speakers
    names = json.loads((models / f'{name}.onnx.json').read_text()).get('speaker_id_map', {})
    if wanted in names: return names[wanted]
    if ids <= 1: return None
    if name not in chosen:
        text, lang = {'cy': ('Bore da, dw i yma.', 'cy'), 'no': ('Jag är på väg till arbetet.', 'sv')}[name[:2]]
        heights = sorted((h, i) for i in range(min(ids, 14)) if (h := pitch(say(name, i, text, lang))) > 0)
        chosen[name] = {'low': [i for h, i in heights if 85 < h < 160], 'high': [i for h, i in heights if h > 185]}
        print(name, [(round(h), i) for h, i in heights], flush=True)
    kind = 'high' if wanted.startswith('high') else 'low'
    return chosen[name][kind][int(wanted[len(kind):] or 1) - 1]

for civ in sys.argv[3:] or table:
    if (out / f'{civ}.json').exists() or 'spoken' in table[civ]: continue  # those have their own script
    entry, sprite, marks, at = table[civ], [], {}, 0.0
    for who, (name, wanted) in entry['speakers'].items():
        speaker = speaker_of(name, wanted) if isinstance(wanted, str) else (0 if voice(name).config.num_speakers > 1 else None)
        marks[who] = {}
        for deed, lines in entry['lines']['citizen' if who in ('man', 'woman') else who].items():
            marks[who][deed] = []
            for text in lines:
                # a number: the same speaker with a larger chest (below 1) or a smaller one
                size = wanted if isinstance(wanted, float) else 1.0
                takes = []
                for _ in range(8):  # now and then a voice drags a line out: once more, and the shortest take counts
                    takes.append(say(name, speaker, text, entry['language'], (0.95 if deed == 'attack' else 1.05) * size))
                    if len(takes[-1]) / RATE < 0.6 + 0.09 * len(text): break
                audio = min(takes, key=len)
                audio = np.interp(np.arange(0, len(audio), size), np.arange(len(audio)), audio)
                marks[who][deed].append([round(at, 3), round(len(audio) / RATE, 3)])
                pause = np.zeros(int(GAP * RATE), dtype=np.float32)
                sprite += [audio, pause]
                at += (len(audio) + len(pause)) / RATE
        print(civ, who, speaker, flush=True)
    whole = np.clip(np.concatenate(sprite), -0.98, 0.98)
    with wave.open(str(out / f'voice-{civ}.wav'), 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(RATE)
        f.writeframes((whole * 32767).astype(np.int16).tobytes())
    (out / f'{civ}.json').write_text(json.dumps(marks))
