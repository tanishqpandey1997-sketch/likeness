"""Music and sound effects for the Likeness film, made from nothing but numpy. No samples, no licences.
   python3 sound.py events.json out.wav [voice folder from voice.py]   (events.json is window.EVENTS from film3d.html, so sounds follow the picture)"""
import json, sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 48000; ev = {e['name']: e['t'] for e in json.load(open(sys.argv[1]))}; END = ev['end']; N = int(END * SR); rng = np.random.default_rng(7)
music, fx, wet = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2)); BEAT = .6
f = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR
def filt(x, kind, hz, order=2): return sosfilt(butter(order, hz, kind, fs=SR, output='sos'), x, axis=0)
def env(d, a, r): t = tt(d); return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / r)
def put(bus, x, t, gain=1., pan=0., send=0.):
    i = int(round(t * SR)); x = np.column_stack([x, x]) if x.ndim == 1 else x
    if i < 0: x, i = x[-i:], 0
    x = x[:max(0, N - i)] * gain * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
    bus[i:i + len(x)] += x
    if send: wet[i:i + len(x)] += x * send

# ---------- instruments ----------
def mallet(m, d=1.1, bright=.5):   # soft wooden key: warm body, a quick knock on top
    t, h = tt(d), f(m); return (np.sin(2 * np.pi * h * t) * np.exp(-4.2 * t) + bright * .32 * np.sin(2 * np.pi * h * 3.93 * t) * np.exp(-17 * t) + .16 * np.sin(2 * np.pi * h * 2 * t) * np.exp(-8 * t)) * np.minimum(1, t / .003)
def pad(notes, d):
    t = tt(d); o = np.zeros((len(t), 2))
    for m in notes:
        for k, c in enumerate((-7, 5, 0)):
            h = f(m) * 2 ** (c / 1200); p = rng.random() * 6.28; w = sum(np.sin(2 * np.pi * h * n * t + p * n) / n ** 1.7 for n in range(1, 7)); o += np.outer(w, [(1.2, .5), (.5, 1.2), (.8, .8)][k])
    return filt(o, 'low', 1500) * env(d, .5, .6)[:, None]
def bass(m, d): t, h = tt(d), f(m); return np.tanh(1.5 * (np.sin(2 * np.pi * h * t) + .28 * np.sin(4 * np.pi * h * t))) * env(d, .012, .09) * np.exp(-1.1 * t)
def kick(): t = tt(.34); return np.sin(2 * np.pi * (47 * t + 62 / 34 * (1 - np.exp(-34 * t)))) * np.exp(-10 * t) * np.minimum(1, t / .002)
def hat(d=.05): t = tt(d * 4); return filt(rng.normal(size=len(t)), 'high', 7500) * np.exp(-t / d * 1.6) * np.minimum(1, t / .001)
def clap(): t = tt(.26); return filt(rng.normal(size=len(t)), 'band', [1100, 4200]) * sum(np.exp(-55 * np.maximum(0, t - k)) * (t >= k) for k in (0, .011, .023)) * .6
def shake(): t = tt(.09); return filt(rng.normal(size=len(t)), 'band', [4200, 9000]) * np.sin(np.pi * t / .09) ** 2

# ---------- sound effects ----------
def whoosh(d, lo=250, hi=2200, peak=.55):   # air that opens up as the shape speeds up and closes as it lands
    t = tt(d); u = t / d; k = np.where(u < peak, (u / peak) ** 2.2, np.maximum(0, (1 - u) / (1 - peak)) ** 1.7); n = rng.normal(size=(len(t), 2)); out = np.zeros_like(n); bands = np.geomspace(lo, hi, 6)
    for j, b in enumerate(bands): out += filt(n, 'band', [b * .72, b * 1.4]) * (k * np.exp(-((k * 5 - j) / 1.5) ** 2))[:, None]
    return out / (np.abs(out).max() + 1e-9)
def pop(m=74, up=5): t = tt(.16); h = f(m) * 2 ** (up / 12 * (1 - np.exp(-60 * t))); return np.sin(2 * np.pi * np.cumsum(h) / SR) * np.exp(-26 * t) * np.minimum(1, t / .002)
def thud(hz=92): t = tt(.3); n = filt(rng.normal(size=len(t)), 'low', 900); return (np.sin(2 * np.pi * (hz * t + 1.4 * (1 - np.exp(-30 * t)))) * np.exp(-15 * t) + n * .5 * np.exp(-60 * t)) * np.minimum(1, t / .002)
def tick(hz=2100): t = tt(.05); return (np.sin(2 * np.pi * hz * t) * .6 + filt(rng.normal(size=len(t)), 'band', [1500, 5000]) * .5) * np.exp(-95 * t) * np.minimum(1, t / .001)
def riser(d): t = tt(d); u = t / d; return whoosh(d, 400, 5200, .97) * (u ** 1.5)[:, None]

# ---------- the song: D major, 100 beats a minute ----------
CH = {'D': ([50, 57, 61, 64, 66], 38, [74, 69, 66, 73, 76, 69, 73, 66]), 'B': ([47, 54, 57, 61, 66], 35, [74, 66, 69, 73, 78, 69, 73, 66]), 'G': ([43, 55, 59, 62, 66], 31, [74, 67, 71, 66, 78, 71, 74, 67]), 'A': ([45, 57, 59, 64, 69], 33, [76, 69, 71, 64, 73, 69, 76, 71])}
PLAN = [(0, 'D'), (2.4, 'G'), (4.8, 'B'), (7.2, 'D'), (9.6, 'B'), (12, 'G'), (14.4, 'A'), (16.8, 'B'), (19.2, 'D'), (21.6, 'G'), (24, 'A'), (26.4, 'G'), (28.8, 'D'), (31.2, 'B'), (33.6, 'A'), (34.5, 'D')]
at = lambda t: [c for s, c in PLAN if s <= t + 1e-6][-1]
for i, (s, c) in enumerate(PLAN):
    e = PLAN[i + 1][0] if i + 1 < len(PLAN) else END; put(music, pad(CH[c][0], e - s + .55), s, .034 if 4.8 <= s < 33.6 else .042, 0, .25)
def groove(t): return 7.2 <= t < 14.99 or 19.2 <= t < 33.3
step = 0
while (t := step * BEAT / 2) < 34.5 - .01:
    c = CH[at(t)]; full, quiet = groove(t), t < 4.79 or 15 <= t < 19.19; beat = step % 2 == 0
    if not quiet or beat: put(music, mallet(c[2][step % 8], 1.1, .7 if full else .4), t, .15 if full else .12, .45 * (-1) ** step, .35)
    if full:
        if beat: put(music, kick(), t, .4)
        if beat and (step // 2) % 2: put(music, clap(), t, .15, 0, .25)
        put(music, hat(.018 if beat else .034), t, .05 if beat else .09, .25); put(music, shake(), t + BEAT / 4, .06, -.35)
        if step % 8 in (0, 3, 6): put(music, bass(c[1] + 12 if step % 8 == 6 else c[1], .55 if step % 8 else .8), t, .2)
    elif t >= 4.79 and step % 8 == 0: put(music, bass(c[1], 1.9), t, .16)
    step += 1
for k, m in enumerate([50, 57, 62, 66, 69, 73, 74, 78]): put(music, mallet(m, 3.2, .6), ev['word'] + k * .045, .15, (k - 3.5) / 6, .6)
put(music, bass(38, 2.6), ev['word'], .22); put(music, kick(), ev['word'], .42)
for k, m in enumerate([81, 78, 74]): put(music, mallet(m, 2, .3), 36 + k * .6, .07, .3 * (-1) ** k, .7)
duck = np.ones(N)                                   # the pads breathe with the kick
for s in range(0, int(END / BEAT)):
    if groove(s * BEAT): i = int(s * BEAT * SR); u = tt(.32); duck[i:i + len(u)] = np.minimum(duck[i:i + len(u)], 1 - .28 * np.exp(-9 * u))[:len(duck[i:i + len(u)])]
music *= duck[:, None]

# ---------- effects, placed by the picture ----------
put(fx, whoosh(1.2, 200, 1500, .45), ev['page'], .2, 0, .25); [put(fx, pop(66 + 3 * i, 3), .62 + i * .1, .07, -.4 + i * .2, .2) for i in range(5)]
put(fx, riser(1.5), ev['fold'] - .55, .13, 0, .3); put(fx, whoosh(1.5, 220, 2600, .5), ev['fold'] + .2, .26, 0, .3)
for i, (d, p) in enumerate([(1.13, -.3), (1.29, .3), (1.48, 0), (1.62, -.15), (1.76, .1), (1.84, .25)]): put(fx, thud(120 - i * 5) if i < 3 else tick(1500 + 180 * i), ev['fold'] + d, .17 if i < 3 else .1, p, .15)
put(fx, whoosh(.9, 300, 1800, .5), ev['sketch'], .17, .3, .25); [put(fx, tick(1700 + 45 * i), ev['sketch'] + .4 + i * .055, .045, .3, .2) for i in range(13)]
for i in range(3):
    a = ev[f'card{i}']; put(fx, whoosh(.8, 220, 1500, .35), a - .05, .2, -.6, .2); put(fx, pop(69 + [0, 5, 9][i], 7), ev[f'heart{i}'], .2, -.25, .3); put(fx, whoosh(.55, 350, 3000, .7), ev[f'hit{i}'] - .5, .2, 0, .2); put(fx, thud(105 + 8 * i), ev[f'hit{i}'], .3, .35, .2)
    for j in range(2): put(fx, pop(72 + 4 * j + 2 * i, 4), ev[f'hit{i}'] + .1 + j * .12, .08, .35, .25)
put(fx, whoosh(1.1, 250, 1700, .5), ev['fill'], .2, .15, .3); [put(fx, thud(100 + 14 * i), ev['fill'] + .12 + i * .12, .15, .2, .15) for i in range(3)]
for i in range(4): put(fx, tick(1500 + 160 * i), ev[f'label{i}'], .1, [-.5, .5, -.5, .5][i], .25); put(fx, pop([74, 76, 78, 81][i], 2), ev[f'pin{i}'], .17, .2 + .1 * i, .3); put(fx, tick(2300), ev[f'pin{i}'], .07, .3)
put(fx, whoosh(1.1, 250, 1900, .5), ev['pair'], .22, .4, .25); put(fx, whoosh(1.3, 200, 2300, .5), ev['open'], .25, -.15, .3); [put(fx, tick(1800 + 120 * i), ev['land'] + .3 + i * .12, .08, -.5 + .2 * i, .15) for i in range(4)]
for i, m in enumerate([69, 73, 76, 81]):            # each fix climbs one step, and the last one closes the chord
    a = ev[f'fix{i}']; put(fx, whoosh(.5, 400, 2600, .4), a - .12, .14, -.3, .2); put(fx, thud(120), a + .24, .18, -.3, .1); put(fx, mallet(m, 1.4, .8), a + .3, .19, -.3, .5); put(fx, mallet(m + 12, 1.2, .3), a + .36, .07, .5, .6)
# the button, the second look and the answer
put(fx, whoosh(.7, 300, 1800, .5), ev['press'] - .8, .14, .5, .2); put(fx, tick(1300), ev['press'], .24, .5, .2); put(fx, thud(135), ev['press'] + .01, .3, .5, .15)
for n in ('press', 'scan', 'match'): put(fx, whoosh(.45, 500, 3000, .5), ev[n] + (.08 if n == 'press' else -.12), .1, .5, .2)
put(fx, whoosh(1.4, 500, 4200, .6), ev['scan'], .15, 0, .3); [put(fx, tick(1900 + 60 * i), ev['scan'] + .1 + i * .12, .06, -.6 + i * .12, .2) for i in range(9)]
for k, m in enumerate([74, 78, 81, 86]): put(fx, mallet(m, 1.6, .6), ev['match'] + k * .05, .13, .4, .55)
# the face turns into a file, and four habits land on it
put(fx, whoosh(1.15, 220, 2300, .5), ev['doc'], .24, 0, .3)
for i, m in enumerate([69, 73, 76, 78]): put(fx, pop(m, 5), ev['rows'] + .05 + i * .3, .15, .2, .3); put(fx, thud(118 + 8 * i), ev['rows'] + .14 + i * .3, .12, .2, .15); put(fx, tick(1700 + 120 * i), ev['rows'] + 1.15 + i * .15, .08, .5 * (-1) ** (i + 1), .25)
put(fx, whoosh(1.1, 220, 1700, .55), ev['close'], .2, .1, .25); put(fx, whoosh(.85, 300, 2600, .8), ev['merge'] - .75, .24, 0, .2); put(fx, thud(78), ev['merge'], .42, 0, .3)
put(fx, riser(.95), ev['logo'], .12, 0, .3); put(fx, whoosh(.95, 260, 2600, .5), ev['logo'], .24, 0, .3); [put(fx, tick(1500 + 70 * i), ev['word'] + .3 + i * .065, .05, -.3 + i * .1, .25) for i in range(8)]

# ---------- room, balance, level ----------
u = tt(1.9); ir = rng.normal(size=(len(u), 2)) * np.exp(-3.6 * u)[:, None]; ir = filt(filt(ir, 'low', 5200), 'high', 260); ir /= np.sqrt((ir ** 2).sum(0)); room = np.column_stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in (0, 1)])
dry = music + fx * 1.6 + room * .4; mix = filt(dry + .5 * filt(dry, 'high', 3200, 1), 'high', 32); t = np.arange(N) / SR; mix *= (np.minimum(1, t / .03) * np.clip((END - t) / 1.3, 0, 1) ** 1.3)[:, None]
def loud(x):                                        # ITU loudness: K-weighting and gated 400 ms blocks
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0); w, h = int(.4 * SR), int(.1 * SR); z = np.array([(y[i:i + w] ** 2).mean(0).sum() for i in range(0, len(y) - w, h)]); l = -.691 + 10 * np.log10(z + 1e-12); z = z[l > -70]; g = -.691 + 10 * np.log10(z.mean()) - 10; return -.691 + 10 * np.log10(z[-.691 + 10 * np.log10(z) > g].mean())
mix *= 10 ** ((-15 - loud(mix)) / 20); lim = 10 ** (-2 / 20)
if len(sys.argv) > 3:                               # the voice sits on top, and the music steps back while it speaks
    from scipy.ndimage import uniform_filter1d
    vo, talk = np.zeros((N, 2)), np.zeros(N)
    for i, l in enumerate(json.load(open(f'{sys.argv[3]}/lines.json'))):
        x = filt(wavfile.read(f'{sys.argv[3]}/{i}.wav')[1].astype(float), 'high', 85); x += .25 * filt(x, 'high', 3500, 1); e = np.sqrt(uniform_filter1d(x ** 2, 960)); x *= (np.maximum(e, .02) / .1) ** -.35
        x *= 10 ** ((-15.5 - loud(np.column_stack([x, x]))) / 20); k = int(l['t'] * SR); vo[k:k + len(x)] += x[:, None]; talk[max(0, k - int(.12 * SR)):k + len(x) + int(.1 * SR)] = 1
    talk = uniform_filter1d(talk, int(.28 * SR)); echo = np.column_stack([fftconvolve(vo[:, c], ir[:, c])[:N] for c in (0, 1)]); bed = mix * (10 ** ((-1.5 - 9.5 * talk) / 20))[:, None]
    on = talk > .99; print(f'voice over music while speaking: {20 * np.log10(vo[on].std() / bed[on].std()):.1f} dB'); mix = bed + vo + echo * .05
pk = np.abs(mix).max(1); need = np.minimum(1, lim / np.maximum(pk, 1e-9)); from scipy.ndimage import minimum_filter1d, uniform_filter1d
mix *= uniform_filter1d(minimum_filter1d(need, 481), 241)[:, None]
wavfile.write(sys.argv[2], SR, (mix * 32767).astype(np.int16))
print(f'loudness {loud(mix):.1f} LUFS, peak {20 * np.log10(np.abs(mix).max()):.1f} dBFS, most limiting {20 * np.log10(need.min()):.1f} dB, music vs effects {20 * np.log10(music.std() / fx.std() / 1.6):.1f} dB')
for a, b in [(0, 3), (3, 4.8), (4.8, 7.2), (7.2, 12), (12, 15), (15, 19.2), (19.2, 26.4), (26.4, 28.8), (28.8, 33.6), (33.6, END)]:
    x = mix[int(a * SR):int(b * SR)]; S = np.abs(np.fft.rfft(x.mean(1))) ** 2; q = np.fft.rfftfreq(len(x), 1 / SR); tot = S.sum(); print(f'{a:>5}-{b:<5} {20 * np.log10(x.std()):6.1f} dB  low {S[q < 200].sum() / tot:.0%} mid {S[(q >= 200) & (q < 3000)].sum() / tot:.0%} high {S[q >= 3000].sum() / tot:.1%}')
