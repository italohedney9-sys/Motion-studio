"""Shared synthesis kit for film scores. Pure numpy; seed the rng per film.
Usage in a score:  sys.path.insert(0, <repo>/scripts); from synth import Mix, ...
"""
import numpy as np, soundfile as sf

SR = 48000
_rng = np.random.default_rng(0)
def seed(n):
    global _rng
    _rng = np.random.default_rng(n)

tt = lambda d: np.arange(int(d * SR)) / SR
def noise(d): return _rng.standard_normal(int(d * SR))
def lp(x, a):
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
def hp(x, a): return x - lp(x, a)
def bp(x, lo, hi): return hp(lp(x, hi), lo)

class Mix:
    def __init__(self, dur):
        self.dur = dur; self.N = int(dur * SR); self.L = np.zeros(self.N); self.R = np.zeros(self.N)
    def put(self, sig, t, pan=0.0, gain=1.0):
        s = int(round(t * SR))
        if s >= self.N or len(sig) == 0: return
        if s < 0: sig = sig[-s:]; s = 0
        sig = sig[: self.N - s] * gain
        self.L[s:s + len(sig)] += sig * np.sqrt(0.5 * (1 - pan)) * 1.414
        self.R[s:s + len(sig)] += sig * np.sqrt(0.5 * (1 + pan)) * 1.414
    def write(self, path, fade=0.5, room=True):
        L, R = self.L, self.R
        if room:
            def rm(x):
                y = x.copy()
                for d, g in ((0.027, .2), (0.043, .16), (0.071, .12), (0.113, .08), (0.167, .05)):
                    s = int(d * SR); y[s:] += x[:-s] * g
                return y
            L, R = rm(L), rm(R)
        f = np.minimum(1, (self.dur - np.arange(self.N) / SR) / fade)
        m = np.stack([L, R], 1) * f[:, None]
        m /= np.max(np.abs(m)) * 1.05
        sf.write(path, m, SR, subtype='PCM_24')

# ---------- instruments ----------
def ks(freq, dur=0.8, bright=0.5, decay=0.996):
    """Karplus-Strong plucked string."""
    n = int(SR / freq); out = np.zeros(int(dur * SR)); buf = lp(_rng.uniform(-1, 1, n), 0.2 + 0.75 * bright)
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
def tick(f=3000, g=0.18, d=0.03): t = tt(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * 150) * g
def click(g=0.3):
    t = tt(0.02); return bp(noise(0.02), 0.3, 0.8) * np.exp(-t * 300) * g
def mallet(f, d=0.6, g=0.35):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 4.0 * t) * np.exp(-t * 25)) * np.exp(-t * 7) * g
def sub(f, d, g=0.5): t = tt(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 0.008) * np.exp(-t * 2.2) * g
def whoosh(d, up=True, g=0.7):
    t = tt(d); x = t / d; n = noise(d); env = np.sin(np.pi * x) ** 2 if up else np.exp(-x * 4)
    out = np.empty_like(n); acc = 0.0; a = 0.02 + 0.5 * (x if up else 1 - x)
    for i in range(len(n)): acc += a[i] * (n[i] - acc); out[i] = acc
    return out * env * g
def chord(freqs, d=1.5, g=1.0): return sum(ks(f, d, 0.55, 0.997) for f in freqs) / len(freqs) * g
def thunk(f, g=0.5):
    t = tt(0.18); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 30) + lp(noise(0.18), 0.08) * np.exp(-t * 60) * 2) * g
def boing(f0=220, d=0.35, g=0.3):
    t = tt(d); f = f0 * (1 + 0.6 * np.exp(-t * 18) * np.cos(t * 60)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * g
def scratch(d=0.5, g=0.25):
    t = tt(d); return bp(noise(d), 0.15, 0.45) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * t / d) * g
def riffle(n=8, spacing=0.03, g=0.25):
    out = np.zeros(int((n * spacing + 0.05) * SR))
    for k in range(n):
        c = click(g * (0.6 + 0.4 * k / n)); s = int(k * spacing * SR); out[s:s + len(c)] += c
    return out
def glitch(d=0.12, g=0.25):
    t = tt(d); return np.sign(np.sin(2 * np.pi * (800 + 2400 * _rng.random()) * t)) * (np.floor(t * 120) % 2) * np.exp(-t * 20) * g
