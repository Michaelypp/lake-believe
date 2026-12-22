// Photographs after they are taken: small files, captions, the album picture, share text and links.
import { KINDS } from './core/kinds.js';
import { T, num, lang, caption, EN_TITLE, TITLE_COLORS } from './ui/i18n.js';
import { wordsNow, phrase, tiles } from './ui/words.js';

export const albumName = EN_TITLE.toLowerCase().replaceAll(' ', '-');

// Links store a thing as its place in this list, so new kinds only ever go at the end.
const KIND_LIST = Object.keys(KINDS), COLOR_LIST = 'rybwk', COLOR_NAME = { r: 'red', y: 'yellow', b: 'blue', w: 'white', k: 'black' };
const SKIES = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], WEATHERS = ['clear', 'fog', 'upside', 'blink', 'solstice', 'rain', 'wind', 'meteor', 'eyes', 'eclipse', 'slip'];
const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const EMOJI = { red: '🟥', yellow: '🟨', blue: '🟦', white: '⬜', black: '⬛' };

export function makePhoto(canvas, shot, { day, weather, theme, light, fov }) {
  const thumb = document.createElement('canvas'), w = 176, h = Math.round(w * 0.67), s = Math.max(w / canvas.width, h / canvas.height);
  thumb.width = w; thumb.height = h;
  thumb.getContext('2d').drawImage(canvas, (w - canvas.width * s) / 2, (h - canvas.height * s) * 0.55, canvas.width * s, canvas.height * s);
  // a lighter copy, for a week that waits in the browser
  const mini = document.createElement('canvas'), k = Math.min(1, 560 / canvas.width);
  mini.width = Math.round(canvas.width * k); mini.height = Math.round(canvas.height * k);
  mini.getContext('2d').drawImage(canvas, 0, 0, mini.width, mini.height);
  return {
    small: mini.toDataURL('image/jpeg', 0.74),
    url: canvas.toDataURL('image/jpeg', 0.88), thumb: thumb.toDataURL('image/jpeg', 0.8), w: canvas.width, h: canvas.height, day, weather, theme, light, fov: Math.round((fov || 1.3) * 100) / 100,
    total: shot.result.total, pts: shot.result.pts, mult: shot.result.mult, caption: caption(shot.list, shot.result, weather),
    list: shot.list.map((t) => ({ kind: t.kind, color: t.color, angle: t.angle, air: t.air, points: t.points, hatched: t.hatched, flash: t.flash })),
  };
}

export const squares = (p) => p.list.map((t) => (t.kind === 'chameleon' ? '🌈' : EMOJI[t.color] || '⬛')).join('');

export function encode(p) {
  const b = (n) => Math.max(0, Math.min(35, Math.round(n))).toString(36);
  const things = p.list.map((t) => ABC[Math.max(0, KIND_LIST.indexOf(t.kind))] + (COLOR_LIST[Object.values(COLOR_NAME).indexOf(t.color)] || 'k') + b((t.angle + 0.5) * 35) + b((t.air ? 1 : 0) + (t.points < 0 ? 2 : 0))).join('');
  return `p-${SKIES.indexOf(p.theme)}${b(p.light * 35)}${b(WEATHERS.indexOf(p.weather))}-${things}-${Math.round(p.total).toString(36)}`;
}
export function decode(hash) {
  const m = /^#?p-([0-6])([0-9a-z])([0-9a])-((?:[0-9a-zA-Z][rybwk][0-9a-z][0-3]){1,16})-([0-9a-z]{1,8})$/.exec(hash || '');
  if (!m) return null;
  const list = [];
  for (let i = 0; i < m[4].length; i += 4) {
    const kind = KIND_LIST[ABC.indexOf(m[4][i])], f = parseInt(m[4][i + 3], 36);
    if (!kind) return null;
    list.push({ kind, color: COLOR_NAME[m[4][i + 1]], angle: parseInt(m[4][i + 2], 36) / 35 - 0.5, air: !!(f & 1), points: f & 2 ? -1 : 1 });
  }
  return { theme: SKIES[+m[1]], light: parseInt(m[2], 36) / 35, weather: WEATHERS[parseInt(m[3], 36)], list, total: parseInt(m[5], 36) };
}

const PAINT = { red: '#ee4b34', yellow: '#ffcb2b', blue: '#2b62ea', white: '#ffffff' };
export const hues = (word) => (TITLE_COLORS[word] || ['red', 'yellow', 'blue', 'white']).map((c) => PAINT[c]);
/** words in a row, each letter in its own colour with a dark outline; returns the width */
export function paintTitle(x, words, cx, y, size, { face, gap = 0.3, outline = 0.15, show = () => 1, maxWidth = x.canvas.width * 0.91 }) {
  x.font = `900 ${size}px ${face}`; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.lineJoin = 'round';
  const list = [];
  let w = 0;
  for (const word of words) { [...word].forEach((ch, i) => { const cw = x.measureText(ch).width; list.push({ ch, at: w, cw, color: hues(word)[i % hues(word).length] }); w += cw; }); w += size * gap; }
  w -= size * gap;
  const fit = Math.min(1, maxWidth / (w + size * outline));
  x.save(); x.translate(cx, y); x.scale(fit, fit);
  for (const pass of [0, 1]) list.forEach((l, i) => {
    const k = show(i);
    if (k <= 0) return;
    x.save(); x.translate(-w / 2 + l.at + l.cw / 2, -size * 0.36); x.scale(k, k); x.rotate((1 - k) * 0.3);
    if (pass) { x.fillStyle = l.color; x.fillText(l.ch, -l.cw / 2, size * 0.36); } else { x.lineWidth = size * outline; x.strokeStyle = '#17131f'; x.strokeText(l.ch, -l.cw / 2, size * 0.36); }
    x.restore();
  });
  x.restore();
  return w * fit;
}

const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

/** one picture that tells the whole week: 1080 x 1440, made to be posted */
export async function drawAlbum({ photos, score, head, stats, foot }) {
  const W = 1080, H = 1440, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W; c.height = H;
  try { await Promise.all([document.fonts.load('900 40px Round', T().title + '0123'), document.fonts.load('500 30px Hand', '照片')]); } catch { /* system fonts then */ }
  const g = x.createLinearGradient(0, 0, 0, H);
  [[0, '#5b6fc6'], [0.26, '#c98bb6'], [0.44, '#ffb562'], [0.5, '#ffd79a'], [0.505, '#f6b878'], [0.66, '#c587ab'], [1, '#3a3f86']].forEach(([p, col]) => g.addColorStop(p, col));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) { const y = H * 0.505 + 6 + i * i * 0.33, w = 40 + ((i * 97) % 240); x.fillStyle = `rgba(255,240,214,${0.30 - i * 0.005})`; x.fillRect(W / 2 - w / 2 + Math.sin(i * 2.3) * (30 + i * 4), y, w, 2 + i * 0.05); }
  const best = [...photos].sort((a, b) => b.total - a.total), hero = best[0], rest = best.slice(1, 7);
  const print = (im, p, cx, cy, w, h, rot, size) => {
    const pad = w * 0.032, foot_ = size * 2.1;
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.shadowColor = 'rgba(20,10,35,.45)'; x.shadowBlur = 34; x.shadowOffsetY = 14;
    x.fillStyle = '#f8f7f4'; x.fillRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad + foot_);
    x.shadowColor = 'transparent';
    if (im) { const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.55, sw, sh, -w / 2, -h / 2, w, h); }
    x.fillStyle = '#17131f'; x.textBaseline = 'middle';
    x.font = `900 ${size}px Round, "PingFang SC", sans-serif`; x.textAlign = 'right';
    const sc = num(p.total), sw = x.measureText(sc).width;
    x.fillText(sc, w / 2, h / 2 + foot_ * 0.5);
    x.font = `500 ${size}px Hand, "Kaiti SC", KaiTi, serif`; x.textAlign = 'left';
    let cap = p.caption;
    while (cap.length > 2 && x.measureText(cap).width > w - sw - size) cap = cap.slice(0, -2) + '…';
    x.fillText(cap, -w / 2, h / 2 + foot_ * 0.5);
    x.restore();
  };
  // the title in the four colours of the lake
  paintTitle(x, T().title.split(' '), W / 2, 150, 118, { face: 'Round, "PingFang SC", sans-serif' });
  x.fillStyle = '#17131f'; x.textAlign = 'center'; x.font = '900 34px Round, "PingFang SC", sans-serif'; x.fillText(head, W / 2, 210);
  if (hero) {
    const a = hero.w / hero.h, tall = a < 1, bh = tall ? 590 : Math.min(450, 860 / a), bw = bh * a, shown = rest.slice(0, tall ? 3 : 6);
    const [im, ...small] = await Promise.all([hero, ...shown].map((p) => load(p.url)));
    const n = shown.length, rows = Math.ceil(n / 3), y0 = 250 + bh + (tall ? 118 : 122), cw = tall ? 250 : 274, ch = tall ? 250 : 142;
    shown.forEach((p, i) => { const r = Math.floor(i / 3), k = i % 3, inRow = Math.min(3, n - r * 3); print(small[i], p, W / 2 + (k - (inRow - 1) / 2) * (cw + 44), y0 + ch / 2 + r * (ch + 66) + (rows === 1 && !tall ? 60 : 0), cw, ch, (((i * 37) % 7) - 3) * 0.010, 19); });
    print(im, hero, W / 2, 250 + bh / 2, bw, bh, -0.012, 34);
  }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = '900 92px Round, "PingFang SC", sans-serif'; x.lineWidth = 16; x.strokeStyle = '#17131f'; x.strokeText(num(score), W / 2, H - 92); x.fillStyle = '#ffcb2b'; x.fillText(num(score), W / 2, H - 92);
  x.fillStyle = '#ffffff'; x.font = '700 27px Round, "PingFang SC", sans-serif'; x.fillText(stats, W / 2, H - 50);
  x.globalAlpha = 0.8; x.font = '600 20px Round, "PingFang SC", sans-serif'; x.fillText(foot, W / 2, H - 19); x.globalAlpha = 1;
  return c;
}

/** the photographs from one place on foot, as one picture to post: 1080 x 1440 */
export async function drawSlip({ photos, words, head, foot }) {
  const W = 1080, H = 1440, c = document.createElement('canvas'), x = c.getContext('2d'), face = 'Round, "PingFang SC", sans-serif';
  c.width = W; c.height = H;
  try { await Promise.all([document.fonts.load('900 40px Round', T().title + head), document.fonts.load('500 30px Hand', words.join(''))]); } catch { /* system fonts then */ }
  sunset(x, W, H);
  const shots = await Promise.all(photos.map(async (p) => p && { p, im: await load(p.url) })), n = shots.length - 1;
  const print = (s, text, cx, cy, w, h, rot, size) => {
    if (!s?.im) return;
    const pad = w * 0.035, base = size * 2.2, [sx, sy, sw, sh] = s.p.crop, a = w / h, b = sw / sh, cw = b > a ? sh * a : sw, ch = b > a ? sh : sw / a;
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.shadowColor = 'rgba(20,10,35,.45)'; x.shadowBlur = 34; x.shadowOffsetY = 14;
    x.fillStyle = '#f8f7f4'; x.fillRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad + base); x.shadowColor = 'transparent';
    x.drawImage(s.im, sx + (sw - cw) / 2, sy + (sh - ch) / 2, cw, ch, -w / 2, -h / 2, w, h);
    x.fillStyle = '#17131f'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `500 ${size}px Hand, "Kaiti SC", KaiTi, serif`; x.fillText(text, 0, h / 2 + base * 0.5, w);
    x.restore();
  };
  paintTitle(x, T().title.split(' '), W / 2, 146, 112, { face });
  x.fillStyle = '#17131f'; x.textAlign = 'center'; x.font = `900 36px ${face}`; x.fillText(head, W / 2, 206);
  print(shots[0], words[0], W * 0.27, 1160, 400, 312, -0.035, 30); print(shots[1], words[1], W * 0.73, 1160, 400, 312, 0.03, 30);
  print(shots[n], words[n], W / 2, 560, 800, 600, -0.012, 42);
  x.globalAlpha = 0.85; x.fillStyle = '#fff'; x.font = `600 23px ${face}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(foot, W / 2, H - 24); x.globalAlpha = 1;
  return c;
}

/** the whole roll, three strips of four, the way it comes back from the shop: 1080 x 1440 */
export async function drawRoll({ frames, head, sub, foot }) {
  const W = 1080, H = 1440, c = document.createElement('canvas'), x = c.getContext('2d'), face = 'Round, "PingFang SC", sans-serif', ims = await Promise.all(frames.map((f) => (f.pic ? load(f.pic) : null)));
  c.width = W; c.height = H;
  try { await document.fonts.load('900 40px Round', T().title + head + sub + frames.map((f) => f.name).join('') + '0123456789'); } catch { /* system fonts then */ }
  sunset(x, W, H);
  paintTitle(x, T().title.split(' '), W / 2, 150, 112, { face });
  x.fillStyle = '#17131f'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `900 38px ${face}`; x.fillText(head, W / 2, 212);
  const w = 246, h = 198, gap = 16, x0 = (W - w * 4 - gap * 3) / 2, tall = h + 92;
  for (let r = 0; r < 3; r++) {
    const y = 262 + r * (tall + 26);
    x.fillStyle = '#17131f'; x.fillRect(0, y, W, tall);
    x.fillStyle = 'rgba(255,226,190,.88)';
    for (let i = 0; i < 33; i++) for (const e of [y + 11, y + tall - 23]) { x.beginPath(); x.roundRect(8 + i * 33, e, 17, 12, 3); x.fill(); }
    for (let i = 0; i < 4; i++) {
      const k = r * 4 + i, f = frames[k], im = ims[k], X = x0 + i * (w + gap), Y = y + 33;
      x.fillStyle = '#2c2638'; x.fillRect(X, Y, w, h);
      if (im) x.drawImage(im, X, Y, w, h);
      x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = `900 19px ${face}`; x.fillStyle = '#ffb52e'; x.fillText(String(k + 1), X + 2, Y + h + 19);
      const n = x.measureText(String(k + 1) + ' ').width; x.fillStyle = '#f8f7f4'; x.fillText(f.name, X + 4 + n, Y + h + 19, w - n - 74);
      x.textAlign = 'right'; x.fillStyle = '#ffcb2b'; x.fillText('★'.repeat(f.stars || 0), X + w, Y + h + 19);
    }
  }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.font = `900 54px ${face}`; x.lineWidth = 13; x.strokeStyle = '#17131f'; x.strokeText(sub, W / 2, H - 92, W - 80); x.fillStyle = '#ffcb2b'; x.fillText(sub, W / 2, H - 92, W - 80);
  x.globalAlpha = 0.85; x.fillStyle = '#fff'; x.font = `600 23px ${face}`; x.fillText(foot, W / 2, H - 26); x.globalAlpha = 1;
  return c;
}
/** the evening the album pictures are pasted on */
function sunset(x, W, H) {
  const g = x.createLinearGradient(0, 0, 0, H);
  [[0, '#5b6fc6'], [0.26, '#c98bb6'], [0.46, '#ffb562'], [0.54, '#ffd79a'], [0.545, '#f6b878'], [0.7, '#c587ab'], [1, '#3a3f86']].forEach(([p, col]) => g.addColorStop(p, col));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}

/** two photographs of the same thing, one above the other or side by side: 1080 x 1440 */
export async function drawPair({ a, b, words, head, sub, foot }) {
  const W = 1080, H = 1440, c = document.createElement('canvas'), x = c.getContext('2d'), face = 'Round, "PingFang SC", sans-serif', ims = await Promise.all([load(a.url), load(b.url)]);
  c.width = W; c.height = H;
  try { await Promise.all([document.fonts.load('900 40px Round', T().title + head + sub), document.fonts.load('500 30px Hand', words.join(''))]); } catch { /* system fonts then */ }
  sunset(x, W, H);
  const ar = a.w / a.h, tall = ar < 1.05, w = tall ? Math.min(450, 820 * ar) : Math.min(700, 418 * ar), h = w / ar, at = tall ? [[W * 0.27, 740], [W * 0.73, 740]] : [[W / 2, 246 + h / 2], [W / 2, 246 + h * 1.5 + 104]];
  ims.forEach((im, i) => {
    const pad = 24, base = 66;
    x.save(); x.translate(...at[i]); x.rotate(i ? 0.014 : -0.016);
    x.shadowColor = 'rgba(20,10,35,.45)'; x.shadowBlur = 34; x.shadowOffsetY = 14; x.fillStyle = '#f8f7f4'; x.fillRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad + base); x.shadowColor = 'transparent';
    if (im) { const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -w / 2, -h / 2, w, h); }
    x.fillStyle = '#17131f'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '500 33px Hand, "Kaiti SC", KaiTi, serif'; x.fillText(words[i], 0, h / 2 + base / 2);
    x.restore();
  });
  paintTitle(x, T().title.split(' '), W / 2, 140, 104, { face });
  x.fillStyle = '#17131f'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `900 32px ${face}`; x.fillText(sub, W / 2, 196);
  x.font = `900 84px ${face}`; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#17131f'; x.strokeText(head, W / 2, H - 66); x.fillStyle = '#ffcb2b'; x.fillText(head, W / 2, H - 66);
  x.globalAlpha = 0.85; x.fillStyle = '#fff'; x.font = `600 23px ${face}`; x.fillText(foot, W / 2, H - 22); x.globalAlpha = 1;
  return c;
}

/** a photograph of a saying, with room for the answer: 1080 x 1350 */
export async function drawSaying({ photo, id, hide = false, foot }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), face = 'Round, "PingFang SC", sans-serif', w = wordsNow(), im = await load(photo.show || photo.url);
  c.width = W; c.height = H;
  try { await Promise.all([document.fonts.load('900 40px Round', T().title + w.what + phrase(id)), document.fonts.load('500 30px Hand', phrase(id))]); } catch { /* system fonts then */ }
  sunset(x, W, H);
  paintTitle(x, T().title.split(' '), W / 2, 132, 96, { face });
  const pw = 900, ph = 726, px = (W - pw) / 2, py = 190, pad = 26;
  x.save(); x.translate(W / 2, py + ph / 2); x.rotate(-0.012);
  x.shadowColor = 'rgba(20,10,35,.45)'; x.shadowBlur = 34; x.shadowOffsetY = 14; x.fillStyle = '#f8f7f4'; x.fillRect(-pw / 2 - pad, -ph / 2 - pad, pw + pad * 2, ph + pad * 2); x.shadowColor = 'transparent';
  if (im) { const s = Math.max(pw / im.width, ph / im.height), sw = pw / s, sh = ph / s; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -pw / 2, -ph / 2, pw, ph); }
  x.restore();
  // one box for every character, or one for every word as long as the word
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#17131f'; x.font = `900 36px ${face}`; x.fillText(w.what, W / 2, py + ph + 78);
  const zh = lang.id === 'zh', size = zh ? 116 : 64, gap = zh ? 18 : 12, y = py + ph + 128, words = tiles(id);
  x.font = `900 ${zh ? 76 : 34}px ${face}`;
  const wide = words.map((t) => (zh ? size : x.measureText(t).width + 34)), rows = [[]];
  let at = 0; wide.forEach((v, i) => { if (at + v > W - 90) { rows.push([]); at = 0; } rows[rows.length - 1].push(i); at += v + gap; });
  rows.forEach((r, j) => { let X = (W - r.reduce((n, i) => n + wide[i] + gap, -gap)) / 2; for (const i of r) { x.fillStyle = hide ? 'rgba(248,247,244,.30)' : '#f8f7f4'; x.strokeStyle = '#f8f7f4'; x.lineWidth = 5; x.beginPath(); x.roundRect(X, y + j * (size + 12), wide[i], size, 14); x.fill(); x.stroke(); if (!hide) { x.fillStyle = '#17131f'; x.fillText(words[i], X + wide[i] / 2, y + j * (size + 12) + size / 2 + 3); } X += wide[i] + gap; } });
  x.globalAlpha = 0.9; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.font = `600 24px ${face}`; x.fillText(foot, W / 2, H - 28); x.globalAlpha = 1;
  return c;
}

/** save through whatever this page is allowed to use */
export const saveCanvas = async (canvas, name) => save(await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92)), name);
export async function save(blob, name) {
  if (window.host?.save) return window.host.save(blob, name);         // a page around the game may have its own way
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  if (window.top !== window || /MicroMessenger|QQ\/|Weibo|aweme|xhsdiscover|Instagram|FBAN|FBAV/i.test(navigator.userAgent)) return 'no';      // browsers inside other apps can't download; a long press still works
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'saved';
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* older way */ }
  const t = document.createElement('textarea');
  t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
  document.body.append(t); t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  t.remove();
  return ok;
}
