// Opus 5.5 — a 10s self-introduction. 1920x1080@60. Opus = "work": read, think, build.
// Every piece of text lives in the central band; nothing sits in a corner.
import {
  hash, clamp, prog, lerp, easeOutCubic, easeInOutCubic, easeOutBack,
  eOutExpo, eInCubic, ring, spring, beatGrid, rect, ell, line, g, f2, txt, measure, letterX, grain, loadFonts,
} from '/lib/kit.js';

const W = 1920, H = 1080;
window.W = W; window.H = H; window.FPS = 60; window.DURATION = 10;
const { P, B } = await beatGrid('beats.json');
window.BEATS = [...Array(24)].map((_, i) => B(i)).filter((t) => t < 10);
await loadFonts();

const INK = '#151412', PAPER = '#F3EFE6', SHEET = '#FBF9F4', ACC = '#D9734E', MUTE = '#8D877B', DIM = '#34312C', DIM2 = '#D8D2C6';

// ---------- shared: big statement word that rises out of a line mask, landing on its beat ----------
function statement(t, word, beat, x, base, size, fill, id) {
  const pin = easeOutCubic(prog(t, B(beat) - 0.24, 0.24));
  const dy = size * 0.9 * (1 - pin);
  return `<clipPath id="${id}"><rect x="0" y="${base - size * 0.8}" width="${W}" height="${size}"/></clipPath>` +
    `<g clip-path="url(#${id})">${txt(word, x, base + dy, size, { wdth: 100, fill })}</g>`;
}
const monoType = (t, str, t0, dur, x, y, size, fill) => txt(str.slice(0, Math.floor(clamp((t - t0) / dur) * str.length)), x, y, size, { fam: 'Mono', wght: 500, fill });

// =============================== HOOK: tokens → Opus 5.5 ===============================
const ROWS = 13, RY0 = 150, RDY = 62;
const TOK = [];
for (let r = 0; r < ROWS; r++) { let x = 120 + hash(1, r) * 60; let k = 0; while (x < 1800) { const w = 36 + hash(2, r, k) * 150; if (x + w > 1800) break; TOK.push({ r, k, x, w }); x += w + 16; k++; } }
const PICK = [[3, 2], [5, 4], [8, 1], [10, 3]].map(([r, k]) => TOK.findIndex((q) => q.r === r && q.k === k));
const WORD_SIZE = 300, WORD = 'Opus', NUM = '5.5';
const wWord = measure(WORD, WORD_SIZE, 900, 100), wNum = measure(NUM, WORD_SIZE, 900, 100), gap = 70;
const WX0 = (W - (wWord + gap + wNum)) / 2, WBASE = 640;
const lx = letterX(WORD, WORD_SIZE, 900, 100);
function S_hook(t) {
  let o = rect(0, 0, W, H, INK);
  const sweepX = lerp(80, 1840, easeInOutCubic(prog(t, B(1) - 0.32, 0.32)));
  const gather = easeInOutCubic(prog(t, B(2) - 0.3, 0.3));
  TOK.forEach((q, i) => {
    const pk = PICK.indexOf(i);
    // stream in: each row flies from the right and snaps into place on B0
    const lag = hash(4, q.r) * 0.08;
    const e = easeOutBack(prog(t, -0.05 + lag, B(0) + 0.05 - lag), 1.3);
    let x = q.x + (1 - e) * (700 + q.r * 70), y = RY0 + q.r * RDY, w = q.w, h = 22;
    let fill = '#5E594F';
    if (pk >= 0 && x + w / 2 < sweepX) fill = ACC;
    if (pk >= 0) {
      // picked tokens fly to become the letters of "Opus"
      const lw = measure(WORD[pk], WORD_SIZE, 900, 100);
      const tx = WX0 + lx[pk], ty = WBASE - WORD_SIZE * 0.72, th = WORD_SIZE * 0.72;
      x = lerp(x, tx, gather); y = lerp(y, ty, gather); w = lerp(w, lw, gather); h = lerp(h, th, gather);
      if (t >= B(2)) return;
      o += rect(x, y, w, h, fill, `rx="${lerp(11, 4, gather)}"`);
      return;
    }
    // everything else drops out from the sweep onward: scale down to a hairline, staggered by distance
    const d = Math.hypot(q.x - 960, y - 540) / 1100;
    const out = eInCubic(prog(t, B(2) - 0.28 + d * 0.2, 0.18));
    if (out >= 1) return;
    o += rect(x, y + h * out / 2, w, h * (1 - out), fill, 'rx="11"');
  });
  if (t >= B(2)) {
    const sq = ring(t - B(2), 28, 9) * 0.12;
    o += g(`translate(${WX0} ${WBASE}) scale(${1 + sq} ${1 - sq}) translate(${-WX0} ${-WBASE})`, txt(WORD, WX0, WBASE, WORD_SIZE, { fill: PAPER }));
  }
  if (t >= B(3) - 0.1) {
    const s = lerp(1.7, 1, eOutExpo(prog(t, B(3) - 0.1, 0.1)));
    const nx = WX0 + wWord + gap;
    o += g(`translate(${nx + wNum / 2} ${WBASE - 110}) scale(${s}) translate(${-nx - wNum / 2} ${-WBASE + 110})`, txt(NUM, nx, WBASE, WORD_SIZE, { fill: ACC }));
  }
  // exit: the whole lockup is pushed up and out as "I read." arrives
  return o;
}

// =============================== READ ===============================
const DOC = { x: 1080, y: 150, w: 700, h: 780 };
function S_read(t) {
  let o = rect(0, 0, W, H, PAPER);
  o += statement(t, 'I read.', 4, 140, 600, 230, INK, 'st1');
  o += monoType(t, 'codebases, contracts, PDFs', B(5) - 0.1, 0.45, 148, 712, 58, MUTE);
  // the document scrolls one page per beat; each beat a new passage gets underlined
  o += `<clipPath id="doc"><rect x="${DOC.x}" y="${DOC.y}" width="${DOC.w}" height="${DOC.h}" rx="14"/></clipPath>` + rect(DOC.x, DOC.y, DOC.w, DOC.h, SHEET, 'rx="14"');
  let scroll = 0; for (let b = 0; b < 4; b++) scroll += easeOutCubic(prog(t, B(4 + b) - 0.18, 0.18)) * 560;
  let inner = '';
  for (let ln = 0; ln < 84; ln++) {
    const y = DOC.y + 70 + ln * 40 - scroll;
    if (y < DOC.y - 40 || y > DOC.y + DOC.h + 20) continue;
    let x = DOC.x + 60, k = 0;
    const end = DOC.x + DOC.w - 60 - (ln % 7 === 6 ? 260 : 0);
    while (x < end) { const w = Math.min(30 + hash(9, ln, k) * 110, end - x); inner += rect(x, y, w, 14, DIM2, 'rx="4"'); x += w + 12; k++; }
    // passages to underline: one per beat, the one that lands in view
    const hit = [21, 35, 49, 63].indexOf(ln);
    if (hit >= 0) {
      const u = easeOutCubic(prog(t, B(4 + hit) - 0.2, 0.2)); // lands on the beat, as the page settles
      if (u > 0) inner += rect(DOC.x + 60, y - 6, (DOC.w - 120) * u, 26, ACC, 'rx="5" opacity="0.9"');
    }
  }
  o += `<g clip-path="url(#doc)">${inner}</g>`;
  return o;
}

// =============================== THINK ===============================
// a reasoning tree, one level per beat; on the last beat one path is chosen
const TREE = (() => {
  const nodes = [{ d: 0, x: 1100, y: 540, p: -1 }];
  let level = [0];
  for (let d = 1; d <= 3; d++) {
    const next = [];
    level.forEach((pi, j) => {
      const kids = d === 1 ? 3 : 2;
      for (let k = 0; k < kids; k++) next.push(nodes.push({ d, p: pi, x: 1100 + d * 220, y: 0 }) - 1);
    });
    next.forEach((ni, j) => (nodes[ni].y = 540 + (j - (next.length - 1) / 2) * (d === 3 ? 62 : d === 2 ? 118 : 230)));
    level = next;
  }
  return nodes;
})();
const CHOSEN = new Set([0, 2, 7, 16]);
function S_think(t) {
  let o = rect(0, 0, W, H, INK);
  o += statement(t, 'I think.', 8, 140, 600, 230, PAPER, 'st2');
  o += monoType(t, 'before I answer', B(9) - 0.1, 0.3, 148, 712, 58, MUTE);
  const pick = easeInOutCubic(prog(t, B(11) - 0.2, 0.25));
  TREE.forEach((n, i) => {
    const grow = easeOutCubic(prog(t, B(8 + n.d) - 0.22, 0.22));
    if (n.d > 0 && grow > 0) {
      const p = TREE[n.p];
      const on = CHOSEN.has(i) && CHOSEN.has(n.p);
      o += line(p.x, p.y, lerp(p.x, n.x, grow), lerp(p.y, n.y, grow), on && pick > 0 ? ACC : pick > 0 ? DIM : MUTE, on ? lerp(3, 8, pick) : 3, 'stroke-linecap="round"');
    }
  });
  TREE.forEach((n, i) => {
    const pk = prog(t, B(8 + n.d) - 0.05, 0.25);
    if (pk <= 0) return;
    const on = CHOSEN.has(i);
    const r = (n.d === 0 ? 20 : 13) * easeOutBack(pk, 2.4) * (on ? 1 + 0.5 * pick : 1);
    o += ell(n.x, n.y, r, r, on && pick > 0 ? ACC : pick > 0 ? DIM : PAPER);
  });
  return o;
}

// =============================== BUILD ===============================
// an interface assembles itself: window, sidebar, header + cards, then the button
const UI = { x: 1000, y: 170, w: 800, h: 740 };
function piece(t, beat, k, draw) {
  const land = B(beat) + k * 0.05 - 0.04;
  const p = prog(t, land - 0.18, 0.18);
  if (p <= 0) return '';
  const dy = -260 * (1 - p * p);
  const sq = ring(t - land, 30, 10) * 0.06;
  return g(`translate(0 ${f2(dy)})`, draw(sq));
}
function S_build(t) {
  let o = rect(0, 0, W, H, PAPER);
  o += statement(t, 'I build.', 12, 140, 600, 230, INK, 'st3');
  o += monoType(t, 'apps, sites, tools', B(13) - 0.1, 0.35, 148, 712, 58, MUTE);
  const { x, y, w, h } = UI;
  o += piece(t, 12, 0, () => rect(x, y, w, h, SHEET, 'rx="20"') + rect(x, y, w, 64, DIM2, 'rx="20"') + rect(x, y + 44, w, 20, DIM2) +
    [0, 1, 2].map((k) => ell(x + 36 + k * 30, y + 32, 9, 9, MUTE)).join(''));
  o += piece(t, 13, 0, () => rect(x + 24, y + 88, 180, h - 112, DIM2, 'rx="12"') + [0, 1, 2, 3, 4].map((k) => rect(x + 48, y + 124 + k * 52, 120 - (k % 2) * 30, 16, MUTE, 'rx="5"')).join(''));
  o += piece(t, 14, 0, () => rect(x + 228, y + 88, w - 252, 120, INK, 'rx="12"') + rect(x + 260, y + 128, 260, 22, PAPER, 'rx="6"') + rect(x + 260, y + 164, 170, 14, MUTE, 'rx="5"'));
  [0, 1, 2, 3].forEach((k) => {
    const cx = x + 228 + (k % 2) * ((w - 252) / 2 + 12), cy = y + 232 + Math.floor(k / 2) * 190;
    o += piece(t, 14, k + 1, () => rect(cx, cy, (w - 252) / 2 - 12, 170, DIM2, 'rx="12"') + rect(cx + 24, cy + 28, 120, 16, MUTE, 'rx="5"') + rect(cx + 24, cy + 60, 200, 60, SHEET, 'rx="8"'));
  });
  o += piece(t, 15, 0, (sq) => {
    const bx = x + w - 260, by = y + h - 96;
    return g(`translate(${bx + 110} ${by + 30}) scale(${1 + sq * 3} ${1 - sq * 3}) translate(${-bx - 110} ${-by - 30})`, rect(bx, by, 220, 60, ACC, 'rx="30"') + rect(bx + 56, by + 23, 108, 14, SHEET, 'rx="5"'));
  });
  return o;
}

// =============================== SIGN-OFF ===============================
function S_sign(t) {
  let o = rect(0, 0, W, H, INK);
  // the lockup returns: Opus lands on B16 from below the line, 5.5 one frame-hit later
  const base = 600;
  o += `<clipPath id="sg"><rect x="0" y="${base - 260}" width="${W}" height="300"/></clipPath><g clip-path="url(#sg)">`;
  WORD.split('').forEach((ch, i) => {
    const p = easeOutBack(prog(t, B(16) - 0.24 + i * 0.03 - 0.09, 0.24), 1.5);
    o += txt(ch, WX0 + lx[i], base + 300 * (1 - p), WORD_SIZE, { fill: PAPER });
  });
  const pn = easeOutBack(prog(t, B(16) - 0.12, 0.24), 1.5);
  o += txt(NUM, WX0 + wWord + gap, base + 300 * (1 - pn), WORD_SIZE, { fill: ACC });
  o += '</g>';
  // the line underneath grows from the 5.5 on B17, then the mono line types
  const ul = eOutExpo(prog(t, B(17) - 0.05, 0.4));
  o += rect(WX0, base + 44, (wWord + gap + wNum) * ul, 6, ACC);
  const ln = 'read  ·  think  ·  build';
  o += txt(ln.slice(0, Math.floor(clamp((t - B(17)) / 0.4) * ln.length)), WX0 + 6, base + 134, 58, { fam: 'Mono', wght: 500, fill: MUTE });
  const by = 'Claude, by Anthropic';
  o += txt(by.slice(0, Math.floor(clamp((t - B(18)) / 0.35) * by.length)), WX0 + 6, base - 316, 58, { fam: 'Mono', wght: 500, fill: PAPER });
  return o;
}

// =============================== compositor ===============================
const SCENES = [[0, S_hook], [4, S_read], [8, S_think], [12, S_build], [16, S_sign]];
const stage = document.getElementById('stage');
window.seek = (t) => {
  let f = S_hook;
  for (const [b, fn] of SCENES) if (t >= (b === 0 ? 0 : B(b) - 0.24)) f = fn; // each scene opens 0.24s early so its hit lands on the downbeat
  let sh = 0; for (const b of [0, 3, 16]) sh += ring(t - B(b), 50, 11) * 12;
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <g transform="translate(${f2(sh * 0.7)} ${f2(sh)})">${f(t)}</g>${grain(W, H, Math.round(t * 60), 0.06)}</svg>`;
};
if (!window.__RENDER__) {
  const t0 = performance.now();
  const loop = () => { window.seek(((performance.now() - t0) / 1000) % 10); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
