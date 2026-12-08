// Shared film kit: easing, springs, beat grid, SVG + text helpers. All pure.
export { hash, noise1, noise2, clamp, prog, lerp, easeOutCubic, easeInOutCubic, easeOutBack } from './rand.js';
import { clamp, lerp, prog, easeOutCubic } from './rand.js';

// ---------- timing ----------
// land: 0→1 arriving exactly at time `at` (the beat), taking `dur` before it. Use for hits ON the beat.
export const land = (t, at, dur = 0.24, f = easeOutCubic) => f(prog(t, at - dur, dur));
// typed: the prefix of `s` shown when typing it from t0 over `dur` seconds.
export const typed = (t, s, t0, dur) => s.slice(0, Math.floor(clamp((t - t0) / dur) * s.length));

// ---------- color ----------
// hexRGB('#2F4BFF') → [47, 75, 255]; mixC(a, b, x) blends two #rrggbb colors, x clamped to 0..1.
export const hexRGB = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mixC = (a, b, x) => '#' + hexRGB(a).map((v, i) => Math.round(lerp(v, hexRGB(b)[i], clamp(x))).toString(16).padStart(2, '0')).join('');

export const eOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
export const eInExpo = (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10));
export const eInCubic = (x) => x * x * x;
export const eInOutQuint = (x) => (x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2);
// damped spring impulse: 0 before dt=0, kicks, settles back to 0
export const ring = (dt, f = 26, k = 9) => (dt <= 0 ? 0 : Math.exp(-dt * k) * Math.sin(dt * f));
// spring settle from 0 to 1
export const spring = (dt, f = 14, k = 7) => (dt <= 0 ? 0 : 1 - Math.exp(-dt * k) * Math.cos(dt * f));

// Fit a straight beat grid to measured beats (median spacing, circular-mean phase).
export async function beatGrid(url = 'beats.json', firstAfter = 0.15) {
  const bj = await (await fetch(url)).json();
  const d = bj.beats.slice(1).map((b, i) => b - bj.beats[i]).sort((a, b) => a - b);
  // Rough spacing from the median gap, then least squares over every beat: b ≈ a + P·i.
  const P0 = d[d.length >> 1], b0 = bj.beats[0];
  const xs = bj.beats.map((b) => Math.round((b - b0) / P0)), ys = bj.beats;
  const n = xs.length, mx = xs.reduce((a, v) => a + v, 0) / n, my = ys.reduce((a, v) => a + v, 0) / n;
  let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
  const P = sxy / sxx, a0 = my - P * mx;
  let phase = ((a0 % P) + P) % P;
  while (phase < firstAfter) phase += P;
  return { P, phase, B: (i) => phase + i * P };
}

// ---------- SVG ----------
export const f2 = (n) => (+n).toFixed(2);
export const rect = (x, y, w, h, fill, extra = '') => `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(Math.max(0, w))}" height="${f2(Math.max(0, h))}" fill="${fill}" ${extra}/>`;
export const ell = (cx, cy, rx, ry, fill, extra = '') => `<ellipse cx="${f2(cx)}" cy="${f2(cy)}" rx="${f2(Math.max(0, rx))}" ry="${f2(Math.max(0, ry))}" fill="${fill}" ${extra}/>`;
export const line = (x1, y1, x2, y2, stroke, w = 2, extra = '') => `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
export const poly = (pts, fill, extra = '') => `<path d="M${pts.map((p) => f2(p[0]) + ',' + f2(p[1])).join('L')}Z" fill="${fill}" ${extra}/>`;
export const g = (tf, inner) => `<g transform="${tf}">${inner}</g>`;

// ---------- text ----------
let mt = null;
const cache = new Map();
export const tstyle = (size, wght, wdth, fam) => `font-family:${fam};font-size:${size}px;font-weight:${wght};font-stretch:${wdth}%`;
export function measure(str, size, wght = 900, wdth = 100, fam = 'Archivo') {
  if (!mt) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('style', 'position:absolute;visibility:hidden;width:0;height:0');
    mt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    svg.appendChild(mt); document.body.appendChild(svg);
  }
  const key = [str, size, wght, wdth, fam].join('|');
  if (!cache.has(key)) {
    mt.setAttribute('style', tstyle(size, wght, wdth, fam));
    mt.textContent = str;
    cache.set(key, str ? mt.getComputedTextLength() : 0);
  }
  return cache.get(key);
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function txt(str, x, y, size, { wght = 900, wdth = 100, fill = '#fff', anchor = 'start', fam = 'Archivo', extra = '' } = {}) {
  return `<text x="${f2(x)}" y="${f2(y)}" text-anchor="${anchor}" fill="${fill}" style="${tstyle(size, wght, wdth, fam)}" ${extra}>${esc(str)}</text>`;
}
export const letterX = (word, size, wght, wdth, fam) => [...word].map((_, i) => measure(word.slice(0, i), size, wght, wdth, fam));

// Grain overlay, seeded per frame (deterministic).
export const grain = (W, H, frame, amt = 0.07) =>
  `<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="${frame % 97}" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>` +
  `<rect width="${W}" height="${H}" filter="url(#grain)" opacity="${amt}" style="mix-blend-mode:overlay"/>`;

// Fonts used across films; resolve once before the first seek.
export async function loadFonts() {
  await document.fonts.load('900 100px Archivo');
  await document.fonts.load('400 100px Archivo');
  await document.fonts.load('500 40px Mono');
}
export const FONT_CSS = `@font-face{font-family:Archivo;src:url(/node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2) format('woff2');font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Mono;src:url(/node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2) format('woff2');font-weight:500}`;
