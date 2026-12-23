"""The voiceover, spoken by Kokoro (open model, Apache 2.0). uv run --with kokoro-onnx --with scipy voice.py outdir [voice]"""
import os, sys, json, numpy as np
from kokoro_onnx import Kokoro
from scipy.io import wavfile
from scipy.signal import resample_poly
# start, latest end, speed, words
LINES = [(.65, 2.95, .86, 'This page looks fine.'), (4.75, 6.75, .86, 'But does it look like you?'), (7.35, 11.75, .87, 'Show Likeness a few sites you love, and it learns your taste.'),
         (12.45, 15.4, 1.04, 'Fonts, corners, colours: together, they make a face.'), (15.95, 19.1, .87, "Then see where a page doesn't match."), (19.65, 22.3, .87, 'Fix it in one press.'), (23.0, 25.2, .9, 'Then it checks its own work.'),
         (26.95, 28.9, .85, 'Now it looks like you.'), (29.7, 33.4, .9, 'Save your taste as a file, and give it to your AI.'),
         (34.85, 38.1, .9, 'Likeness. Free for Chrome, your terminal, and your AI.')]
if __name__ == '__main__':
    d = sys.argv[1]; v = sys.argv[2] if len(sys.argv) > 2 else 'af_heart'; os.makedirs(d, exist_ok=True); c = os.path.expanduser('~/.cache/kokoro/')
    k = Kokoro(c + 'kokoro-v1.0.onnx', c + 'voices-v1.0.bin'); meta = []
    for i, (t, end, sp, s) in enumerate(LINES):
        x, sr = k.create(s, voice=v, speed=sp, lang='en-gb' if v[0] == 'b' else 'en-us'); on = np.where(np.abs(x) > .012)[0]; x = x[max(0, on[0] - int(.02 * sr)):on[-1] + int(.12 * sr)]; x[-int(.05 * sr):] *= np.linspace(1, 0, int(.05 * sr))
        wavfile.write(f'{d}/{i}.wav', 48000, resample_poly(x, 2, 1).astype(np.float32)); n = len(x) / sr; meta.append({'t': t, 'dur': n, 'text': s}); print(f'{t:6.2f} to {t + n:6.2f} (room until {end}) {"OK " if t + n <= end else "LONG"} {s}')
    json.dump(meta, open(f'{d}/lines.json', 'w'))
