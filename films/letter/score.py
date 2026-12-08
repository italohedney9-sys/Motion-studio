"""'A' — the history of type in one letter. 45s, 120 BPM, D minor. All synthesized.
Bars (4 beats, 2 s): 0 hook | 1-3 Gutenberg 1450 | 4-5 Renaissance 1530 | 6-7 Bodoni 1798
| 8-10 Industrial 1815/16 | 11-12 Swiss 1957 | 13-15 Screen 1984/85 | 16-17 Variable 2016
| 18-19 Today | 20-21 End. The instruments change with the era."""
import numpy as np, soundfile as sf, os

SR, BPM, T0, DUR = 48000, 120, 0.40, 45.0
P = 60 / BPM
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(11)
B = lambda i: T0 + i * P

def put(sig, t, pan=0.0, gain=1.0):
    s = int(round(t * SR))
    if s >= N or len(sig) == 0: return
    if s < 0: sig = sig[-s:]; s = 0
    sig = sig[: N - s] * gain
    L[s:s + len(sig)] += sig * np.sqrt(0.5 * (1 - pan)) * 1.414
    R[s:s + len(sig)] += sig * np.sqrt(0.5 * (1 + pan)) * 1.414

tt = lambda d: np.arange(int(d * SR)) / SR
def lp(x, a):
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
hp = lambda x, a: x - lp(x, a)
def bp(x, lo, hi): return hp(lp(x, hi), lo)
noise = lambda d: rng.standard_normal(int(d * SR))

# ---------- instruments ----------
def press(big=1.0):
    """Hand press platen hitting the forme: low thud + wood body + metal clank."""
    t = tt(1.0)
    f = 42 + 90 * np.exp(-t * 30)
    thud = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)
    body = lp(noise(1.0), 0.05) * np.exp(-t * 25) * 3
    clank = sum(np.sin(2 * np.pi * fr * t + k) * np.exp(-t * d) * a
                for k, (fr, d, a) in enumerate([(317, 9, .3), (523, 12, .22), (811, 15, .18), (1193, 20, .14), (1871, 28, .1)]))
    return np.tanh((thud * 1.1 + body + clank * big) * 1.3) * 0.9 * big
def clack(f=1800, g=0.5):
    t = tt(0.06)
    return (bp(noise(0.06), 0.25, 0.6) * 0.6 + np.sin(2 * np.pi * f / 2 * t)) * np.exp(-t * 90) * g
def ks(freq, dur=0.9, bright=0.5, decay=0.996):
    """Karplus-Strong plucked string."""
    n = int(SR / freq); out = np.zeros(int(dur * SR))
    buf = rng.uniform(-1, 1, n)
    buf = lp(buf, 0.2 + 0.75 * bright)
    for i in range(len(out)):
        j = i % n
        out[i] = buf[j]
        buf[j] = decay * 0.5 * (buf[j] + buf[(j + 1) % n])
    return out * np.minimum(1, (len(out) - np.arange(len(out))) / (0.03 * SR))
def lute(f, d=0.8): return ks(f, d, 0.35, 0.995) * 0.55
def harpsi(f, d=0.45):
    a = ks(f, d, 0.95, 0.993); b = ks(f * 1.0035, d, 0.95, 0.993)
    return (a + b) * 0.3
def kick(g=1.0, d=0.35):
    t = tt(d); f = 46 + 140 * np.exp(-t * 40)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8) * 1.8) * g
def clap(g=0.5):
    t = tt(0.22)
    env = sum(np.exp(-np.maximum(t - d, 0) * 80) * (t >= d) for d in (0, .01, .02)) * .6 + np.exp(-t * 20) * .4
    return hp(noise(0.22), 0.3) * env * g
def hat(g=0.18, d=0.05):
    t = tt(d); return hp(noise(d), 0.75) * np.exp(-t * (4 / d)) * g
def marimba(f, d=0.5):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 30)) * np.exp(-t * 9) * 0.4
def square(f, d, g=0.12):
    t = tt(d); return np.sign(np.sin(2 * np.pi * f * t)) * np.exp(-t * 6) * np.minimum(1, t / 0.002) * g
def chipkick():
    t = tt(0.15); f = 50 + 300 * np.exp(-t * 40); return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 20) * 0.35
def sub(f, d):
    t = tt(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.01) * np.exp(-t * 2.5) * 0.55
def sawbass(f, d):
    t = tt(d); s = 2 * ((f * t) % 1) - 1; return lp(s, 0.08) * np.exp(-t * 5) * 0.55
def whoosh(d, up=True, g=0.8):
    t = tt(d); x = t / d; n = noise(d)
    env = np.sin(np.pi * x) ** 2 if up else np.exp(-x * 4)
    out = np.empty_like(n); acc = 0.0; a = 0.02 + 0.5 * (x if up else 1 - x)
    for i in range(len(n)): acc += a[i] * (n[i] - acc); out[i] = acc
    return out * env * g
def ping(f=2400, d=1.2, g=0.18):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.5 * t + 1)) * np.exp(-t * 4) * g
def scratch(d=0.5, g=0.25):
    t = tt(d); return bp(noise(d), 0.15, 0.45) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * t / d) * g
def whistle(f0, f1, d, g=0.12):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * g

# D minor progression per bar: Dm, Bb, F, C
ROOT = [73.42, 58.27, 87.31, 65.41]
CH = [[293.66, 349.23, 440.0], [233.08, 293.66, 349.23], [349.23, 440.0, 523.25], [261.63, 329.63, 392.0]]
def arp(bar, step):  # chord tones climbing over two octaves
    c = CH[bar % 4]; seq = [c[0], c[1], c[2], c[0] * 2, c[2], c[1] * 2, c[2] * 2, c[1] * 2]
    return seq[step % 8]

# ---------- arrangement ----------
# Bar 0 — hook: the press.
put(whoosh(0.35, g=0.5), B(0) - 0.33)
put(press(1.3), B(0))
put(whoosh(0.3, up=False, g=0.5), B(1)); put(sawbass(60, 0.25) * 0.4, B(1))
put(press(0.7), B(2)); put(clack(2200), B(3))

for bar in range(1, 22):
    b0 = bar * 4
    for beat in range(4):
        t = B(b0 + beat)
        if 1 <= bar <= 3:  # Gutenberg: the workshop rhythm
            if beat in (0, 2): put(press(0.55), t)
            put(clack(1600 + 200 * beat, 0.35), t + P / 2, pan=0.3)
            if bar >= 2:
                for h in range(2): put(lute(arp(bar, beat * 2 + h) / 2), t + h * P / 2, pan=-0.2)
        elif 4 <= bar <= 5:  # Renaissance: lute
            if beat in (0, 2): put(kick(0.6), t)
            for h in range(2): put(lute(arp(bar, beat * 2 + h)), t + h * P / 2, pan=-0.25 + 0.5 * h)
            if beat == 0: put(lute(ROOT[bar % 4] * 2, 1.6) * 1.3, t)
            put(hat(0.08), t + P / 2, pan=0.4)
        elif 6 <= bar <= 7:  # Bodoni: harpsichord sixteenths
            if beat in (0, 2): put(kick(0.7), t)
            if beat in (1, 3): put(clap(0.25), t)
            for h in range(4): put(harpsi(arp(bar, beat * 4 + h)), t + h * P / 4, pan=-0.3 + 0.2 * h)
            put(sub(ROOT[bar % 4], P * 0.9) * 0.6, t)
        elif 8 <= bar <= 9:  # Industrial: steam and iron
            put(kick(1.0), t)
            if beat in (1, 3): put(clap(0.45), t)
            for h in range(2): put(sawbass(ROOT[bar % 4], P / 2 * 0.95), t + h * P / 2); put(hat(0.16), t + h * P / 2 + P / 4, pan=0.35)
            put(press(0.45), t, pan=-0.3 + 0.2 * beat)
        elif bar == 10:  # the serifs fall off
            if beat in (0, 2): put(kick(0.9), t)
            put(sawbass(ROOT[bar % 4], P * 0.9), t)
        elif 11 <= bar <= 12:  # Swiss: minimal, marimba
            if beat in (0, 2): put(kick(0.75), t)
            if beat in (1, 3): put(clack(3000, 0.3), t)
            for h in range(2): put(marimba(arp(bar, beat * 2 + h)), t + h * P / 2, pan=-0.2 + 0.4 * h)
            put(hat(0.08), t + P / 4, pan=0.4)
        elif 13 <= bar <= 15:  # Screen: chiptune
            if beat in (0, 2): put(chipkick(), t)
            if beat in (1, 3): put(hp(noise(0.08), 0.5) * np.exp(-tt(0.08) * 40) * 0.25, t)
            for h in range(4): put(square(arp(bar, beat * 4 + h) * 2, P / 4 * 0.9), t + h * P / 4, pan=-0.3 + 0.2 * h)
            put(square(ROOT[bar % 4] * 2, P * 0.8, 0.1), t)
        elif 16 <= bar <= 17:  # Variable: modern groove
            put(kick(1.0), t)
            if beat in (1, 3): put(clap(0.5), t)
            for h in range(4): put(hat(0.12 if h % 2 else 0.07), t + h * P / 4, pan=0.3)
            for h in range(2): put(sub(ROOT[bar % 4], P / 2 * 0.9), t + h * P / 2 + 0.03)
            put(lute(arp(bar, beat * 2) * 2, 0.6), t + P / 2, pan=-0.3)
            put(clack(4200, 0.18), t + P * 0.75, pan=0.5)
        elif 18 <= bar <= 19:  # Today: everything at once
            put(kick(1.0), t)
            if beat in (1, 3): put(clap(0.5), t)
            for h in range(2): put(hat(0.12), t + h * P / 2 + P / 4, pan=0.35)
            for h in range(2): put(lute(arp(bar, beat * 2 + h)), t + h * P / 2, pan=-0.3)
            for h in range(4): put(square(arp(bar, beat * 4 + h) * 4, P / 4 * 0.8, 0.05), t + h * P / 4, pan=0.4)
            put(sub(ROOT[bar % 4], P * 0.9), t)
        elif bar == 20:  # breakdown: no drums, lute alone, riser
            for h in range(2): put(lute(arp(bar, beat * 2 + h), 0.9) * 0.8, t + h * P / 2, pan=-0.2 + 0.4 * h)

# Event SFX tied to picture.
put(whoosh(0.45, g=0.6), B(4) - 0.4)                              # page pull-back
for k in range(8): put(harpsi(arp(1, k) * 2, 0.6) * 0.8, B(8) + k * P / 8)  # rubrication shimmer
put(whoosh(0.3, up=False, g=0.6), B(12))                          # pages stack
put(whoosh(0.4, g=0.6), B(16) - 0.38)                             # dive into the red initial
put(scratch(0.9), B(16) + 0.05); put(scratch(0.6), B(18) + 0.05, pan=0.3)  # compass
for k in range(4): put(clack(2600, 0.25), B(20) + k * 0.12, pan=-0.4 + 0.4 * k)  # anatomy labels
for k, b in enumerate((24, 26, 28, 30)): put(ping(2400 + 200 * k), B(b), pan=-0.3 + 0.2 * k)  # loupe
for b in range(32, 36): put(press(0.8), B(b))                      # poster stamps
for k in range(4):                                                 # serifs fall
    put(ping(3200 - 300 * k, 0.4, 0.15), B(40) + k * P / 4, pan=-0.6 + 0.4 * k)
    put(whistle(1400 - 100 * k, 300, 0.9), B(40) + k * P / 4, pan=-0.6 + 0.4 * k)
for k in range(6): put(clack(3600, 0.2), B(44) + k * 0.06, pan=-0.5 + 0.2 * k)  # grid lines
for k, b in enumerate((52, 56, 58)): put(square(880 * 2 ** k, 0.12, 0.15), B(b))  # resolution steps
t = tt(0.5); put(np.sin(2 * np.pi * np.cumsum(300 + 1500 * (t / 0.5) ** 2) / SR) * np.sin(np.pi * t / 0.5) * 0.2, B(60) - 0.45)  # to vector
for b in range(64, 72): put(clack(5000, 0.15), B(b) - 0.04, pan=0.5)  # axis slider ticks
for k in range(8): put(clack(1400 + 180 * k, 0.4), B(72) + k * P / 2, pan=-0.6 + 0.17 * k)  # era lineup
# End: riser, the last strum, the final press.
t = tt(4 * P); x = t / (4 * P)
put((whoosh(4 * P, g=0.7) + (2 * ((200 + 700 * x ** 2) * t % 1) - 1) * 0.08) * x ** 2, B(80))
put(press(1.4), B(84))
for k, f in enumerate([146.83, 220.0, 293.66, 349.23, 440.0, 587.33]): put(lute(f, 3.5) * 1.2, B(84) + k * 0.025, pan=-0.5 + 0.2 * k)
put(sub(73.42, 3.0) * 1.2, B(84))
put(whoosh(0.4, g=0.5), B(86) - 0.38)
put(press(1.2), B(86))
for k, f in enumerate([293.66, 349.23, 440.0, 587.33]): put(harpsi(f, 2.5) * 0.9, B(86) + 0.05 + k * 0.04, pan=-0.3 + 0.2 * k)

# Room, fade, write.
def room(x):
    y = x.copy()
    for d, gn in ((0.023, .22), (0.041, .18), (0.067, .14), (0.109, .1), (0.163, .07)):
        s = int(d * SR); y[s:] += x[:-s] * gn
    return y
L, R = room(L), room(R)
fade = np.minimum(1, (DUR - np.arange(N) / SR) / 0.6)
mix = np.stack([L, R], 1) * fade[:, None]
mix /= np.max(np.abs(mix)) * 1.05
sf.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio.wav'), mix, SR, subtype='PCM_24')
print('audio.wav', DUR, 's')
