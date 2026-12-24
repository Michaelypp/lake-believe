// The notebook: what Grandma said, what the others asked for, everybody you have met, and the map she drew.
import { words } from './words.js';
import { HOUSES, STAGE, TOWER, TREE, WELL, HOME } from './map.js';
import { fields, PEAK, pathX, SCARECROW } from './country.js';
import { Solids } from './sim.js';
import { FOLK } from './folk.js';
import { LOST } from './lost.js';
import { el, fill } from '../ui/dom.js';
import { save, keep } from '../save.js';
import { lang, T } from '../ui/i18n.js';
import { saveCanvas, save as saveFile } from '../album.js';
import { shoot, filmType } from '../film.js';
import { Reel } from './reel.js';
import { talk, named } from './chat.js';
import { UI_ICON } from '../ui/icons.js';

const TABS = ['said', 'folk', 'chat', 'all', 'found', 'poses', 'map'];

export function notebook(v, page = null) {
  const g = v.g, w = words(), S = v.S, d = save.village; let tab = page || v.page || 'said', sure = false;
  const body = el('div.vpage'), own = S.asks.filter((a) => !a.by), n = own.filter((a) => a.done).length;
  const leaf = (a) => {
    const got = d.done[a.id], shut = a.shut && !got, said = a.by ? w.wish[a.id] : w.asks[a.id][0];
    return el(`figure.vleaf${got ? '' : '.none'}`, el('div.pic', got ? el('img', { src: got.pic, alt: '' }) : null), el('figcaption.hand', { text: shut ? '……' : said }), got && !a.by ? el('p.hand.vafter', { text: w.asks[a.id][1] }) : null, got?.cam ? el('button.vpick.two', { 'aria-label': w.compare, onclick: () => compare(v, a) }, el('i')) : null, !got && !shut && !v.fin.on ? el('button.vpick', { onclick: () => { v.resume(); v.show(a.i); } }, el('i')) : null);
  };
  const face = (id) => { const pic = d.people[id]; return el(`figure.vface${pic ? '' : '.none'}`, pic ? el('img', { src: pic, alt: '' }) : el('div'), el('figcaption', el('b', { text: pic ? v.names()[id] : '？' }), pic && w.held[id] ? el('span.hand', { text: w.held[id] }) : null)); };
  const pages = {
    said: () => [el('div.vleaves', own.map(leaf))],
    folk: () => [el('div.vleaves', S.asks.filter((a) => a.by).map(leaf))],
    all: () => { const ids = Object.keys(w.names), got = ids.filter((id) => d.people[id]).length; return [el('p.vnum', { text: w.people(got, ids.length) }), el('div.vfaces', [...ids].sort((a, b) => !!d.people[b] - !!d.people[a]).map(face))]; },
    found: () => { const l = d.lost || {}, n = LOST.filter((q) => l[q.id]).length; return [el('p.vnum', { text: `${n} / ${LOST.length}` }), el('div.vleaves.vlost', LOST.map((q) => { const p = l[q.id]; return el(`figure.vleaf${p ? '' : '.none'}`, el('div.pic', p && p !== 1 ? el('img', { src: p, alt: '' }) : null), el('figcaption.hand', { text: p ? w.lost[q.id][0] : w.lostYet }), p ? el('p.hand.vafter', { text: w.lost[q.id][1] }) : null); }))]; },
    poses: () => { const l = d.poses || []; return l.length ? [el('div.vleaves.vposes', [...l].reverse().map((q) => el('figure.vleaf', el('div.pic', el('img', { src: q.pic, alt: '' })), el('figcaption.hand', { text: q.line }), el('button.vpick.one', { 'aria-label': q.line, onclick: () => together(v, q, () => turn('poses')) }, el('i')))))] : [el('p.vnum', { text: w.posesNone })]; },
    chat: () => { requestAnimationFrame(() => { const t = body.querySelector('.vthread:last-child'); t?.scrollIntoView({ block: 'nearest' }); }); return [v.chat.page((q) => posted(v, q))]; },
    map: () => { const c = el('canvas.vmap', { role: 'img', 'aria-label': w.tabs.map }); requestAnimationFrame(() => drawMap(c, v)); return [c]; },
  };
  const tabs = TABS.map((k) => el('button.vtab', { onclick: () => turn(k) }, w.tabs[k]));
  const turn = (k) => { tab = v.page = k; tabs.forEach((t, i) => { t.classList.toggle('on', TABS[i] === k); t.setAttribute('aria-pressed', String(TABS[i] === k)); }); const page = body.closest('.vbook'); if (page) page.scrollTop = 0; fill(body, pages[k]()); page?.classList.toggle('onmap', k === 'map'); g.sound.play('swish', { gain: 0.08, wet: 0.3 }); };
  const again = el('button.btn.ghost', { onclick: () => { if (!sure) { sure = true; again.textContent = w.sure; return; } v.restart(); } }, w.restart);
  g.hud.screen(el('div.screen.placeend.book.vbook', el('div.wrap', el('div.vhead', el('h2.hand', { text: w.roll }), el('span.vnum', { text: w.done(n, own.length) })), el('div.vtabs', tabs), body,
    el('div.row.vrow', el('button.btn.main', { onclick: () => v.resume() }, w.resume), el('button.btn.light', { onclick: () => g.screens.settings() }, w.settings), again, el('button.btn.ghost', { onclick: () => { v.leave(); g.toTitle(); } }, w.quit)))));
  turn(tab);
}

/** a photograph that somebody else could take again: on one piece of film, from a place you can walk to */
const quiz = (v, d) => { if (!d.cam || d.first || d.swap) return null; const [x, y, z, yaw, pitch] = d.cam, q = { x, y, z, yaw, pitch, tau: d.tau ?? d.held?.[0]?.[1] }; return q.tau !== undefined && Math.abs(new Solids(v.solid.now).floor(x, z, y + 0.1) - y) < 0.35 ? q : null; };
/** the same place twice, with sixty years between them. Pull the line */
function compare(v, a) {
  const g = v.g, w = words(), d = save.village.done[a.id], box = el('div.vcmp'), then = el('img', { src: d.pic, alt: '' }), now = el('img', { src: d.now || d.pic, alt: '' }), line = el('i'), clip = el('div', then), ask = quiz(v, d); let k = 0.5, close = () => {};
  const put = (x) => { k = Math.max(0, Math.min(1, x)); clip.style.clipPath = `inset(0 ${(1 - k) * 100}% 0 0)`; line.style.left = `${k * 100}%`; };
  fill(box, now, clip, line, el('b.a', { text: w.then }), el('b.b', { text: w.now })); put(0.5);
  const move = (e) => { const r = box.getBoundingClientRect(); put((e.clientX - r.left) / r.width); }; let on = false;
  box.addEventListener('pointerdown', (e) => { e.preventDefault(); on = true; box.setPointerCapture(e.pointerId); move(e); }); box.addEventListener('pointermove', (e) => { if (on || e.pointerType === 'mouse') move(e); }); for (const q of ['pointerup', 'pointercancel']) box.addEventListener(q, () => { on = false; });
  const said = a.by ? [w.wish[a.id]] : [w.asks[a.id][0], w.asks[a.id][1]];
  close = g.screens.sheet(el('div.vtwo', box, el('div', said.map((t, i) => el(`p.hand${i ? '.vafter' : ''}`, { text: t })), el('div.row', el('button.btn.main', { onclick: async () => { const r = await saveCanvas(await card(v, a, k), `huli-${a.id}.jpg`); g.hud.toast(r === 'no' ? w.cantSave : w.saved); } }, w.save), filmType() && d.cam ? el('button.btn.light', { onclick: () => { close(); film(v, a); } }, w.clip) : null, ask ? el('button.btn.light', { onclick: () => g.where.dare(v.again(d, 720)[0].toDataURL('image/jpeg', 0.86), ask) }, w.where.dare) : null, el('button.btn.ghost', { onclick: () => close() }, w.close)))));
  setTimeout(() => { try { const [t, n] = v.again(d, 900); then.src = t.toDataURL('image/jpeg', 0.9); now.src = n.toDataURL('image/jpeg', 0.9); } catch { /* the small ones will do */ } }, 60);
}
/** a picture somebody else has taken of you */
function posted(v, q) {
  const g = v.g, w = words(); let close = () => {}; const shot = el('img', { src: q.pic, alt: '' });
  close = g.screens.sheet(el('div.vtwo.vone', el('div.vcmp', shot), el('div', talk(q).map(([who, t]) => el('p.vsaid', el('b', { text: `${named(who)}${lang.id === 'zh' ? '：' : ': '}` }), t)), el('div.row', el('button.btn.main', { onclick: async () => { const r = await v.chat.share(q); g.hud.toast(r === 'no' ? w.cantSave : w.saved); } }, w.save), el('button.btn.ghost', { onclick: () => close() }, w.close)))));
}
/** you, and somebody from sixty years ago */
function together(v, q, after) {
  const g = v.g, w = words(), l = save.village.poses; let close = () => {};
  close = g.screens.sheet(el('div.vtwo.vone', el('div.vcmp', el('img', { src: q.pic, alt: '' })), el('div', el('p.hand', { text: q.line }), el('div.row', el('button.btn.main', { onclick: async () => { const r = await saveCanvas(await paper(q), 'huli-together.jpg'); g.hud.toast(r === 'no' ? w.cantSave : w.saved); } }, w.save), el('button.btn.ghost', { onclick: () => { l.splice(l.indexOf(q), 1); keep(); close(); after(); } }, w.drop), el('button.btn.ghost', { onclick: () => close() }, w.close)))));
}
async function paper(q) {
  const w = words(), W = 1080, H = 1350, P = 40, S = 1000, c = document.createElement('canvas'), im = new Image(); c.width = W; c.height = H; const x = c.getContext('2d'); im.src = q.pic; await im.decode(); await document.fonts?.load(`400 50px Hand`, q.line).catch(() => {}); x.fillStyle = '#f8f7f4'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(im, P, P, S, S);
  x.fillStyle = '#17131f'; x.textBaseline = 'top'; let size = 52, rows; do { x.font = `${size}px Hand, "Kaiti SC", KaiTi, serif`; rows = ['']; for (const t of (lang.id === 'zh' ? q.line.match(/[^，。]+[，。]?/g) || [q.line] : q.line.split(/(?<= )/))) { if (rows[rows.length - 1] && x.measureText(rows[rows.length - 1] + t).width > S) rows.push(''); rows[rows.length - 1] += t; } } while (rows.length * size * 1.35 > 190 && (size -= 3) > 26); rows.forEach((r, i) => x.fillText(r.trim(), P, P + S + 40 + i * size * 1.35));
  x.fillStyle = '#8d8497'; x.font = '800 24px Round, "PingFang SC", sans-serif'; x.textBaseline = 'alphabetic'; x.fillText(w.fin.by, P, H - 34); x.textAlign = 'right'; x.fillText('michaelypp.github.io/lake-believe', W - P, H - 34); return c;
}
/** the same as a short film. It is watched once while it is being recorded, and then it can be kept */
const film = async (v, a) => { v.lastReel = await showing(v, new Reel(v, a), `huli-${a.id}`) || v.lastReel; };
export async function showing(v, reel, name) {
  const g = v.g, u = T().ui, w = words(), bar = el('i'), row = el('div.row', el('p', { text: w.making })), stage = el('div.reel', reel.canvas); let job = null, url = '', gone = false; await reel.prepare();
  const over = () => { if (g.reel === reel) { g.reel = null; g.filming = false; g.dirty = true; reel.end?.(); } }, hide = () => document.hidden && close();
  const close = g.screens.sheet(el('div.film', el('button.round', { html: UI_ICON.close, 'aria-label': u.close, onclick: () => close() }), stage, el('div.bar', bar), row), () => { gone = true; v.voice.hush(); document.removeEventListener('visibilitychange', hide); job?.stop(); over(); if (url) setTimeout(() => URL.revokeObjectURL(url), 5000); });
  document.addEventListener('visibilitychange', hide); g.reel = reel; g.filming = true;
  job = shoot(reel, g.sound, (k) => { bar.style.width = `${k * 100}%`; }); const out = await job.done; document.removeEventListener('visibilitychange', hide); if (!gone) reel.still(); over(); if (!out || gone) return; url = URL.createObjectURL(out.blob);
  fill(row, el('button.btn.main', { onclick: async () => { const r = await saveFile(out.blob, `${name}.${out.ext}`); if (r !== 'cancel') g.hud.toast(r === 'no' ? u.cantSaveFilm : w.saved); } }, u.filmSave), el('button.btn', { onclick: () => { const q = stage.querySelector('video') || el('video', { src: url, controls: true, playsinline: true, loop: true }); fill(stage, q); q.currentTime = 0; q.play().catch(() => {}); } }, u.filmAgain));
  return out;
}
/** both halves on one card, with what she said */
async function card(v, a, k) {
  const w = words(), d = save.village.done[a.id], [then, now] = v.again(d, 1000), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), P = 40, S = 1000; await document.fonts?.ready;
  x.fillStyle = '#f8f7f4'; x.fillRect(0, 0, W, H); x.drawImage(now, P, P, S, S); const cut = Math.round(S * (k < 0.08 || k > 0.92 ? 0.5 : k)); x.drawImage(then, 0, 0, cut * then.width / S, then.height, P, P, cut, S); x.fillStyle = '#fff'; x.fillRect(P + cut - 3, P, 6, S);
  x.font = '800 26px Round, "PingFang SC", sans-serif'; x.textBaseline = 'top'; for (const [t, X, al] of [[w.then, P + 20, 'left'], [w.now, P + S - 20, 'right']]) { x.textAlign = al; x.shadowColor = 'rgba(10,5,20,.8)'; x.shadowBlur = 10; x.fillStyle = '#fff'; x.fillText(t, X, P + 18); x.shadowBlur = 0; }
  x.fillStyle = '#17131f'; x.textAlign = 'left'; const text = a.by ? w.wish[a.id] : w.asks[a.id][0]; let size = 44, rows; const wrapAt = (q) => { x.font = `${q}px Hand, "Kaiti SC", KaiTi, serif`; const out = []; let r = ''; for (const t of (lang.id === 'zh' ? [...text] : text.split(/(?<= )/))) { if (x.measureText(r + t).width > S && r) { if ('，。？！…”'.includes(t)) { r += t; continue; } out.push(r); r = t; } else r += t; } out.push(r); return out; }; for (; size > 26; size -= 3) { rows = wrapAt(size); if (rows.length * size * 1.4 < 190) break; }
  rows.forEach((r, i) => x.fillText(r.trim(), P, P + S + 34 + i * size * 1.4)); x.fillStyle = '#8d8497'; x.font = '800 24px Round, "PingFang SC", sans-serif'; x.textBaseline = 'alphabetic'; x.fillText(w.fin.by, P, H - 34); x.textAlign = 'right'; x.fillText('michaelypp.github.io/lake-believe', W - P, H - 34);
  return c;
}

/** drawn from memory, sixty years later, with a ball-point pen */
export function drawMap(c, v, o = {}) {
  const w = words(), S = v.S, W = Math.max(o.wide || 0, Math.min(1100, c.clientWidth || 900)), k = Math.min(2, devicePixelRatio || 1), fx = (a) => (a < -48 ? -48 + (a + 48) * 0.55 : a > 56 ? 56 + (a - 56) * 0.55 : a), fz = (b) => (b < -62 ? -62 + (b + 62) * 0.42 : b), x0 = fx(-72), x1 = fx(72), z0 = fz(-152), z1 = 64, H = Math.round(W * (z1 - z0) / (x1 - x0)); c.width = W * k; c.height = H * k; c.style.aspectRatio = `${W} / ${H}`;
  const x = c.getContext('2d'), s = W / (x1 - x0), X = (a) => (fx(a) - x0) * s, Z = (b) => (fz(b) - z0) * s, ink = '#33507e', red = '#d9482f'; x.scale(k, k);
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(80,120,170,.16)'; x.lineWidth = 1; for (let y = 26; y < H; y += 26) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  x.lineCap = x.lineJoin = 'round';
  /** nobody draws a straight line at that age */
  const line = (pts, o = {}) => { x.strokeStyle = o.c || ink; x.lineWidth = o.w || 2; x.beginPath(); pts.forEach(([a, b], i) => { if (!i) { x.moveTo(X(a), Z(b)); return; } const [p, q] = pts[i - 1], n = Math.max(1, Math.round(Math.hypot(a - p, b - q) / 5)); for (let j = 1; j <= n; j++) x.lineTo(X(p + (a - p) * j / n + r() * 0.35), Z(q + (b - q) * j / n + r() * 0.35)); }); if (o.f) { x.fillStyle = o.f; x.fill(); } x.stroke(); };
  const text = (t, a, b, size = 19, col = ink) => { x.fillStyle = col; x.font = `${size}px Hand, "Kaiti SC", KaiTi, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = '#f6f1e4'; x.strokeText(t, X(a), Z(b)); x.fillText(t, X(a), Z(b)); };
  const big = Math.max(12, Math.min(21, W / 50));
  // the fields: she knew whose each of them was, and what grew in it
  for (const f of fields()) {
    const [a, b] = f.c; if (Math.abs(a) > 74 || b < -112 || b > 53 || Math.hypot(a - PEAK.x, b - PEAK.z) < PEAK.r - 2) continue; line([...f.q, f.q[0]], { c: 'rgba(51,80,126,.30)', w: 1.3 });
    for (let i = 0; i < 4; i++) { const u = (i % 2 ? 0.26 : -0.26) + r() * 0.16, t = (i < 2 ? -0.24 : 0.24) + r() * 0.16, p = f.q.reduce((o, q, j) => { const m = [(1 - 2 * u) * (1 - 2 * t), (1 + 2 * u) * (1 - 2 * t), (1 + 2 * u) * (1 + 2 * t), (1 - 2 * u) * (1 + 2 * t)][j] / 4; return [o[0] + q[0] * m, o[1] + q[1] * m]; }, [0, 0]);
      if (f.kind === 'mustard') { x.fillStyle = 'rgba(236,178,30,.75)'; for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(X(p[0]) + r() * 13, Z(p[1]) + r() * 10, 2.1, 0, 7); x.fill(); } } else if (f.kind === 'paddy') line([[p[0] - 1, p[1]], [p[0], p[1] - 0.5], [p[0] + 1, p[1]]], { c: 'rgba(43,98,234,.34)', w: 1.4 }); else for (const d of [-0.5, 0, 0.5]) line([[p[0] + d * 0.4, p[1] + 0.5], [p[0] + d * 1.4, p[1] - 0.7]], { c: 'rgba(77,138,68,.55)', w: 1.4 }); }
  }
  // the hill with the pagoda, much nearer than it was
  line(Array.from({ length: 19 }, (_, i) => { const a = i / 18; return [PEAK.x - 40 + 80 * a, PEAK.z + 40 - 34 * Math.sin(Math.PI * a) ** 1.2]; }), { c: '#4d8a44', w: 2.4 }); line(Array.from({ length: 9 }, (_, i) => [PEAK.x + 22 + 34 * i / 8, PEAK.z + 34 - 14 * Math.sin(Math.PI * i / 8)]), { c: 'rgba(77,138,68,.6)', w: 2 });
  for (let z = -68; z > -108; z -= 3.4) line([[pathX(z) - 1.3, z], [pathX(z) + 1.3, z]], { w: 1.8 });
  { const px = X(PEAK.x), pz = Z(PEAK.z + 6), u = s * 0.95; x.strokeStyle = ink; x.lineWidth = 2.2; for (let i = 0; i < 5; i++) { const q = (2.5 - i * 0.32) * u, y = pz - i * 2.05 * u; x.beginPath(); x.moveTo(px - q * 0.62, y); x.lineTo(px - q * 0.56, y - 1.35 * u); x.moveTo(px + q * 0.62, y); x.lineTo(px + q * 0.56, y - 1.35 * u); x.moveTo(px - q * 1.25, y - 1.25 * u); x.quadraticCurveTo(px - q * 0.7, y - 1.5 * u, px, y - 2.05 * u); x.quadraticCurveTo(px + q * 0.7, y - 1.5 * u, px + q * 1.25, y - 1.25 * u); x.stroke(); } }
  if (save.village.done.straw) { const [a, b] = SCARECROW; line([[a, b + 2.6], [a, b - 1.4]], { w: 2.4 }); line([[a - 2, b], [a + 2, b - 0.2]], { w: 2.4 }); line([[a - 1.3, b - 1.5], [a, b - 2.6], [a + 1.3, b - 1.5], [a - 1.3, b - 1.5]], { c: '#c08a1e', f: '#f6d876', w: 2 }); }
  // the canal, the lanes
  line([[-47, -4.4], [55, -4.4]]); line([[-47, 4.4], [55, 4.4]]); for (let i = 0; i < 22; i++) { const a = -45 + i * 4.6 + r() * 2, b = r() * 6; if (Math.abs(a) < 4) continue; line([[a, b], [a + 0.9, b - 0.5], [a + 1.8, b]], { c: 'rgba(43,98,234,.45)', w: 1.6 }); }
  for (const l of [[[-2.6, 8], [-2.6, 56], [-6, 70]], [[2.6, 8], [2.6, 56], [6, 70]], [[-46, 8.6], [-2.6, 8.6]], [[2.6, 8.6], [54, 8.6]], [[-46, -8.6], [-12, -8.6], [-12, -31], [12, -31], [12, -8.6], [54, -8.6]]]) line(l, { c: 'rgba(51,80,126,.4)', w: 1.4 });
  for (const h of HOUSES) { const a = h.turn * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), P = (p, q) => [h.x + p * cs + q * sn, h.z - p * sn + q * cs], a0 = h.w / 2, b0 = h.d / 2, mine = h.id === 'home'; line([P(-a0, -b0), P(a0, -b0), P(a0, b0), P(-a0, b0), P(-a0, -b0)], { f: mine ? '#fbe0a6' : 'rgba(51,80,126,.10)', w: mine ? 2.8 : 1.8 }); line([P(-a0, 0), P(a0, 0)], { w: 1.2 }); }
  line([[-3, -5.4], [-3, 5.4]], { w: 3 }); line([[3, -5.4], [3, 5.4]], { w: 3 }); for (let i = -4; i < 5; i += 1.6) line([[-3, i], [3, i]], { w: 1.2 });      // the bridge
  line([[-4.4, 50], [-4.4, 47], [4.4, 47], [4.4, 50]], { w: 3.4, c: red }); line([[-6, 46.4], [6, 46.4]], { w: 3, c: red });                                       // the gate
  line([[STAGE[0] - 5, STAGE[1] + 3.7], [STAGE[0] - 5, STAGE[1] - 3.7], [STAGE[0] + 5, STAGE[1] - 3.7], [STAGE[0] + 5, STAGE[1] + 3.7], [STAGE[0] - 5, STAGE[1] + 3.7]], { c: red, f: 'rgba(217,72,47,.12)', w: 2.6 });
  for (const q of [3.4, 2.2]) line(Array.from({ length: 15 }, (_, i) => [TREE[0] + Math.sin(i / 14 * 6.283) * q + r() * 0.8, TREE[1] + Math.cos(i / 14 * 6.283) * q + r() * 0.8]), { c: '#4d8a44', w: 2 });
  line([[TOWER[0] - 2.6, TOWER[1] + 2.6], [TOWER[0] - 2.6, TOWER[1] - 2.6], [TOWER[0] + 2.6, TOWER[1] - 2.6], [TOWER[0] + 2.6, TOWER[1] + 2.6], [TOWER[0] - 2.6, TOWER[1] + 2.6], [TOWER[0], TOWER[1] - 6], [TOWER[0] + 2.6, TOWER[1] + 2.6]], { w: 2.4 });
  line(Array.from({ length: 11 }, (_, i) => [WELL[0] + Math.sin(i / 10 * 6.283) * 1.2, WELL[1] + Math.cos(i / 10 * 6.283) * 1.2]), { w: 2.6 });
  const L = w.places; for (const [t, a, b] of [[L.arch, 0, 53.4], [L.rice, -14.6, 34.6], [L.tea, -16.2, 9.6 + 4], [L.photo, 16.6, 25.4], [L.bridge, 7.6, 0], [L.well, 11.4, -21.6], [L.tree, -7, -27.6], [L.stage, 0, -41.8], [L.tower, 25, -53.4], [L.school, 38, -31.4], [L.home, HOME[0], HOME[1] - 7], [L.canal, 40, 0.4], [L.pagoda, PEAK.x + 11, PEAK.z + 4], [L.fields, -60, -45]]) text(t, a, b, big);
  line([[-1.8, 59.4], [0, 61.6], [1.8, 59.4]], { c: red, w: 2.4 }); text(L.hill, lang.id === 'zh' ? -11 : -14, 60.4, big, red);
  if (o.pins) {      // where the camera stood sixty years ago, where you thought it did, and the way you walked
    const blue = '#2b62ea', dot = (q, col, r, n) => { x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.arc(X(q.x), Z(q.z), big * r, 0, 7); x.stroke(); x.fill(); if (!n) return; x.fillStyle = '#fff'; x.font = `900 ${big * 0.8}px Round, sans-serif`; x.textAlign = 'center'; x.fillText(String(n), X(q.x), Z(q.z) + 1); };
    if (o.track?.length > 1) { x.strokeStyle = 'rgba(43,98,234,.62)'; x.lineWidth = 2.6; x.beginPath(); o.track.forEach(([a, b], i) => (i ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b)))); x.stroke(); }
    x.lineWidth = 2; x.setLineDash([5, 5]); x.strokeStyle = red; for (const { want, got } of o.pins) for (const q of got) { x.beginPath(); x.moveTo(X(q.x), Z(q.z)); x.lineTo(X(want.x), Z(want.z)); x.stroke(); } x.setLineDash([]);
    for (const { want } of o.pins) { const a = X(want.x), b = Z(want.z); x.fillStyle = 'rgba(217,72,47,.20)'; x.beginPath(); x.moveTo(a, b); x.arc(a, b, big * 2.6, want.yaw - Math.PI / 2 - 0.36, want.yaw - Math.PI / 2 + 0.36); x.closePath(); x.fill(); }
    for (const { got } of o.pins) for (const q of got) dot(q, blue, q.n ? 0.58 : 0.34, q.n); for (const { want } of o.pins) dot(want, red, 0.62, want.n);
    return { X, Z, k, W, H };
  }
  // the sentence on the note: somewhere round here, or, once she has said when, exactly here
  const m = v.guide?.goal(); if (m) { const a = X(m.x), b = Z(m.z), q = m.exact ? big * 0.8 : Math.max(big * 1.7, 9 * s); x.fillStyle = 'rgba(255,203,43,.34)'; x.strokeStyle = '#e09a00'; x.lineWidth = 3; if (m.exact) { x.fillRect(a - q, b - q, q * 2, q * 2); for (const i of [-1, 1]) for (const j of [-1, 1]) { x.beginPath(); x.moveTo(a + i * q, b + j * q * 0.35); x.lineTo(a + i * q, b + j * q); x.lineTo(a + i * q * 0.35, b + j * q); x.stroke(); } } else { x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); x.setLineDash([9, 7]); x.stroke(); x.setLineDash([]); } }
  // who is still waiting for something, and you
  if (!v.fin.on) for (const f of FOLK) { if (!f.ask || !save.village.met[f.id] || save.village.done[f.ask]) continue; x.fillStyle = '#ffcb2b'; x.beginPath(); x.arc(X(f.x), Z(f.z), big * 0.62, 0, 7); x.fill(); x.fillStyle = '#17131f'; x.font = `900 ${big * 0.85}px Round, sans-serif`; x.textAlign = 'center'; x.fillText('?', X(f.x), Z(f.z) + 1); }
  x.save(); x.translate(X(S.x), Z(Math.min(61, S.z))); x.rotate(S.yaw); x.fillStyle = red; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -13); x.lineTo(9, 10); x.lineTo(0, 5); x.lineTo(-9, 10); x.closePath(); x.stroke(); x.fill(); x.restore(); text(w.here, Math.min(44, Math.max(-38, S.x)) + (S.z > 56 ? 10 : 0), S.z > 56 ? 57.6 : S.z + 4.4, big * 0.9, red);
  return { X, Z, k, W, H, big };
}
