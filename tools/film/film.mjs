// Films the trailer: the game plays the storyboard in scenes.js one frame at a time, a second pass writes the sound.
//   npm i puppeteer-core   (needs Chrome and ffmpeg)
//   node tools/film/film.mjs --lang en --size 1920x1080 --out trailer-en.mp4
//   --plain    without words        --village    the village under the lake (--short: half of it)    --where    where was this taken?    --stay    nobody leaves        --days    the seven days
//   --scenes hook,photo    only these       --stills 1.2,3.4    just these moments as pictures       --silent    no sound
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn, execFileSync } from 'child_process';
import puppeteer from 'puppeteer-core';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
const root = path.resolve(new URL('../..', import.meta.url).pathname), [w, h] = arg('size', '1280x720').split('x').map(Number), fps = +arg('fps', 30), lang = arg('lang', 'zh');
const phone = h > w, k = phone ? w / 540 : 1;                       // upright films are shot on a phone-sized screen, at double density
const out = arg('out', 'trailer.mp4'), tmp = arg('tmp', path.join(process.env.TMPDIR || '/tmp', `film-${lang}-${w}x${h}`)), crf = arg('crf', '16');
fs.mkdirSync(tmp, { recursive: true });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((d) => server.listen(0, '127.0.0.1', d));
const url = `http://127.0.0.1:${server.address().port}/index.html`, clock = fs.readFileSync(new URL('./clock.js', import.meta.url), 'utf8');

async function open() {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: Math.round(w / k), height: Math.round(h / k), deviceScaleFactor: k });
  await p.evaluateOnNewDocument(clock);
  await p.evaluateOnNewDocument((l) => localStorage.setItem('lake-believe.v1', JSON.stringify({ tutored: true, lookTold: true, best: 0, seenKinds: new Proxy({}, {}), set: { music: true, sfx: true, voice: false, sens: 1, lang: l, calm: false, gyro: false } })), lang);
  p.on('pageerror', (e) => console.error('page error:', e.message));
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForFunction('window.game && game.state === "title" && game.R.whole && game.sound.ready', { timeout: 120000 });
  if (arg('village', false) || arg('where', false) || arg('stay', false)) { await p.evaluate(async ([short, where, stay]) => { await document.fonts.load('900 60px Round', '看着它'); await document.fonts.load('400 60px Hand', '猫'); const m = await import('/tools/film/village.js'); window.film = { ...m, TRAILER: stay ? m.STAY : where ? m.WHERE : short ? m.SHORT : m.TRAILER }; window.D = new m.Director(game); await D.ready(); }, [!!arg('short', false), !!arg('where', false), !!arg('stay', false)]); await p.evaluate((n) => { D.lines = n; }, 16); if (arg('plain', false)) await p.evaluate(() => { D.plain = true; }); return { b, p }; }
  await p.evaluate(async (days) => { await document.fonts.load('900 60px Round', '看着它'); await document.fonts.load('500 30px Hand', '猫'); const m = await import('/tools/film/scenes.js'), f = await import('/tools/film/onfoot.js'); window.film = { ...m, TRAILER: days ? m.TRAILER : f.ONFOOT }; for (const k in game.R.meshes) window.game.hud && (await import('/src/save.js')).save && ((await import('/src/save.js')).save.seenKinds[k] = 1); window.D = new m.Director(game); }, !!arg('days', false));
  if (arg('plain', false)) await p.evaluate(() => { D.plain = true; });
  return { b, p };
}
const names = arg('scenes', '') ? arg('scenes').split(',') : null;

async function picture(name, i) {
  const { b, p } = await open(), file = path.join(tmp, `${String(i).padStart(2, '0')}-${name}.mp4`), part = file.replace('.mp4', '.part.mp4');
  const frames = await p.evaluate((n, fps) => Math.round(film.SCENES[n].beats * film.BEAT * fps), name, fps);
  await p.evaluate((n) => { __clock.start(); __clock.seed(100 + n.length * 7); film.SCENES[n].run(D).catch((e) => queueMicrotask(() => { throw e; })); }, name);
  const at = arg('stills', '') ? String(arg('stills')).split(',').map((s) => Math.round(+s * fps)) : null;
  const ff = at ? null : spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-vf', 'scale=in_range=full:out_range=tv', part], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let k = 0; k < frames; k++) {
    if (at) await p.evaluate((skip) => { window.__skip = skip; }, !at.includes(k));      // nothing is drawn that nobody will look at
    await p.evaluate((ms) => __clock.step(ms), 1000 / fps);
    if (at) { if (at.includes(k)) { const f = path.join(tmp, `${name}-${(k / fps).toFixed(1)}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 92 }); console.log(f); } if (k > Math.max(...at)) break; continue; }
    const shot = await p.screenshot({ type: 'jpeg', quality: 92, optimizeForSpeed: true });
    if (!ff.stdin.write(shot)) await new Promise((d) => ff.stdin.once('drain', d));
  }
  await b.close();
  if (at) return null;
  ff.stdin.end();
  const code = await new Promise((d) => ff.on('close', d));
  if (code) throw new Error('ffmpeg ' + code);
  fs.renameSync(part, file);
  console.log(`${name}: ${frames} frames, ${((Date.now() - t0) / frames).toFixed(0)} ms each`);
  return file;
}

/** the same storyboard again with nothing drawn, every sound placed at its exact time */
async function sound(list) {
  const { b, p } = await open(), file = path.join(tmp, 'sound.wav');
  const b64 = await p.evaluate(async (list, fps) => {
    const C = __clock, sr = 44100, F = list.map((n) => Math.round(film.SCENES[n].beats * film.BEAT * fps)), total = F.reduce((a, x) => a + x, 0), dt = 1 / fps;
    const off = new OfflineAudioContext(2, Math.ceil((total * dt + 0.05) * sr), sr), go = off.resume.bind(off);
    off.resume = async () => {}; Object.defineProperty(off, 'state', { get: () => 'running' });
    window.AudioContext = function () { return off; };
    game.sound.unlock();
    game.draw = () => {}; window.__blind = true;
    const blank = document.createElement('canvas'); blank.width = 64; blank.height = 36; game.capture = () => blank;
    C.start();
    let at = 0, scene = -1, first = 0;
    const tick = async (k) => {
      if (k >= total) return;
      if (scene < 0 || k >= first + F[scene]) { first = scene < 0 ? 0 : first + F[scene]; scene++; C.timers.clear(); C.seed(100 + list[scene].length * 7); film.SCENES[list[scene]].run(D); }
      const beat = (k - first) * dt / film.BEAT, q = beat * 4;
      if (Math.abs(q - Math.round(q)) < dt / film.BEAT * 2 - 1e-6 && Math.round(q) !== at) { at = Math.round(q); film.pulse(game.sound, list[scene], at / 4); }
      await C.step(dt * 1000);
    };
    for (let k = 1; k < total; k++) off.suspend(k * dt).then(async () => { try { await tick(k); } catch (e) { console.error(e); } go(); });
    await tick(0);
    const buf = await off.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), n = buf.length, v = new DataView(new ArrayBuffer(44 + n * 4));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    const a = new Uint8Array(v.buffer); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768));
    return btoa(s);
  }, list, fps);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  await b.close();
  return file;
}

const { b: b0, p: p0 } = await open(), all = names || (await p0.evaluate(() => film.TRAILER));
await b0.close();
if (arg('sound-only', false)) { console.log(await sound(all)); server.close(); process.exit(0); }
const todo = all.map((n, i) => [n, i]), files = [];
const worker = async () => { for (;;) { const j = todo.shift(); if (!j) return; const f = path.join(tmp, `${String(j[1]).padStart(2, '0')}-${j[0]}.mp4`); files[j[1]] = arg('keep', false) && fs.existsSync(f) ? f : await picture(...j); } };
await Promise.all([worker(), worker()]);
if (!arg('stills', '')) {
  fs.writeFileSync(path.join(tmp, 'list.txt'), files.map((f) => `file '${f}'`).join('\n'));
  const silent = path.join(tmp, 'silent.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', silent]);
  if (arg('silent', false)) fs.copyFileSync(silent, out);
  else { const wav = await sound(all); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'highpass=f=45,loudnorm=I=-15:TP=-1.2:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out]); }
  console.log('film:', out);
}
server.close();
