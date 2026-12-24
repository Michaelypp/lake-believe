// What you hold in front of your eyes in the village: the finder with its film, her sentence with its lights,
// the photograph that holds, and her voice on the phone.
import { el, fill, phrases, restart, letters } from '../ui/dom.js';
import { UI_ICON } from '../ui/icons.js';
import { words } from './words.js';
import { DAY, HOUR, clock } from './paths.js';

const CARRY = { pear: '<svg viewBox="0 0 48 48"><path d="M24 10c4 0 5.600 3.400 6.600 7.600 1.200 4.800 6.400 7 6.400 14 0 7-5.800 11.400-13 11.400S11 38.600 11 31.600c0-7 5.200-9.200 6.400-14C18.400 13.400 20 10 24 10z" fill="#d9d25a"/><path d="M17 26c-2.600 3-3 7-1 10" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M24 11c0-3 .6-5 2-7" stroke="#6b4a2b" stroke-width="2.600" stroke-linecap="round" fill="none"/><path d="M26 7c4-4 9-3 11-1-3 4-8 4-11 1z" fill="#7ba34a"/></svg>' };

export class TownHud {
  constructor(hud, g) {
    this.h = hud; this.g = g;
    this.time = el('span.vtime'); this.marks = el('div.vmarks'); this.note = el('div.vnote');
    this.needle = el('i.vneedle'); this.ticks = Array.from({ length: 17 }, (_, i) => el(`i${i % 3 === 0 ? '.big' : ''}`, { style: { left: `${i / 16 * 100}%` } }, i % 3 === 0 ? el('b', { text: String(i + 6) }) : null));
    this.first_ = el('i.vneedle.vfirst'); this.sun = el('i.vsun'); this.lit_ = el('i.vband'); this.strip = el('div.vstrip', { 'aria-hidden': 'true' }, el('div.vrule', this.lit_, this.ticks, this.first_, this.sun, this.needle));
    this.layer_ = el('button.vlayer', { onclick: () => this.onLayer?.() }, el('b', { text: 'X' }), el('i'), el('span'));
    this.who_ = el('div.vwho.hand'); this.finder = el('div.vfinder', el('i.vgrid'), this.marks, this.who_, this.note, el('div.vtop', this.time), this.strip);
    this.slip = el('button.vslip.hand', { onclick: () => this.onTurn?.(1) }); this.query = el('button.vask', { onclick: () => this.onAsk?.() }, '?'); this.way = el('div.vway', el('i'), el('span')); this.goal_ = el('div.vgoal', { 'aria-hidden': 'true' }, el('b', el('i'), el('span'))); this.box = el('div.vbox', el('div.vpad', this.slip, this.query), this.way);
    this.talk = el('div.vtalk'); this.said = []; this.flags_ = [];
    this.last = el('div.vlast');
    this.tip = el('div.vtip', { role: 'status' }); this.found_ = el('div.vfound', { role: 'status' }); this.poseb = el('button.vposeb', { onclick: () => this.onPose?.() }, el('b', { text: 'V' }), el('span')); this.three = el('div.vthree', { 'aria-hidden': 'true' }); this.posed_ = el('div.vposed'); this.wet_ = el('div.vwet', { 'aria-hidden': 'true' }); this.ping_ = el('button.vping', { onclick: () => this.onGroup?.() }); this.badge_ = el('b.vbadge', { 'aria-hidden': 'true' }); this.carry_ = el('div.vcarry');
    this.voice = el('div.voice.phone', el('i', el('img', { alt: '' })), el('p.hand', { role: 'status' }));
    this.pause = el('button.round.halt', { html: UI_ICON.pause, onclick: () => this.onPause?.() });
    this.down = el('button.round.vdown', { html: UI_ICON.close, onclick: () => this.onDown?.() });
    this.ring = el('div.stick', el('i'));
    this.pool = [];
    // the film can be pulled with a finger, or the mouse when it is free
    let id = null, x0 = 0; const S = this.strip;
    S.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; x0 = e.clientX; S.setPointerCapture(id); });
    S.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; this.onFilm?.((e.clientX - x0) / S.getBoundingClientRect().width * DAY); x0 = e.clientX; });
    for (const k of ['pointerup', 'pointercancel']) S.addEventListener(k, () => { id = null; });
  }
  show(town) {
    this.t = town; this.voice.querySelector('img').src = this.g.icon('granny', 'blue');
    this.pause.setAttribute('aria-label', words().book); this.down.setAttribute('aria-label', words().close); this.query.setAttribute('aria-label', words().askHer);
    this.h.over.append(this.wet_, this.carry_, this.goal_, this.talk, this.finder, this.box, this.last, this.tip, this.found_, this.three, this.posed_, this.voice); this.h.root.append(this.poseb, this.layer_); this.layered = null; this.layer(0); this.ghost(null); this.poseb.lastChild.textContent = words().pose; this.posing(false); fill(this.posed_); this.bubbles([]); this.flags([]); this.here(''); this.goal(null); this.band(null); fill(this.last); this.none(); this.h.root.append(this.pause, this.down, this.ring, this.ping_); this.pause.append(this.badge_); this.ping(null);
    this.stick(null); this.say(''); this.hint(''); this.lit = '';
  }
  hide() { this.sum(null); fill(this.wet_); this.mail_?.remove(); this.mail_ = null; for (const n of [this.wet_, this.carry_, this.goal_, this.talk, this.finder, this.box, this.last, this.tip, this.found_, this.three, this.posed_, this.poseb, this.layer_, this.voice, this.pause, this.down, this.ring, this.ping_]) n.remove(); }

  /** e: how far up the camera is, 0 to 1. rect: where the picture stands, in the picture's own measure from the lower left */
  raise(e, rect) {
    const f = this.finder;
    if (e !== this.e) { this.e = e; f.classList.toggle('up', e > 0.02); f.style.opacity = String(Math.min(1, e * 1.6)); }
    const key = rect.map((v) => v.toFixed(4)).join(); if (key === this.key) return; this.key = key;
    const [x, y, w, h] = rect; Object.assign(f.style, { left: `${x * 100}%`, bottom: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
  }
  /** the hour in the finder */
  hour(tau, still) {
    const k = Math.round(tau / DAY * 1000); if (k !== this.k) { this.k = k; this.needle.style.left = `${k / 10}%`; const [h, m] = clock(tau); this.time.textContent = words().time(h, m); this.sun.style.left = this.needle.style.left; this.sun.classList.toggle('moon', h >= 19 || h < 6); }
    if (still !== this.still) { this.still = still; this.finder.classList.toggle('still', still); }
  }
  /** corners around what will come along */
  frame(list) {
    while (this.pool.length < list.length) { const n = el('i.vmark'); this.pool.push(n); this.marks.append(n); }
    this.pool.forEach((n, i) => { const o = list[i]; n.classList.toggle('on', !!o); if (!o) return; const x0 = Math.max(-0.97, o.x0), x1 = Math.min(0.97, o.x1), y0 = Math.max(-0.97, o.y0), y1 = Math.min(0.97, o.y1); Object.assign(n.style, { left: `${(x0 * 0.5 + 0.5) * 100}%`, width: `${(x1 - x0) * 50}%`, bottom: `${(y0 * 0.5 + 0.5) * 100}%`, height: `${(y1 - y0) * 50}%` }); n.classList.toggle('part', !!o.wanted); n.classList.toggle('half', !!o.half); n.classList.toggle('need', !!o.need); });
  }
  /** the picture that is on this piece of film already, and its hour */
  ghost(cv, tau) {
    this.ghost_?.remove(); this.ghost_ = null; this.first_.classList.toggle('on', !!cv); if (!cv) return; const n = el('canvas.vghost'), s = Math.min(560, cv.width); n.width = n.height = s; n.getContext('2d').drawImage(cv, 0, 0, s, s);
    this.ghost_ = n; this.finder.prepend(n); this.first_.style.left = `${tau / DAY * 100}%`;
  }
  /** this one, and that one, on one piece of film: three small prints with a sum between them */
  sum(list, hours) {
    clearTimeout(this.summed); if (!list) { const n = this.sum_; if (n) { n.classList.remove('on'); setTimeout(() => n.remove(), 300); } this.sum_ = null; return; }
    this.sum_?.remove(); const n = this.sum_ = el('div.vsum', { 'aria-hidden': 'true' }, list.map((c, i) => [i ? el('b', { text: i === 1 ? '+' : '=' }) : null, el('figure', c, hours[i] ? el('figcaption', { text: hours[i] }) : null)])); this.h.over.append(n); void n.offsetWidth; n.classList.add('on'); this.summed = setTimeout(() => this.sum(null), 9500);
  }
  /** twice on one piece of film. 0: not now, 1: this could be the first, 2: there is one on it */
  layer(n, wanted = false) { const k = `${n}${wanted}`; if (k === this.layered) return; this.layered = k; const b = this.layer_; b.classList.toggle('on', n > 0); b.classList.toggle('half', n === 2); b.classList.toggle('wanted', wanted); b.tabIndex = n ? 0 : -1; if (n) b.lastChild.textContent = words().layer[n - 1]; }
  /** who that is, in the middle of the picture */
  who(text) { if (text === this.named) return; this.named = text; if (text) this.who_.textContent = text; this.who_.classList.toggle('on', !!text); }
  /** what is wrong with it. go: nothing is, press the button */
  remark(text, go = false) { text = (text || '').replace('|', ''); if (text === this.remarked) return; this.remarked = text; if (text) this.note.textContent = text; this.note.classList.toggle('on', !!text); if (text) this.note.classList.toggle('go', go); }

  /** one of her sentences, and how much of it is in the picture */
  ask(a, text, n, all) { this.now = a; this.slip.classList.toggle('wish', !!a.by); this.slip.classList.toggle('long', text.length > (/[\u3400-\u9fff]/.test(text) ? 34 : 96)); this.box.classList.remove('none'); fill(this.slip, el('span.vline', phrases(text)), el('span.vfoot', el('span.vdots', a.parts.map(() => el('i'))), all > 1 && !a.by ? el('span.vcount', { text: `${n} / ${all}` }) : null)); this.lit = ''; restart(this.slip, 'come'); this.lights(a.part || a.lit, a.ready); }
  /** lit: for each part of it how true it is, 0 to 1 */
  lights(lit, ready) { const l = lit.map((n) => (n >= 1 ? 8 : Math.floor(n * 8))), k = l.join('') + (ready ? '!' : ''); if (k === this.lit) return; this.lit = k; [...this.slip.querySelectorAll('.vdots i')].forEach((n, i) => { n.classList.toggle('on', l[i] === 8); n.style.setProperty('--p', `${(l[i] || 0) * 45}deg`); }); this.slip.classList.toggle('ready', !!ready); this.finder.classList.toggle('ready', !!ready); }
  got() { restart(this.slip, 'got'); }
  none() { fill(this.slip); this.box.classList.add('none'); this.now = null; }
  /** a lighter piece of the film: it was some time in there */
  band(hours) { const k = hours ? hours.join() : ''; if (k === this.banded) return; this.banded = k; this.lit_.classList.toggle('on', !!hours); if (hours) Object.assign(this.lit_.style, { left: `${(hours[0] - 6.15) / 16 * 100}%`, width: `${(hours[1] - hours[0] + 0.3) / 16 * 100}%` }); }
  /** it was somewhere round here */
  here(text) { if (text === this.hered) return; this.hered = text; this.way.classList.toggle('on', !!text); if (text) this.way.lastChild.textContent = text; }
  /** the way there, out in the world: four corners like the ones in the finder, and how many steps. side: it is off the picture, that way */
  goal(o) {
    const n = this.goal_; n.classList.toggle('on', !!o); if (!o) return; const z = this.room_(), px = z.w * o.x / 100, py = z.h * o.y / 100;       // not behind her note, and not behind a message
    if (!o.side && px - 58 < z.r && py - 44 < z.b) o.y = (z.b + 50) / z.h * 100; else if (!o.side && this.pinged && px + 58 > z.w - 344 && py - 44 < 176) o.y = 226 / z.h * 100;
    n.style.left = o.side < 0 ? 'calc(16px + var(--sal))' : o.side > 0 ? 'calc(100% - 16px - var(--sar))' : `${o.x}%`; n.style.top = `${o.y}%`; if (o.side !== this.sided) { this.sided = o.side; n.classList.toggle('left', o.side < 0); n.classList.toggle('right', o.side > 0); }
    const t = words().steps(o.n); if (t !== this.stepped) { this.stepped = t; n.firstChild.lastChild.textContent = t; }
  }
  /** they would like something from you */
  flags(list) {
    while (this.flags_.length < list.length) { const n = el('div.vflag', el('b', { text: '?' })); this.flags_.push(n); this.talk.append(n); }
    this.flags_.forEach((n, i) => { const o = list[i]; n.classList.toggle('on', !!o); if (!o) return; n.style.left = `${o.x}%`; n.style.top = `${o.y}%`; n.style.setProperty('--k', o.k.toFixed(2)); });
  }
  /** what the people around you are saying, over their heads */
  bubbles(list) {
    const used = [], mine = new Map();       // each of them keeps their own bubble, whoever else starts talking
    for (const o of list) { const n = this.said.find((q) => q.dataset.t && q.of === o.id && !mine.has(q)); if (n) mine.set(n, o); }
    for (const o of list) { if ([...mine.values()].includes(o)) continue; let n = this.said.find((q) => !mine.has(q)); if (!n) { n = el('div.vbub', el('span.hand')); this.said.push(n); this.talk.append(n); } n.of = o.id; n.dataset.t = ''; mine.set(n, o); }
    this.said.forEach((n) => { const o = mine.get(n); n.classList.toggle('on', !!o); n.classList.toggle('then', !!o?.then); if (!o) { n.dataset.t = ''; return; } if (n.dataset.t !== o.text) { n.dataset.t = o.text; fill(n.firstChild, phrases(o.text)); letters(n.firstChild, o.text, o.at); restart(n, 'come'); n.w = 0; } const [x, y] = this.apart(n, o, used, this.room(n, o)); n.style.left = `${x}px`; n.style.top = `${y}px`; n.style.setProperty('--k', o.k.toFixed(2)); });
  }
  /** one above the other, when two of them talk at once */
  apart(n, o, used, [x, y]) {
    const w = n.w * o.k + 8, h = n.t * o.k + 14; for (let i = 0; i < 4; i++) { const q = used.find((r) => Math.abs(r[0] - x) < (r[2] + w) / 2 && y - h < r[1] && r[1] - r[3] < y); if (!q) break; const up = q[1] - q[3]; if (up - h > 6) y = up; else y = q[1] + h; }
    used.push([x, y, w, h]); return [x, y];
  }
  /** how large the picture is, and how much of it her note covers */
  room_() {
    if (!this.size || this.size.of !== this.now) { const b = this.slip, on = !this.box.classList.contains('none'); this.size = { of: this.now, w: this.h.over.clientWidth, h: this.h.over.clientHeight, r: on ? this.box.offsetLeft + b.offsetWidth + 26 : 0, b: on ? this.box.offsetTop + b.offsetHeight + 24 : 0 }; }
    return this.size;
  }
  /** where a bubble can stand without covering her sentence or the button in the corner */
  room(n, o) {
    this.room_(); const under = this.way.classList.contains('on') ? 46 : 0;
    if (!n.w) { n.w = n.firstChild.offsetWidth; n.t = n.firstChild.offsetHeight; }
    const { w: W, h: H, r, b: b0 } = this.size, b = b0 + under, w = n.w * o.k, h = n.t * o.k + 10; let x = Math.max(w / 2 + 12, Math.min(W - w / 2 - 12, W * o.x / 100)), y = Math.max(h + 14, Math.min(H * 0.86, H * o.y / 100));
    if (x - w / 2 < r && y - h < b) { if (r + w / 2 - x < 150 && r + w < W - 90) x = r + w / 2; else y = b + h; }
    if (x + w / 2 > W - 92 && y - h < 84) y = 84 + h;
    return [x, y];
  }
  /** the print leaves your hand */
  fly(src, to) {
    const p = this.last.firstChild, r = this.h.over.getBoundingClientRect(); if (!p) return; const a = p.getBoundingClientRect(), b = to || { x: 50, y: 40 }, n = el('img.vfly', { src, alt: '' }), k = this.h.u || 1;
    Object.assign(n.style, { left: `${(a.left - r.left) / k}px`, top: `${(a.top - r.top) / k}px`, width: `${a.width / k}px` }); this.h.over.append(n); fill(this.last);
    const dx = (r.width * b.x / 100 - (a.left - r.left) - a.width / 2) / k, dy = (r.height * b.y / 100 - (a.top - r.top) - a.height / 2) / k;
    const m = n.animate([{ transform: 'translate(0,0) rotate(2deg) scale(1)' }, { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 90}px) rotate(-9deg) scale(.8)`, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) rotate(5deg) scale(.16)`, opacity: 0.9 }], { duration: 950, easing: 'cubic-bezier(.4,.1,.4,1)' }); m.onfinish = () => n.remove(); setTimeout(() => n.remove(), 1600);
  }

  photo(src, keeps, note) { fill(this.last, src ? el(`div.vprint${keeps ? '.keeps' : ''}`, el('img', { src, alt: '' }), note ? el('p.hand', note.split('|').map((t) => el('span', { text: t }))) : null) : null); if (src) restart(this.last, 'come'); }
  /** there is somebody you could stand next to */
  posing(on) { if (on === this.poses) return; this.poses = on; this.poseb.classList.toggle('on', on); this.poseb.tabIndex = on ? 0 : -1; }
  count(n) { this.three.textContent = n || ''; if (n) restart(this.three, 'come'); }
  /** the two of you, on paper */
  posed(src, line) { fill(this.posed_, el('figure', el('img', { src, alt: '' }), el('figcaption.hand', phrases(line)))); restart(this.posed_, 'come'); }
  /** somebody has written something in the group: one line, and the picture it is about, as small as a stamp */
  ping(m) {
    const n = this.ping_; n.classList.toggle('on', !!m); this.pinged = !!m; if (!m) return; if (m.first) fill(n, el('img', { src: m.q.pic || m.ava, alt: '' }), el('span', el('b', { text: m.group }), el('p')), this.g.look.touch ? null : el('kbd', { text: 'G' }));
    const l = n.querySelector('p'); if (!l) return; fill(l, el('b', { text: m.who }), m.text); l.classList.toggle('her', !!m.her); restart(m.first ? n : l, 'come');
  }
  /** what you have in your other hand */
  carry(id, name) { const n = this.carry_; n.classList.toggle('on', !!id); if (id) { fill(n, el('i', { html: CARRY[id] }), el('span', { text: name })); restart(n, 'come'); } }
  badge(n) { this.badge_.classList.toggle('on', n > 0); this.badge_.textContent = n > 9 ? '9+' : String(n || ''); }
  /** a letter. One tap and all of it is there, another and it is put away */
  mail(lines, at, done) {
    let k = 0; const ps = lines.map((t, i) => el(`p${i === 0 ? '.to' : i === lines.length - 1 ? '.from' : ''}`, { text: t })); if (at) ps.forEach((p, i) => { letters(p, lines[i], at.slice(k, k + lines[i].length)); k += lines[i].length + 1; });
    this.mail_?.remove(); const n = this.mail_ = el('div.vmail', { onclick: () => this.mailTap() }, el('div.vletter.hand', { role: 'dialog' }, el('div.venv', el('b', { text: lines[0].replace(/[：:,，]$/, '') }), el('i')), el('div.vruled', ps), el('span.vput', { text: words().mailTip }))); n.done = done; n.end = performance.now() + (at?.length ? at[at.length - 1] * 1000 + 700 : 900); this.h.over.append(n); requestAnimationFrame(() => n.classList.add('on'));
  }
  mailTap() { const n = this.mail_; if (!n || !n.classList.contains('on')) return; if (!n.all && performance.now() < n.end) { n.all = true; n.classList.add('all'); this.g.sound.mum?.('mail'); return; } n.classList.remove('on'); this.mail_ = null; setTimeout(() => n.remove(), 420); n.done?.(); }

  /** drops on the glass */
  wet(n) {
    const l = Array.from({ length: n }, (_, i) => { const r = 16 + 44 * Math.random() ** 2, a = Math.random() * 6.283, k = 0.30 + 0.24 * Math.random(), d = el('i', { style: { left: `${50 + Math.cos(a) * k * 100}%`, top: `${46 + Math.sin(a) * k * 88}%`, width: `${r}px`, height: `${r * (1 + 0.35 * Math.random())}px`, animationDelay: `${Math.random() * 1.6}s`, animationDuration: `${3.6 + Math.random() * 2.4}s` } }); d.style.setProperty('--fall', `${30 + Math.random() * 150}px`); return d; });
    fill(this.wet_, l); clearTimeout(this.dry); this.dry = setTimeout(() => fill(this.wet_), 8000);
  }
  unpose() { this.posing(false); this.posed_.classList.remove('come'); }
  /** you have picked something up */
  found(name, n, all) { fill(this.found_, el('b.hand', { text: name }), el('span', { text: `${n} / ${all}` })); restart(this.found_, 'come'); }
  hint(text) { if (text === this.hinted) return; this.hinted = text; if (text) fill(this.tip, phrases(text)); this.tip.classList.toggle('on', !!text); }
  /** the hint waits until she has finished */
  shy(on) { if (on !== this.shied) { this.shied = on; this.tip.classList.toggle('shy', on); } }
  /** at: when each letter is said, if they are to appear one by one */
  say(text, at = null) { this.voice.classList.toggle('on', !!text); if (text) { const p = this.voice.querySelector('p'); fill(p, phrases(text)); letters(p, text, at); restart(this.voice, 'come'); } }
  stick(p) { const r = this.ring; r.classList.toggle('on', !!p); if (!p) return; const k = this.h.u || 1; Object.assign(r.style, { left: `${p.sx / k}px`, top: `${p.sy / k}px` }); const dx = (p.x - p.sx) / k, dy = (p.y - p.sy) / k, d = Math.hypot(dx, dy) || 1, m = Math.min(1, 46 / d); r.firstChild.style.transform = `translate(${dx * m}px, ${dy * m}px)`; }
}
