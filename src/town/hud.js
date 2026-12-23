// What you hold in front of your eyes in the village: the finder with its film, her sentence with its lights,
// the photograph that holds, and her voice on the phone.
import { el, fill, restart } from '../ui/dom.js';
import { UI_ICON } from '../ui/icons.js';
import { words } from './words.js';
import { DAY, HOUR, clock } from './paths.js';

export class TownHud {
  constructor(hud, g) {
    this.h = hud; this.g = g;
    this.time = el('span.vtime'); this.marks = el('div.vmarks'); this.note = el('div.vnote');
    this.needle = el('i.vneedle'); this.ticks = Array.from({ length: 17 }, (_, i) => el(`i${i % 3 === 0 ? '.big' : ''}`, { style: { left: `${i / 16 * 100}%` } }, i % 3 === 0 ? el('b', { text: String(i + 6) }) : null));
    this.sun = el('i.vsun'); this.lit_ = el('i.vband'); this.strip = el('div.vstrip', { 'aria-hidden': 'true' }, el('div.vrule', this.lit_, this.ticks, this.sun, this.needle));
    this.who_ = el('div.vwho.hand'); this.finder = el('div.vfinder', el('i.vgrid'), this.marks, this.who_, this.note, el('div.vtop', this.time), this.strip);
    this.slip = el('button.vslip.hand', { onclick: () => this.onTurn?.(1) }); this.query = el('button.vask', { onclick: () => this.onAsk?.() }, '?'); this.way = el('div.vway', el('i'), el('span')); this.box = el('div.vbox', el('div.vpad', this.slip, this.query), this.way);
    this.talk = el('div.vtalk'); this.said = [];
    this.last = el('div.vlast');
    this.tip = el('div.vtip', { role: 'status' });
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
    this.h.over.append(this.talk, this.finder, this.box, this.last, this.tip, this.voice); this.bubbles([]); this.arrow(null); this.band(null); fill(this.last); this.none(); this.h.root.append(this.pause, this.down, this.ring);
    this.stick(null); this.say(''); this.hint(''); this.lit = '';
  }
  hide() { for (const n of [this.talk, this.finder, this.box, this.last, this.tip, this.voice, this.pause, this.down, this.ring]) n.remove(); }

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
    this.pool.forEach((n, i) => { const o = list[i]; n.classList.toggle('on', !!o); if (!o) return; const x0 = Math.max(-0.97, o.x0), x1 = Math.min(0.97, o.x1), y0 = Math.max(-0.97, o.y0), y1 = Math.min(0.97, o.y1); Object.assign(n.style, { left: `${(x0 * 0.5 + 0.5) * 100}%`, width: `${(x1 - x0) * 50}%`, bottom: `${(y0 * 0.5 + 0.5) * 100}%`, height: `${(y1 - y0) * 50}%` }); n.classList.toggle('part', !!o.wanted); n.classList.toggle('half', !!o.half); });
  }
  /** who that is, in the middle of the picture */
  who(text) { if (text === this.named) return; this.named = text; if (text) this.who_.textContent = text; this.who_.classList.toggle('on', !!text); }
  remark(text) { if (text === this.remarked) return; this.remarked = text; this.note.textContent = text; this.note.classList.toggle('on', !!text); }

  /** one of her sentences, and how much of it is in the picture */
  ask(a, text, n, all) { this.now = a; this.slip.classList.toggle('wish', !!a.by); this.box.classList.remove('none'); fill(this.slip, el('span.vline', { text }), el('span.vfoot', el('span.vdots', a.parts.map(() => el('i'))), all > 1 && !a.by ? el('span.vcount', { text: `${n} / ${all}` }) : null)); this.lit = ''; restart(this.slip, 'come'); this.lights(a.lit, a.ready); }
  lights(lit, ready) { const k = lit.map(Number).join('') + (ready ? '!' : ''); if (k === this.lit) return; this.lit = k; [...this.slip.querySelectorAll('.vdots i')].forEach((n, i) => n.classList.toggle('on', !!lit[i])); this.slip.classList.toggle('ready', !!ready); this.finder.classList.toggle('ready', !!ready); }
  got() { restart(this.slip, 'got'); }
  none() { fill(this.slip); this.box.classList.add('none'); this.now = null; }
  /** a lighter piece of the film: it was some time in there */
  band(hours) { const k = hours ? hours.join() : ''; if (k === this.banded) return; this.banded = k; this.lit_.classList.toggle('on', !!hours); if (hours) Object.assign(this.lit_.style, { left: `${(hours[0] - 6.15) / 16 * 100}%`, width: `${(hours[1] - hours[0] + 0.3) / 16 * 100}%` }); }
  /** which way, and how many steps. 'here' when you are there */
  arrow(a, steps) { const w = this.way; w.classList.toggle('on', a !== null); if (a === null) return; const here = a === 'here'; w.classList.toggle('here', here); if (!here) w.firstChild.style.transform = `rotate(${a}rad)`; const t = here ? '' : words().steps(steps); if (t !== this.stepped) { this.stepped = t; w.lastChild.textContent = t; } }
  /** what the people around you are saying, over their heads */
  bubbles(list) {
    while (this.said.length < list.length) { const n = el('div.vbub', el('span.hand')); this.said.push(n); this.talk.append(n); }
    this.said.forEach((n, i) => { const o = list[i]; n.classList.toggle('on', !!o); if (!o) { n.dataset.t = ''; return; } if (n.dataset.t !== o.text) { n.dataset.t = o.text; n.firstChild.textContent = o.text; restart(n, 'come'); } n.style.left = `${Math.max(13, Math.min(80, o.x))}%`; n.style.top = `${Math.max(17, Math.min(82, o.y))}%`; n.style.setProperty('--k', o.k.toFixed(2)); });
  }
  /** the print leaves your hand */
  fly(src, to) {
    const p = this.last.firstChild, r = this.h.over.getBoundingClientRect(); if (!p) return; const a = p.getBoundingClientRect(), b = to || { x: 50, y: 40 }, n = el('img.vfly', { src, alt: '' }), k = this.h.u || 1;
    Object.assign(n.style, { left: `${(a.left - r.left) / k}px`, top: `${(a.top - r.top) / k}px`, width: `${a.width / k}px` }); this.h.over.append(n); fill(this.last);
    const dx = (r.width * b.x / 100 - (a.left - r.left) - a.width / 2) / k, dy = (r.height * b.y / 100 - (a.top - r.top) - a.height / 2) / k;
    const m = n.animate([{ transform: 'translate(0,0) rotate(2deg) scale(1)' }, { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 90}px) rotate(-9deg) scale(.8)`, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) rotate(5deg) scale(.16)`, opacity: 0.9 }], { duration: 950, easing: 'cubic-bezier(.4,.1,.4,1)' }); m.onfinish = () => n.remove(); setTimeout(() => n.remove(), 1600);
  }

  photo(src, keeps) { fill(this.last, src ? el(`div.vprint${keeps ? '.keeps' : ''}`, el('img', { src, alt: '' })) : null); if (src) restart(this.last, 'come'); }
  hint(text) { if (text === this.hinted) return; this.hinted = text; this.tip.textContent = text; this.tip.classList.toggle('on', !!text); }
  say(text) { this.voice.classList.toggle('on', !!text); if (text) { this.voice.querySelector('p').textContent = text; restart(this.voice, 'come'); } }
  stick(p) { const r = this.ring; r.classList.toggle('on', !!p); if (!p) return; const k = this.h.u || 1; Object.assign(r.style, { left: `${p.sx / k}px`, top: `${p.sy / k}px` }); const dx = (p.x - p.sx) / k, dy = (p.y - p.sy) / k, d = Math.hypot(dx, dy) || 1, m = Math.min(1, 46 / d); r.firstChild.style.transform = `translate(${dx * m}px, ${dy * m}px)`; }
}
