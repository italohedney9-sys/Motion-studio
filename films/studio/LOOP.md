# SEEDMARK studio reel: scoring loop

30 s, 1920x1080@60, 120 BPM (measured 119.68), 61 beat frames per sheet.
Brief: niche branding studio for startup founders. Every graphic drawn from scratch, one accent (cobalt #2F4BFF), every shot a different technique.

| bar | technique |
|---|---|
| 0 | pen stroke on construction guides, fill wipe, letter drop, mono typing |
| 1 | slot-machine reels (names) |
| 2 | compass construction, boolean fill |
| 3 | radial shape morphs with echo rings |
| 4 | tint ramp, swatches, 60/30/10 bar, accent takes the frame |
| 5 | variable font axes + specimen |
| 6 | 3D card flip |
| 7 | container transform (icon to app) |
| 8 | deck stack, fan, grid, zoom |
| 9 | squash and stretch |
| 10 | Truchet tile waves |
| 11 | multi-plane parallax street |
| 12 | hard-cut montage on the eighths |
| 13 | end card: mark, wordmark, typing caret |

## Iteration 1
| hook | phone readability | motion | variety | brand | sync |
|---|---|---|---|---|---|
| 6 | 7 | 8 | 8 | 8 | 8 |

Worst three:
1. Frame 0 is almost empty: a thin pen stroke, and the nib had radius 0.
2. End card: small type, static for 4 s.
3. Business card small and low-contrast on the table. Specimen lines too small (42–50 px).

Fixes:
- Hook: bigger mark, construction guides on screen from t=0, stroke already 40% drawn at t=0, cobalt nib.
- End card: type at 72 px, slow push-in, the mark pops on each line's beat, a cobalt caret rides the typing, and an underline lands after "now booking 2027".
- Card: scaled 1.38x on a darker table with a deeper shadow. Specimen lines at 76–84 px.

## Iteration 2
| hook | phone readability | motion | variety | brand | sync |
|---|---|---|---|---|---|
| 8 | 8 | 8 | 9 | 8 | 8 |

Also fixed: the end card's first cobalt sweep covered its text, so it was replaced by the caret. The street skyline was hidden behind the poster wall, so the buildings were raised and the poles became slim lamps.
Sync: film grid vs measured beats, median 3 ms, 90th pct 6 ms. Determinism: 7 out-of-order frames identical.
All 8+, so on to the full render.
