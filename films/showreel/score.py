"""Showreel score: 128 BPM, first downbeat at T0. Everything synthesized.
Bars: 0 hook | 1 kinetic type | 2 easing lab | 3 grid | 4 data | 5 cylinder | 6 build | 7 sign-off"""
import numpy as np, soundfile as sf, os
SR, BPM, T0, DUR = 48000, 128, 0.30, 15.0
P = 60 / BPM
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
B = lambda i: T0 + i * P  # beat i

def put(sig, t, pan=0.0, gain=1.0):
    s = int(round(t * SR))
    if s >= N: return
    sig = sig[: N - s] * gain
    if s < 0: sig = sig[-s:]; s = 0
    L[s:s + len(sig)] += sig * np.sqrt(0.5 * (1 - pan)) * 1.414
    R[s:s + len(sig)] += sig * np.sqrt(0.5 * (1 + pan)) * 1.414

def tt(d): return np.arange(int(d * SR)) / SR
def lp(x, a):  # one-pole lowpass, a in (0,1]
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc += a * (v - acc); y[i] = acc
    return y
def hp(x, a): return x - lp(x, a)

def kick(big=False):
    t = tt(0.6 if big else 0.35)
    f = 48 + 160 * np.exp(-t * 38)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (5 if big else 9))
    s += 0.25 * np.tanh(4 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR)) * np.exp(-t * 60)
    return np.tanh(s * 1.6)
def clap():
    t = tt(0.25); n = rng.standard_normal(len(t))
    env = sum(np.exp(-np.maximum(t - d, 0) * 70) * (t >= d) for d in (0, 0.011, 0.022)) * 0.6 + np.exp(-t * 18) * 0.4
    return hp(n, 0.25) * env * 0.5
def hat(open_=False):
    t = tt(0.18 if open_ else 0.05); n = rng.standard_normal(len(t))
    return hp(n, 0.7) * np.exp(-t * (18 if open_ else 90)) * 0.22
def tick(freq=2400):
    t = tt(0.04); return np.sin(2 * np.pi * freq * t) * np.exp(-t * 120) * 0.25
def whoosh(d, up=True):
    t = tt(d); n = rng.standard_normal(len(t)); x = t / d
    env = np.sin(np.pi * x) ** 2 if up else np.exp(-x * 4)
    out = np.zeros_like(n); acc = 0.0
    a = 0.02 + 0.5 * (x if up else 1 - x)
    for i in range(len(n)): acc += a[i] * (n[i] - acc); out[i] = acc
    return out * env * 0.9
def saw(f, t): return 2 * ((f * t) % 1) - 1
def stab(freqs, d=0.5):
    t = tt(d); s = sum(saw(f * k, t) for f in freqs for k in (0.997, 1.003))
    return lp(s / len(freqs), 0.12) * np.exp(-t * 6) * 0.35
def bassnote(f, d):
    t = tt(d); s = np.sin(2 * np.pi * f * t) + 0.35 * np.tanh(3 * np.sin(2 * np.pi * f * 2 * t))
    return s * np.minimum(1, t / 0.005) * np.exp(-t * 3) * 0.5

# Harmony: A minor -> F -> C -> G per bar, repeat.
ROOTS = [55.0, 43.65, 65.41, 49.0]
CHORDS = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]]

# Pickup: the dot falling = pitch-drop whistle into the first downbeat.
t = tt(T0); f = 1800 * np.exp(-t * 6) + 300
put(np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / T0) ** 2 * 0.25, 0)

for i in range(32):
    bar, b = divmod(i, 4)
    t_ = B(i)
    if bar == 6 and b == 3:
        pass  # the gap before the drop: no kick on beat 27
    else:
        put(kick(big=(i in (0, 28))), t_, gain=1.0 if i not in (0, 28) else 1.2)
    if bar >= 1 and bar != 7 and b in (1, 3) and i != 27:
        put(clap(), t_, pan=0.1)
    if 1 <= bar <= 5:
        for h in range(2): put(hat(open_=(h == 1 and b == 3)), t_ + h * P / 2, pan=0.35)
    if bar == 6 and b < 3:
        for h in range(4): put(hat(), t_ + h * P / 4, pan=-0.3 + 0.2 * h)
    # bass: offbeat 8ths, pumping
    if 1 <= bar <= 6 and i != 27:
        put(bassnote(ROOTS[bar % 4], P / 2 * 0.9), t_ + P / 2)
    if b == 0 and 1 <= bar <= 6:
        put(stab(CHORDS[bar % 4]), t_, pan=-0.2)

# Bar 0 SFX: slice on beat 1, window open on beat 2, letter roll on beat 3.
put(whoosh(0.22), B(1) - 0.16, pan=-0.4); put(tick(3200), B(1))
put(whoosh(0.3, up=False), B(2), pan=0.4)
for k in range(6): put(tick(1400 + 180 * k), B(3) + k * 0.03, pan=-0.5 + k * 0.2)
# Bar transitions: whoosh landing on each bar downbeat.
for bar in (1, 2, 3, 4, 5):
    put(whoosh(0.28), B(bar * 4) - 0.26, pan=0.3 if bar % 2 else -0.3, gain=0.8)
# Bar 2 easing lab: a soft thump where each shape lands.
for i in range(9, 13): put(kick()[: int(0.12 * SR)] * 0.35, B(i), pan=0.2)
# Bar 3 grid: flip clicks riding each wave.
for i in range(12, 16):
    for k in range(6): put(tick(2000 + 300 * k), B(i) + k * 0.05, pan=-0.6 + k * 0.24, gain=0.6)
# Bar 4 data: counter ticks on 16ths.
for k in range(16): put(tick(2600 + 40 * k), B(16) + k * P / 4, pan=0.5, gain=0.5)
# Bar 5 cylinder: ratchet on each beat.
for i in range(20, 24):
    for k in range(3): put(tick(900), B(i) - 0.09 + k * 0.03, pan=-0.3, gain=0.8)
# Bar 6 build: riser into silence, then the drop.
t = tt(3 * P); x = t / (3 * P)
riser = (saw(200 + 900 * x ** 2, t) * 0.25 + whoosh(3 * P)) * x ** 2
put(riser * 0.8, B(24))
# Drop on beat 28: impact + sub + final chord with a long tail.
t = tt(1.6); put(np.sin(2 * np.pi * 36 * t) * np.exp(-t * 2.5) * 0.7, B(28))
put(stab(CHORDS[0], 1.6) * 1.4, B(28))
put(whoosh(0.4, up=False), B(28), pan=0.0)
put(tick(1800), B(29)); 
for k in range(12): put(tick(3000), B(30) + k * P / 4 * 0.5, pan=0.4, gain=0.4)
put(stab([440, 523.3, 659.3], 1.2) * 0.8, B(30), pan=0.2)

# Simple stereo room for glue.
def room(x):
    y = x.copy()
    for d, g in ((0.031, 0.25), (0.047, 0.2), (0.071, 0.15), (0.113, 0.1)):
        s = int(d * SR); y[s:] += x[:-s] * g
    return y
L, R = room(L), room(R[::-1][::-1])
fade = np.minimum(1, (DUR - np.arange(N) / SR) / 0.4)
mix = np.stack([L, R], 1) * fade[:, None]
mix /= np.max(np.abs(mix)) * 1.05
sf.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio.wav"), mix, SR, subtype="PCM_24")
print("audio.wav", DUR, "s")
