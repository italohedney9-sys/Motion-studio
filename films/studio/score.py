"""SEEDMARK studio reel: 30s, 120 BPM, first downbeat 0.25s, G major-ish. One bar per technique."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'scripts'))
import numpy as np
from synth import *

seed(21)
BPM, T0, DUR = 120, 0.25, 30.0
P = 60 / BPM
B = lambda i: T0 + i * P
m = Mix(DUR)
put = m.put

# G, Em, C, D
ROOT = [49.0, 41.2, 65.41, 73.42]
CH = [[392, 493.9, 587.3], [329.6, 392, 493.9], [261.6, 329.6, 392], [293.7, 370, 440]]
def arp(bar, k):
    c = CH[bar % 4]; return [c[0], c[1], c[2], c[1] * 2, c[2], c[0] * 2, c[2] * 2, c[1] * 2][k % 8]

# Bar 0: the pen draws (scratch), the fill floods (chord), the name drops (thunks), tagline types.
put(scratch(0.75, 0.35), 0.0); put(scratch(0.3, 0.2), B(0))
put(kick(1.0), B(0)); put(whoosh(0.3, g=0.4), B(1) - 0.28)
put(chord([392, 493.9, 587.3, 784], 1.2, 0.9), B(1)); put(sub(49, 0.9, 0.5), B(1))
for k in range(8): put(thunk(260 + 25 * k, 0.28), B(2) - 0.22 + k * 0.032, pan=-0.6 + 0.17 * k)
put(kick(1.0), B(2))
for k in range(10): put(tick(2600, 0.1), B(3) + k * 0.03, pan=0.3)

# Groove: bars 1-12.
for bar in range(1, 13):
    for beat in range(4):
        i = bar * 4 + beat; t = B(i)
        put(kick(0.95), t)
        if beat in (1, 3): put(clap(0.42), t)
        for h in range(2): put(hat(0.09 if h == 0 else 0.15), t + h * P / 2 + P / 4, pan=0.35)
        put(sub(ROOT[bar % 4], P * 0.45), t + P / 2 + 0.02)
        put(ks(ROOT[bar % 4] * 2, P * 0.9, 0.4, 0.994) * 0.5, t)
        for h in range(2): put(mallet(arp(bar, beat * 2 + h), 0.5, 0.18), t + h * P / 2, pan=-0.3 + 0.6 * h)
    put(whoosh(0.28, g=0.4), B(bar * 4) - 0.26, pan=0.3 if bar % 2 else -0.3)

# Per-shot foley, on the beats the picture uses.
for j in range(4):  # 1 name: reels tick down, clunk on the stop
    for k in range(10): put(tick(1500 + 60 * k, 0.1), B(4 + j) - 0.34 + k * 0.03, pan=-0.5 + 0.1 * k)
    put(thunk(200, 0.4), B(4 + j))
put(scratch(0.9, 0.25), B(8)); put(scratch(0.7, 0.2), B(9), pan=0.3)  # 2 draw: compass
put(chord([587.3, 784], 0.6, 0.5), B(10)); put(chord([493.9, 587.3], 0.6, 0.5), B(11))
for j in range(4): put(whoosh(0.22, g=0.35), B(12 + j) - 0.22, pan=-0.4 + 0.25 * j)  # 3 morph
for k in range(7): put(tick(2000 + 200 * k, 0.16), B(16) - 0.2 + k * 0.03, pan=-0.6 + 0.2 * k)  # 4 color
put(riffle(7, 0.025, 0.25), B(17) - 0.15); put(riffle(3, 0.04, 0.3), B(18) - 0.1)
for j in range(4): put(click(0.35), B(20 + j) - 0.01, pan=0.5)  # 5 type: axis clicks
put(whoosh(0.3, g=0.5), B(24) - 0.28)  # 6 print: card lands, flips
for j in (25, 26, 27): put(whoosh(0.2, up=False, g=0.45), B(j) - 0.12, pan=-0.3); put(click(0.4), B(j))
put(tick(1200, 0.35, 0.06), B(29)); put(whoosh(0.35, g=0.5), B(30) - 0.3)  # 7 screen: tap, expand
for k in range(4): put(mallet(arp(7, k) * 2, 0.3, 0.12), B(31) + k * P / 4)
put(thunk(150, 0.5), B(32)); put(riffle(5, 0.04, 0.3), B(33) - 0.18); put(riffle(5, 0.03, 0.25), B(34) - 0.15)  # 8 pitch
put(whoosh(0.25, g=0.4), B(35) - 0.24)
for j in range(4):  # 9 move: boings on landings
    for k in range(5): put(boing(330 + 40 * k, 0.25, 0.12), B(36 + j) + k * 0.04, pan=-0.5 + 0.25 * k)
for j in range(4):  # 10 system: tile flips ripple
    for k in range(8): put(click(0.18), B(40 + j) - 0.3 + k * 0.04, pan=-0.7 + 0.2 * k)
put(whoosh(1.9, g=0.35), B(44))  # 11 outside: traffic wash
for j in range(8): put(glitch(0.1, 0.18), B(48) + j * P / 2, pan=(-1) ** j * 0.4)  # 12 montage

# End: breakdown with a swell into the mark, then the last chord.
t = tt(0.8); put(whoosh(0.8, g=0.8) * (t / 0.8) ** 3, B(52) - 0.8)
put(kick(1.3, 0.7), B(52)); put(sub(49, 2.0, 0.8), B(52))
put(chord([196, 293.7, 392, 493.9, 587.3, 784], 2.4, 1.4), B(52))
for k in range(12): put(tick(2600, 0.08), B(54) + k * 0.03, pan=0.3)
for k in range(10): put(tick(2400, 0.08), B(56) + k * 0.03, pan=-0.3)
for b in range(54, 60):
    put(ks(ROOT[0] * 2, 0.9, 0.35, 0.994) * 0.35, B(b))
    for h in range(2): put(mallet(arp(0, (b - 54) * 2 + h), 0.6, 0.12), B(b) + h * P / 2, pan=-0.3 + 0.6 * h)
put(chord([392, 493.9, 587.3, 784], 1.6, 0.8), B(58))

m.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio.wav'))
print('audio.wav', DUR, 's')
