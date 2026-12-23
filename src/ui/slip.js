// On the screen while you walk: the slip with the wanted photographs, the last photograph,
// marks around what counts, a thread between two things that should meet, and the way to the door.
import { el, $, fill, restart, letters } from './dom.js';
import { UI_ICON } from './icons.js';
import { T, lang } from './i18n.js';
import { clamp } from '../gfx/math.js';
import { tale } from './tale.js';
import { ASKS } from '../core/asks.js';

const NS = 'http://www.w3.org/2000/svg';

/** a small drawing of a wanted photograph, put together from pictures of the things themselves.
    Items are placed in percent: x is the middle, y the foot, w the width */
export function sketch(g, ask) {
  const I = (kind, color, x, y, w, o = {}) => { const e = el('img', { src: g.icon(kind, color), alt: '', style: { left: `${x - w / 2}%`, bottom: `${y}%`, width: `${w}%`, ...(o.flip ? { transform: 'scaleY(-1)', opacity: 0.5 } : {}), ...(o.z ? { zIndex: o.z } : {}), ...(o.up ? { transform: `rotate(${o.up}deg)` } : {}) } }); return e; };
  const sun = (x, y, w) => el('i.sun', { style: { left: `${x - w / 2}%`, bottom: `${y}%`, width: `${w}%` } });
  const C = ['blue', 'yellow', 'red', 'white', 'blue', 'yellow'], q = ask, a = [];
  if (ask.story) return el(`div.sketch${q.is === 'mirror' ? '.wet' : ''}`, riddle(q, I, sun));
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

/** the same for the album, where it only comes up after a while */
function riddle(q, I, sun) {
  if (q.is === 'shown' && q.kind === 'radio') return I('radio', 'blue', 50, 13, 68);
  if (q.is === 'close' && q.kind === 'clock') return I('clock', 'red', 50, 1, 80);
  if (q.is === 'share' && q.of.includes('radio')) return [I('radio', 'blue', 19, 20, 36), I('cat', 'yellow', 50, 20, 27), I('clock', 'red', 80, 18, 30)];
  if (q.is === 'shown' && q.kind === 'boat') return I('boat', 'yellow', 50, 20, 90);
  if (q.is === 'mirror' && q.kind === 'moon') return [I('moon', 'yellow', 50, 6, 68, { flip: true }), el('i.waves')];
  if (q.is === 'on' && q.a === 'moon' && q.b === 'boat') return [I('moon', 'yellow', 50, 48, 35), I('boat', 'yellow', 50, 0, 86, { z: 2 })];
  if (q.is === 'profile') return [I('girl', 'red', 23, 9, 37), el('i.edge'), I('kid', 'yellow', 77, 9, 41)];
  if (q.is === 'wish' || q.kind === 'cake') return I('cake', 'white', 50, 12, 65);
  if (q.is === 'share') return [I('cake', 'white', 30, 10, 47), I('cat', 'yellow', 70, 16, 37)];
  if (q.is === 'pack') return I(['cat', 'radio', 'clock'][q.i], ['yellow', 'blue', 'red'][q.i], 50, 14, 58);
  if (q.is === 'smile') return [I('chair', 'red', 30, 8, 60), I('kid', 'yellow', 70, 8, 54)];
  if (q.is === 'shown' && q.kind === 'granny') return I('granny', 'blue', 50, 2, 72);
  const two = { boy: [['boy', 'blue', 42, -4, 60], ['moon', 'yellow', 66, 62, 34]], chair: [['chair', 'red', 50, 0, 62], [q.a, 'yellow', q.a === 'moon' ? 52 : 50, 34, q.a === 'moon' ? 38 : 34, { z: 3 }]], helmet: [['tree', 'white', 50, 26, 66], ['helmet', 'white', 50, -2, 56, { z: 3 }]], house: [['house', 'red', 50, -30, 80], ['cat', 'yellow', 50, 48, 30, { z: 3 }]], boat: [['boat', 'red', 50, -4, 86, { z: 3 }], ['elephant', 'blue', 50, 20, 52]], phone: [['phone', 'white', 50, 0, 64], ['rabbit', 'white', 48, 42, 34, { z: 3 }]] };
  if (q.is === 'count' || q.is === 'last') return I(q.kind, q.kind === 'cat' ? 'yellow' : q.kind === 'rabbit' ? 'white' : 'red', 50, 8, 62);
  if (q.is === 'on' && !q.b) return [I('sewing', 'blue', 50, 0, 58), I('whale', 'red', 50, 48, 44, { z: 2 }), el('i.haze')];
  if (q.is === 'on') return two[q.b].map((v) => I(...v));
  if (q.is === 'both') return [I(q.kind, 'yellow', 50, 48, 44), I(q.kind, 'yellow', 50, 0, 44, { flip: true })];
  if (q.is === 'hook') return [I('angler', 'blue', 44, 30, 90), I('moon', 'yellow', 87, 4, 26, { flip: true })];
  if (q.is === 'size') return q.a === 'soldier' ? [I('soldier', 'blue', 72, 34, 16), I('cat', 'yellow', 34, 4, 62)] : q.b === 'cat' ? [I('kid', 'yellow', 30, 8, 48), I('cat', 'yellow', 70, 8, 48)] : [I('granny', 'blue', 28, 8, 40), I('kid', 'yellow', 68, 2, 66)];
  if (q.is === 'face') return [I('grandpa', 'white', 50, -22, 92), I('fullmoon', 'yellow', 50, 48, 46, { z: 3 })];
  if (q.is === 'framed') return [
    ...(q.also ? [I(q.a, 'blue', 61, 22, 31), I(q.also, 'red', 39, 22, 26)] : [I(q.a, q.ink, 50, 21, 43)]),
    I('frame', 'red', 50, 2, 80, { z: 2 }),
  ];
  if (q.is === 'sun' && q.through) return [sun(50, 25, 31), I('frame', 'red', 50, 2, 80, { z: 2 })];
  if (q.is === 'shown' && q.kind === 'photographer') return I('photographer', 'yellow', 50, 0, 72);
  if (q.is === 'mirror' && q.kind === 'photographer') return [I('kid', 'yellow', 50, 6, 68, { flip: true }), el('i.waves')];
  if (q.is === 'portrait') return [I('granny', 'blue', 30, 44, 39), I('photographer', 'yellow', 70, 44, 43), I('girl', 'red', 30, 9, 35, { flip: true }), I('kid', 'yellow', 70, 5, 39, { flip: true })];
  if (q.is === 'sun') return [I('wick', 'white', 50, -4, 66), sun(50, 52, 30)];
  if (q.is === 'with') return [I('boat', 'yellow', 50, 4, 84, { z: 3 }), I('sewing', 'blue', 22, 34, 32), I('hen', 'white', 50, 36, 30), I('radio', 'red', 79, 34, 30)];
  if (q.is === 'each') return [0, 1, 2, 3].flatMap((i) => [I('chair', 'red', 15 + i * 23.5, 34, 27), I('rabbit', ['white', 'yellow', 'blue', 'red'][i], 15 + i * 23.5, 6, 24, { z: 2 })]);
  if (q.is === 'none') return I(q.with, 'blue', 50, 6, 60);
  if (q.is === 'mirror') return [I(q.kind === 'granny' ? 'girl' : q.kind, q.kind === 'granny' ? 'red' : 'white', 50, 4, 76, { flip: true }), el('i.waves')];
  if (q.is === 'answer') return [I('house', 'red', 25, 46, 40), I('boat', 'yellow', 74, 50, 46), I('helmet', 'white', 26, 6, 38), I('moon', 'yellow', 74, 2, 38)];
  if (q.is === 'shown') return q.kind === 'door' ? I('door', 'red', 50, 4, 64) : [I('chair', 'red', 50, 0, 70), I('sitter', 'blue', 50, 14, 62, { z: 2 })];
  return [];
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
    this.zoomStep = el('button.round.zoomstep', { onclick: () => g.look.nextZoom() });
    this.hint = el('button.round.askher', { onclick: () => this.w.hint() }, '?');
    g.look.onZoom = (z) => {
      const value = z.toFixed(1) + '×';
      this.zoomStep.textContent = value;
      if (!this.zoomStep.isConnected) {
        this.lens.textContent = value; this.lens.classList.add('on'); clearTimeout(this.lensOff);
        this.lensOff = setTimeout(() => this.lens.classList.remove('on'), 900);
      }
      g.walker?.zoomed();
    };
  }

  show(walker, onPause) {
    const t = T(), g = this.g, L = walker.level, S = walker.sim, P = t.places[L.id];
    this.w = walker; this.onPause = onPause; this.pause.setAttribute('aria-label', t.ui.pause);
    this.slip.classList.toggle('tale', !!L.story);
    this.cards = L.saying ? [] : L.story ? S.asks.map((a) => { const p = walker.photos[a.i], c = el('div.want.hand.riddle', el('div.pic', p ? el('img', { src: p.thumb, alt: '' }) : null), el('span')); c.classList.add(a.done ? 'done' : 'wait'); return c; }) : L.same ? [this.copy(walker)] : S.asks.map((a) => { const p = walker.photos[a.i], c = el('div.want.hand', el('div.pic', p ? el('img', { src: p.thumb, alt: '' }) : sketch(g, a)), el('span', { text: P[2][a.i] })); if (a.done) c.classList.add('done'); return c; });
    fill(this.slip, this.cards);
    this.stepwise();
    fill(this.lastBox);
    this.marks = [];
    fill(this.markBox);
    this.film ||= el('div.viewfinder');
    if (L.same) this.h.over.append(this.film);
    if (L.story) { this.her ||= el('div.voice', el('i', el('img', { src: g.icon('granny', 'blue'), alt: '' })), el('p.hand', { role: 'status' })); this.her.classList.remove('on'); this.h.over.append(this.her); }
    this.bits?.remove(); this.bits = null;
    this.h.over.append(this.svg, ...this.dots, this.markBox, this.slip, this.lastBox, this.wayBox);
    this.h.root.append(this.pause, this.ring, this.lens);
    if (g.look.touch && L.story) {
      this.zoomStep.textContent = g.look.zoom.toFixed(1) + '×';
      this.zoomStep.setAttribute('aria-label', tale().zoomStep);
      this.hint.setAttribute('aria-label', tale().hint);
      this.h.root.append(this.zoomStep, this.hint);
    }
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
  guide(label, seat, sitting) {
    if (!this.cue) this.cue = el('div.storycue', { role: 'status' });
    if (!this.cue.isConnected) this.h.over.append(this.cue);
    if (this.cue.textContent !== label) this.cue.textContent = label;
    if (seat && !this.seat?.isConnected) {
      this.seat = el('button.btn.seat', { onclick: () => this.w.sit() }, (this.g.look.touch ? '' : 'F · ') + tale().settle);
      this.h.root.append(this.seat);
    }
    if (!seat) this.seat?.remove();
    this.h.root.classList.toggle('sitting', sitting);
  }
  handoff() { this.h.root.classList.add('handed'); }
  reveal(p) {
    this.print = el('div.herprint.hand', el('img', { src: p.keep, alt: p.words }), el('p', { text: tale().hers }));
    this.h.over.append(this.print);
    this.h.root.classList.add('printed');
  }
  hide() {
    this.h.root.classList.remove('handed', 'printed', 'sitting', 'inframe', 'developing');
    for (const n of [this.zoomStep, this.hint, this.cue, this.seat, this.print, this.bits, this.film, this.her, this.svg, ...this.dots, this.markBox, this.slip, this.lastBox, this.wayBox, this.pause, this.ring, this.lens]) n?.remove();
  }

  /* sayings: the words themselves, and which of them are true already */
  words(bits) {
    this.tiles = bits.map(([text], i) => el('b', { style: { '--i': i } }, text));
    this.bits = el(`div.bits${lang.id === 'zh' ? '.zh' : ''}`, { 'aria-label': bits.map((b) => b[0]).join(lang.id === 'zh' ? '' : ' ') }, this.tiles);
    this.h.over.append(this.bits); this.wasLit = [];
  }
  lit(on, all) {
    if (!this.bits) return;
    on.forEach((v, i) => { if (v !== this.wasLit[i]) { this.wasLit[i] = v; this.tiles[i].classList.toggle('on', v); if (v) restart(this.tiles[i], 'turn'); } });
    if (all !== this.allLit) { this.allLit = all; this.bits.classList.toggle('all', !!all); }
  }
  /** large and in the middle while the eyes are shut, then up out of the way */
  intro(on) { this.bits?.classList.toggle('intro', on); this.allLit = undefined; }
  stamp() { if (this.bits) restart(this.bits, 'got'); }

  /* the album: one sentence at a time, on a photograph that hasn't come up yet */
  riddle(text, ask) {
    const c = this.cards[ask.i];
    this.open_ = $('.pic', c);
    fill(this.open_, el('div.dev', sketch(this.g, { ...ask, story: true })), el('div.veil'));
    $('span', c).textContent = text; c.classList.toggle('mute', !text);
    c.classList.remove('wait'); restart(c, 'come'); this.dev = -1; this.develop(0);
  }
  /** k: how much of the photograph can be made out, 0 to 1 */
  develop(k) { if (!this.open_ || Math.abs(k - this.dev) < 0.008) return; this.dev = k; this.open_.style.setProperty('--d', k.toFixed(3)); }
  /** her voice, at the foot of the picture */
  speak(text, at) { if (!this.her) return; this.her.classList.toggle('on', !!text); if (text) { const p = $('p', this.her); p.textContent = text; letters(p, text, at); restart(this.her, 'come'); } }

  /** where one request follows another, the later ones wait face down */
  stepwise() { const S = this.w.sim; if (!S.level.steps || S.level.story) return; const at = S.asks.findIndex((a) => !a.done); this.cards.forEach((c, i) => c.classList.toggle('later', at >= 0 && i > at)); }

  done(i, photo) { const c = this.cards[i]; if (!c) return; if (this.w.level.story) { this.open_ = null; c.classList.remove('wait', 'come', 'mute'); $('span', c).textContent = ''; } fill($('.pic', c), photo ? el('img', { src: photo.thumb, alt: '' }) : null); c.classList.toggle('none', !photo); c.classList.remove('now'); c.classList.add('done'); restart(c, 'stamp'); this.stepwise(); }

  /** which requests a photograph would answer right now, and what it is about */
  now(ready) {
    if (this.w.level.story) {
      this.h.root.classList.toggle('inframe', ready.length > 0);
      this.h.root.classList.toggle('developing', !!this.w.next);
    }
    const on = new Set(ready.map((r) => r.ask.i));
    this.cards.forEach((c, i) => c.classList.toggle('now', on.has(i)));
    // a number means that number: show how many there are in the picture
    const S = this.w.sim;
    for (const a of S.asks) {
      if (S.level.story && a.is !== 'with') continue;
      const c = this.cards[a.i], have = ASKS[a.is]?.have, need = a.n || 1;
      if (!have || !c || a.is === 'same') continue;
      const n = a.done || !S.live(a) ? 0 : have(a, S.list, S), show = n > 0 && (need > 1 || n > need), b = (c.tally ||= c.appendChild(el('b.tally')));
      if (b.textContent !== String(n)) b.textContent = n;
      b.className = `tally${show ? ' on' : ''}${n === need ? ' just' : n > need ? ' over' : ''}`;
    }
    const who = [...new Map(ready.flatMap((r) => r.who).filter((o) => !o.quiet).map((o) => [o.t || 'sun', o])).values()].slice(0, 8);
    while (this.marks.length < who.length) { const m = el('div.mark'); this.marks.push(m); this.markBox.append(m); }
    this.marks.forEach((m, i) => {
      const o = who[i];
      m.classList.toggle('on', !!o);
      if (!o) return;
      const wet = ready.some((r) => r.ask.is === 'mirror'), both = ready.some((r) => r.ask.is === 'portrait'), lo = wet || both ? o.m0 : o.b, hi = wet ? o.m1 : o.e, x0 = clamp(o.x0, -0.99, 0.99), x1 = clamp(o.x1, -0.99, 0.99), b = clamp(lo, -0.99, 0.99), e = clamp(hi, -0.99, 0.99);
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
