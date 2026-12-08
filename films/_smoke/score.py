import numpy as np, soundfile as sf, os
sr, bpm, dur = 48000, 120, 4.0
t = np.arange(int(sr*dur))/sr; y = np.zeros_like(t)
for k in range(int(dur*bpm/60)):
    s = int(k*60/bpm*sr); n = int(0.25*sr); tt = np.arange(n)/sr
    f = 55*2**(-tt*12)+45
    y[s:s+n] += np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-tt*14)
sf.write(os.path.join(os.path.dirname(__file__),'audio.wav'), y*0.5, sr)
