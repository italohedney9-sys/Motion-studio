// SEEDMARK — a 30s reel for a (fictional) branding studio for startup founders. 1920x1080@60.
// Every graphic is drawn here from primitives. One accent (cobalt). Every shot is a different technique.
import {
  hash, clamp, prog, lerp, easeOutCubic, easeInOutCubic, easeOutBack,
  eOutExpo, eInCubic, ring, spring, beatGrid, rect, ell, line, g, f2, txt, measure, letterX, grain, loadFonts,
} from '/lib/kit.js';

const W = 1920, H = 1080;
window.W = W; window.H = H; window.FPS = 60; window.DURATION = 30;
const { P, B } = await beatGrid('beats.json');
window.BEATS = [...Array(64)].map((_, i) => B(i)).filter((t) => t < 30);
await loadFonts();

const INK = '#121316', PAPER = '#F2F0EB', SHEET = '#FBFAF7', ACC = '#2F4BFF', MUTE = '#8B8880', DIM = '#2C2E33', DIM2 = '#D9D6CF', TABLE = '#E4E0D7';
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a, b, x) => '#' + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], clamp(x))).toString(16).padStart(2, '0')).join('');
const bg = (c) => rect(0, 0, W, H, c);
const D = (k) => B(k) - 0.24; // a scene opens here so its first hit can land on the downbeat
const mono = (s, x, y, size, fill, anchor = 'start') => txt(s, x, y, size, { fam: 'Mono', wght: 500, fill, anchor });
const typed = (t, s, t0, dur) => s.slice(0, Math.floor(clamp((t - t0) / dur) * s.length));
// land: 0→1 arriving exactly at time `at`, taking `dur` before it
const land = (t, at, dur = 0.24, f = easeOutCubic) => f(prog(t, at - dur, dur));

// ================================ the marks ================================
// radial description (for morphing): radius along each angle, unit size
const NR = 120;
const ang = (k) => -Math.PI / 2 + (k / NR) * 2 * Math.PI;
const rayPoly = (poly, a) => {
  const d = [Math.cos(a), Math.sin(a)]; let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], e = [q[0] - p[0], q[1] - p[1]];
    const den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue;
    const s = (p[0] * e[1] - p[1] * e[0]) / den, u = (p[0] * d[1] - p[1] * d[0]) / den;
    if (s > 0 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.min(best, s);
  }
  return best;
};
const exitCircle = (a, c, R) => { const d = [Math.cos(a), Math.sin(a)], dc = d[0] * c[0] + d[1] * c[1]; return dc + Math.sqrt(dc * dc - (c[0] ** 2 + c[1] ** 2) + R * R); };
const enterCircle = (a, c, R) => { const d = [Math.cos(a), Math.sin(a)], dc = d[0] * c[0] + d[1] * c[1], disc = dc * dc - (c[0] ** 2 + c[1] ** 2) + R * R; if (disc <= 0) return Infinity; const r = dc - Math.sqrt(disc); return r > 0 ? r : Infinity; };
const LENS_ROT = (35 * Math.PI) / 180;
const RADIAL = {
  rhombus: [...Array(NR)].map((_, k) => rayPoly([[0, -1.15], [0.78, 0], [0, 1.15], [-0.78, 0]], ang(k))),
  circle: Array(NR).fill(1),
  bite: [...Array(NR)].map((_, k) => { const a = ang(k); return Math.min(0.86 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), enterCircle(a, [0.86, -0.86], 0.78)); }),
  lens: [...Array(NR)].map((_, k) => { const a = ang(k) - LENS_ROT; return Math.min(exitCircle(a, [-0.5, 0], 1.12), exitCircle(a, [0.5, 0], 1.12)); }),
};
const radialPath = (rad, cx, cy, s, rot = 0) => 'M' + rad.map((r, k) => { const a = ang(k) + rot; return f2(cx + Math.cos(a) * r * s) + ',' + f2(cy + Math.sin(a) * r * s); }).join('L') + 'Z';
const shape = (rad, cx, cy, s, fill, rot = 0, extra = '') => `<path d="${radialPath(rad, cx, cy, s, rot)}" fill="${fill}" ${extra}/>`;
// lens as true arcs (for the drawn logo)
function lensD(cx, cy, s) {
  const R = 1.12 * s, d = 0.5 * s, h = Math.sqrt(R * R - d * d);
  const ux = Math.cos(LENS_ROT + Math.PI / 2), uy = Math.sin(LENS_ROT + Math.PI / 2);
  const tx = cx - ux * h, ty = cy - uy * h, bx = cx + ux * h, by = cy + uy * h;
  return { d: `M${f2(tx)},${f2(ty)} A${f2(R)},${f2(R)} 0 0 1 ${f2(bx)},${f2(by)} A${f2(R)},${f2(R)} 0 0 1 ${f2(tx)},${f2(ty)}Z`, tx, ty };
}
const sproutD = (tx, ty, s) => `M${f2(tx)},${f2(ty)} C${f2(tx + 0.05 * s)},${f2(ty - 0.5 * s)} ${f2(tx + 0.45 * s)},${f2(ty - 0.62 * s)} ${f2(tx + 0.7 * s)},${f2(ty - 0.66 * s)}`;
function markSeed(cx, cy, s, fill, stroke = null) {
  const L = lensD(cx, cy, s);
  return `<path d="${L.d}" fill="${fill}"/>` + `<path d="${sproutD(L.tx, L.ty, s)}" fill="none" stroke="${stroke || fill}" stroke-width="${f2(s * 0.09)}" stroke-linecap="round"/>`;
}
const markRhombus = (cx, cy, s, fill, cut = INK) => shape(RADIAL.rhombus, cx, cy, s, fill) + line(cx - 0.5 * s, cy + 0.55 * s, cx + 0.5 * s, cy - 0.55 * s, cut, s * 0.12);
function markYin(cx, cy, s, a = ACC, b = INK) {
  const R = s, r = s / 2;
  return ell(cx, cy, R, R, a) + `<path d="M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy} A${r},${r} 0 0 1 ${cx},${cy} A${r},${r} 0 0 0 ${cx - R},${cy}Z" fill="${b}"/>`;
}
const markBars = (cx, cy, s, fill, hs = [0.6, 1, 0.75]) => hs.map((h, i) => rect(cx + (i - 1) * 0.55 * s - 0.17 * s, cy + s - 2 * s * h, 0.34 * s, 2 * s * h, fill, `rx="${f2(0.17 * s)}"`)).join('');
const markBite = (cx, cy, s, fill) => shape(RADIAL.bite, cx, cy, s, fill);
const BRANDS = [
  { name: 'kitezo', mark: (x, y, s, f, c) => markRhombus(x, y, s, f, c), wght: 900, wdth: 112 },
  { name: 'ondra', mark: (x, y, s, f, c) => markYin(x, y, s, f, c), wght: 500, wdth: 86 },
  { name: 'murmo', mark: (x, y, s, f) => markBars(x, y, s, f), wght: 800, wdth: 100 },
  { name: 'plaq', mark: (x, y, s, f) => markBite(x, y, s, f), wght: 700, wdth: 70 },
];

// ================================ captions ================================
const CAPS = { 1: 'We name it.', 2: 'We draw it.', 3: 'We shape it.', 4: 'We color it.', 5: 'We set the type.', 6: 'We print it.', 7: 'We put it on screens.', 8: 'We pitch it.', 9: 'We make it move.', 10: 'We make it a system.', 11: 'We take it outside.' };
function caption(t, bar, fill) {
  const s = CAPS[bar]; if (!s) return '';
  const y = 1002, e = land(t, B(4 * bar), 0.24);
  return `<clipPath id="cp${bar}"><rect x="0" y="${y - 62}" width="${W}" height="80"/></clipPath><g clip-path="url(#cp${bar})">` + txt(s, 960, y + 80 * (1 - e), 60, { wght: 700, fill, anchor: 'middle' }) + '</g>';
}

// ================================ 0 · HOOK: the mark draws itself ================================
function S0(t) {
  let o = bg(PAPER);
  const cx = 960, cy = 400, s = 190;
  const L = lensD(cx, cy, s);
  const dp = easeInOutCubic(prog(t, -0.7, B(1) + 0.45));
  // construction guides, already laid out at t=0, retract as the fill lands
  const gd = 1 - land(t, B(1), 0.3);
  if (gd > 0) {
    o += line(cx - 620 * gd, cy, cx + 620 * gd, cy, ACC, 3) + line(cx, cy - 330 * gd, cx, cy + 330 * gd, ACC, 3);
    o += `<circle cx="${cx}" cy="${cy}" r="${f2(212 * gd)}" fill="none" stroke="${ACC}" stroke-width="3" stroke-dasharray="10 12"/>`;
  }
  const fp = land(t, B(1), 0.22);
  if (fp > 0) o += `<clipPath id="fill0"><rect x="0" y="${f2(cy + 260 - 520 * fp)}" width="${W}" height="600"/></clipPath><path d="${L.d}" fill="${ACC}" clip-path="url(#fill0)"/>`;
  o += `<path d="${L.d}" fill="none" stroke="${INK}" stroke-width="12" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${f2(1 - dp)}" stroke-linejoin="round"/>`;
  const sp = easeOutCubic(prog(t, B(1) - 0.1, 0.4));
  o += `<path d="${sproutD(L.tx, L.ty, s)}" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${f2(1 - sp)}"/>`;
  // the pen nib riding the stroke
  if (dp > 0 && dp < 1) {
    // nib: a dot riding the stroke (a near-zero dash with round caps)
    o += `<path d="${L.d}" fill="none" stroke="${ACC}" stroke-width="30" stroke-linecap="round" pathLength="1" stroke-dasharray="0.0001 2" stroke-dashoffset="${f2(-dp)}"/>`;
  }
  // wordmark drops letter by letter, last letter on B2
  const word = 'SEEDMARK', size = 150, wd = 112, ww = measure(word, size, 900, wd), xs = letterX(word, size, 900, wd), x0 = 960 - ww / 2;
  [...word].forEach((ch, i) => {
    const at = B(2) - (word.length - 1 - i) * 0.03;
    const p = prog(t, at - 0.16, 0.16);
    if (p <= 0) return;
    const sq = ring(t - at, 30, 10) * 0.2;
    o += g(`translate(${f2(x0 + xs[i])} ${f2(800 - 500 * (1 - p * p))}) scale(${f2(1 + sq * 0.5)} ${f2(1 - sq)})`, txt(ch, 0, 0, size, { wdth: wd, fill: INK }));
  });
  o += mono(typed(t, 'brand identity for founders', B(3) - 0.05, 0.45), 960, 930, 52, MUTE, 'middle');
  return o;
}

// ================================ 1 · NAME: slot reels ================================
const NAMES = ['KITEZO', 'ONDRA', 'MURMO', 'PLAQ'];
const padName = (n) => { const p = Math.floor((6 - n.length) / 2); return (' '.repeat(p) + n).padEnd(6, ' '); };
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function S1(t) {
  let o = bg(INK);
  const cell = 200, x0 = 960 - 3 * cell, cy = 470, ch = 280, size = 230;
  o += line(x0 - 20, cy - ch / 2, x0 + 6 * cell + 20, cy - ch / 2, DIM, 3) + line(x0 - 20, cy + ch / 2, x0 + 6 * cell + 20, cy + ch / 2, DIM, 3);
  o += `<clipPath id="reel"><rect x="${x0 - 20}" y="${cy - ch / 2}" width="${6 * cell + 40}" height="${ch}"/></clipPath><g clip-path="url(#reel)">`;
  for (let k = 0; k < 6; k++) {
    let j = 0; for (let q = 0; q < 4; q++) if (t >= B(4 + q) - (5 - k) * 0.035) j = q + 1;
    const nextJ = Math.min(j, 3), stopAt = B(4 + nextJ) - (5 - k) * 0.035;
    const startAt = nextJ === 0 ? D(4) - 0.05 : B(4 + nextJ - 1) - (5 - k) * 0.035 + 0.08;
    const target = padName(NAMES[nextJ])[k];
    let r = 0, v = 0;
    if (j <= 3 && t < stopAt) { const p = prog(t, startAt, stopAt - startAt); r = 16 * (1 - easeOutCubic(p)); v = 16 * 3 * (1 - p) ** 2 / (stopAt - startAt); }
    const shown = j > 3 || t >= stopAt ? padName(NAMES[Math.min(3, j - 1 < 0 ? 0 : j - 1)])[k] : target;
    const bounce = ring(t - stopAt, 28, 9) * 24;
    const cx = x0 + k * cell + cell / 2;
    const i0 = Math.floor(r);
    for (const i of [i0, i0 + 1]) {
      const c = i === 0 ? (t >= stopAt ? shown : target) : AZ[Math.floor(hash(7, k * 31 + nextJ, i) * 26)];
      if (c === ' ') continue;
      const y = cy + size * 0.36 + (r - i) * ch + (r === 0 ? bounce : 0);
      const st = 1 + Math.min(0.6, v * 0.03);
      o += g(`translate(${f2(cx)} ${f2(y)}) scale(1 ${f2(st)})`, txt(c, 0, 0, size, { wdth: 100, fill: PAPER, anchor: 'middle' }));
    }
  }
  o += '</g>';
  let j = 0; for (let q = 0; q < 4; q++) if (t >= B(4 + q)) j = q + 1;
  if (j > 0) o += mono(`name 0${j} / 04`, 960, 700, 46, MUTE, 'middle');
  return o + caption(t, 1, PAPER);
}

// ================================ 2 · DRAW: construction → boolean ================================
function S2(t) {
  let o = bg(PAPER);
  const cx = 960, cy = 450, R = 240, r = R / 2;
  const c1 = land(t, B(8), 0.3, easeInOutCubic), c2 = land(t, B(9), 0.3, easeInOutCubic);
  const fillA = land(t, B(10), 0.2, (x) => easeOutBack(x, 2)), wipe = land(t, B(11), 0.24, easeInOutCubic);
  if (fillA > 0) o += ell(cx, cy, R * fillA, R * fillA, ACC);
  if (wipe > 0) o += `<clipPath id="wp"><rect x="${cx - R}" y="0" width="${2 * R * wipe}" height="${H}"/></clipPath><path clip-path="url(#wp)" d="M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy} A${r},${r} 0 0 1 ${cx},${cy} A${r},${r} 0 0 0 ${cx - R},${cy}Z" fill="${INK}"/>`;
  const guide = (d) => `<path d="${d}" fill="none" stroke="${ACC}" stroke-width="3" pathLength="1" stroke-dasharray="1"`;
  o += guide(`M${cx},${cy - R} A${R},${R} 0 1 1 ${cx - 0.01},${cy - R}`) + ` stroke-dashoffset="${f2(1 - c1)}" opacity="${fillA > 0 ? 0.5 : 1}"/>`;
  o += line(lerp(cx, cx - R - 120, c1), cy, lerp(cx, cx + R + 120, c1), cy, ACC, 2) + line(cx, lerp(cy, cy - R - 120, c1), cx, lerp(cy, cy + R + 120, c1), ACC, 2);
  for (const sx of [-1, 1]) o += guide(`M${cx + sx * r},${cy - r} A${r},${r} 0 1 1 ${cx + sx * r - 0.01},${cy - r}`) + ` stroke-dashoffset="${f2(1 - c2)}" opacity="${fillA > 0 ? 0.5 : 1}"/>`;
  // compass, mid-swing on each drawing beat
  for (const [p, ccx, rr] of [[c1, cx, R], [c2, cx + r, r]]) if (p > 0 && p < 1) {
    const a = -Math.PI / 2 + p * 2 * Math.PI, px = ccx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr, hx = (ccx + px) / 2, hy = Math.min(cy, py) - 200;
    o += line(ccx, cy, hx, hy, INK, 7, 'stroke-linecap="round"') + line(px, py, hx, hy, INK, 7, 'stroke-linecap="round"') + ell(hx, hy, 12, 12, INK);
  }
  const we = land(t, B(11), 0.24);
  if (we > 0) o += `<clipPath id="ow"><rect x="0" y="${790}" width="${W}" height="110"/></clipPath><g clip-path="url(#ow)">` + txt('ondra', 960, 875 + 100 * (1 - we), 100, { wght: 500, wdth: 86, fill: INK, anchor: 'middle' }) + '</g>';
  return o + caption(t, 2, INK);
}

// ================================ 3 · SHAPE: silhouettes morph ================================
const SEQ = [['rhombus', 'kitezo'], ['circle', 'ondra'], ['bite', 'plaq'], ['lens', 'seedmark']];
function S3(t) {
  let o = bg(INK);
  let j = 0; for (let q = 0; q < 4; q++) if (t >= B(12 + q) - 0.25) j = q;
  const e = land(t, B(12 + j), 0.25, easeInOutCubic);
  const from = j === 0 ? Array(NR).fill(0) : RADIAL[SEQ[j - 1][0]], to = RADIAL[SEQ[j][0]];
  const rad = from.map((r, k) => lerp(r, to[k], e));
  const cx = 960, cy = 430, s = 250;
  const rot = (j * 25 + 25 * e - 25) * Math.PI / 180 + ring(t - B(12 + j), 18, 7) * 0.08;
  // echoes ripple out from each landing
  for (let k = 1; k <= 2; k++) {
    const pe = prog(t, B(12 + j) + k * 0.06, 0.5);
    if (pe > 0 && pe < 1) o += `<path d="${radialPath(to, cx, cy, s * (1 + 0.6 * easeOutCubic(pe)), rot)}" fill="none" stroke="${ACC}" stroke-width="${f2(6 * (1 - pe))}"/>`;
  }
  o += shape(rad, cx, cy, s, ACC, rot);
  const ne = land(t, B(12 + j), 0.22);
  o += `<clipPath id="nm"><rect x="0" y="770" width="${W}" height="110"/></clipPath><g clip-path="url(#nm)">` + txt(SEQ[j][1], 960, 860 + 100 * (1 - ne), 96, { wght: 700, fill: PAPER, anchor: 'middle' }) + '</g>';
  return o + caption(t, 3, PAPER);
}

// ================================ 4 · COLOR: tint ramp → swatches → 60/30/10 ================================
const TINTS = [mixC(PAPER, ACC, 0.12), mixC(PAPER, ACC, 0.32), mixC(PAPER, ACC, 0.6), ACC, mixC(ACC, INK, 0.35), mixC(ACC, INK, 0.65), INK];
function S4(t) {
  let o = bg(PAPER);
  const sw = W / 7;
  const a = land(t, B(17), 0.3, easeInOutCubic), b = land(t, B(18), 0.3, easeInOutCubic);
  const segs = [[0, 0.2, DIM2], [0.2, 0.4, DIM2], [0.4, 0.6, DIM2], [0.9, 1.0, ACC], [0.6, 0.7, INK], [0.7, 0.8, INK], [0.8, 0.9, INK]];
  TINTS.forEach((c, k) => {
    // A: full stripes dropping in, last on B16
    const drop = land(t, B(16) - (6 - k) * 0.03, 0.2);
    let x = k * sw, y = -880 * (1 - drop), w = sw + 1, h = 880, rx = 0;
    // B: circles in a row
    const r = 95, ccx = 960 + (k - 3) * 230;
    x = lerp(x, ccx - r, a); y = lerp(y, 440 - r, a); w = lerp(w, 2 * r, a); h = lerp(h, 2 * r, a); rx = lerp(0, r, a);
    // C: the 60 / 30 / 10 bar
    const [s0, s1, sc] = segs[k], bx = 260, bw = 1400;
    x = lerp(x, bx + s0 * bw, b); y = lerp(y, 360, b); w = lerp(w, (s1 - s0) * bw + 1, b); h = lerp(h, 150, b); rx = lerp(rx, 0, b);
    const fill = b > 0 ? mixC(c, sc, b) : c;
    o += rect(x, y, w, h, fill, `rx="${f2(rx)}"`);
    if (a >= 1 && b <= 0) o += mono(c.toUpperCase(), ccx, 600, 30, MUTE, 'middle');
  });
  if (b >= 1) o += mono('neutral 60', 260, 580, 50, INK) + mono('ink 30', 260 + 0.6 * 1400, 580, 50, INK) + mono('10', 260 + 0.9 * 1400, 580, 50, ACC);
  // D: the accent takes the frame
  const ex = eInCubic(prog(t, B(19) + 0.05, B(20) - B(19) - 0.32));
  if (ex > 0) { const x0 = 260 + 0.9 * 1400; o += rect(lerp(x0, 0, ex), lerp(360, 0, ex), lerp(140, W, ex), lerp(150, H, ex), ACC); }
  return o + caption(t, 4, ex > 0.6 ? PAPER : INK);
}

// ================================ 5 · TYPE: variable axes + specimen ================================
const AX = [[500, 100], [120, 62], [900, 125], [380, 100], [900, 62]];
function S5(t) {
  let o = bg(INK);
  let k = 0; for (let q = 0; q < 4; q++) if (t >= B(20 + q) - 0.22) k = q + 1;
  const e = easeOutBack(prog(t, B(19 + k) - 0.22, 0.22), 1.5);
  const [w0, d0] = AX[Math.max(0, k - 1)], [w1, d1] = AX[k];
  const wg = k === 0 ? w1 : lerp(w0, w1, e), wd = k === 0 ? d1 : lerp(d0, d1, e);
  o += txt('Aa', 160, 640, 470, { wght: wg, wdth: wd, fill: PAPER });
  o += mono(`wght ${Math.round(wg)}  wdth ${Math.round(wd)}`, 172, 760, 44, ACC);
  const lines = [['Kitezo moves freight.', 84, 800, 90], ['Ondra banks founders.', 76, 420, 88], ['Murmo hears it all.', 76, 300, 80], ['Plaq knows teeth.', 76, 600, 100]];
  lines.forEach(([s, size, w, d], i) => {
    const le = land(t, B(20 + i), 0.24);
    if (le <= 0) return;
    o += txt(s, 900 + 900 * (1 - le), 270 + i * 130, size, { wght: w, wdth: d, fill: i === 0 ? ACC : PAPER });
  });
  return o + caption(t, 5, PAPER);
}

// ================================ 6 · PRINT: a business card flips ================================
function cardFace(front) {
  const w = 720, h = 410;
  if (front) return rect(-w / 2, -h / 2, w, h, SHEET, 'rx="16"') + markBite(-w / 2 + 120, -30, 62, INK) + txt('plaq', -w / 2 + 210, 10, 110, { wght: 700, wdth: 70, fill: INK }) +
    mono('Ada Ruiz, founder', -w / 2 + 60, h / 2 - 60, 30, MUTE) + rect(w / 2 - 130, h / 2 - 76, 70, 20, ACC, 'rx="4"');
  return rect(-w / 2, -h / 2, w, h, ACC, 'rx="16"') + markBite(0, 0, 110, SHEET);
}
function S6(t) {
  let o = bg('#CDC6B8');
  const inE = land(t, B(24), 0.24);
  let th = 0; for (const b of [25, 26, 27]) th += Math.PI * easeInOutCubic(prog(t, B(b) - 0.3, 0.3));
  const c = Math.cos(th), lift = Math.abs(Math.sin(th));
  const cy = 440 + 500 * (1 - inE), rot = lerp(-14, -4, inE);
  o += ell(960 + 30, 470 + 300, 520 * (1 - 0.3 * lift), 44 * (1 - 0.3 * lift), '#A9A193');
  const sx = 1.38 * c * (1 + 0.06 * lift), sy = 1.38 * (1 + 0.06 * lift);
  const face = c >= 0 ? cardFace(true) : g('scale(-1 1)', cardFace(false));
  o += g(`translate(960 ${f2(cy)}) rotate(${f2(rot)}) scale(${f2(sx)} ${f2(sy)}) skewY(${f2(Math.sin(th) * 4)})`, face);
  return o + caption(t, 6, INK);
}

// ================================ 7 · SCREEN: icon → app (container transform) ================================
function S7(t) {
  let o = bg(ACC);
  const inE = land(t, B(28), 0.24, (x) => easeOutBack(x, 1.4));
  const py = 500 * (1 - inE);
  const PX = 960 - 220, PY = 60 + py, PW = 440, PH = 860;
  let ph = rect(PX, PY, PW, PH, INK, 'rx="56"');
  const SX = PX + 18, SY = PY + 18, SWd = PW - 36, SHt = PH - 36;
  ph += rect(SX, SY, SWd, SHt, '#1C1E24', 'rx="42"');
  const icon = 74, gx0 = SX + 34, gy0 = SY + 90, gap = (SWd - 68 - 4 * icon) / 3;
  const tap = 1 - 0.14 * Math.sin(Math.PI * prog(t, B(29) - 0.12, 0.24));
  const open = land(t, B(30), 0.3, easeInOutCubic);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
    const x = gx0 + c * (icon + gap), y = gy0 + r * (icon + 40);
    if (r === 1 && c === 1) continue;
    ph += rect(x, y, icon, icon, mixC('#2A2D35', '#3A3E48', hash(3, r, c)), 'rx="18"');
  }
  // the Murmo icon grows into the whole screen
  const ix = gx0 + (icon + gap), iy = gy0 + (icon + 40);
  const cx = lerp(ix + icon / 2, SX + SWd / 2, open), cy = lerp(iy + icon / 2, SY + SHt / 2, open);
  const w = lerp(icon, SWd, open) * (open > 0 ? 1 : tap), h = lerp(icon, SHt, open) * (open > 0 ? 1 : tap);
  ph += rect(cx - w / 2, cy - h / 2, w, h, ACC, `rx="${f2(lerp(18, 42, open))}"`);
  const pr = prog(t, B(29), 0.4);
  if (pr > 0 && pr < 1) ph += `<circle cx="${ix + icon / 2}" cy="${iy + icon / 2}" r="${f2(30 + 90 * pr)}" fill="none" stroke="${PAPER}" stroke-width="${f2(6 * (1 - pr))}"/>`;
  // splash: the bars dance on sixteenths from B31
  const s = lerp(icon * 0.28, 90, open);
  const step = Math.floor((t - B(31)) / (P / 4));
  const hs = [0, 1, 2].map((i) => t >= B(31) ? 0.35 + 0.65 * hash(5, i, step) : [0.6, 1, 0.75][i]);
  ph += markBars(cx, cy - s * 0.1, s, PAPER, hs);
  if (open >= 1) ph += txt('murmo', SX + SWd / 2, SY + SHt - 120, 64, { wght: 800, fill: PAPER, anchor: 'middle' });
  return o + ph + caption(t, 7, PAPER);
}

// ================================ 8 · PITCH: deck stacks, fans, spreads ================================
function slide(k) {
  const w = 576, h = 324;
  const bgc = k === 0 ? INK : SHEET;
  let o = rect(-w / 2, -h / 2, w, h, bgc, 'rx="10"');
  if (k === 0) o += markRhombus(-150, 0, 70, ACC, INK) + txt('kitezo', -50, 26, 86, { wght: 900, wdth: 112, fill: PAPER });
  if (k === 1) o += txt('3 days', -w / 2 + 40, -20, 80, { wght: 900, fill: INK }) + rect(-w / 2 + 40, 20, 300, 14, DIM2, 'rx="4"') + rect(-w / 2 + 40, 50, 220, 14, DIM2, 'rx="4"');
  if (k === 2) [0.3, 0.45, 0.4, 0.65, 0.9].forEach((v, i) => (o += rect(-200 + i * 85, 110 - v * 200, 60, v * 200, i === 4 ? ACC : INK)));
  if (k === 3) [0, 1, 2].forEach((i) => (o += ell(-160 + i * 160, -10, 52, 52, DIM2) + rect(-200 + i * 160, 70, 80, 12, MUTE, 'rx="4"')));
  if (k === 4) o += txt('Ship it.', 0, 24, 90, { wght: 900, fill: ACC, anchor: 'middle' });
  return o;
}
function S8(t) {
  let o = bg(PAPER);
  const a = land(t, B(33), 0.3, easeInOutCubic), b = land(t, B(34), 0.3, easeInOutCubic), c = land(t, B(35), 0.3, easeInOutCubic);
  const grid = [[420, 280], [960, 280], [1500, 280], [690, 640], [1230, 640]];
  const order = [4, 3, 2, 1, 0];
  for (const k of order) {
    if (c > 0 && k === 0) continue;
    const drop = land(t, B(32) - (4 - k) * 0.04, 0.2);
    let x = 960 + k * 6, y = 450 + k * 6 - 800 * (1 - drop), r = (k - 2) * 1.5, s = 1;
    // fan around a pivot below the deck
    const fa = (k - 2) * 13;
    const fx = 960 + Math.sin((fa * Math.PI) / 180) * 520, fy = 960 - Math.cos((fa * Math.PI) / 180) * 520;
    x = lerp(x, fx, a); y = lerp(y, fy, a); r = lerp(r, fa, a);
    x = lerp(x, grid[k][0], b); y = lerp(y, grid[k][1], b); r = lerp(r, 0, b); s = lerp(s, 0.82, b);
    if (c > 0) { s *= lerp(1, 0.8, c); }
    o += g(`translate(${f2(x)} ${f2(y)}) rotate(${f2(r)}) scale(${f2(s)})`, slide(k));
  }
  if (c > 0) {
    const x = lerp(grid[0][0], 960, c), y = lerp(grid[0][1], 450, c), s = lerp(0.82, 2.2, c);
    o += g(`translate(${f2(x)} ${f2(y)}) scale(${f2(s)})`, slide(0));
  }
  return o + caption(t, 8, c > 0.7 ? PAPER : INK);
}

// ================================ 9 · MOVE: squash & stretch wordmark ================================
function S9(t) {
  let o = bg(INK);
  const word = 'murmo', size = 260, ww = measure(word, size, 800, 100), xs = letterX(word, size, 800, 100);
  const x0 = 960 - ww / 2 + 90, base = 620;
  [...word].forEach((ch, i) => {
    const lag = i * 0.06;
    const ph = (t - B(36) - lag) / P;
    let y = 0, sx = 1, sy = 1;
    if (ph < 0) { const p = clamp(1 + ph / ((0.24 + lag) / P)); y = -600 * (1 - p * p); sy = 1 + 0.25 * p; sx = 1 / sy; }
    else {
      const f = ph % 1, n = Math.floor(ph);
      y = n < 4 ? -170 * 4 * f * (1 - f) : 0;
      const sq = ring((ph - n) * P, 30, 11);
      sy = 1 - 0.32 * sq + (n < 4 ? 0.14 * Math.abs(1 - 2 * f) * (f > 0.15 && f < 0.85 ? 1 : 0) : 0); sx = 1 / sy;
    }
    o += g(`translate(${f2(x0 + xs[i] + measure(ch, size, 800, 100) / 2)} ${f2(base + y)}) scale(${f2(sx)} ${f2(sy)})`, txt(ch, 0, 0, size, { wght: 800, fill: ch === 'o' ? ACC : PAPER, anchor: 'middle' }));
  });
  const step = Math.floor((t - B(36)) / (P / 2));
  const hs = [0, 1, 2].map((i) => 0.35 + 0.65 * Math.abs(Math.sin(step * 1.7 + i * 2.1)));
  o += markBars(x0 - 170, base - 100, 90, ACC, hs);
  return o + caption(t, 9, PAPER);
}

// ================================ 10 · SYSTEM: Truchet tiles in waves ================================
const ORIG = [[0, 0], [15, 8], [8, 4], [0, 8]];
function S10(t) {
  let o = bg(ACC);
  let paths = '';
  for (let r = 0; r < 9; r++) for (let c = 0; c < 16; c++) {
    let ang0 = hash(12, c, r) > 0.5 ? 90 : 0;
    for (let j = 0; j < 4; j++) {
      if (hash(13 + j, c, r) < 0.45) continue;
      const d = Math.hypot(c - ORIG[j][0], r - ORIG[j][1]) / 18;
      ang0 += 90 * easeInOutCubic(prog(t, B(40 + j) - 0.4 + d * 0.35, 0.16));
    }
    const x = c * 120, y = r * 120;
    paths += `<g transform="rotate(${f2(ang0)} ${x + 60} ${y + 60})"><path d="M${x + 60},${y} A60,60 0 0 1 ${x},${y + 60} M${x + 120},${y + 60} A60,60 0 0 0 ${x + 60},${y + 120}"/></g>`;
  }
  o += `<g fill="none" stroke="${PAPER}" stroke-width="14" stroke-linecap="round">${paths}</g>`;
  // the studio mark sits in the system
  const me = land(t, B(40), 0.24, (x) => easeOutBack(x, 1.6));
  o += ell(960, 470, 190 * me, 190 * me, ACC) + markSeed(960, 470, 120 * me, PAPER);
  return o + rect(0, 930, W, 150, ACC) + caption(t, 10, PAPER);
}

// ================================ 11 · OUTSIDE: parallax street ================================
function S11(t) {
  let o = bg(PAPER);
  const cam = 900 * (t - D(44));
  const layer = (f, draw) => g(`translate(${f2(-cam * f)} 0)`, draw);
  let far = ''; for (let i = -2; i < 30; i++) { const w = 120 + hash(21, i) * 140, h = 560 + hash(22, i) * 260; far += rect(i * 240, 760 - h, w + 60, h, DIM2); }
  let mid = ''; for (let i = -2; i < 24; i++) { const w = 220 + hash(23, i) * 120, h = 600 + hash(24, i) * 160, x = i * 380; mid += rect(x, 800 - h, w, h, '#BDB8AE'); for (let wy = 800 - h + 30; wy < 760; wy += 60) mid += rect(x + 24, wy, w - 48, 18, '#CFCAC1'); }
  let wall = rect(-400, 260, 6000, 540, '#2A2B2F');
  for (let i = 0; i < 12; i++) {
    const bx = i * 380 + 40, br = BRANDS[i % 4], at = B(44) + (i - 2) * P * 0.5;
    const pe = ring(t - at, 26, 9) * 0.05;
    const bgc = [ACC, SHEET, INK, ACC][i % 4], fg = [INK, INK, ACC, SHEET][i % 4];
    let poster = rect(0, 0, 300, 440, bgc) + br.mark(150, 170, 80, fg === INK && bgc === SHEET ? ACC : fg, bgc === ACC ? PAPER : INK) + txt(br.name, 150, 360, 64, { wght: br.wght, wdth: br.wdth, fill: bgc === INK ? PAPER : bgc === ACC ? PAPER : INK, anchor: 'middle' });
    wall += g(`translate(${bx + 150} ${310 + 220}) scale(${f2(1 + pe)}) translate(-150 -220)`, poster);
  }
  let fore = ''; for (let i = 0; i < 8; i++) { const x = i * 760 + 300; fore += rect(x, 90, 18, 790, INK) + rect(x - 70, 90, 88, 18, INK, 'rx="9"') + rect(x - 82, 100, 40, 14, ACC, 'rx="7"'); }
  o += layer(0.2, far) + layer(0.5, mid) + layer(1, wall) + rect(0, 800, W, 90, '#1A1B1E') + layer(1.8, fore);
  return o + caption(t, 11, INK);
}

// ================================ 12 · MONTAGE: cuts on the eighths ================================
const CUTS = [[ACC, 0], [INK, 1], [PAPER, 2], [ACC, 3], [INK, 0], [PAPER, 1], [ACC, 2], [INK, 3]];
function S12(t) {
  const k = clamp(Math.floor((t - B(48)) / (P / 2)), 0, 7);
  const [bgc, bi] = CUTS[k], br = BRANDS[bi];
  const dt = t - (B(48) + k * P / 2), z = lerp(1.16, 1, eOutExpo(clamp(dt / 0.2)));
  const fg = bgc === PAPER ? INK : PAPER, mk = bgc === ACC ? PAPER : ACC;
  const left = k % 2 === 0;
  let o = bg(bgc);
  const inner = br.mark(left ? 560 : 1360, 470, 170, mk, bgc) + txt(br.name, left ? 820 : 1100, 540, 220, { wght: br.wght, wdth: br.wdth, fill: fg, anchor: left ? 'start' : 'end' });
  return o + g(`translate(960 540) scale(${f2(z)}) translate(-960 -540)`, inner);
}

// ================================ 13–14 · END ================================
function S13(t) {
  let o = bg(INK);
  const word = 'SEEDMARK', size = 150, wd = 112, ww = measure(word, size, 900, wd);
  const gw = 300 + 60 + ww, x0 = 960 - gw / 2;
  let me = land(t, B(52), 0.24, (x) => easeOutBack(x, 1.7));
  for (const b of [54, 56, 58]) me += ring(t - B(b), 26, 8) * 0.12;
  const push = 1 + 0.07 * easeInOutCubic(prog(t, B(52), 30 - B(52)));
  const o0 = o; o = '';
  o += g(`translate(${x0 + 150} 440) scale(${f2(me)}) translate(${-x0 - 150} -440)`, markSeed(x0 + 150, 440, 120, ACC, ACC));
  const we = land(t, B(52) + 0.06, 0.24);
  o += `<clipPath id="ew"><rect x="0" y="${380}" width="${W}" height="130"/></clipPath><g clip-path="url(#ew)">` + txt(word, x0 + 360, 500 + 130 * (1 - we), size, { wdth: wd, fill: PAPER }) + '</g>';
  o += txt(typed(t, 'Brand identity for founders.', B(54) - 0.05, 0.5), x0 + 364, 640, 72, { wght: 600, fill: PAPER });
  o += txt(typed(t, 'Pre-seed to Series A.', B(56) - 0.05, 0.4), x0 + 364, 724, 72, { wght: 600, fill: MUTE });
  o += mono(typed(t, 'now booking 2027', B(58) - 0.05, 0.35), x0 + 368, 820, 50, ACC);
  // a cobalt caret rides each line as it types, then blinks on the beat
  const lines = [['Brand identity for founders.', B(54), 0.5, 640], ['Pre-seed to Series A.', B(56), 0.4, 724]];
  const cur = lines.filter(([, b0]) => t >= b0 - 0.05).pop();
  if (cur && t < B(58) - 0.05) {
    const [str, b0, du, y] = cur, w = measure(typed(t, str, b0 - 0.05, du), 72, 600, 100);
    if (Math.floor((t - b0) / (P / 2)) % 2 === 0 || t < b0 + du) o += rect(x0 + 370 + w, y - 56, 10, 70, ACC);
  }
  const ul = land(t, B(58) + 0.4, 0.3, eOutExpo);
  if (ul > 0) o += rect(x0 + 368, 842, 500 * ul, 6, ACC);
  return o0 + g(`translate(960 540) scale(${f2(push)}) translate(-960 -540)`, o);
}

// ================================ compositor ================================
const SCENES = [S0, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13];
const stage = document.getElementById('stage');
window.seek = (t) => {
  let f = S0;
  SCENES.forEach((fn, bar) => { if (bar > 0 && t >= (bar === 12 ? B(48) : D(4 * bar))) f = fn; });
  let sh = 0; for (const b of [0, 52]) sh += ring(t - B(b), 50, 11) * 10;
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <g transform="translate(${f2(sh * 0.7)} ${f2(sh)})">${f(t)}</g>${grain(W, H, Math.round(t * 60), 0.05)}</svg>`;
};
if (!window.__RENDER__) {
  const t0 = performance.now();
  const loop = () => { window.seek(((performance.now() - t0) / 1000) % 30); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
