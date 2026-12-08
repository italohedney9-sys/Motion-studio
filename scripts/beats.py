"""Measure the beat grid of an audio file -> beats.json next to it.
Usage: python3 scripts/beats.py films/<name>/audio.wav [--bpm-hint 120]"""
import json, sys, os
import numpy as np, librosa

path = sys.argv[1]
hint = float(sys.argv[sys.argv.index("--bpm-hint") + 1]) if "--bpm-hint" in sys.argv else 120.0
y, sr = librosa.load(path, sr=None, mono=True)
onset = librosa.onset.onset_strength(y=y, sr=sr)
tempo, frames = librosa.beat.beat_track(onset_envelope=onset, sr=sr, start_bpm=hint, units="frames")
beats = librosa.frames_to_time(frames, sr=sr)
onsets = librosa.onset.onset_detect(onset_envelope=onset, sr=sr, units="time")
out = {
    "source": os.path.basename(path),
    "duration": round(len(y) / sr, 4),
    "tempo": round(float(np.atleast_1d(tempo)[0]), 2),
    "beats": [round(float(b), 4) for b in beats],
    "onsets": [round(float(o), 4) for o in onsets],
}
dst = os.path.join(os.path.dirname(path), "beats.json")
json.dump(out, open(dst, "w"), indent=1)
print(f"{dst}: {out['tempo']} bpm, {len(out['beats'])} beats, {len(out['onsets'])} onsets")
