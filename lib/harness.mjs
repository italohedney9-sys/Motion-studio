// Shared harness: serves the project over HTTP, opens a film in render mode with
// the contract enforced, and exposes frame(t) -> PNG buffer.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wav': 'audio/wav' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

// Runs before any film code. Anything time-based or random that is not seek(t) is an error.
const GUARD = `
  window.__RENDER__ = true;
  const ban = (n) => function () { throw new Error('render contract: ' + n + ' is banned in render mode'); };
  window.requestAnimationFrame = ban('requestAnimationFrame');
  window.setTimeout = ban('setTimeout');
  window.setInterval = ban('setInterval');
  Math.random = ban('Math.random (use lib/rand.js mulberry32)');
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    document.head.appendChild(s);
  });
`;

export async function openFilm(filmDir) {
  const dir = path.resolve(filmDir);
  if (!fs.existsSync(path.join(dir, 'index.html'))) throw new Error(`no index.html in ${dir}`);
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/${path.relative(ROOT, dir)}/index.html?render=1`;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  // Probe size first with a default viewport, then reopen at the film's size.
  let page = await browser.newPage();
  await page.addInitScript(GUARD);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push('request failed: ' + r.url()));
  page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('/favicon.ico') && errors.push(r.status() + ' ' + r.url()));
  page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()));
  await page.goto(url, { waitUntil: 'load' });
  // Poll from Node: Playwright's waitForFunction uses rAF, which the guard bans.
  for (let i = 0; ; i++) {
    if (await page.evaluate(() => typeof window.seek === 'function' && window.DURATION > 0)) break;
    if (i > 300) throw new Error('film never defined seek()/DURATION' + (errors.length ? ': ' + errors.join('; ') : ''));
    await new Promise((r) => setTimeout(r, 50));
  }
  const meta = await page.evaluate(() => ({ W: window.W || 1080, H: window.H || 1920, FPS: window.FPS || 30, DURATION: window.DURATION }));
  await page.setViewportSize({ width: meta.W, height: meta.H });
  await page.evaluate(() => document.fonts.ready);
  const frame = async (t) => {
    try { await page.evaluate((t) => window.seek(t), t); }
    catch (e) { const msg = e.message.split('\n')[0].replace(/^page\.evaluate: (Error: )?/, ''); console.error(`✗ seek(${t.toFixed(3)}) threw: ${msg}`); process.exit(2); }
    return page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: meta.W, height: meta.H } });
  };
  const close = async () => { await browser.close(); srv.close(); };
  return { ...meta, dir, frame, errors, close, page };
}
