// Full render: every frame via seek(t) -> H.264 yuv420p CRF 16, audio at -14 LUFS.
// Usage: node render.mjs films/<name> [--from s] [--to s] [--out file.mp4]
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { openFilm } from './lib/harness.mjs';

const dir = process.argv[2];
const opt = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const film = await openFilm(dir);
const from = +opt('--from', 0), to = +opt('--to', film.DURATION);
const out = path.resolve(opt('--out', path.join(film.dir, 'out.mp4')));
const n0 = Math.round(from * film.FPS), n1 = Math.round(to * film.FPS);

// Audio: two-pass loudnorm to -14 LUFS, true peak -1 dBTP.
let audio = null;
const wav = path.join(film.dir, 'audio.wav');
if (fs.existsSync(wav)) {
  const run = (args) => new Promise((res, rej) => { const p = spawn('ffmpeg', args); let e = ''; p.stderr.on('data', (d) => (e += d)); p.on('close', (c) => (c ? rej(new Error(e)) : res(e))); });
  // Gain + true-peak limiter, iterated: linear loudnorm cannot reach -14 on punchy material.
  const measure = async (f) => { const e = await run(['-hide_banner', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-']); return +e.match(/I:\s+(-?[\d.]+) LUFS/g).pop().match(/-?[\d.]+/)[0]; };
  audio = path.join(film.dir, 'audio.norm.wav');
  let gain = -14 - (await measure(wav)), I;
  for (let k = 0; k < 4; k++) {
    await run(['-hide_banner', '-y', '-i', wav, '-af', `aresample=192000,volume=${gain.toFixed(3)}dB,alimiter=limit=${Math.pow(10, -1.5 / 20).toFixed(4)}:attack=1:release=60:level=false,aresample=48000`, '-c:a', 'pcm_f32le', audio]);
    I = await measure(audio); if (Math.abs(I + 14) < 0.3) break; gain += -14 - I;
  }
  console.log(`audio: ${I.toFixed(1)} LUFS integrated, limited to -1.5 dBTP`);
}

const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(film.FPS), '-i', '-'];
if (audio) args.push('-ss', String(from), '-t', String(to - from), '-i', audio);
args.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(film.FPS));
if (audio) args.push('-c:a', 'aac', '-b:a', '256k', '-shortest');
args.push('-movflags', '+faststart', out);
const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error('ffmpeg exit ' + c)) : res())));

const t0 = Date.now();
for (let i = n0; i < n1; i++) {
  const png = await film.frame(i / film.FPS);
  if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
  if ((i - n0) % film.FPS === 0) process.stdout.write(`\rframe ${i - n0}/${n1 - n0}  ${((i - n0) / ((Date.now() - t0) / 1000 || 1)).toFixed(1)} fps`);
}
ff.stdin.end();
await done;
const errors = film.errors;
await film.close();
console.log(`\n✓ ${out}  (${n1 - n0} frames, ${film.W}x${film.H}@${film.FPS}, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
if (audio) {
  const r = await new Promise((res) => { const p = spawn('ffmpeg', ['-hide_banner', '-i', out, '-af', 'ebur128', '-f', 'null', '-']); let e = ''; p.stderr.on('data', (d) => (e += d)); p.on('close', () => res(e)); });
  console.log('  loudness: ' + (r.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop());
}
if (errors.length) { console.log('✗ page errors:\n  ' + [...new Set(errors)].join('\n  ')); process.exitCode = 1; }
