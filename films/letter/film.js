// "A" — the history of type told by one letter, 1450 → today. 45s, 1080x1920@60.
// The A is drawn from parameters (weight, contrast, serifs, pixels) until 2016, when it becomes a real variable font.
import {
  hash, noise2, clamp, prog, lerp, easeOutCubic, easeInOutCubic, easeOutBack,
  eOutExpo, eInExpo, eInCubic, eInOutQuint, ring, spring, beatGrid,
  rect, ell, line, poly, g, f2, txt, measure, letterX, grain, loadFonts,
} from '/lib/kit.js';

const W = 1080, H = 1920;
window.W = W; window.H = H; window.FPS = 60; window.DURATION = 45;
const { P, B } = await beatGrid('beats.json');
window.BEATS = [...Array(100)].map((_, i) => B(i)).filter((t) => t < 45);
await loadFonts();

const PAPER = '#EFE9DD', SHEET = '#F7F2E8', TABLE = '#DDD3C1', INK = '#141210', ACC = '#D42A1E', MUTE = '#8E877A', DIM = '#34302B', METAL = '#2E2B27', METAL2 = '#77716A';
const GX = 540, GY = 1130, GS = 0.8; // hero glyph: baseline, scale (units → px)

// =============================== the parametric A ===============================
const ERA = {
  black: { wd: 0.74, wt: 168, con: 0.55, ap: 170, ov: 0, cy: 330, sl: 0, sh: 0, br: 0, dia: 1 },
  old: { wd: 0.92, wt: 128, con: 0.62, ap: 46, ov: 14, cy: 300, sl: 74, sh: 20, br: 1, dia: 0 },
  didone: { wd: 0.9, wt: 156, con: 0.95, ap: 18, ov: 0, cy: 290, sl: 96, sh: 7, br: 0.12, dia: 0 },
  slab: { wd: 1.02, wt: 210, con: 0.12, ap: 120, ov: 0, cy: 300, sl: 104, sh: 84, br: 0, dia: 0 },
  grot: { wd: 0.98, wt: 196, con: 0.14, ap: 128, ov: 0, cy: 300, sl: 104, sh: 84, br: 0, dia: 0 },
  swiss: { wd: 0.95, wt: 172, con: 0.06, ap: 150, ov: 0, cy: 265, sl: 0, sh: 0, br: 0, dia: 0 },
};
const mixP = (a, b, x) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], x)]));

function glyph(p) {
  const top = -1000 - p.ov, Ht = 1000 + p.ov, hw = 380 * p.wd;
  const wr = p.wt, wl = p.wt * (1 - 0.85 * p.con), wc = p.wt * (1 - 0.9 * p.con) * 0.85;
  const Lb0 = -hw - wl / 2, Lb1 = -hw + wl / 2, Lt0 = -p.ap / 2, Lt1 = Math.min(-p.ap / 2 + wl, p.ap / 2);
  const Rb0 = hw - wr / 2, Rb1 = hw + wr / 2, Rt1 = p.ap / 2, Rt0 = Math.max(p.ap / 2 - wr, -p.ap / 2);
  const body = [
    [[Lb0, 0], [Lb1, 0], [Lt1, top], [Lt0, top]],
    [[Rb0, 0], [Rb1, 0], [Rt1, top], [Rt0, top]],
  ];
  const f = p.cy / Ht;
  const lc = lerp((Lb0 + Lb1) / 2, (Lt0 + Lt1) / 2, f), rc = lerp((Rb0 + Rb1) / 2, (Rt0 + Rt1) / 2, f);
  body.push([[lc, -p.cy + wc / 2], [rc, -p.cy + wc / 2], [rc, -p.cy - wc / 2], [lc, -p.cy - wc / 2]]);
  // serifs: one piece per side of each foot, so they can fall off one by one
  const serifs = [];
  const edge = (b, tp, y) => b + (tp - b) * (-y / Ht);
  if (p.sl > 0.5) {
    for (const [b0, b1, t0, t1] of [[Lb0, Lb1, Lt0, Lt1], [Rb0, Rb1, Rt0, Rt1]]) {
      const mid = (b0 + b1) / 2, bh = p.br * p.sl * 1.3;
      const outer = [[b0 - p.sl, 0], [mid, 0], [mid, -p.sh], [b0 - p.sl, -p.sh]];
      const inner = [[mid, 0], [b1 + p.sl, 0], [b1 + p.sl, -p.sh], [mid, -p.sh]];
      const o = [outer], i = [inner];
      if (bh > 1) {
        o.push([[b0 - p.sl * 0.95, -p.sh], [edge(b0, t0, -p.sh) + 2, -p.sh], [edge(b0, t0, -p.sh - bh) + 2, -p.sh - bh]]);
        i.push([[b1 + p.sl * 0.95, -p.sh], [edge(b1, t1, -p.sh) - 2, -p.sh], [edge(b1, t1, -p.sh - bh) - 2, -p.sh - bh]]);
      }
      serifs.push({ polys: o, cx: b0 - p.sl / 2, cy: -p.sh / 2 }, { polys: i, cx: b1 + p.sl / 2, cy: -p.sh / 2 });
    }
  }
  // gothic diamonds at the feet and apex
  if (p.dia > 0.01) {
    const d = (cx, cy, a, b) => [[cx - a, cy], [cx, cy - b], [cx + a, cy], [cx, cy + b]];
    body.push(d((Lb0 + Lb1) / 2, -18, wl * 0.95 * p.dia, 70 * p.dia), d((Rb0 + Rb1) / 2, -18, wr * 0.8 * p.dia, 70 * p.dia), d(0, top + 10, p.ap * 0.55 * p.dia, 80 * p.dia));
  }
  return { body, serifs };
}
const allPolys = (gl) => [...gl.body, ...gl.serifs.flatMap((s) => s.polys)];
const toScreen = (pts, x, y, s) => pts.map(([u, v]) => [x + u * s, y + v * s]);
function drawGlyph(gl, x, y, s, fill, serifTf = null) {
  let o = gl.body.map((p) => poly(toScreen(p, x, y, s), fill)).join('');
  gl.serifs.forEach((sf, k) => {
    const inner = sf.polys.map((p) => poly(toScreen(p, x, y, s), fill)).join('');
    o += serifTf ? serifTf(k, x + sf.cx * s, y + sf.cy * s, inner) : inner;
  });
  return o;
}
function inside(polys, px, py) {
  for (const pts of polys) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
    }
    if (c) return true;
  }
  return false;
}
const pixCache = new Map();
function pixelGlyph(p, N, x, y, s, fill, rows = Infinity) {
  const key = N + JSON.stringify(p);
  if (!pixCache.has(key)) {
    const polys = allPolys(glyph(p)), cell = 1100 / N, cells = [];
    for (let r = 0; r < N; r++) for (let c = -Math.ceil(620 / cell); c <= Math.ceil(620 / cell); c++) {
      const u = (c + 0.5) * cell, v = -1050 + (r + 0.5) * cell;
      if (inside(polys, u, v)) cells.push([r, u - cell / 2, v - cell / 2]);
    }
    pixCache.set(key, { cells, cell });
  }
  const { cells, cell } = pixCache.get(key);
  const gap = Math.max(1, cell * s * 0.08);
  return cells.filter((c) => c[0] < rows).map(([, u, v]) => rect(x + u * s + gap / 2, y + v * s + gap / 2, cell * s - gap, cell * s - gap, fill)).join('');
}
// real type for 2016 onwards
const realA = (x, y, size, wght, wdth, fill, extra = '') => txt('A', x, y, size, { wght, wdth, fill, anchor: 'middle', extra });
const RA_SIZE = 1120; // Archivo cap height ≈ 0.73 em → ~820px, matching the drawn A

// ================================ helpers ================================
const camShake = (t) => {
  let a = 0;
  for (const [b, amp] of [[0, 26], [84, 22], [86, 18], [32, 8], [33, 8], [34, 8], [35, 8]]) a += ring(t - B(b), 55, 10) * amp;
  return a;
};
const INKF = `<filter id="ink" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="10"/></filter>
<filter id="ink2" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>`;

// year odometer
const YEARS = [[2, '1450'], [16, '1530'], [24, '1798'], [32, '1815'], [40, '1816'], [44, '1957'], [52, '1984'], [60, '1985'], [64, '2016'], [72, '2026']];
function year(t, fg) {
  if (t < B(2) - 0.12) return '';
  let cur = 0; for (let i = 0; i < YEARS.length; i++) if (t >= B(YEARS[i][0]) - 0.3) cur = i;
  const [b, val] = YEARS[cur], prev = cur ? YEARS[cur - 1][1] : val;
  const size = 210, wd = 62, x0 = 80, base = 1560;
  const xs = letterX('0000', size, 900, wd);
  const dw = measure('0', size, 900, wd);
  let o = `<clipPath id="yr"><rect x="0" y="${base - size * 0.78}" width="${W}" height="${size * 0.84}"/></clipPath><g clip-path="url(#yr)">`;
  for (let i = 0; i < 4; i++) {
    const p = cur === 0 ? 1 : easeInOutCubic(prog(t, B(b) - 0.3 + i * 0.04, 0.26));
    const from = prev[i], to = val[i];
    if (from === to || p >= 1) { o += txt(to, x0 + xs[i], base, size, { wdth: wd, fill: fg }); continue; }
    const dy = size * 0.84 * p;
    o += txt(from, x0 + xs[i], base - dy, size, { wdth: wd, fill: fg }) + txt(to, x0 + xs[i], base + size * 0.84 - dy, size, { wdth: wd, fill: fg });
  }
  o += '</g>';
  // first appearance: the year is stamped
  if (t < B(2) + 0.3) {
    const s = lerp(1.6, 1, eOutExpo(prog(t, B(2) - 0.12, 0.12)));
    o = g(`translate(${x0 + 2 * dw} ${base - 80}) scale(${s}) translate(${-x0 - 2 * dw} ${-base + 80})`, o);
  }
  return o;
}
// captions: words rise out of a line mask, land on the beat
const CAPS = [
  [3, 12, ['1450. Gutenberg casts', 'the alphabet in metal.']],
  [12, 16, ['180 Bibles later,', 'Europe starts to read.']],
  [16, 24, ['Renaissance letters,', 'built with compass and ruler.']],
  [24, 32, ['Bodoni: hairline serifs,', 'extreme contrast.']],
  [32, 40, ['The poster age.', 'Slab serifs shout.']],
  [40, 44, ['Someone drops the serifs.', 'Sans-serif is born.']],
  [44, 52, ['The Swiss grid.', 'Neutral. Everywhere.']],
  [52, 60, ['The Mac puts type on', 'screen, pixel by pixel.']],
  [60, 64, ['PostScript: outlines', 'that scale to any size.']],
  [64, 72, ['Variable fonts:', 'one file, every weight.']],
  [72, 80, ['Today, type', "doesn't sit still."]],
  [84, 99, ['575 years.', 'One letter.']],
];
function caption(t, fg) {
  let o = '';
  CAPS.forEach(([b0, b1, lines], ci) => {
    if (t < B(b0) - 0.4 || t > B(b1) - 0.2) return;
    lines.forEach((ln, li) => {
      const y = 1668 + li * 78, size = 60;
      o += `<clipPath id="cap${ci}${li}"><rect x="0" y="${y - 64}" width="${W}" height="${82}"/></clipPath><g clip-path="url(#cap${ci}${li})">`;
      let x = 84;
      ln.split(' ').forEach((w, k) => {
        const idx = li * 4 + k;
        const pin = easeOutCubic(prog(t, B(b0) - 0.3 + idx * 0.03, 0.3));
        const pout = eInCubic(prog(t, B(b1) - 0.56 + idx * 0.012, 0.2)); // gone before the next caption rises
        const dy = 90 * (1 - pin) - 90 * pout;
        o += txt(w, x, y + dy, size, { wght: 620, fill: fg });
        x += measure(w, size, 620, 100) + (measure('n n', size, 620, 100) - measure('nn', size, 620, 100));
      });
      o += '</g>';
    });
  });
  return o;
}

// ============================ scene: hook + Gutenberg ============================
const PAGE = { x: 90, y: 90, w: 900, h: 1250 };
const CAP_PAGE = { x: PAGE.x + 120, y: PAGE.y + 300, s: 0.15 }; // the A as the page's drop cap
function block(x, y, s, A) {
  // a metal type sort seen from above: body, bevel, raised mirrored letter
  const w = 1250 * s, h = 1250 * s;
  let o = rect(x - w / 2, y - h, w, h, METAL, `rx="${10 * s}"`) + rect(x - w / 2, y - h, w, 30 * s, '#3B3732');
  o += g(`translate(${x} 0) scale(-1 1) translate(${-x} 0)`, drawGlyph(glyph(ERA.black), x, y - 150 * s, s, METAL2));
  return o;
}
function pageContent(t, rubric, setRows = 42) {
  // two columns × 42 lines, like the 42-line Bible
  let o = rect(PAGE.x, PAGE.y, PAGE.w, PAGE.h, SHEET);
  const colW = 360, lh = 25.5;
  for (let col = 0; col < 2; col++) for (let ln = 0; ln < Math.min(42, setRows); ln++) {
    const x0 = PAGE.x + 70 + col * (colW + 40), y = PAGE.y + 120 + ln * lh;
    let x = x0 + (col === 0 && ln < 6 ? 170 : 0);
    let k = 0;
    while (x < x0 + colW - 10) {
      const w = 18 + hash(3, col * 100 + ln, k) * 60;
      const ww = Math.min(w, x0 + colW - x);
      o += rect(x, y, ww, 13, INK);
      x += ww + 9; k++;
    }
    if (hash(8, col, ln) > 0.86 && rubric > 0) {
      const pk = easeOutBack(clamp((rubric * 8 - hash(2, col, ln) * 4)), 2);
      if (pk > 0) o += rect(x0 - 26, y - 2 - 8 * (pk - 1), 16 * pk, 17 * pk, ACC);
    }
  }
  return o;
}
function S_hook(t) {
  // 0 → B4: the press slams, lifts, the print is revealed
  let o = rect(0, 0, W, H, t < B(0) ? INK : PAPER);
  const gl = glyph(ERA.black);
  if (t >= B(0)) o += `<g filter="url(#ink)">${drawGlyph(gl, GX, GY, GS, INK)}</g>`;
  let by;
  if (t < B(0) - 0.14) by = lerp(GY - 260, GY - 420, easeOutCubic(clamp(t / (B(0) - 0.14))));
  else if (t < B(0)) by = lerp(GY - 420, GY + 120, eInCubic(prog(t, B(0) - 0.14, 0.14)));
  else by = GY + 120 - 1900 * eInCubic(prog(t, B(1) - 0.05, 0.3));
  if (by > -40) o += block(GX, by, GS, gl);
  return o;
}
function S_gutenberg(t) {
  // camera: closeup on the A ↔ the whole page
  const out = eInOutQuint(prog(t, B(4) - 0.05, 2 * P));
  const back = eInOutQuint(prog(t, B(15) - 0.45, B(16) - B(15) + 0.45));
  const e = out * (1 - back);
  const z1 = GS / CAP_PAGE.s, z = Math.exp(lerp(Math.log(z1), 0, e));
  const ax = lerp(GX, CAP_PAGE.x, e), ay = lerp(GY, CAP_PAGE.y, e);
  const rub = prog(t, B(8) - 0.2, 0.6);
  let inner = rect(-4000, -4000, 9000, 9000, TABLE);
  // the press run: 180 copies stack up behind
  const stack = Math.floor(clamp((t - B(12) + 0.1) / 0.5) * 14);
  for (let k = stack; k >= 1; k--) inner += rect(PAGE.x + k * 7, PAGE.y + k * 7, PAGE.w, PAGE.h, k % 2 ? '#E9E2D4' : SHEET);
  inner += pageContent(t, rub, Math.floor(prog(t, B(4), 2 * P) * 42.999));
  // the drop cap: printed in ink, then painted red by the rubricator
  const gl = glyph(ERA.black);
  inner += `<g filter="url(#ink2)">${drawGlyph(gl, CAP_PAGE.x, CAP_PAGE.y, CAP_PAGE.s, INK)}</g>`;
  if (rub > 0) {
    const yTop = CAP_PAGE.y - 1020 * CAP_PAGE.s, hh = 1060 * CAP_PAGE.s;
    inner += `<clipPath id="paint"><rect x="${CAP_PAGE.x - 200 * CAP_PAGE.s * 4}" y="${yTop + hh * (1 - easeInOutCubic(rub))}" width="900" height="${hh}"/></clipPath>`;
    inner += `<g clip-path="url(#paint)" filter="url(#ink2)">${drawGlyph(gl, CAP_PAGE.x, CAP_PAGE.y, CAP_PAGE.s, ACC)}</g>`;
  }
  let o = g(`translate(${f2(GX + (ax - GX) * 0 + (CAP_PAGE.x - ax) * 0)} 0)`, '') + g(`translate(${f2(ax)} ${f2(ay)}) scale(${z.toFixed(4)}) translate(${-CAP_PAGE.x} ${-CAP_PAGE.y})`, inner);
  // ×180 stamp
  if (t >= B(12) - 0.1 && back < 0.2) {
    const s = lerp(1.8, 1, eOutExpo(prog(t, B(12) - 0.1, 0.12)));
    o += g(`translate(560 760) rotate(-8) scale(${s})`, rect(-250, -210, 500, 270, SHEET) + `<rect x="-232" y="-192" width="464" height="234" fill="none" stroke="${ACC}" stroke-width="10"/>` + txt('×180', 0, 0, 230, { wdth: 62, fill: ACC, anchor: 'middle' }));
  }
  return o;
}

// ============================ Renaissance → Bodoni ============================
function S_renaissance(t) {
  let o = rect(0, 0, W, H, PAPER);
  const m = easeInOutCubic(prog(t, B(16) - 0.35, 0.35));
  const p = mixP(ERA.black, ERA.old, m);
  // construction: square, inscribed circle, diagonals — drawn by compass
  const s = GS, cx = GX, cy = GY - 500 * s, R = 500 * s;
  const d1 = easeInOutCubic(prog(t, B(16), 2 * P)), d2 = easeInOutCubic(prog(t, B(18), 1.5 * P));
  const per = 4000 * s;
  o += `<rect x="${cx - R}" y="${cy - R}" width="${2 * R}" height="${2 * R}" fill="none" stroke="${ACC}" stroke-width="2.5" stroke-dasharray="${per}" stroke-dashoffset="${per * (1 - d1)}"/>`;
  const circ = 2 * Math.PI * R;
  o += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${ACC}" stroke-width="2.5" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - d2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
  const dg = easeInOutCubic(prog(t, B(17), P));
  o += line(cx - R, cy + R, lerp(cx - R, cx + R, dg), lerp(cy + R, cy - R, dg), ACC, 2) + line(cx + R, cy + R, lerp(cx + R, cx - R, dg), lerp(cy + R, cy - R, dg), ACC, 2);
  // the compass, mid-swing
  if (d2 > 0 && d2 < 1) {
    const a = -Math.PI / 2 + d2 * 2 * Math.PI, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
    const hx = (cx + px) / 2 - Math.sin(a) * 0 , hy = Math.min(cy, py) - 260;
    o += line(cx, cy, hx, hy, INK, 7, 'stroke-linecap="round"') + line(px, py, hx, hy, INK, 7, 'stroke-linecap="round"') + ell(hx, hy, 14, 14, INK);
  }
  const col = m < 1 ? ACC : INK;
  o += drawGlyph(glyph(p), GX, GY, GS, t < B(16) ? ACC : INK);
  // anatomy callouts
  const labels = [['apex', 0, -1000, 260, -1130], ['crossbar', 200, -300, 520, -620], ['serif', -440, -10, -470, 180], ['counter', 0, -560, -380, -760]];
  labels.forEach(([name, u, v, lu, lv], k) => {
    const pk = prog(t, B(20) + k * 0.12 - 0.1, 0.2);
    if (pk <= 0) return;
    const x1 = GX + u * GS, y1 = GY + v * GS, x2 = GX + lu * GS, y2 = GY + lv * GS;
    const e = easeOutCubic(pk);
    o += line(x1, y1, lerp(x1, x2, e), lerp(y1, y2, e), ACC, 3) + ell(x1, y1, 9, 9, ACC);
    if (pk >= 1) {
      const tw = measure(name, 46, 500, 100, 'Mono');
      const tx = lu < 0 ? Math.max(40 + tw, x2 - 12) : Math.min(W - 40 - tw, x2 + 12);
      o += txt(name, tx, y2 - 14, 46, { fam: 'Mono', wght: 500, fill: INK, anchor: lu < 0 ? 'end' : 'start' });
    }
  });
  return o;
}
const LOUPE = [[-470, -30], [130, -300], [0, -960], [380, -420]];
function S_bodoni(t) {
  let o = rect(0, 0, W, H, PAPER);
  const p = mixP(ERA.old, ERA.didone, easeInOutCubic(prog(t, B(24) - 0.35, 0.35)));
  const gl = glyph(p);
  o += drawGlyph(gl, GX, GY, GS, INK);
  // loupe hops between details, landing on beats 24, 26, 28, 30
  let k = 0; for (let i = 0; i < 4; i++) if (t >= B(24 + 2 * i) - 0.3) k = i;
  const prev = LOUPE[Math.max(0, k - 1)], cur = LOUPE[k];
  const e = k === 0 ? easeOutBack(prog(t, B(24) - 0.3, 0.3)) : easeInOutCubic(prog(t, B(24 + 2 * k) - 0.3, 0.3));
  const u = lerp(prev[0], cur[0], k === 0 ? 1 : e), v = lerp(prev[1], cur[1], k === 0 ? 1 : e);
  const lx = GX + u * GS + (u > 100 ? -170 : 150), ly = GY + v * GS - 150, R = 175 * (k === 0 ? e : 1), Z = 3.2;
  const tx = GX + u * GS, ty = GY + v * GS;
  if (R > 1) {
    o += `<clipPath id="loupe"><circle cx="${lx}" cy="${ly}" r="${R}"/></clipPath>`;
    o += `<g clip-path="url(#loupe)">${ell(lx, ly, R, R, SHEET)}${g(`translate(${lx} ${ly}) scale(${Z}) translate(${-tx} ${-ty})`, drawGlyph(gl, GX, GY, GS, INK))}</g>`;
    o += `<circle cx="${lx}" cy="${ly}" r="${R}" fill="none" stroke="${INK}" stroke-width="10"/>`;
    o += line(lx - R * 0.7, ly + R * 0.7, lx - R * 1.25, ly + R * 1.25, INK, 22, 'stroke-linecap="round"');
    o += txt('×3', lx + R * 0.55, ly - R * 0.8, 44, { fam: 'Mono', wght: 500, fill: ACC });
  }
  return o;
}

// ============================ Industrial ============================
const STAMPS = [
  [32, [[300, 820, 0.52, 1, INK]]],
  [33, [[230, 1130, 0.24, 0.72, INK], [540, 1130, 0.24, 0.72, INK], [850, 1130, 0.24, 0.72, INK]]],
  [34, [[790, 820, 0.52, 1, ACC]]],
  [35, [[150, 1370, 0.16, 1, INK], [345, 1370, 0.16, 1, INK], [540, 1370, 0.16, 1, ACC], [735, 1370, 0.16, 1, INK], [930, 1370, 0.16, 1, INK]]],
];
function S_industrial(t) {
  let o = rect(0, 0, W, H, PAPER);
  if (t < B(36)) {
    // wood-type poster, one row per beat
    o += rect(70, 330, 940, 12, INK) + rect(70, 1420, 940, 12, INK);
    for (const [b, items] of STAMPS) {
      if (t < B(b) - 0.08) continue;
      const s0 = lerp(1.25, 1, eOutExpo(prog(t, B(b) - 0.08, 0.08)));
      for (const [x, y, s, wd, fill] of items) {
        const gl = glyph({ ...ERA.slab, wd: ERA.slab.wd * wd });
        o += g(`translate(${x} ${y}) scale(${s0}) translate(${-x} ${-y})`, `<g filter="url(#ink2)">${drawGlyph(gl, x, y, s, fill)}</g>`);
      }
    }
    return o;
  }
  // the hero slab; on B40 the serifs drop off one by one and it becomes the first sans
  const m = easeInOutCubic(prog(t, B(40), 2 * P));
  const p = t < B(40) ? ERA.slab : mixP(ERA.slab, ERA.grot, m);
  const s0 = lerp(1.12, 1, eOutExpo(prog(t, B(36), 0.25)));
  const gl = glyph(p);
  const tf = (k, x, y, inner) => {
    const t0 = B(40) + k * P / 4, dt = t - t0;
    if (dt <= 0) return inner;
    const dir = k % 2 ? 1 : -1;
    const dy = 0.5 * 7000 * dt * dt - 420 * dt, dx = dir * 260 * dt, rot = dir * 520 * dt;
    if (dy > 1400) return '';
    return g(`translate(${f2(dx)} ${f2(dy)}) rotate(${f2(rot)} ${f2(x)} ${f2(y)})`, inner);
  };
  return o + g(`translate(${GX} ${GY}) scale(${s0}) translate(${-GX} ${-GY})`, drawGlyph(gl, GX, GY, GS, INK, tf));
}

// ============================ Swiss ============================
function S_swiss(t) {
  let o = rect(0, 0, W, H, PAPER);
  // 6-column grid draws itself
  for (let c = 0; c <= 6; c++) {
    const x = 80 + c * 153.3, e = easeInOutCubic(prog(t, B(44) - 0.3 + c * 0.05, 0.35));
    o += line(x, 160, x, 160 + 1280 * e, MUTE, 2);
  }
  for (let r = 0; r <= 8; r++) {
    const y = 160 + r * 160, e = easeInOutCubic(prog(t, B(44) - 0.2 + r * 0.04, 0.35));
    o += line(80, y, 80 + 920 * e, y, MUTE, 1.5, 'opacity="0.6"');
  }
  // red field slides in on B48
  const er = eOutExpo(prog(t, B(48) - 0.12, 0.3));
  if (er > 0) o += rect(lerp(1100, 540, er), 480, 460, 800, ACC);
  // the A snaps to the grid on B46
  const p = mixP(ERA.grot, ERA.swiss, easeInOutCubic(prog(t, B(44) - 0.3, 0.3)));
  const sn = spring(t - (B(46) - 0.12), 16, 8);
  const x = lerp(GX, 80 + 3 * 153.3 - 40, clamp(sn, 0, 1.2)), s = lerp(GS, 0.72, clamp(sn, 0, 1.2));
  o += drawGlyph(glyph(p), x, 1280, s, INK);
  // specimen note, typed
  const note = ['Neue Haas Grotesk', 'Haas Type Foundry', 'Münchenstein, 1957'];
  note.forEach((ln, i) => {
    const n = Math.floor(clamp((t - B(49) - i * 0.15) / 0.35) * ln.length);
    o += txt(ln.slice(0, n), lerp(1100, 540, er) + 30, 556 + i * 50, 36, { fam: 'Mono', wght: 500, fill: PAPER });
  });
  return o;
}

// ============================ Screen ============================
function S_screen(t) {
  let o = rect(0, 0, W, H, INK);
  const p = ERA.swiss;
  if (t < B(60) - 0.3) {
    const steps = [[52, 12], [56, 24], [58, 48]];
    let k = 0; for (let i = 0; i < 3; i++) if (t >= B(steps[i][0]) - 0.25) k = i;
    if (k === 0) {
      const rows = Math.floor(prog(t, B(52) - 0.35, 0.35) * 12.999) + (t >= B(52) ? 99 : 0);
      o += pixelGlyph(p, 12, GX, GY, GS, PAPER, rows);
    } else {
      const wipe = W * easeOutCubic(prog(t, B(steps[k][0]) - 0.25, 0.25));
      o += `<clipPath id="wn"><rect x="0" y="0" width="${wipe}" height="${H}"/></clipPath><clipPath id="wo"><rect x="${wipe}" y="0" width="${W}" height="${H}"/></clipPath>`;
      o += `<g clip-path="url(#wo)">${pixelGlyph(p, steps[k - 1][1], GX, GY, GS, PAPER)}</g><g clip-path="url(#wn)">${pixelGlyph(p, steps[k][1], GX, GY, GS, PAPER)}</g>`;
      o += line(wipe, 200, wipe, 1300, ACC, 4);
    }
    // resolution readout
    o += txt(`${steps[k][1]}×${steps[k][1]}`, GX, 210, 56, { fam: 'Mono', wght: 500, fill: MUTE, anchor: 'middle' });
    return o;
  }
  // PostScript: smooth outline + control points; then a zoom shows it stays crisp
  const z = 1 + 2.2 * Math.sin(Math.PI * easeInOutCubic(prog(t, B(62) - 0.1, 1.5 * P)));
  const ox = GX, oy = GY - 1000 * GS;
  const gl = glyph(p);
  let inner = drawGlyph(gl, GX, GY, GS, PAPER);
  const pts = gl.body.flatMap((q) => toScreen(q, GX, GY, GS));
  const ep = prog(t, B(60) - 0.3, 0.3);
  pts.forEach(([x, y], i) => {
    const pe = clamp(ep * 2 - i / pts.length);
    if (pe <= 0) return;
    const nx = pts[(i + 1) % pts.length];
    inner += line(x, y, lerp(x, nx[0], 0.3), lerp(y, nx[1], 0.3), ACC, 2.5 / z) + rect(x - 9 / z, y - 9 / z, 18 / z, 18 / z, ACC);
  });
  return o + g(`translate(${ox} ${oy}) scale(${z}) translate(${-ox} ${-oy})`, inner);
}

// ============================ Variable ============================
const AXES = [[900, 62], [120, 125], [900, 125], [420, 62], [100, 62], [900, 100], [620, 125], [900, 62], [900, 62]];
function axesAt(t) {
  let k = 0; for (let i = 0; i < 8; i++) if (t >= B(64 + i) - 0.22) k = i;
  const e = easeOutBack(prog(t, B(64 + k) - 0.22, 0.22), 1.6);
  const a = AXES[Math.max(0, k - 1)], b = AXES[k];
  return k === 0 ? [lerp(400, b[0], e), lerp(100, b[1], e)] : [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
}
function S_variable(t) {
  let o = rect(0, 0, W, H, INK);
  const [wg, wd] = axesAt(t);
  // ghosts of the last instances
  for (let k = 3; k >= 1; k--) {
    const [gw, gd] = axesAt(t - k * 0.09);
    o += realA(GX, GY, RA_SIZE, gw, gd, 'none', `stroke="${MUTE}" stroke-width="3" opacity="${(0.5 - k * 0.12).toFixed(2)}"`);
  }
  o += realA(GX, GY, RA_SIZE, wg, wd, PAPER);
  const slider = (y, label, v, lo, hi) => {
    const x0 = 290, x1 = 1000, x = lerp(x0, x1, (v - lo) / (hi - lo));
    return txt(`${label} ${Math.round(v)}`, 80, y + 16, 44, { fam: 'Mono', wght: 500, fill: PAPER }) + rect(x0, y - 2, x1 - x0, 4, DIM) + rect(x0, y - 3, x - x0, 6, ACC) + ell(x, y, 20, 20, ACC);
  };
  return o + slider(1250, 'wght', wg, 100, 900) + slider(1335, 'wdth', wd, 62, 125);
}

// ============================ Today + End ============================
const LINEUP = [
  ['1450', (x, y, s, f) => drawGlyph(glyph(ERA.black), x, y, s, f)],
  ['1530', (x, y, s, f) => drawGlyph(glyph(ERA.old), x, y, s, f)],
  ['1798', (x, y, s, f) => drawGlyph(glyph(ERA.didone), x, y, s, f)],
  ['1815', (x, y, s, f) => drawGlyph(glyph(ERA.slab), x, y, s, f)],
  ['1816', (x, y, s, f) => drawGlyph(glyph(ERA.grot), x, y, s, f)],
  ['1957', (x, y, s, f) => drawGlyph(glyph(ERA.swiss), x, y, s, f)],
  ['1984', (x, y, s, f) => pixelGlyph(ERA.swiss, 12, x, y, s, f)],
  ['2016', (x, y, s, f) => realA(x, y, RA_SIZE * s, 900, 100, f)],
];
const cellPos = (k) => [165 + (k % 4) * 250, k < 4 ? 640 : 1170];
function S_today(t) {
  let o = rect(0, 0, W, H, PAPER);
  const s = 0.23;
  LINEUP.forEach(([yr, draw], k) => {
    const land = B(72) + k * P / 2;
    const pk = prog(t, land - 0.15, 0.15);
    if (pk <= 0) return;
    let [x, y] = cellPos(k);
    // the wave: from B76 they bounce in sequence, squash on landing
    const ph = (t - B(76)) / P - k * 0.125;
    const hop = t >= B(76) ? Math.max(0, Math.sin(Math.PI * (ph % 1))) * (ph > 0 ? 1 : 0) : 0;
    y -= 110 * hop;
    const sc = easeOutBack(pk, 2.2) * s;
    const fill = k === 7 ? ACC : INK;
    o += g(`translate(${x} ${y}) scale(${(sc / s).toFixed(3)}) translate(${-x} ${-y})`, draw(x, y, s, fill));
    o += txt(yr, x, (k < 4 ? 640 : 1170) + 70, 38, { fam: 'Mono', wght: 500, fill: MUTE, anchor: 'middle' });
  });
  return o;
}
function S_end(t) {
  let o = rect(0, 0, W, H, PAPER);
  if (t < B(84)) {
    // the eight letters spiral in and merge on the downbeat
    LINEUP.forEach(([, draw], k) => {
      const e = eInExpo(prog(t, B(80) + k * 0.06, B(84) - B(80) - k * 0.06));
      const [cx, cy] = cellPos(k);
      const ang = (1 - e) * 0.9 * (k % 2 ? 1 : -1);
      const dx = cx - GX, dy = cy - GY;
      const x = GX + (dx * Math.cos(ang) - dy * Math.sin(ang)) * (1 - e), y = GY + (dx * Math.sin(ang) + dy * Math.cos(ang)) * (1 - e);
      o += draw(x, y, lerp(0.23, GS, e), k === 7 ? ACC : INK);
    });
    return o;
  }
  // one A. Then the press comes down one last time and prints it red.
  const printed = t >= B(86) + 0.12;
  o += printed ? `<g filter="url(#ink)">${realA(GX, GY, RA_SIZE, 900, 100, ACC)}</g>` : realA(GX, GY, RA_SIZE, 900, 100, INK);
  let by = null;
  if (t >= B(86) - 0.2 && t < B(86)) by = lerp(GY - 1500, GY + 120, eInCubic(prog(t, B(86) - 0.2, 0.2)));
  else if (t >= B(86)) by = GY + 120 - 1900 * eInCubic(prog(t, B(86) + 0.12, 0.3));
  if (by !== null && by > -40) o += block(GX, by, GS, null);
  return o;
}

// ============================== compositor ==============================
const SCENES = [[0, S_hook], [4, S_gutenberg], [16, S_renaissance], [24, S_bodoni], [32, S_industrial], [44, S_swiss], [52, S_screen], [64, S_variable], [72, S_today], [80, S_end]];
const DARK = new Set([S_screen, S_variable]);
const stage = document.getElementById('stage');
window.seek = (t) => {
  let f = S_hook;
  for (const [b, fn] of SCENES) if (t >= (b === 0 ? 0 : B(b))) f = fn;
  // camera moves that must start before a cut belong to the earlier scene; Gutenberg's zoom ends on B16
  const fg = DARK.has(f) || (f === S_hook && t < B(0)) ? PAPER : INK;
  const sh = camShake(t);
  const frame = Math.round(t * 60);
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${INKF}</defs>
    <g transform="translate(${f2(sh * 0.6)} ${f2(sh)})">${f(t)}${year(t, fg)}${caption(t, fg)}</g>
    ${grain(W, H, frame, 0.08)}</svg>`;
};
if (!window.__RENDER__) {
  const t0 = performance.now();
  const loop = () => { window.seek(((performance.now() - t0) / 1000) % 45); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
