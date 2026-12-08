# Motion studio rules

## Render contract
- Every film is a pure function of time: `window.seek(t)` paints frame t.
- No CSS transitions, no setTimeout, no requestAnimationFrame in render mode,
  no state carried between frames. Seeded noise only (mulberry32), never Math.random.
- Render with `node render.mjs`, encode H.264 yuv420p, CRF 16.

## Look
- Banned defaults: centered title on gradient, everything fading in,
  corner labels and frame borders, glow on UI chrome, generic particle bursts.
- One display face, one UI face. One accent color unless the brief says otherwise.
- Every 2 to 4 seconds something new must happen on screen.

## Sound
- Score and SFX are synthesized in code unless a track is supplied.
- Place hits on the measured beat grid (beats.json). Loudness -14 LUFS.

## Loop before you show me anything
1. Render one frame per beat as a contact sheet and LOOK at it.
2. Score it 1-10 on: hook in first 2s, readability at phone size,
   motion quality, variety, brand accuracy, sound sync.
3. Fix the 3 worst problems. Repeat until every score is 8+.
4. Only then do the full render.

## Tooling (how the rules are enforced)
Film layout: `films/<name>/index.html` (defines `window.DURATION`, `window.FPS`?,
`window.W/H`?, and `window.seek(t)`, which may return a promise),
optional `films/<name>/score.py` -> `audio.wav`, then `beats.json`.

- `python3 scripts/beats.py films/<name>/audio.wav` -> measured `beats.json` (librosa).
- `node contact.mjs films/<name>` -> `contact.png`: one frame per beat, plus a
  determinism check (frames seeked out of order must match in-order frames).
- `node render.mjs films/<name>` -> `out.mp4`: H.264 yuv420p CRF 16, audio
  normalised to -14 LUFS (gain + true-peak limiter at -1.5 dBTP, iterated).
- In render mode the harness makes rAF, setTimeout, setInterval and Math.random
  throw, and turns off CSS transitions and animations. Use `lib/rand.js` (mulberry32 + noise).
- Hits land ON the beat: the impact frame (peak scale, contact, cut) is at the
  beat time, with anticipation before it. Motion that only starts on the beat
  reads as empty on the contact sheet and late to the ear.
- Shared helpers: `lib/kit.js` (easings, `ring`/`spring`, `beatGrid`, `land` for hits on the beat,
  `typed`, `mixC`/`hexRGB`, SVG primitives, `txt`/`measure`/`letterX`, `grain`, fonts) and
  `scripts/synth.py` (numpy instruments + `Mix`). Import these instead of copying them into a film.
- `films/_smoke` is the harness regression film; keep it passing.
- Scorecards are kept in `films/<name>/LOOP.md`, one entry per iteration.
