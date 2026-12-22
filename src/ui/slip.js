// On the screen while you walk: the slip with the wanted photographs, the last photograph,
// marks around what counts, a thread between two things that should meet, and the way to the door.
import { el, $, fill, restart } from './dom.js';
import { UI_ICON } from './icons.js';
import { T } from './i18n.js';
import { clamp } from '../gfx/math.js';
import { ASKS } from '../core/asks.js';

const NS = 'http://www.w3.org/2000/svg';

/** a small drawing of a wanted photograph, put together from pictures of the things themselves.
    Items are placed in percent: x is the middle, y the foot, w the width */
export function sketch(g, ask) {
  const I = (kind, color, x, y, w, o = {}) => { const e = el('img', { src: g.icon(kind, color), alt: '', style: { left: `${x - w / 2}%`, bottom: `${y}%`, width: `${w}%`, ...(o.flip ? { transform: 'scaleY(-1)', opacity: 0.5 } : {}), ...(o.z ? { zIndex: o.z } : {}), ...(o.up ? { transform: `rotate(${o.up}deg)` } : {}) } }); return e; };
  const sun = (x, y, w) => el('i.sun', { style: { left: `${x - w / 2}%`, bottom: `${y}%`, width: `${w}%` } });
  const C = ['blue', 'yellow', 'red', 'white', 'blue', 'yellow'], q = ask, a = [];
  if (q.is === 'count' || q.is === 'alike') {
    const n = q.n || 1, w = n === 1 ? 62 : n === 2 ? 44 : n === 3 ? 36 : 29, mix = q.color ? ['chair', 'cactus', 'phone', 'lamp'] : ['elephant', 'lamp', 'chair', 'clock', 'cat'];
    for (let i = 0; i < n; i++) { const row = n > 3 ? Math.floor(i / Math.ceil(n / 2)) : 0, per = n > 3 ? Math.ceil(n / 2) : n, k = i % per; a.push(I(q.kind || (q.is === 'alike' ? 'owl' : mix[i % mix.length]), q.color || (q.is === 'alike' ? 'red' : C[i % C.length]), 50 + (k - (per - 1) / 2) * (n > 3 ? 30 : 88 / Math.max(2, n)) + (row ? 8 : 0), n > 3 ? (row ? 6 : 34) : 12, w, { z: row })); }
  } else if (q.is === 'close') a.push(I(q.kind, 'blue', 50, -42, 128));
  else if (q.is === 'on') {
    const into = q.b === 'boat' || q.b === 'tub', high = q.a === 'moon';
    if (high) a.push(I(q.b, 'red', 50, 2, 58), I(q.a, 'yellow', 52, 56, 36));
    else a.push(I(q.b, q.b === 'boat' ? 'red' : q.b === 'tub' ? 'white' : 'blue', 50, into ? -6 : 2, into ? 74 : 46, { z: 2 }), I(q.a, q.a === 'flamingo' ? 'red' : 'blue', 50, into ? 30 : 48, into ? 42 : 36, { z: into ? 1 : 3 }));
  } else if (q.is === 'sun') {
    if (q.through) a.push(sun(52, 40, 28), I(q.b, 'red', 50, 2, 74));
    else a.push(I(q.b, q.b === 'palm' ? 'yellow' : 'blue', 50, 0, q.flame ? 62 : 66), sun(q.flame ? 50 : 54, q.flame ? 58 : 54, q.flame ? 30 : 34));
  } else if (q.is === 'framed') a.push(I(q.a, 'blue', 50, 18, 34), I('frame', 'yellow', 50, 2, 74, { z: 2 }));
  else if (q.is === 'row') { const n = q.of.length, w = n === 1 ? 64 : n === 2 ? 46 : n === 3 ? 34 : 27; q.of.forEach((k, i) => { const c = ['red', 'yellow', 'blue', 'white'].includes(k); a.push(I(c ? ['cat', 'owl', 'lamp'][i] : k, c ? k : ['red', 'yellow', 'blue', 'white'][i], 50 + (i - (n - 1) / 2) * (92 / Math.max(2, n)), n > 2 ? 20 : 14, w)); }); } else if (q.is === 'between') a.push(I('column', 'white', 16, 4, 62), I('column', 'white', 84, 4, 62), I(q.a, 'yellow', 50, 8, 40, { z: 2 }));
  else if (q.is === 'none') { if (q.with) a.push(I(q.with, 'red', 38, 8, 62)); if (q.kind) a.push(I(q.kind, 'white', q.with ? 80 : 50, 6, 34), el('i.no', { style: { left: q.with ? '64%' : '34%', bottom: '8%', width: '32%' } })); } else if (q.is === 'air') {
    if (q.over) a.push(I(q.over, 'blue', 50, 0, 50));
    for (let i = 0; i < (q.n || 1); i++) a.push(I('whale', i ? 'red' : 'blue', q.n > 1 ? 30 + i * 40 : 50, q.over ? 52 : q.n > 1 ? 34 + i * 14 : 34, q.over ? 48 : q.n > 1 ? 42 : 62, { up: 14 }));
  } else if (q.is === 'both') a.push(I(q.kind, 'red', 50, 47, 42), I(q.kind, 'red', 50, 2, 42, { flip: true }));
  else if (q.is === 'mirror') { for (let i = 0; i < (q.n || 1); i++) a.push(I(q.kind, i ? 'yellow' : 'red', q.n > 1 ? 30 + i * 40 : 50, 8, q.n > 1 ? 42 : 56)); a.push(el('i.waves')); } else if (q.is === 'someone') a.push(I('photographer', 'yellow', q.kind ? 30 : 50, q.you ? -30 : 6, q.you ? 104 : 52), q.kind && I(q.kind, 'blue', 72, 8, 40));
  return el(`div.sketch${q.is === 'mirror' ? '.wet' : ''}`, a);
}

export class WalkHud {
  constructor(hud, g) {
    this.h = hud; this.g = g;
    this.slip = el('div.slip');
    this.lastBox = el('div.lastpic');
    this.markBox = el('div.marks');
    this.wayBox = el('div.way', { html: UI_ICON.right });
    this.ring = el('div.stick', el('i'));
    const s = this.svg = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'thread'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('preserveAspectRatio', 'none');
    this.line = document.createElementNS(NS, 'path'); s.append(this.line);
    this.dots = [el('i.bead'), el('i.bead.b')];
    this.pause = el('button.round.halt', { html: UI_ICON.pause, onclick: () => this.onPause?.() });
    g.look.onStick = (p) => this.stick(p);
    this.lens = el('div.lens');
    g.look.onZoom = (z) => { this.lens.textContent = `${z.toFixed(1)}×`; this.lens.classList.add('on'); clearTimeout(this.lensOff); this.lensOff = setTimeout(() => this.lens.classList.remove('on'), 900); g.walker?.zoomed(); };
  }

  show(walker, onPause) {
    const t = T(), g = this.g, L = walker.level, S = walker.sim, P = t.places[L.id];
    this.w = walker; this.onPause = onPause; this.pause.setAttribute('aria-label', t.ui.pause);
    this.cards = L.same ? [this.copy(walker)] : S.asks.map((a) => { const p = walker.photos[a.i], c = el('div.want.hand', el('div.pic', p ? el('img', { src: p.thumb, alt: '' }) : sketch(g, a)), el('span', { text: P[2][a.i] })); if (a.done) c.classList.add('done'); return c; });
    fill(this.slip, this.cards);
    this.stepwise();
    fill(this.lastBox);
    this.marks = [];
    fill(this.markBox);
    this.film ||= el('div.viewfinder');
    if (L.same) this.h.over.append(this.film);
    this.h.over.append(this.svg, ...this.dots, this.markBox, this.slip, this.lastBox, this.wayBox);
    this.h.root.append(this.pause, this.ring, this.lens);
    this.way(null); this.thread(null); this.stick(null);
    if (walker.last) this.last(walker.last, true, true);
  }
  /** the photograph to take again, and what has to be on it */
  copy(w) {
    const g = this.g, q = w.wanted;
    this.needs = q.view.toys.map((a) => el('i', el('img', { src: g.icon(a.kind, a.color), alt: '' })));
    this.label = el('span', { text: T().ui.sameLine });
    return el('div.want.hand.copy', el('div.pic', { style: { aspectRatio: String(clamp(q.w / q.h, 0.56, 2)) } }, el('img', { src: q.url, alt: '' })), el('div.needs', this.needs), this.label);
  }
  /** what is there already, and how alike it looks from here */
  alike(r) {
    if (this.w.sim.asks[0].done) return;                         // it stays at what the photograph was worth
    const n = Math.round(r.like * 100), text = r.missing.length ? T().ui.sameLine : T().ui.alike(n);
    this.w.sim.asks[0].view.toys.forEach((a, i) => this.needs[i]?.classList.toggle('on', r.right.has(a)));
    if (this.label && this.label.textContent !== text) this.label.textContent = text;
    this.cards[0].classList.toggle('near', !r.missing.length);
    const S = this.w.sim, w = Math.min(1, S.lens.tx / S.tx), h = Math.min(1, S.lens.ty / S.ty);
    if (w !== this.fw || h !== this.fh) { this.fw = w; this.fh = h; Object.assign(this.film.style, { width: `${w * 100}%`, height: `${h * 100}%`, left: `${50 - w * 50}%`, top: `${50 - h * 50}%` }); }
  }
  hide() { for (const n of [this.film, this.svg, ...this.dots, this.markBox, this.slip, this.lastBox, this.wayBox, this.pause, this.ring, this.lens]) n?.remove(); }

  /** where one request follows another, the later ones wait face down */
  stepwise() { const S = this.w.sim; if (!S.level.steps) return; const at = S.asks.findIndex((a) => !a.done); this.cards.forEach((c, i) => c.classList.toggle('later', at >= 0 && i > at)); }

  done(i, photo) { const c = this.cards[i]; if (!c) return; fill($('.pic', c), el('img', { src: photo.thumb, alt: '' })); c.classList.remove('now'); c.classList.add('done'); restart(c, 'stamp'); this.stepwise(); }

  /** which requests a photograph would answer right now, and what it is about */
  now(ready) {
    const on = new Set(ready.map((r) => r.ask.i));
    this.cards.forEach((c, i) => c.classList.toggle('now', on.has(i)));
    // a number means that number: show how many there are in the picture
    const S = this.w.sim;
    for (const a of S.asks) {
      const c = this.cards[a.i], have = ASKS[a.is]?.have, need = a.n || 1;
      if (!have || !c || a.is === 'same') continue;
      const n = a.done || !S.live(a) ? 0 : have(a, S.list, S), show = n > 0 && (need > 1 || n > need), b = (c.tally ||= c.appendChild(el('b.tally')));
      if (b.textContent !== String(n)) b.textContent = n;
      b.className = `tally${show ? ' on' : ''}${n === need ? ' just' : n > need ? ' over' : ''}`;
    }
    const who = [...new Map(ready.flatMap((r) => r.who).map((o) => [o.t || 'sun', o])).values()].slice(0, 8);
    while (this.marks.length < who.length) { const m = el('div.mark'); this.marks.push(m); this.markBox.append(m); }
    this.marks.forEach((m, i) => {
      const o = who[i];
      m.classList.toggle('on', !!o);
      if (!o) return;
      const wet = ready.some((r) => r.ask.is === 'mirror'), lo = wet ? o.m0 : o.b, hi = wet ? o.m1 : o.e, x0 = clamp(o.x0, -0.99, 0.99), x1 = clamp(o.x1, -0.99, 0.99), b = clamp(lo, -0.99, 0.99), e = clamp(hi, -0.99, 0.99);
      Object.assign(m.style, { left: `${(x0 * 0.5 + 0.5) * 100}%`, width: `${(x1 - x0) * 50}%`, top: `${(0.5 - e * 0.5) * 100}%`, height: `${(e - b) * 50}%` });
    });
  }

  /** two things that belong together in the picture and don't meet yet */
  thread(gap) {
    const on = gap && gap.d > 0.01 && [...gap.a, ...gap.b].every((v) => Math.abs(v) < 1.02);
    this.svg.classList.toggle('on', !!on);
    for (const d of this.dots) d.classList.toggle('on', !!on);
    if (!on) return;
    const p = ([x, y]) => [(x * 0.5 + 0.5) * 100, (0.5 - y * 0.5) * 100], a = p(gap.a), b = p(gap.b);
    this.line.setAttribute('d', `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`);
    [a, b].forEach((q, i) => Object.assign(this.dots[i].style, { left: `${q[0]}%`, top: `${q[1]}%` }));
  }

  /** the photograph the lake holds on to */
  last(photo, any, quiet) {
    if (!any) { fill(this.lastBox); return; }
    const c = el(`div.want.hand${quiet ? '' : '.fresh'}`, el('div.pic', el('img', { src: photo.thumb, alt: photo.words })), el('span', { text: T().ui.remember }));
    fill(this.lastBox, c);
  }

  /** an arrow at the edge of the picture; a: how far to turn, right is positive */
  way(a) {
    this.wayBox.classList.toggle('on', a !== null);
    if (a === null) return;
    const s = a > 0 ? 1 : -1;
    this.wayBox.style.left = s > 0 ? 'calc(100% - 74px)' : '22px';
    this.wayBox.style.transform = s > 0 ? '' : 'scaleX(-1)';
  }

  /** the ring under the thumb that walks */
  stick(p) {
    this.ring.classList.toggle('on', !!p);
    if (!p) return;
    const d = Math.hypot(p.x - p.sx, p.y - p.sy), k = Math.min(1, 46 / (d || 1));
    this.ring.style.left = `${p.sx}px`; this.ring.style.top = `${p.sy}px`;
    this.ring.firstChild.style.transform = `translate(${(p.x - p.sx) * k}px, ${(p.y - p.sy) * k}px)`;
  }
}
