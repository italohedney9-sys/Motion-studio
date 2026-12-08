// Contact sheet: one frame per measured beat, plus a determinism check.
// Usage: node contact.mjs films/<name> [--cols 8] [--thumb 270]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { chromium } from 'playwright';
import { openFilm } from './lib/harness.mjs';

const dir = process.argv[2];
const arg = (k, d) => (process.argv.includes(k) ? +process.argv[process.argv.indexOf(k) + 1] : d);
const COLS = arg('--cols', 8), THUMB = arg('--thumb', 270), PER_SHEET = COLS * 4;

const film = await openFilm(dir);
const bj = path.join(film.dir, 'beats.json');
let beats;
if (fs.existsSync(bj)) beats = JSON.parse(fs.readFileSync(bj, 'utf8')).beats;
else { console.warn('! no beats.json: falling back to every 0.5s (sound sync cannot be judged)'); beats = []; for (let t = 0; t < film.DURATION; t += 0.5) beats.push(t); }
// Prefer the film's own grid (window.BEATS, fitted to beats.json) so we judge the beats it animates to.
const filmBeats = await film.page.evaluate(() => window.BEATS || null);
if (filmBeats && fs.existsSync(bj)) {
  const measured = JSON.parse(fs.readFileSync(bj, 'utf8')).beats;
  const res = measured.map((m) => Math.min(...filmBeats.map((g) => Math.abs(g - m)))).sort((a, b) => a - b);
  console.log(`sync: film grid vs measured beats, median ${(res[res.length >> 1] * 1000).toFixed(0)} ms, 90th pct ${(res[Math.floor(res.length * 0.9)] * 1000).toFixed(0)} ms`);
}
if (filmBeats) beats = filmBeats;
// Snap to frame times so what we judge is what we render.
// First frame at or after the beat: that is the frame the viewer sees on the hit.
beats = [0, ...beats.filter((t) => t > 0.05)].filter((t) => t < film.DURATION).map((t) => Math.ceil(t * film.FPS - 1e-6) / film.FPS);

const shots = [];
for (const t of beats) shots.push({ t, png: await film.frame(t) });

// Determinism: re-seek a sample out of order (backwards, with jumps) and compare.
const sample = [...shots].filter((_, i) => i % Math.max(1, Math.floor(shots.length / 6)) === 0).reverse();
const h = (b) => crypto.createHash('sha1').update(b).digest('hex');
const mismatched = [];
for (const s of sample) { await film.frame(film.DURATION * 0.37); if (h(await film.frame(s.t)) !== h(s.png)) mismatched.push(s.t); }
const errors = [...film.errors];
await film.close();

// Compose sheets at phone-ish thumbnail size.
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage();
const th = Math.round(THUMB * film.H / film.W);
const outs = [];
for (let s = 0; s * PER_SHEET < shots.length; s++) {
  const chunk = shots.slice(s * PER_SHEET, (s + 1) * PER_SHEET);
  const html = `<body style="margin:0;background:#111;font:600 13px ui-monospace,monospace;color:#ccc">
    <div style="display:grid;grid-template-columns:repeat(${COLS},${THUMB}px);gap:10px;padding:10px">
    ${chunk.map((c, i) => `<div><img src="data:image/png;base64,${c.png.toString('base64')}" style="width:${THUMB}px;height:${th}px;display:block">
      <div style="padding:3px 0">${s === 0 && i === 0 ? 'HOOK' : '#' + (s * PER_SHEET + i)} · ${c.t.toFixed(2)}s</div></div>`).join('')}</div></body>`;
  await page.setViewportSize({ width: COLS * (THUMB + 10) + 10, height: 400 });
  await page.setContent(html);
  const out = path.join(film.dir, shots.length > PER_SHEET ? `contact-${s + 1}.png` : 'contact.png');
  await page.screenshot({ path: out, fullPage: true });
  outs.push(out);
}
await browser.close();
console.log(`${shots.length} beat frames -> ${outs.join(', ')}`);
console.log(mismatched.length ? `✗ determinism FAILED at t=${mismatched.join(', ')} (state carried between frames)` : `✓ determinism: ${sample.length} out-of-order frames identical`);
if (errors.length) { console.log('✗ page errors:\n  ' + [...new Set(errors)].join('\n  ')); process.exitCode = 1; }
if (mismatched.length) process.exitCode = 1;
