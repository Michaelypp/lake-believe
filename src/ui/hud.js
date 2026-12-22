// The camera body around the picture: sun track, target, light meter, film, pockets, and words inside the finder.
import { el, $, fill, restart } from './dom.js';
import { GEAR_ICON, WEATHER_ICON, UI_ICON } from './icons.js';
import { T, num, multText, gearName, gearRule } from './i18n.js';
import { GEAR_SLOTS } from '../core/kinds.js';
import { clamp } from '../gfx/math.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, a) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); return n; };

/** small pictures or colour dots for a letter */
export const noteArt = (l) => [l.draw.map((src) => el('img', { src, alt: '' })), l.dots.length > 0 && el(`span.dots${l.none ? '.none' : ''}`, l.dots.map((c) => el('i', { style: { background: `var(--${c === 'white' ? 'chalk' : c})` } })))];

export class Hud {
  constructor(root) {
    this.root = root;
    this.finder = el('div', { id: 'finder' });
    this.canvas = el('canvas', { id: 'lake' });
    this.over = el('div', { id: 'over' });
    this.corners = [0, 1, 2, 3].map(() => el('div.corner'));
    this.tag = el('div.tag');
    this.say_ = el('div.say', { role: 'status' });
    this.note_ = el('div.note.hand');
    this.over.append(...this.corners, this.note_, this.tag, this.say_);
    this.finder.append(this.canvas, this.over);
    // top
    this.dayBox = el('div.day');
    this.sunBox = el('div.sun');
    this.goal = el('div.goal');
    this.top = el('div', { id: 'top' }, this.dayBox, this.sunBox, this.goal);
    this.makeSun();
    // bottom
    this.pockets = el('div.pockets');
    this.calc = el('div.calc');
    this.meter = this.makeMeter();
    this.reading = el('div.reading', this.meter, this.calc);
    this.strip = el('div.strip');
    this.bottom = el('div', { id: 'bottom' }, this.pockets, this.reading, this.strip);
    this.shutter = el('button', { id: 'shutter' });
    this.screens = el('div', { id: 'screens' });
    this.toast_ = el('div.toast', { role: 'status' });
    root.append(this.finder, this.top, this.bottom, this.shutter, this.screens, this.toast_);
    this.f = el('span.f'); this.v = el('span.v');
    this.calc.append(this.f, this.v);
    this.last = {};
    this.needle = 0;
    this.needleTo = -1;
  }

  /** on a big screen everything around the picture grows with it */
  scale() {
    const u = Math.max(1, Math.min(2.4, Math.round(Math.min(innerWidth / 1400, innerHeight / 780) * 20) / 20));
    if (u !== this.u) { this.u = u; document.documentElement.style.setProperty('--u', u); }
    // browsers disagree on whether the boxes inside a zoomed element are measured before or after the zoom
    this.k = this.finder.getBoundingClientRect().width / (this.over.getBoundingClientRect().width || 1) || 1;
  }

  mode(play, touch) { if (play !== true) this.note(null); this.root.classList.toggle('play', play === true); this.root.classList.toggle('walk', play === 'walk'); this.root.classList.toggle('touch', !!touch); }

  makeSun() {
    const s = svg('svg', { viewBox: '0 0 400 40', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    this.sunPath = 'M6 13 C 150 -2 270 6 394 33';
    s.append(svg('path', { d: this.sunPath, fill: 'none', stroke: '#4a4356', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke', 'stroke-linecap': 'round' }));
    this.sunLate = svg('path', { d: this.sunPath, fill: 'none', stroke: '#ee4b34', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke', 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': '25 100', 'stroke-dashoffset': -75, opacity: 0.75 });
    this.sunDone = svg('path', { d: this.sunPath, fill: 'none', stroke: '#ffcb2b', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke', 'stroke-linecap': 'round', pathLength: 100, 'stroke-dasharray': '0 200' });
    s.append(this.sunLate, this.sunDone);
    this.sunSvg = s;
    this.sunDot = el('i', { style: { position: 'absolute', width: '20px', height: '20px', borderRadius: '50%', background: '#ffcb2b', margin: '-10px 0 0 -10px', boxShadow: '0 0 0 5px rgba(255,203,43,.22)' } });
    this.sunNum = el('b');
    this.sunWrap = el('div', { style: { position: 'relative', flex: '1' } }, s, this.sunDot);
    this.sunBox.append(this.sunWrap, this.sunNum);
  }

  makeMeter() {
    const s = svg('svg', { class: 'meter', viewBox: '0 0 148 76', 'aria-hidden': 'true' }), cx = 74, cy = 74, R = 62;
    const at = (a, r) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
    const arc = (a, b, r) => { const p = at(a, r), q = at(b, r); return `M${p[0]} ${p[1]}A${r} ${r} 0 0 1 ${q[0]} ${q[1]}`; };
    s.append(svg('path', { d: arc(-1.08, 0, R), fill: 'none', stroke: '#4a4356', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    s.append(svg('path', { d: arc(0.02, 1.08, R), fill: 'none', stroke: '#ffcb2b', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    for (let i = -4; i <= 4; i++) { const a = i * 0.27, p = at(a, i ? 50 : 46), q = at(a, 55); s.append(svg('path', { d: `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`, stroke: i ? '#6b6379' : '#fff', 'stroke-width': i ? 2 : 3.5, 'stroke-linecap': 'round' })); }
    this.needleEl = svg('path', { d: `M${cx} ${cy}L${cx} 20`, stroke: '#ee4b34', 'stroke-width': 4, 'stroke-linecap': 'round' });
    s.append(this.needleEl, svg('circle', { cx, cy, r: 7, fill: '#ee4b34' }));
    return s;
  }

  day(name, weather, onPause) {
    const w = T().weather[weather];
    fill(this.dayBox, el('button', { html: UI_ICON.pause, onclick: onPause, 'aria-label': T().ui.pause }), name, weather !== 'clear' && el('span.w', { title: w[1] }, el('span', { html: WEATHER_ICON[weather] }), w[0]));
  }

  sun(left, secs, speed = 1) {
    const u = clamp(1 - left / secs), s = Math.ceil(left);
    if (Math.abs(u - (this.last.u ?? -1)) > 0.0015) {
      this.last.u = u;
      this.sunDone.setAttribute('stroke-dasharray', `${(u * 100).toFixed(2)} 200`);
      const p = this.sunLate.getPointAtLength ? this.sunDone.getPointAtLength(u * (this.sunLen ||= this.sunDone.getTotalLength())) : { x: u * 400, y: 13 };
      this.sunDot.style.left = `${p.x / 4}%`; this.sunDot.style.top = `${p.y / 40 * 100}%`;
      this.sunDot.style.background = `hsl(${45 - 38 * u ** 2} 95% ${58 - 4 * u}%)`;
      this.sunLate.setAttribute('stroke-dashoffset', -(100 - 1500 / secs)); this.sunLate.setAttribute('stroke-dasharray', `${1500 / secs} 100`);
    }
    if (s !== this.last.s) { this.last.s = s; this.sunNum.textContent = s; this.sunBox.classList.toggle('late', left < 10); }
    const c = speed < 0.9 ? '#8fd0ff' : speed > 1.1 ? '#ff5a42' : '';
    if (c !== this.last.c) { this.last.c = c; this.sunNum.style.color = c; }
  }

  target(have, want) {
    if (this.last.have === have && this.last.want === want) return;
    this.last.have = have; this.last.want = want;
    if (!Number.isFinite(want)) { fill(this.goal, el('b', { text: num(have) })); return; }
    fill(this.goal, el('b', { text: num(have) }), el('span', { text: ` / ${num(want)}` }), el('div.bar', el('i', { style: { width: `${clamp(have / want) * 100}%` } })));
  }

  /** the live reading: points x multiplier = worth */
  read(pts, mult, total, mark) {
    if (pts !== this.last.pts || mult !== this.last.mult) { this.last.pts = pts; this.last.mult = mult; fill(this.f, num(pts), el('i', { text: '×' }), el('span.m', { text: multText(mult) })); }
    if (total !== this.last.total) { this.last.total = total; this.v.textContent = num(total); }
    const good = mark > 0 && total >= mark;
    if (good !== this.last.good) { this.last.good = good; this.calc.classList.toggle('good', good); }
    this.needleTo = total <= 0 ? -1.08 : clamp(Math.log2(total / Math.max(1, mark)) * 0.44, -1.08, 1.08);
  }

  tick(dt) {
    const v = (this.nv = (this.nv || 0) + ((this.needleTo - this.needle) * 190 - (this.nv || 0) * 17) * Math.min(dt, 0.033));
    this.needle = clamp(this.needle + v * Math.min(dt, 0.033), -1.2, 1.2);
    if (Math.abs(this.needle - (this.last.n ?? 9)) > 0.002) { this.last.n = this.needle; this.needleEl.setAttribute('transform', `rotate(${(this.needle * 57.3).toFixed(2)} 74 74)`); }
  }

  film(total, shots) {
    if (total > 8) {                                          // a long roll: the last few pictures and a counter
      this.strip.classList.remove('many');
      fill(this.strip, shots.slice(-3).map((s) => el('div.frame', el('img', { src: s.thumb, alt: '' }), el('b', { text: num(s.total) }))), el('div.frame.next.left', { text: `×${total - shots.length}` }));
      return;
    }
    this.strip.classList.toggle('many', total > 5);
    fill(this.strip, Array.from({ length: total }, (_, i) => {
      const s = shots[i];
      return el(`div.frame${i === shots.length ? '.next' : ''}`, s && el('img', { src: s.thumb, alt: '' }), s && el('b', { text: num(s.total) }));
    }));
  }

  gear(list) {
    const pocket = (g) => { const p = el('button.pocket', { data: { g }, 'aria-label': gearName(g), onclick: () => p.classList.toggle('show') }, el('span', { html: GEAR_ICON[g] }), el('span.tip', el('b', { text: gearName(g) }), gearRule(g))); return p; };
    fill(this.pockets, list.map(pocket), Array.from({ length: Math.max(0, GEAR_SLOTS - list.length) }, () => el('div.pocket.empty')));
  }
  hitGear(g) { const p = $(`[data-g="${g}"]`, this.pockets); if (p) restart(p, 'hit'); }

  /** today's letter, taped inside the finder: what is wanted, and what it pays */
  note(l, pay) {
    this.last.now = undefined;
    this.note_.className = `note hand${l ? ' on' : ''}`;
    if (l) fill(this.note_, noteArt(l), el('span', { text: l.tag }), el('b', `+${pay}`, el('span', { html: UI_ICON.light })));
  }
  noteNow(on) { if (on !== this.last.now) { this.last.now = on; this.note_.classList.toggle('now', on); } }
  noteDone(pay) { fill(this.note_, el('span', { text: T().ui.letterDone }), el('b', `+${pay}`, el('span', { html: UI_ICON.light }))); this.note_.className = 'note hand on done'; clearTimeout(this.nt); this.nt = setTimeout(() => this.note_.classList.remove('on'), 2600); }

  label(name, pts, rule) {
    const key = name ? `${name}|${pts}|${rule}` : '';
    if (key === this.last.tag) return;
    this.last.tag = key;
    this.tag.classList.toggle('on', !!name);
    if (name) fill(this.tag, el('b', name, el('i', { text: pts })), rule && el('span', { text: rule }));
  }

  say(text, small) {
    this.say_.classList.toggle('on', !!text);
    if (text) fill(this.say_, text, small && el('small', { text: small }));
  }

  pop(x, y, text, cls = '') {
    const n = el(`div.pop${cls ? '.' + cls : ''}`, { text, style: { left: `${clamp(x, 0.05, 0.95) * 100}%`, top: `${clamp(y, 0.1, 0.9) * 100}%` } });
    this.over.append(n);
    setTimeout(() => n.remove(), 800);
  }

  sum(total, big) { this.clearSum(); this.sumEl = el(`div.sum${big ? '.big' : ''}`, { text: num(total) }); this.over.append(this.sumEl); }
  clearSum() { this.sumEl?.remove(); this.sumEl = null; }

  /** a print of the photo appears, then slides into its place on the film */
  print(photo, frameIndex) {
    const n = el('div.print.fly', el('img', { src: photo.url, alt: photo.caption }), el('div.cap.hand', el('span', { text: photo.caption }), el('b', { text: num(photo.total) })));
    this.over.append(n);
    return () => {
      const f = this.strip.children[Math.min(frameIndex, this.strip.children.length - 1)], a = n.getBoundingClientRect();
      if (f) { const b = f.getBoundingClientRect(), dx = (b.left + b.width / 2 - (a.left + a.width / 2)) * this.k / this.u, dy = (b.top + b.height / 2 - (a.top + a.height / 2)) * this.k / this.u; n.style.animation = 'none'; n.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${(b.width / a.width).toFixed(3)})`; }
      n.style.opacity = '0.2';
      this.over.style.overflow = 'visible'; this.finder.style.overflow = 'visible';
      setTimeout(() => { n.remove(); this.over.style.overflow = ''; this.finder.style.overflow = ''; }, 430);
    };
  }

  toast(text) { this.toast_.textContent = text; this.toast_.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => this.toast_.classList.remove('on'), 2200); }

  screen(node) { fill(this.screens, node); return node; }
  clearScreen() { this.screens.replaceChildren(); }
}
