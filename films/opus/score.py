"""Opus 5.5 intro: 10s, 120 BPM, first downbeat at 0.25s. Bars: hook | read | think | build | sign-off."""
import numpy as np, soundfile as sf, os

SR, BPM, T0, DUR = 48000, 120, 0.25, 10.0
P = 60 / BPM
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(5)
B = lambda i: T0 + i * P

def put(sig, t, pan=0.0, gain=1.0):
    s = int(round(t * SR))
    if s >= N or len(sig) == 0: return
    if s < 0: sig = sig[-s:]; s = 0
    sig = sig[: N - s] * gain
    L[s:s + len(sig)] += sig * np.sqrt(0.5 * (1 - pan)) * 1.414
    R[s:s + len(sig)] += sig * np.sqrt(0.5 * (1 + pan)) * 1.414
tt = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))
def lp(x, a):
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
hp = lambda x, a: x - lp(x, a)
def ks(freq, dur=0.8, bright=0.5, decay=0.996):
    n = int(SR / freq); out = np.zeros(int(dur * SR)); buf = lp(rng.uniform(-1, 1, n), 0.2 + 0.75 * bright)
    for i in range(len(out)):
        j = i % n; out[i] = buf[j]; buf[j] = decay * 0.5 * (buf[j] + buf[(j + 1) % n])
    return out * np.minimum(1, (len(out) - np.arange(len(out))) / (0.03 * SR))
def kick(g=1.0, d=0.4):
    t = tt(d); f = 44 + 150 * np.exp(-t * 38)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 1.8) * g
def clap(g=0.45):
    t = tt(0.22); env = sum(np.exp(-np.maximum(t - d, 0) * 80) * (t >= d) for d in (0, .01, .021)) * .6 + np.exp(-t * 20) * .4
    return hp(noise(0.22), 0.3) * env * g
def hat(g=0.14, d=0.05): t = tt(d); return hp(noise(d), 0.75) * np.exp(-t * (4 / d)) * g
def tick(f=3000, g=0.18): t = tt(0.03); return np.sin(2 * np.pi * f * t) * np.exp(-t * 150) * g
def mallet(f, d=0.6, g=0.35):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 4.0 * t) * np.exp(-t * 25)) * np.exp(-t * 7) * g
def sub(f, d, g=0.5): t = tt(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.008) * np.exp(-t * 2.2) * g
def whoosh(d, up=True, g=0.7):
    t = tt(d); x = t / d; n = noise(d); env = np.sin(np.pi * x) ** 2 if up else np.exp(-x * 4)
    out = np.empty_like(n); acc = 0.0; a = 0.02 + 0.5 * (x if up else 1 - x)
    for i in range(len(n)): acc += a[i] * (n[i] - acc); out[i] = acc
    return out * env * g
def chord(freqs, d=1.5, g=1.0):
    return sum(ks(f, d, 0.55, 0.997) for f in freqs) / len(freqs) * g
def thunk(f, g=0.5):
    t = tt(0.18); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 30) + lp(noise(0.18), 0.08) * np.exp(-t * 60) * 2) * g

# F major-ish: F, Dm, Bb, C per bar
ROOT = [87.31, 73.42, 58.27, 65.41, 87.31]
MEL = [[698.5, 880, 1046.5, 880], [587.3, 698.5, 880, 698.5], [466.2, 587.3, 698.5, 587.3], [523.3, 659.3, 784, 659.3]]

# Hook: tokens stream in (accelerating ticks), snap on b0, sweep b1, gather b2, slam b3.
for k in range(14):
    put(tick(1800 + 90 * k, 0.12), B(0) - 0.24 + k * 0.016, pan=-0.6 + 0.09 * k)
put(kick(1.1), B(0)); put(chord([349.2, 440, 523.3], 0.9, 0.9), B(0))
put(whoosh(0.32, g=0.5), B(1) - 0.3, pan=-0.4); put(tick(4200, 0.25), B(1))
put(whoosh(0.3, g=0.6), B(2) - 0.28, pan=0.3)
for k in range(4): put(thunk(300 + 60 * k, 0.35), B(2) + k * 0.025, pan=-0.3 + 0.2 * k)
put(kick(1.3, 0.6), B(3)); put(sub(43.65, 1.0, 0.7), B(3)); put(chord([174.6, 261.6, 349.2, 440], 1.3, 1.2), B(3))

for bar in (1, 2, 3):
    for beat in range(4):
        i = bar * 4 + beat; t = B(i)
        put(kick(0.9), t)
        if beat in (1, 3): put(clap(), t)
        for h in range(2): put(hat(0.1 if h == 0 else 0.15), t + h * P / 2 + P / 4, pan=0.35)
        put(sub(ROOT[bar], P * 0.9), t + 0.02)
        put(mallet(MEL[bar][beat]), t, pan=-0.25)
        put(mallet(MEL[bar][(beat + 2) % 4] / 2, 0.4, 0.2), t + P / 2, pan=0.25)
        # bar-specific foley
        if bar == 1:
            put(whoosh(0.18, up=False, g=0.35), t, pan=0.5)  # page scroll
            for k in range(3): put(tick(5200 - 400 * k, 0.12), t + 0.06 + k * 0.035, pan=0.6)  # underline
        if bar == 2:
            for k in range(beat + 2): put(mallet(1046.5 * 2 ** (k / 12 * 2), 0.25, 0.12), t + k * 0.03, pan=0.4)  # branches
        if bar == 3:
            put(thunk(180 + 40 * beat, 0.6), t, pan=0.3)  # blocks land
    put(whoosh(0.3, g=0.45), B(bar * 4) - 0.28, pan=-0.3)

# Sign-off: reverse swell into the last downbeat, then the final chord.
t = tt(0.9); swell = whoosh(0.9, g=0.8) * (t / 0.9) ** 3
put(swell, B(16) - 0.9)
put(kick(1.3, 0.7), B(16)); put(sub(43.65, 1.8, 0.8), B(16))
put(chord([174.6, 261.6, 349.2, 440, 523.3, 698.5], 1.8, 1.4), B(16))
for k in range(9): put(tick(2600, 0.1), B(17) + k * 0.04, pan=0.3)  # mono line types
put(mallet(1396.9, 1.4, 0.3), B(18), pan=0.2)

def room(x):
    y = x.copy()
    for d, g in ((0.029, .22), (0.047, .17), (0.073, .12), (0.117, .08)):
        s = int(d * SR); y[s:] += x[:-s] * g
    return y
L, R = room(L), room(R)
fade = np.minimum(1, (DUR - np.arange(N) / SR) / 0.5)
mix = np.stack([L, R], 1) * fade[:, None]
mix /= np.max(np.abs(mix)) * 1.05
sf.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio.wav'), mix, SR, subtype='PCM_24')
print('audio.wav', DUR, 's')
