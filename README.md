# Motion-studio

Films as pure functions of time, rendered frame by frame with Playwright + ffmpeg.
Rules live in `CLAUDE.md`.

```bash
python3 films/<name>/score.py                 # synthesize audio.wav
python3 scripts/beats.py films/<name>/audio.wav   # measured beat grid
node contact.mjs films/<name>                 # one frame per beat + determinism check
node render.mjs films/<name>                  # H.264 yuv420p CRF 16, -14 LUFS
```

Setup (also run by the `motion-studio` cloud environment):
`pip install numpy librosa soundfile && npm i -D playwright`, plus the Remotion and
HyperFrames skills (`npx skills add ...`). Chromium is launched from `/opt/pw-browsers/chromium`.
