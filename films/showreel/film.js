// SHOWREEL — 15s, 1920x1080@60. Pure function of time: seek(t) rebuilds the whole frame.
// Motif: one accent dot. It falls, slices the frame open, and ends as the period of the name.
import { hash, noise2, clamp, prog, lerp, easeOutCubic, easeInOutCubic, easeOutBack } from '/lib/rand.js';

window.W = 1920; window.H = 1080; window.FPS = 60;
const W = 1920, H = 1080;
const INK = '#0E0E0E', PAPER = '#EEEAE2', ACC = '#FF4B1F', DIM = '#262522', MUTE = '#8C877D';

// ---------- beat grid: fitted to the measured beats.json ----------
const bj = await (await fetch('beats.json')).json();
const diffs = bj.beats.slice(1).map((b, i) => b - bj.beats[i]).sort((a, b) => a - b);
const P = diffs[diffs.length >> 1];
// circular mean of phase, robust to a stray detection
let cs = 0, sn = 0;
for (const b of bj.beats) { const a = (2 * Math.PI * b) / P; cs += Math.cos(a); sn += Math.sin(a); }
let phase = ((Math.atan2(sn, cs) / (2 * Math.PI)) * P + P) % P;
while (phase < 0.15) phase += P;
const B = (i) => phase + i * P;
window.GRID = { P, phase, bpm: 60 / P };
window.DURATION = 15;
window.BEATS = [...Array(40)].map((_, i) => B(i)).filter((t) => t < 15);

await document.fonts.load('900 100px Archivo');
await document.fonts.load('500 40px Mono');

// ---------- easing ----------
const eOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const eInExpo = (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10));
const eInCubic = (x) => x * x * x;
const eOutBounce = (x) => {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};
const eOutElastic = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1);
// damped spring impulse: 0 at dt<=0, kicks then settles to 0
const ring = (dt, f = 26, k = 9) => (dt <= 0 ? 0 : Math.exp(-dt * k) * Math.sin(dt * f));

// ---------- text ----------
const mt = document.getElementById('mt');
const mcache = new Map();
function measure(str, size, wght, wdth, fam = 'Archivo') {
  const key = [str, size, wght, wdth, fam].join('|');
  if (!mcache.has(key)) {
    mt.setAttribute('style', style(size, wght, wdth, fam));
    mt.textContent = str;
    mcache.set(key, str ? mt.getComputedTextLength() : 0);
  }
  return mcache.get(key);
}
const style = (size, wght, wdth, fam) => `font-family:${fam};font-size:${size}px;font-weight:${wght};font-stretch:${wdth}%`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function txt(str, x, y, size, { wght = 900, wdth = 100, fill = PAPER, anchor = 'start', fam = 'Archivo', extra = '' } = {}) {
  return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="${anchor}" fill="${fill}" style="${style(size, wght, wdth, fam)}" ${extra}>${esc(str)}</text>`;
}
const mono = (str, x, y, size, fill = PAPER, anchor = 'start') => txt(str, x, y, size, { wght: 500, fam: 'Mono', fill, anchor });
// letter x-offsets (kerning-aware via prefix widths)
const letterX = (word, size, wght, wdth) => [...word].map((_, i) => measure(word.slice(0, i), size, wght, wdth));

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const bg = (fill) => rect(0, 0, W, H, fill);
const ell = (cx, cy, rx, ry, fill, extra = '') => `<ellipse cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" rx="${Math.max(0, rx).toFixed(2)}" ry="${Math.max(0, ry).toFixed(2)}" fill="${fill}" ${extra}/>`;

// ===================================================================================
// S0 HOOK (0 → B4): dot falls, lands, becomes a slice, the slice opens into MOTION → DESIGN
// ===================================================================================
const DOT_R = 36, GROUND = 576;
function dotFall(t, tLand, x, yFrom) {
  const p = clamp(t / tLand);
  const y = lerp(yFrom, GROUND - DOT_R, p * p);
  const st = 1 + 0.9 * p * p;
  return ell(x, y, DOT_R / Math.sqrt(st), DOT_R * st, ACC);
}
function dotSquash(t, tLand, x, ground = GROUND) {
  const s = ring(t - tLand, 30, 8) * 0.6;
  const ry = DOT_R * (1 - s * 0.6), rx = DOT_R * (1 + s * 0.8);
  return ell(x, ground - ry, rx, ry, ACC);
}
function S0(t) {
  let o = bg(INK);
  const cx = 960;
  if (t < B(0)) {
    const p = clamp(t / B(0));
    const r = DOT_R + (1400 - DOT_R) * Math.pow(1 - p, 3);
    const cy = lerp(540, GROUND - DOT_R, p * p);
    const st = 1 + 0.6 * Math.pow(p, 4);
    return o + ell(cx, cy, r / Math.sqrt(st), r * st, ACC);
  }
  // horizon hairline expands from the impact
  const hw = 980 * eOutExpo(prog(t, B(0), 0.5));
  if (t < B(2) - 0.15) o += rect(cx - hw, GROUND, hw * 2, 3, PAPER);
  if (t < B(1) - 0.09) return o + dotSquash(t, B(0), cx);
  if (t < B(1)) { // anticipation crouch
    const a = easeOutCubic(prog(t, B(1) - 0.09, 0.09));
    return o + ell(cx, GROUND - DOT_R * (1 - 0.35 * a), DOT_R * (1 + 0.35 * a), DOT_R * (1 - 0.35 * a), ACC);
  }
  // slice: the dot shoots out into a full-width bar, then thins to a slit
  const ps = eOutExpo(prog(t, B(1), 0.32));
  let barH = lerp(DOT_R * 2, 12, easeOutCubic(prog(t, B(1) + 0.05, 0.3)));
  const barW = lerp(DOT_R * 2, W + 60, ps);
  const barY = lerp(GROUND - DOT_R, 540, ps);
  if (t < B(2) - 0.15) return o + rect(cx - barW / 2, barY - barH / 2, barW, barH, ACC, 'rx="6"');
  // window opens
  const pw = easeOutCubic(prog(t, B(2) - 0.15, 0.15));
  barH = lerp(12, H + 4, pw);
  let top = 540 - barH / 2;
  // exit: the panel drops away before the cut to S1
  const pe = eInCubic(prog(t, B(4) - 0.24, 0.24));
  top += pe * H;
  o = bg(INK);
  o += `<clipPath id="win"><rect x="0" y="${top}" width="${W}" height="${barH}"/></clipPath>`;
  o += `<g clip-path="url(#win)">` + rect(0, top, W, barH, ACC);
  const wd = 125, A = 'MOTION', Bw = 'DESIGN';
  const size = 380 * 1700 / Math.max(measure(A, 380, 900, wd), measure(Bw, 380, 900, wd));
  const xa = letterX(A, size, 900, wd), xb = letterX(Bw, size, 900, wd);
  const wa = measure(A, size, 900, wd), wb = measure(Bw, size, 900, wd);
  const zoom = lerp(1.07, 1, easeOutCubic(prog(t, B(2), 0.9)));
  const base = 540 + size * 0.35 + pe * H;
  o += `<g transform="translate(960 ${540 + pe * H}) scale(${zoom}) translate(-960 ${-540 - pe * H})">`;
  o += `<clipPath id="line"><rect x="0" y="${base - size * 0.76}" width="${W}" height="${size * 0.82}"/></clipPath><g clip-path="url(#line)">`;
  for (let i = 0; i < 6; i++) {
    const pi = easeInOutCubic(prog(t, B(3) - 0.2 - (5 - i) * 0.035, 0.2));
    const xA = 960 - wa / 2 + xa[i], xB = 960 - wb / 2 + xb[i];
    const x = lerp(xA, xB, pi), dy = size * 0.85 * pi;
    // stretch on the way through: motion smear
    const smear = 1 + 0.5 * Math.sin(Math.PI * pi);
    o += `<g transform="translate(${x} ${base - dy}) scale(1 ${smear})">` + txt(A[i], 0, 0, size, { wdth: wd, fill: INK }) + '</g>';
    o += `<g transform="translate(${x} ${base + size * 0.85 - dy}) scale(1 ${smear})">` + txt(Bw[i], 0, 0, size, { wdth: wd, fill: INK }) + '</g>';
  }
  o += '</g></g>';
  // subtitle types on under the word
  const sub = 'showreel / 2026 / 15 seconds';
  const n = Math.floor(clamp((t - B(2) - 0.15) / 0.5) * sub.length);
  o += mono(sub.slice(0, n), 960 - measure(sub, 60, 500, 100, 'Mono') / 2, base + 140, 60, INK);
  o += '</g>';
  return o;
}

// ===================================================================================
// S1 KINETIC TYPE (B4 → B8): I / MAKE / THINGS / MOVE.
// ===================================================================================
function S1(t) {
  let o = bg(INK);
  if (t < B(5) - 0.12) {
    const p = prog(t, B(4), P);
    const w = lerp(900, 120, easeInOutCubic(p));
    const sy = lerp(1.5, 1, eOutExpo(prog(t, B(4), 0.3)));
    o += `<g transform="translate(960 900) scale(${1 / Math.sqrt(sy)} ${sy})">` + txt('I', 0, 0, 980, { wght: w, wdth: 62, anchor: 'middle' }) + '</g>';
    // the word that is coming, as a hairline guide
    o += rect(0, 900, W * eOutExpo(prog(t, B(4), 0.5)), 3, MUTE);
  } else if (t < B(6) - 0.12) {
    const size = 560, wd = 125, word = 'MAKE';
    const xs = letterX(word, size, 900, wd), ww = measure(word, size, 900, wd);
    const sx = 1780 / ww;
    o += `<g transform="translate(70 0) scale(${sx} 1)">`;
    for (let i = 0; i < 4; i++) {
      const land = B(5) - (3 - i) * 0.03;
      const pi = prog(t, land - 0.12, 0.12);
      const y = 800 - 900 * (1 - pi * pi);
      const sq = 1 + ring(t - land, 30, 10) * 0.25;
      o += `<g transform="translate(${xs[i]} ${y}) scale(1 ${1 / sq})">` + txt(word[i], 0, 0, size, { wdth: wd }) + '</g>';
    }
    o += '</g>' + rect(70, 820, 1780, 6, ACC);
  } else if (t < B(7) - 0.12) {
    const size = 250, dt = t - B(6);
    const unit = 'THINGS', uw = measure(unit, size, 900, 100) + 110;
    for (let k = 0; k < 5; k++) {
      const dir = k % 2 ? 1 : -1, speed = 900 + k * 120;
      const off = ((dir * (dt * speed + 400 * (1 - eOutExpo(clamp(dt / 0.4)))) + k * 333) % uw + uw) % uw - uw;
      const y = 225 + k * 205;
      const solid = k === 2;
      let row = '';
      for (let x = off; x < W; x += uw) row += (solid ? ell(x - 55, y - 90, 18, 18, ACC) : '') + txt(unit, x, y, size, { fill: solid ? PAPER : 'none', extra: solid ? '' : `stroke="${MUTE}" stroke-width="3"` });
      o += row;
    }
  } else {
    const wd = 125, word = 'MOVE';
    const size = 600 * 1560 / measure(word, 600, 900, wd);
    const xs = letterX(word, size, 900, wd), ww = measure(word, size, 900, wd);
    const x0 = (W - ww - 150) / 2, base = 760;
    for (let i = 0; i < 4; i++) {
      const land = B(7) - (3 - i) * 0.035;
      const pi = prog(t, land - 0.12, 0.12);
      const y = base - 520 * (1 - pi * pi);
      const s = ring(t - land, 32, 9) * 0.2;
      o += `<g transform="translate(${x0 + xs[i]} ${y}) scale(${1 + s * 0.5} ${1 - s})">` + txt(word[i], 0, 0, size, { wdth: wd, fill: ACC }) + '</g>';
    }
    // the period is the dot: it arrives last, then swells into the next scene
    const dx = x0 + ww + 75, land = B(7) + P * 0.5;
    const pd = prog(t, land - 0.14, 0.14);
    const dy = base - DOT_R - 600 * (1 - pd * pd);
    const sw = eInExpo(prog(t, B(7) + P * 0.62, P * 0.38));
    const r = lerp(DOT_R * 1.6, 2400, sw);
    const sq = ring(t - land, 30, 8) * 0.5;
    const cy = lerp(dy, 540, sw);
    if (t >= land - 0.14) o += ell(lerp(dx, 960, sw), cy - (sw ? 0 : DOT_R * 0.6 * (1 - sq * 0.6) - DOT_R * 0.6), r * (1 + sq * 0.6), r * (1 - sq * 0.6), PAPER);
  }
  return o;
}

// ===================================================================================
// S2 EASING LAB (B8 → B12): one shape, three easings, spacing charts, morphs on landing
// ===================================================================================
const SHAPES = {
  square: [[-0.82, -0.82], [0.82, -0.82], [0.82, 0.82], [-0.82, 0.82]],
  tri: [0, 1, 2].map((k) => [Math.cos(-Math.PI / 2 + (k * 2 * Math.PI) / 3) * 1.08, Math.sin(-Math.PI / 2 + (k * 2 * Math.PI) / 3) * 1.08 + 0.18]),
  star: [...Array(10)].map((_, k) => { const r = k % 2 ? 0.46 : 1.08, a = -Math.PI / 2 + (k * Math.PI) / 5; return [Math.cos(a) * r, Math.sin(a) * r + 0.06]; }),
};
const NR = 72;
const radial = (poly) => [...Array(NR)].map((_, k) => {
  const a = -Math.PI / 2 + (k / NR) * 2 * Math.PI, d = [Math.cos(a), Math.sin(a)];
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], e = [q[0] - p[0], q[1] - p[1]];
    const den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue;
    const s = (p[0] * e[1] - p[1] * e[0]) / den, u = (p[0] * d[1] - p[1] * d[0]) / den;
    if (s > 0 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.min(best, s);
  }
  return best;
});
const RAD = { square: radial(SHAPES.square), circle: Array(NR).fill(0.92), tri: radial(SHAPES.tri), star: radial(SHAPES.star) };
const SEQ = ['square', 'circle', 'tri', 'star'];
const EASES = [
  { f: easeInOutCubic, name: 'easeInOutCubic' },
  { f: (x) => easeOutBack(x, 2.4), name: 'easeOutBack(2.4)' },
  { f: eOutBounce, name: 'easeOutBounce' },
];
const XL = 330, XR = 1590, TRACK = 900, SZ = 92;
function shapeState(t) {
  // travel j during [B(8+j), B(9+j)], landing on the beat
  let j = clamp(Math.floor((t - B(8)) / P), 0, 2);
  const p = prog(t, B(8 + j), P);
  const e = EASES[j].f(p);
  const from = j % 2 ? XR : XL, to = j % 2 ? XL : XR;
  const x = lerp(from, to, e);
  // morph to the next shape right at landing
  let rad;
  const k = clamp(Math.floor((t - B(9)) / P) + 1, 0, 3);
  const pm = easeOutCubic(prog(t, B(8 + k), 0.2));
  rad = k === 0 ? RAD.square : RAD[SEQ[k - 1]].map((r, i) => lerp(r, RAD[SEQ[k]][i], pm));
  const land = t >= B(9) ? B(8 + Math.min(3, Math.floor((t - B(8)) / P))) : -9;
  const sq = ring(t - land, 30, 9) * 0.35;
  const vel = (EASES[j].f(clamp(p + 0.01)) - EASES[j].f(clamp(p - 0.01))) / 0.02;
  const stretch = 1 + Math.min(0.5, Math.abs(vel) * 0.12);
  return { x, rad, sx: (1 + sq) * stretch, sy: (1 - sq) / stretch, rot: (x - XL) * 0.25 * (j === 1 ? -1 : 1), j, p };
}
const pathOf = (st, cx, cy, s) => 'M' + st.rad.map((r, i) => {
  const a = -Math.PI / 2 + (i / NR) * 2 * Math.PI + (st.rot * Math.PI) / 180;
  return `${(cx + Math.cos(a) * r * s * st.sx).toFixed(1)},${(cy + Math.sin(a) * r * s * st.sy).toFixed(1)}`;
}).join('L') + 'Z';
function S2(t) {
  let o = bg(PAPER);
  const st = shapeState(t);
  const final = prog(t, B(11), B(12) - B(11));
  const E = EASES[st.j];
  // spacing chart: tick at every 1/12 of the move, the animator's spacing diagram
  for (let k = 0; k <= 12; k++) {
    const e = E.f(k / 12), from = st.j % 2 ? XR : XL, to = st.j % 2 ? XL : XR;
    const x = lerp(from, to, e);
    o += rect(x - 1.5, TRACK + 16, 3, k % 6 === 0 ? 46 : 26, INK);
  }
  o += rect(XL - 60, TRACK + 12, XR - XL + 120, 4, INK);
  // easing curve panel
  const gx = 700, gy = 110, gw = 520, gh = 300;
  let d = '';
  for (let k = 0; k <= 60; k++) { const x = k / 60; d += (k ? 'L' : 'M') + (gx + x * gw).toFixed(1) + ',' + (gy + gh - E.f(x) * gh).toFixed(1); }
  o += `<path d="M${gx},${gy + gh}H${gx + gw}M${gx},${gy}V${gy + gh}" stroke="${INK}" stroke-width="3" fill="none" opacity="0.35"/>`;
  o += `<path d="${d}" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const pc = clamp(st.p);
  o += ell(gx + pc * gw, gy + gh - E.f(pc) * gh, 16, 16, ACC);
  o += mono(E.name, gx, gy + gh + 86, 64, INK);
  // onion skin: where the shape was, every 30ms — the spacing made visible
  if (final <= 0) for (let k = 7; k >= 1; k--) {
    const g = shapeState(t - k * 0.03);
    o += `<path d="${pathOf(g, g.x, TRACK - SZ, SZ)}" fill="none" stroke="${INK}" stroke-width="3" opacity="${(0.55 * (1 - k / 8)).toFixed(2)}"/>`;
  }
  // last beat: the star anticipates (shrinks), then rushes the lens to cut to the grid
  if (final > 0) {
    const a = final < 0.45 ? -0.25 * easeOutCubic(final / 0.45) : -0.25 + 26 * eInExpo((final - 0.45) / 0.55);
    const s = SZ * (1 + a);
    const cx = lerp(st.x, 960, eInExpo(clamp((final - 0.45) / 0.55))), cy = lerp(TRACK - SZ, 540, eInExpo(clamp((final - 0.45) / 0.55)));
    st.rot += final * 140;
    return o + `<path d="${pathOf({ ...st, sx: 1, sy: 1 }, cx, cy, s)}" fill="${INK}"/>`;
  }
  return o + `<path d="${pathOf(st, st.x, TRACK - SZ, SZ)}" fill="${ACC}"/>`;
}

// ===================================================================================
// S3 GRID SYSTEM (B12 → B16): 16x9 tiles flip in waves into four patterns, last one reads "60"
// ===================================================================================
const DIGITS = {
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
};
const PATTERNS = [
  (c, r) => ((c + r) % 4 === 0 ? 1 : 0),
  (c, r) => { const d = Math.hypot(c - 7.5, (r - 4) * 1.0); return Math.floor(d) % 3 === 0 ? 2 : 0; },
  (c, r) => { const n = noise2(5, c * 0.33, r * 0.33); return n > 0.72 ? 2 : n > 0.5 ? 1 : 0; },
  (c, r) => {
    const on = (dg, c0) => r >= 1 && r <= 7 && c >= c0 && c < c0 + 5 && DIGITS[dg][r - 1][c - c0] === '1';
    return on(6, 2) || on(0, 9) ? 2 : 0;
  },
];
const ORIGINS = [[0, 0], [7.5, 4], [15, 4], [7.5, 8]];
const COLS = { 0: DIM, 1: PAPER, 2: ACC };
function S3(t) {
  let o = bg(INK);
  for (let r = 0; r < 9; r++) for (let c = 0; c < 16; c++) {
    let val = 0, sx = 1;
    for (let k = 0; k < 4; k++) {
      const [ox, oy] = ORIGINS[k];
      const dist = Math.hypot(c - ox, r - oy) / 17;
      const p = prog(t, B(12 + k) - 0.45 + dist * 0.4, 0.16);
      if (p <= 0) break;
      if (p >= 1) { val = PATTERNS[k](c, r); sx = 1; continue; }
      sx = Math.abs(Math.cos(Math.PI * p));
      if (p >= 0.5) val = PATTERNS[k](c, r);
    }
    const breathe = 0.9 + 0.1 * noise2(9, c * 0.4 + t * 1.3, r * 0.4);
    const out = 1 - eInCubic(prog(t, B(16) - 0.22 + Math.hypot(c - 7.5, r - 4) / 9 * 0.08, 0.12));
    const s = 104 * breathe * out;
    if (s <= 0.5) continue;
    const cx = c * 120 + 60, cy = r * 120 + 60;
    o += `<rect x="${(cx - (s * sx) / 2).toFixed(1)}" y="${(cy - s / 2).toFixed(1)}" width="${(s * sx).toFixed(1)}" height="${s.toFixed(1)}" rx="10" fill="${COLS[val]}"/>`;
  }
  if (t > B(15)) o += mono('fps', 1460, 900, 96, PAPER);
  return o;
}

// ===================================================================================
// S4 DATA (B16 → B20): bars spring up in three phrases, then become a line chart
// ===================================================================================
const NB = 12, CX0 = 250, CX1 = 1700, BASE = 950, HMAX = 560;
const VAL = [...Array(NB)].map((_, i) => 0.2 + 0.06 * i + 0.14 * hash(11, i));
const PEAK = VAL.indexOf(Math.max(...VAL));
function S4(t) {
  let o = bg(ACC);
  const bw = 84, step = (CX1 - CX0 - bw) / (NB - 1);
  const toLine = easeInOutCubic(prog(t, B(19) - 0.06, 0.3));
  const tops = [];
  for (let i = 0; i < NB; i++) {
    const g = Math.floor(i / 4), st = B(16 + g) - (g ? 0.16 : 0) + (i % 4) * 0.035;
    const p = prog(t, st, 0.5);
    const grow = p <= 0 ? 0 : 1 - Math.exp(-p * 7) * Math.cos(p * 14);
    const h = VAL[i] * HMAX * grow;
    const x = CX0 + i * step + bw / 2;
    tops.push([x, BASE - h]);
    const w = lerp(bw, 6, toLine);
    if (h > 0.5) o += rect((x - w / 2).toFixed(1), (BASE - h).toFixed(1), w.toFixed(1), h.toFixed(1), i === PEAK ? PAPER : INK);
  }
  o += rect(CX0 - 40, BASE, CX1 - CX0 + 80, 5, INK);
  if (toLine > 0) {
    let d = ''; tops.forEach(([x, y], i) => (d += (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1)));
    const len = 2200;
    o += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${(len * (1 - toLine)).toFixed(1)}"/>`;
    tops.forEach(([x, y], i) => (o += ell(x, y, 16 * toLine * (i === PEAK ? 1.8 : 1), 16 * toLine * (i === PEAK ? 1.8 : 1), i === PEAK ? PAPER : INK)));
  }
  // counter
  const n = Math.round(12480 * easeOutCubic(prog(t, B(16), 3 * P)));
  o += txt(n.toLocaleString('en-US'), CX0 - 40, 300, 230, { wdth: 62, fill: INK });
  o += mono('frames rendered this year', CX0 - 30, 390, 60, INK);
  return o;
}

// ===================================================================================
// S5 CYLINDER (B20 → B24): three rings of type ratchet around the dot on every beat
// ===================================================================================
const RING_TXT = 'TIMING · SPACING · RHYTHM · CRAFT · ';
function S5(t) {
  let o = bg(INK);
  const N = RING_TXT.length, dA = (2 * Math.PI) / N;
  const dolly = lerp(0.92, 1.06, easeInOutCubic(prog(t, B(20), 4 * P)));
  const items = [];
  [270, 540, 810].forEach((ry, k) => {
    const dir = k === 1 ? -1 : 1;
    let th = dir * (t - B(20)) * 0.25 + k * 0.7;
    for (let b = 0; b < 4; b++) th += dir * easeOutBack(prog(t, B(20 + b) - 0.1, 0.28), 2) * dA * 4;
    for (let j = 0; j < N; j++) {
      const a = th + j * dA;
      const z = Math.cos(a) * 760, x = Math.sin(a) * 760;
      const s = (2300 / (2300 - z)) * dolly;
      items.push({ z, html: `<g transform="translate(${(960 + x * s * 0.95).toFixed(1)} ${(540 + (ry - 540) * s + 52 * s).toFixed(1)}) scale(${(Math.cos(a) * s).toFixed(3)} ${s.toFixed(3)})">` + txt(RING_TXT[j], 0, 0, 160, { wdth: 100, anchor: 'middle', fill: z > 0 ? PAPER : '#24231F' }) + '</g>' });
    }
  });
  // the dot at the axis, pulsing on the beat
  let pulse = 0; for (let b = 0; b < 4; b++) pulse += ring(t - B(20 + b), 24, 7);
  const r = 64 * dolly * (1 + pulse * 0.35);
  items.push({ z: 0, html: ell(960, 540, r, r, ACC) });
  items.sort((a, b) => a.z - b.z).forEach((it) => (o += it.html));
  return o;
}

// ===================================================================================
// S6 BUILD (B24 → B28): stutter recap, cuts accelerate, then one beat of silence + the dot
// ===================================================================================
const CUTS = [
  [0, (t) => S0(B(3) + 0.2)], [0.5, (t) => S2(B(10) + 0.3)], [1, (t) => S3(B(14) + 0.5)], [1.5, (t) => S4(B(19) + 0.4)],
  [2, (t) => S5(B(21) + 0.1)], [2.25, (t) => S1(B(7) + 0.2)], [2.5, (t) => S3(B(15) + 0.5)], [2.75, (t) => S1(B(5) + 0.3)],
];
function S6(t) {
  const beat = (t - B(24)) / P;
  if (beat < 3) {
    let k = 0; for (let i = 0; i < CUTS.length; i++) if (beat >= CUTS[i][0]) k = i;
    const dt = t - B(24 + CUTS[k][0]);
    const z = lerp(1.14, 1, eOutExpo(clamp(dt / 0.18)));
    const tilt = (k % 2 ? 1 : -1) * 1.5 * (1 - eOutExpo(clamp(dt / 0.18)));
    return `<g transform="translate(960 540) rotate(${tilt}) scale(${z}) translate(-960 -540)">${CUTS[k][1](t)}</g>`;
  }
  // the held breath: dot rises (anticipation) then drops into the downbeat
  let o = bg(INK);
  const up = easeOutCubic(prog(t, B(27), P * 0.55));
  const down = prog(t, B(27) + P * 0.55, P * 0.45);
  const y = 664 - DOT_R - 300 * up + 300 * down * down;
  const st = 1 + 0.8 * down * down;
  return o + ell(960, y, DOT_R / Math.sqrt(st), DOT_R * st, ACC);
}

// ===================================================================================
// S7 SIGN-OFF (B28 → 15s): impact, the line returns, the name rises, the dot becomes its period
// ===================================================================================
function S7(t) {
  let o = bg(t < B(28) + 2.5 / 60 ? PAPER : INK);
  const size = 300, wd = 125, name = 'CLAUDE', base = 640;
  const xs = letterX(name, size, 900, wd), ww = measure(name, size, 900, wd);
  const x0 = 170;
  const hw = 1000 * eOutExpo(prog(t, B(28), 0.5));
  o += rect(960 - hw, base + 24, hw * 2, 4, PAPER);
  o += `<clipPath id="above"><rect x="0" y="0" width="${W}" height="${base + 22}"/></clipPath><g clip-path="url(#above)">`;
  for (let i = 0; i < 6; i++) {
    const p = easeOutBack(prog(t, B(29) - 0.08 + i * 0.04, 0.34), 1.6);
    const y = base + size * (1 - p);
    o += txt(name[i], x0 + xs[i], y, size, { wdth: wd });
  }
  o += '</g>';
  // the dot: lands at center on B28, hops to become the period on B30
  const px = x0 + ww + 46, py = base - DOT_R;
  if (t < B(29) + 0.1) o += dotSquash(t, B(28), 960, base + 24);
  const hop = prog(t, B(29) + 0.1, B(30) - B(29) - 0.1);
  if (t >= B(29) + 0.1) {
    const x = lerp(960, px, easeInOutCubic(hop));
    const y = lerp(base + 24 - DOT_R, py, hop) - 260 * Math.sin(Math.PI * hop);
    const s = ring(t - B(30), 30, 8) * 0.5;
    o += ell(x, y + (hop >= 1 ? DOT_R * s * 0.5 : 0), DOT_R * (1 + s * 0.6), DOT_R * (1 - s * 0.5), ACC);
  }
  const l1 = 'motion design — showreel 2026';
  const n1 = Math.floor(clamp((t - B(29) - 0.25) / 0.4) * l1.length);
  o += mono(l1.slice(0, n1), x0 + 8, base + 130, 60, MUTE);
  const l2 = '→ available for new projects';
  const n2 = Math.floor(clamp((t - B(30)) / 0.35) * l2.length);
  o += mono(l2.slice(0, n2), x0 + 8, base + 215, 60, ACC);
  return o;
}

// ---------- compositor ----------
const SCENES = [[0, S0], [4, S1], [8, S2], [12, S3], [16, S4], [20, S5], [24, S6], [28, S7]];
const stage = document.getElementById('stage');
window.seek = (t) => {
  let f = S0;
  for (const [b, fn] of SCENES) if (t >= (b === 0 ? 0 : B(b))) f = fn;
  const frame = Math.round(t * 60);
  const body = f(t);
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="${frame % 97}" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    ${body}
    <rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.07" style="mix-blend-mode:overlay"/>
  </svg>`;
};

// preview (not render mode): play in real time
if (!window.__RENDER__) {
  const t0 = performance.now();
  const loop = () => { window.seek(((performance.now() - t0) / 1000) % 15); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
