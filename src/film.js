// The week as a short upright film. One turn of the head per photograph, and every photograph plays the notes of
// what is in it, left to right. Drawn on a canvas in real time while the browser records it, sound included.
import { T, lang, num, englishTitleRows } from './ui/i18n.js';
import { paintTitle } from './album.js';
import { clamp, lerp, smooth, backOut } from './gfx/math.js';

const W = 720, H = 1280, STEP = 860;
const COLOR = { red: '#ee4b34', yellow: '#ffcb2b', blue: '#2b62ea', white: '#f8f7f4', black: '#17131f' };
const FACE = 'Round, "PingFang SC", "Microsoft YaHei", sans-serif', HAND = 'Hand, "Kaiti SC", KaiTi, cursive';
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const box = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };

export class Film {
  /** plates: three empty lakes (morning, afternoon, dusk), album: the finished album picture */
  constructor({ photos, plates, album, sound, foot }) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.x = this.canvas.getContext('2d', { alpha: false });
    this.plates = plates; this.album = album; this.sound = sound; this.foot = foot;
    const best = new Set([...photos].sort((a, b) => b.total - a.total).slice(0, 6));
    this.photos = photos.filter((p) => best.has(p));
    this.hero = this.photos.reduce((a, p) => (p.total > (a?.total ?? -1) ? p : a), null);
    // the cutting: a title, one stop per photograph, the album
    let t = 2.35;
    this.stops = this.photos.map((p, i) => {
      const n = p.list.length, big = p === this.hero, s = { p, i, at: t, notes: p.list.map((q, k) => t + 0.40 + k * 0.115) };
      s.total = t + 0.46 + n * 0.115; s.end = s.total + (big ? 1.05 : 0.62);
      t = s.end;
      return s;
    });
    this.albumAt = t; this.length = t + 3.5;
    this.cues = [];
    const S = sound, cue = (at, f) => this.cues.push({ at, f });
    const zh = lang.id === 'zh';
    this.title = zh ? [[T().title.slice(0, 2)], [T().title.slice(2)]] : englishTitleRows(true);
    const letters = [...this.title.flat().join('')];
    this.beat = zh ? 0.17 : 0.88 / letters.length;
    if (!zh) letters.forEach((_, i) => i % 4 === 1 && cue(0.25 + i * this.beat, () => S.note('bell', S.degree((i + 1) / 2, 7), { gain: 0.24, wet: 0.9 }))); else letters.forEach((_, i) => cue(0.25 + i * this.beat, () => { S.note('bell', S.degree([0, 2, 4, 7][i] ?? 7, 12), { gain: 0.32, wet: 0.9 }); S.play('drip', { gain: 0.25 }); }));
    for (const s of this.stops) {
      cue(s.at - 0.12, () => S.play('swish', { gain: 0.42, rate: 1.05 }));
      cue(s.at + 0.24, () => S.play('shutter', { gain: 0.5, wet: 0.2 }));
      s.p.list.forEach((q, k) => cue(s.notes[k], () => { S.lastEnter = 0; S.enter(q.kind, q.color, k / Math.max(1, s.p.list.length - 1) * 1.4 - 0.7); S.count(k); }));
      cue(s.total, () => S.total(s.p === this.hero ? 0.9 : 0.35));
    }
    cue(this.albumAt - 0.05, () => S.play('whoosh', { gain: 0.35 }));
    cue(this.albumAt + 0.30, () => { S.total(1); S.enough(); });
    this.cues.sort((a, b) => a.at - b.at);
  }

  async prepare() {
    try { await Promise.all([document.fonts.load(`900 60px ${FACE}`, T().title + '0123456789'), document.fonts.load(`500 34px ${HAND}`, T().tagline)]); } catch { /* system fonts */ }
    await Promise.all(this.stops.map(async (s) => { s.im = await load(s.p.url); }));
  }

  /** where the head points, in pixels of lake */
  pan(t) {
    let x = 0;
    for (const s of this.stops) x += STEP * ease((t - s.at + 0.22) / 0.44);
    return x + STEP * ease((t - this.albumAt + 0.2) / 0.4) + t * 7;
  }

  draw(t) {
    const x = this.x, px = this.pan(t), v = Math.abs(px - this.pan(t - 1 / 60)), day = clamp(t / this.albumAt) * (this.plates.length - 1);
    x.globalAlpha = 1;
    // the lake, one plate melting into the next as the sun goes down
    const lay = (im, a, dx) => {
      if (!im || a <= 0) return;
      const s = H / im.height, w = im.width * s; let u = -((px + dx) * 0.42 % (w * 2));
      x.globalAlpha = a;
      for (let k = 0; u < W; k++, u += w) { if (u + w < 0) continue; if (k % 2) { x.save(); x.translate(u + w, 0); x.scale(-1, 1); x.drawImage(im, 0, 0, w, H); x.restore(); } else x.drawImage(im, u, 0, w, H); }
    };
    const i0 = Math.min(this.plates.length - 1, Math.floor(day));
    lay(this.plates[i0], 1, 0); lay(this.plates[i0 + 1], day - i0, 0);
    if (v > 6) for (const k of [0.5, 1, 1.6]) lay(this.plates[day - i0 > 0.5 ? i0 + 1 : i0] || this.plates[i0], 0.30, v * k * 2.2);
    x.globalAlpha = 1;
    for (const s of this.stops) this.stop(s, t, (s.i + 1) * STEP - (px - t * 7));
    if (t < 2.7) this.head(t, -(px - t * 7));
    if (t > this.albumAt - 0.3) this.tail(t);
    // eyes open at the start
    const lid = 1 - ease((t - 0.02) / 0.5), end = ease((t - this.length + 0.42) / 0.4), k = Math.max(lid, end);
    if (k > 0) { x.fillStyle = '#17131f'; for (const d of [-1, 1]) { x.beginPath(); x.ellipse(W / 2, H / 2 + d * lerp(H * 1.32, H * 0.62, k), W * 1.5, H * 0.64, 0, 0, 7); x.fill(); } if (k > 0.96) x.fillRect(0, 0, W, H); }
  }

  words(text, x, y, size, fill, { stroke = '#17131f', weight = 0.17, align = 'center', face = FACE, bold = 900 } = {}) {
    const c = this.x;
    c.font = `${bold} ${size}px ${face}`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    if (stroke) { c.lineWidth = size * weight; c.strokeStyle = stroke; c.strokeText(text, x, y); }
    c.fillStyle = fill; c.fillText(text, x, y);
  }

  head(t, dx) {
    const x = this.x, zh = lang.id === 'zh';
    let n = 0;
    this.title.forEach((words, r) => {
      const first = n;
      n += words.join('').length;
      const show = (i) => { const a = (t - 0.25 - (first + i) * this.beat) / 0.42; return a <= 0 ? 0 : a < 1 ? backOut(a, 2.4) : 1; };
      paintTitle(x, words, W / 2 + dx, zh ? 470 + r * 262 : [366, 574, 714][r], zh ? 250 : [132, 216, 122][r], { face: FACE, outline: 0.14, show });
    });
    const a = ease((t - 0.25 - n * this.beat - 0.1) / 0.35);
    if (a > 0) { x.globalAlpha = a; const L = this.lines(T().tagline, W - 120, 38); L.forEach((l, i) => this.words(l, W / 2 + dx, (zh ? 890 : 850) + i * 54, 40, '#ffffff', { weight: 0.24, bold: 800 })); x.globalAlpha = 1; }
  }

  lines(text, room, size) {
    const x = this.x, parts = lang.id === 'zh' ? text.match(/[^，。]+[，。]?/g) : text.split(' ').map((w) => w + ' '), out = [''];
    x.font = `800 ${size}px ${FACE}`;
    for (const p of parts) { if (out[out.length - 1] && x.measureText(out[out.length - 1] + p).width > room) out.push(''); out[out.length - 1] += p; }
    return out.map((l) => l.trim());
  }

  stop(s, t, dx) {
    if (dx < -W * 1.2 || dx > W * 1.2) return;
    const x = this.x, p = s.p, a = p.w / p.h, w = Math.min(612, 760 * a), h = w / a, top = 590 - h / 2 - 66, age = t - s.at, land = clamp((age - 0.02) / 0.34), k = land < 1 ? lerp(1.16, 1, backOut(land, 1.6)) : 1;
    x.save();
    x.translate(W / 2 + dx, top + h / 2); x.rotate((s.i % 2 ? 0.018 : -0.022) + (1 - land) * 0.05); x.scale(k, k);
    x.shadowColor = 'rgba(20,10,35,.5)'; x.shadowBlur = 46; x.shadowOffsetY = 20;
    x.fillStyle = '#f8f7f4'; box(x, -w / 2 - 20, -h / 2 - 20, w + 40, h + 104, 8); x.fill();
    x.shadowColor = 'transparent';
    if (s.im) x.drawImage(s.im, -w / 2, -h / 2, w, h);
    // what is in it lights up as it sounds
    p.list.forEach((q, i) => {
      const e = t - s.notes[i];
      if (e < 0 || e > 0.6) return;
      const f = p.fov || 1.3, cx = Math.tan(clamp(q.angle, -0.5, 0.5) * f) / Math.tan(f / 2) * w / 2, r = 18 + e * 190;
      x.save(); box(x, -w / 2, -h / 2, w, h, 0); x.clip();
      x.globalAlpha = (1 - e / 0.6) * 0.95; x.lineWidth = 9 * (1 - e / 0.6) + 1.5; x.strokeStyle = q.color === 'white' ? '#ffffff' : COLOR[q.color] || '#ffffff';
      x.beginPath(); x.ellipse(cx, h * 0.17, r, r, 0, 0, 7); x.stroke();
      x.restore();
    });
    if (age < 0.5 && age > 0.2) { x.globalAlpha = (0.5 - age) / 0.3 * 0.9; x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h); x.globalAlpha = 1; }
    x.textBaseline = 'alphabetic'; x.fillStyle = '#17131f';
    x.font = `500 38px ${HAND}`; x.textAlign = 'left';
    let cap = p.caption; const room = w - 12; while (cap.length > 2 && x.measureText(cap).width > room) cap = cap.replace(/…$/, '').slice(0, -1) + '…';
    x.fillText(cap, -w / 2 + 4, h / 2 + 57);
    x.restore();
    // the same photograph as squares, one for each note
    const n = p.list.length, g = Math.min(66, 560 / n), y = top + h + 150;
    p.list.forEach((q, i) => {
      const e = t - s.notes[i], on = clamp(e / 0.16), z = (g - 12) * (e < 0 ? 0.42 : lerp(1.5, 1, ease(on))), cx = W / 2 + dx + (i - (n - 1) / 2) * g;
      x.globalAlpha = e < 0 ? 0.55 : 1;
      if (q.kind === 'chameleon' && e >= 0) { const r = x.createLinearGradient(cx - z / 2, 0, cx + z / 2, 0); [COLOR.red, COLOR.yellow, COLOR.blue].forEach((c, k) => r.addColorStop(k / 2, c)); x.fillStyle = r; } else x.fillStyle = e < 0 ? '#ffffff' : COLOR[q.color] || COLOR.black;
      box(x, cx - z / 2, y - z / 2, z, z, 11); x.fill();
      if (e >= 0) { x.lineWidth = 5; x.strokeStyle = '#17131f'; x.stroke(); }
    });
    x.globalAlpha = 1;
    // and what it was worth, slammed down like in the game
    const b = t - s.total;
    if (b > 0) {
      const z = b < 0.3 ? lerp(2, 1, backOut(clamp(b / 0.3), 1.7)) : 1, big = p === this.hero;
      x.save(); x.translate(W / 2 + dx, y + 168); x.scale(z, z); x.globalAlpha = clamp(b / 0.1);
      this.words(num(p.total), 0, 46, big ? 176 : 132, big ? COLOR.yellow : '#ffffff', { weight: 0.15 });
      x.restore(); x.globalAlpha = 1;
    }
  }

  tail(t) {
    const x = this.x, e = t - this.albumAt, k = clamp((e - 0.02) / 0.45);
    if (k <= 0) return;
    x.globalAlpha = 0.42 * k; x.fillStyle = '#17131f'; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
    const w = 660, h = w * this.album.height / this.album.width, s = lerp(1.5, 1, backOut(k, 1.5)) + e * 0.006;
    x.save(); x.translate(W / 2, 560); x.scale(s, s); x.rotate((1 - k) * -0.12 - 0.008); x.globalAlpha = Math.min(1, k * 2);
    x.shadowColor = 'rgba(20,10,35,.6)'; x.shadowBlur = 50; x.shadowOffsetY = 22; x.fillStyle = '#000'; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent';
    x.drawImage(this.album, -w / 2, -h / 2, w, h);
    x.restore(); x.globalAlpha = 1;
    const a = ease((e - 0.7) / 0.4);
    if (a > 0) { x.globalAlpha = a; this.lines(T().tagline, W - 100, 38).forEach((l, i) => this.words(l, W / 2, 1092 + i * 50, 38, '#ffffff', { weight: 0.24, bold: 800 })); if (this.foot) this.words(this.foot, W / 2, 1222, 27, '#ffcb2b', { weight: 0.26, bold: 800 }); x.globalAlpha = 1; }
  }
}

const TYPES = ['video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1.42e01f,mp4a.40.2', 'video/mp4;codecs=avc1.42e01f,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const filmType = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || '');

/** plays the film once and records it; onTime(0..1). Resolves with { blob, ext }, or null if it was stopped */
export function shoot(film, sound, onTime) {
  const type = filmType(), stream = film.canvas.captureStream(30), tap = sound.tap?.();
  if (tap) for (const a of tap.stream.getAudioTracks()) stream.addTrack(a);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 7e6, audioBitsPerSecond: 160e3 }), parts = [];
  let stop = () => {};
  const done = new Promise((resolve) => {
    let over = false, t0 = 0, i = 0;
    const now = () => performance.now() / 1000;
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = () => { tap?.end(); stream.getTracks().forEach((k) => k.stop()); resolve(over ? null : { blob: new Blob(parts, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' }); };
    stop = () => { if (rec.state !== 'inactive') { over = true; rec.stop(); } };
    const frame = () => {
      if (rec.state === 'inactive') return;
      const t = now() - t0;
      while (i < film.cues.length && film.cues[i].at <= t) film.cues[i++].f();
      film.draw(Math.min(t, film.length)); onTime?.(clamp(t / film.length));
      if (t >= film.length + 0.12) { rec.stop(); return; }
      requestAnimationFrame(frame);
    };
    film.draw(0);
    rec.start(1000);
    t0 = now();
    requestAnimationFrame(frame);
  });
  return { done, stop: () => stop() };
}
