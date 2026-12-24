// "Nobody leaves."  Her camera has one more fault: whoever is in the picture stays. Ten pieces of film, and a whole village
// to bring back. The finder shows only those who haven't come yet; the others are out here and get on with their day, and
// the more of them there are, the less grey it is.
import { Village } from './town.js';
import { Solids } from './sim.js';
import { ASKS } from './day1.js';
import { DAY, at, clock } from './paths.js';
import { Back, heads, lineUp, FILM, STEP_UP, STEP_BACK } from './back.js';
import { Builder, M } from './kit.js';
import { LAMPS } from './map.js';
import { drawMap, showing } from './book.js';
import { StayReel } from './stayreel.js';
import { groupcard } from './groupcard.js';
import { words } from './words.js';
import { skyAt } from '../gfx/sky.js';
import { copy, saveCanvas } from '../album.js';
import { filmType } from '../film.js';
import { UI_ICON } from '../ui/icons.js';
import { save, keep, visit, home, guest } from '../save.js';
import { el, fill, phrases, restart } from '../ui/dom.js';
import { clamp, damp, easeOut, lerp, lin, norm3, smooth } from '../gfx/math.js';

/** where you find yourself: on Old Street, just when they are pushing the elephant's cart over the bridge */
const HERE = [1.5, 20.3, -0.10], WHEN = at(8.92);
/** where the last picture is taken, and how high the water stands there */
const SQUARE = [1.6, -27.6], LEVEL = 0.72;
const YELLOW = lin('#ffcb2b'), WARM = [[1, 0.35, 0.07], [1, 0.27, 0.05], [1, 0.45, 0.12]];
/** one note for each of them, higher and higher */
const UP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
/** printed on better paper: darker darks, brighter colours */
const deeper = (c) => { const p = document.createElement('canvas'), x = p.getContext('2d'); p.width = c.width; p.height = c.height; x.drawImage(c, 0, 0); x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.36; x.drawImage(c, 0, 0); return p; };
/** a paper lantern that flies */
const PAPER = () => { const B = new Builder({}); B.lathe(0, 0, [[0.13, 0], [0.20, 0.16], [0.235, 0.34], [0.22, 0.48], [0.12, 0.57], [0.001, 0.59]], M.glow, { seg: 10, ex: 0.05 }); return B.mesh; };
const mix = (a, b, k) => (typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => v + (b[i] - v) * k));

export class Stay extends Village {
  constructor(g) {
    super(g); this.rival = 0; this.alone = true; this.many = el('b'); this.reel = el('div.sreel'); this.versus = el('p.svs'); this.box = el('div.sbox', el('p.scount', this.many, el('span')), this.reel, this.versus);
    this.plus = el('b.splus'); this.dots = el('div.sdots'); this.pool = [];
  }
  /** the same two towns, built once */
  async load() { const v = this.g.village; await v.load(); for (const k of ['V', 'solid', 'stock', 'pieces', 'past', 'cast']) this[k] = v[k]; }

  /* coming and going -------------------------------------------------------------------------------- */
  async open(rival = 0) {
    const g = this.g, k = g.go(); g.look.lock(); g.look.on = false; await g.shut(); if (k !== g.token) return;
    const wait = setTimeout(() => g.hud.screen(el('div.screen.dawn', el('p.hand', { text: words().loading }))), 260); await this.load(); clearTimeout(wait); if (k !== g.token) return;
    this.rival = rival; visit(this.guest()); this.begin();
  }
  /** a village without sentences, without visitors, and with the bridge in one piece */
  guest() {
    const done = {}; for (const a of ASKS) done[a.id] = 1; const tips = new Proxy({}, { get: () => 1, set: () => true, has: () => true }), y = new Solids(this.solid.now).floor(HERE[0], HERE[1], 2);
    return { ...this.blank(), told: true, done, tips, gifts: { arch: [['arch', at(8)]], bridge: [['bridge', at(12)]] }, gate: true, dog: 2, pos: [HERE[0], y, HERE[1], HERE[2]], tau: WHEN };
  }
  begin() {
    super.begin(); this.queue = []; const g = this.g, S = this.S, H = this.hud, w = words().stay;
    for (const a of S.asks) { a.done = false; a.shut = true; } this.glow = {}; this.lost = { list: [], tick() {}, draw() {}, near: () => null, has: () => false }; for (const f of this.folk.list) f.gone = true;
    this.back = new Back(S, this.cast.list); this.without(); this.film = FILM; this.free = false; this.took = []; this.shown = 0; this.warm = 0; this.patches = []; this.end = null; this.told_ = {}; this.seen_ = 0; this.saw = null; this.now_ = 0; this.track = []; this.hinting = 0; this.risers = this.steps = null; this.goneAt = 0; this.reading = null; this.eve = 0; this.lamped = 0; this.beat = false; this.versus.classList.remove('won');
    H.none(); H.here(''); H.goal(null); H.hint(''); H.ping(null); H.badge(0); H.ghost(null); H.onGroup = null; H.onLayer = null; H.onPause = () => this.pauseNow(); H.who('');
    this.album();
    g.hud.over.append(this.box); H.finder.append(this.dots, this.plus); g.hud.root.classList.add('stay'); this.box.querySelector('span').textContent = w.count; this.versus.textContent = this.rival ? w.vs(this.rival) : ''; fill(this.reel, Array.from({ length: FILM }, () => el('i', el('b')))); this.reel.classList.remove('free'); this.tally(); this.mark([]);
    this.later(0.9, () => { this.speak(this.rival ? w.rival(this.rival) : w.hello[0], 4); this.speak(w.hello[1], 4); });
  }
  /** pictures of the two of you go into your own notebook, although this isn't your own village */
  album() { const P = this.pose, shoot = Object.getPrototypeOf(P).shoot; P.shoot = (p) => { shoot.call(P, p); const l = save.village.poses, own = guest.own; if (!own || !l?.length) return; own.poses ||= []; own.poses.push(l[l.length - 1]); while (own.poses.length > 10) own.poses.shift(); keep(); }; }
  leave() {
    if (!this.S) return; this.box.remove(); this.dots.remove(); this.plus.remove(); this.g.hud.root.classList.remove('stay', 'staged'); this.reading = null; super.leave(); home();
  }
  remember() { /* there is nothing to come back to */ }
  /** the past, as it is drawn, without those who are here */
  without() { this.cast = { ...this.cast, list: this.S.day.cast }; }

  /* time ---------------------------------------------------------------------------------------------- */
  tick(dt, inputDt) {
    const g = this.g; this.t += dt; if (g.state !== 'village') { this.ripple(dt); return; }
    if (!this.feet(dt, inputDt)) return; const S = this.S, H = this.hud; S.flow = S.up ? 1 : 0;      // the hour waits while you walk
    if (this.voiceEnd && this.t > this.voiceEnd) { this.voiceEnd = 0; this.saying = false; H.say(''); }
    this.back.go(dt, this.t); this.wade(); this.warm = damp(this.warm, clamp(this.shown / 48), 0.9, dt); for (const q of this.patches) q.k = Math.min(1, q.k + dt / 2.4);
    this.alive.tick(dt); this.folk.tick(dt); this.birds.tick(dt); this.dog.tick(dt); this.pose.tick(dt); if (!this.S || g.state !== 'village') return;
    if (this.goneAt && this.t > this.goneAt && (!this.risers || (this.risers.fade -= dt * 1.5) <= 0)) { this.level_(); this.goneAt = 0; }
    if (this.eve) this.evening(dt); this.see(dt); this.mouse(dt); this.teach(dt); this.listen(dt);
    { const T = this.track, l = T[T.length - 1]; if (!this.end && (!l || Math.hypot(S.x - l[0], S.z - l[1]) > 0.7)) T.push([Math.round(S.x * 10) / 10, Math.round(S.z * 10) / 10]); }
  }
  /** rings in the water where they walk */
  wade() { const S = this.S; for (const h of S.kept) { if (!h.clock || !h.p.walk || h.show < 1 || h.life || S.water < h.p.y - 0.12 || Math.hypot(h.p.x - S.x, h.p.z - S.z) > 16) continue; const [x, z] = h.wet ||= [h.p.x, h.p.z]; if (Math.hypot(h.p.x - x, h.p.z - z) > 0.75) { h.wet = [h.p.x, h.p.z]; this.ripples.push({ x: h.p.x, z: h.p.z, age: 0, k: 0.3 }); } } }

  /** the film is used up, and it gets dark. The street lamps go on, and everybody who has come back lets a lantern go */
  evening(dt) {
    const S = this.S, t = this.t, A = this.alive; this.eve = Math.min(1, this.eve + dt / (this.reading ? 8.2 : 40)); this.dusk = smooth(0, 1, this.eve); if (this.reading) this.dog.posed ||= { x: this.mid.x + 0.62, z: this.mid.z + 0.4, run: true, sit: true, look: 'you' }; if (this.eve < 0.10) return;
    if (!this.lamped) { this.lamped = t; this.speak(words().stay.dark, 3.6); } LAMPS.forEach((_, i) => { if (t > this.lamped + 2 + i * 0.5 && !A.lamps.includes(i)) { A.lamps.push(i); A.lampAt[i] = t; } });
    for (const h of S.kept) {
      if (h.clock === undefined || !heads(h.m) || h.show < 1) continue; const q = h.lamp;
      if (!q) { h.lit ??= t + Math.random() * (this.reading ? 4.1 : 12); if (t < h.lit) continue; h.lamp = { x: h.p.x, y: h.p.y + (h.m.h || 1.7) + 0.1, z: h.p.z, t, s: Math.random() * 6.3 }; if (Math.hypot(h.p.x - S.x, h.p.z - S.z) < 45) this.g.sound.note?.('felt', 57 + UP[Math.floor(Math.random() * 11)], { gain: 0.07, wet: 0.9 }); continue; }
      const a = t - q.t; q.y += (0.60 * clamp(1 - a / 4) + 0.33) * dt; q.x += (0.16 * Math.sin(a * 0.5 + q.s) + 0.12) * dt; q.z -= (0.42 + 0.12 * Math.cos(a * 0.37 + q.s)) * dt; if (q.y > 44) { h.lamp = null; h.lit = t + 2 + Math.random() * 10; }
    }
  }
  /** what the camera sees: a dot over everybody who would come, and how many that is */
  see(dt) {
    const S = this.S, H = this.hud, g = this.g; H.raise(this.e, this.rect()); H.hour(S.tau, S.still);
    if (!S.up || S.raise < 0.9 || this.end && !this.free) { if (this.saw) { this.saw = null; this.now_ = 0; H.who(''); H.remark(''); this.mark([]); this.more(0); } return; }
    if ((this.look_ = (this.look_ || 0) - dt) <= 0) {
      this.look_ = 0.09; const v = this.saw = S.look(), k = new Set(S.keeps(v)), live = v.filter((o) => (heads(o.m) || o.id === 'flyer') && o.clear > 0.2 && o.size > 0.035), n = this.back.count(live.filter((o) => k.has(o)));
      this.live = live.map((o) => ({ m: o.m, on: k.has(o), high: (o.m.lift || 0) + (o.p.h ?? o.m.h ?? 1.6) * (o.p.k ?? 1) + 0.16 })); if (n > this.now_ && n > 1) g.sound.note?.('felt', 55 + UP[Math.min(12, n >> 1)], { gain: 0.05, wet: 0.3 }); this.more(n); this.now_ = n; this.naming(v);
      const why = n ? '' : live.some((o) => o.size < 0.10) ? 'near' : live.length ? '' : 'empty'; this.far_ = why && why === this.why_ ? (this.far_ || 0) + 0.09 : 0; this.why_ = why; H.remark(this.far_ > (why === 'near' ? 0.6 : 2.4) ? words().stay[why] : '');
    }
    this.mark(this.live || []);
  }
  /** a dot over each head, where it is at this very moment */
  mark(list) {
    const S = this.S, c = list.length ? S.camera() : null; let i = 0;
    for (const o of list) { const p = S.swap?.[o.m.id] || o.m.at(S.tau); if (p.hide) continue; const [x, y, d] = S.project(c, p.x, (p.y || 0) + o.high, p.z); if (d < 0.3 || Math.abs(x) > 0.985 || y > 1.02 || y < -1) continue; let n = this.pool[i]; if (!n) { n = el('i'); this.pool.push(n); this.dots.append(n); } i++; n.className = o.on ? 'on' : 'no'; n.style.transform = `translate(${((x * 0.5 + 0.5) * this.wide()).toFixed(1)}px, ${((0.5 - Math.min(0.97, y) * 0.5) * this.wide()).toFixed(1)}px)`; }
    for (; i < this.pool.length; i++) this.pool[i].className = '';
  }
  wide() { if (!(this.t < (this.wideAt || 0))) { this.wideAt = this.t + 0.5; this.wide_ = this.hud.finder.offsetWidth || 1; } return this.wide_; }
  more(n) { if (n === this.said_) return; const up = n > (this.said_ || 0); this.said_ = n; this.plus.textContent = n ? words().stay.plus(n) : ''; this.plus.classList.toggle('on', n > 0); if (up) restart(this.plus, 'up'); }

  /* the shutter ------------------------------------------------------------------------------------------ */
  press() {
    const g = this.g, S = this.S, w = words().stay; if (!S || g.state !== 'village' || this.busy > this.t && !this.reading || g.lids > 0.5) return;
    if (this.reading) { if (this.pic && this.eve) this.result(); return; } if (this.end && !this.free) { this.flash_(w.none); return; } if (!S.up) { this.raise(); return; } if (S.raise < 0.75) return;
    this.busy = this.t + 0.7; g.sound.play('shutter', { gain: 0.8, wet: 0.15 }); if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.(14);
    const src = this.print(), tau = S.tau, { list, live, n } = this.back.shoot(this.t); g.lens.flash = 0.9; this.bornAt = this.t; this.without(); this.saw = null; this.live = []; this.mark([]); this.more(0); this.now_ = 0; this.hud.remark('');
    this.alive.wake(list); for (const h of list) if (h.life) h.life.at = h.due;
    this.later(0.34, () => { this.lower(); if (live.length) g.sound.play('shimmer', { gain: 0.14, wet: 0.7 }); });
    if (!live.length) { this.flash_(w.nobody); return; }                      // that piece of film wasn't used
    save.stay.tips = 1; const i = this.took.length; this.took.push({ n, tau, small: src.small, x: S.x, z: S.z, who: live.map((h) => h.id) }); if (!this.free) this.film--; this.tally(); if (n >= 8) this.flash_(w.crowd(n), 0.6);
    let k = 0; for (const h of live) { const j = k++; this.later(h.due - this.t, () => { this.shown += heads(h.m); this.tally(); if (this.rival && this.shown > this.rival && !this.beat) { this.beat = true; this.versus.classList.add('won'); g.sound.play('shimmer', { gain: 0.2, wet: 0.8 }); } restart(this.many, 'up'); this.patch(h.p.x, h.p.z); g.sound.note?.('pluck', 60 + UP[Math.min(12, j)] + (j > 12 ? 12 * (j % 2) : 0), { gain: 0.17, wet: 0.45 }); }); }
    const seen = save.stay.seen; for (const h of live) seen[h.id] = 1; keep(); const last = live.length ? live[live.length - 1].due - this.t : 0;
    if (!this.back.missing.length) { this.later(last + 2.2, () => this.finish()); return; }
    if (this.free) return; if (!save.stay.map && i === 0) this.later(last + 3.4, () => this.flash_(w.map[g.look.touch ? 1 : 0], 0, 5)); if (this.film === 0) this.later(last + 2.6, () => this.finish()); else { this.later(last + 1.4, () => this.hintAt(i + 1)); if (this.film === 1) this.later(last + 0.8, () => this.flash_(w.last)); }
  }
  /** no such thing as two pictures on one piece of film in here */
  twice() { /* */ }
  flash_(text, wait = 0, long = 2.4) { this.later(wait, () => { this.said2 = this.t + long; this.hud.hint(text); this.hinting = 2; }); }
  /** she remembers when they were all together, as long as you haven't found out yourself */
  hintAt(k) {
    const w = words().stay.hints, T = this.told_, miss = new Set(this.back.missing.map((m) => m.id)), square = ['zhen', 'ming', 'teacher', 'sunma', 'boy1', 'auntA', 'landlady', 'fiddler'].filter((id) => miss.has(id)).length, say = (id) => { if (T[id]) return false; T[id] = 1; this.speak(w[id], 4); return true; };
    if (k >= 2 && square >= 4 && say('group')) return; if (k >= 4 && square >= 4 && say('rope')) return; if (k >= 4 && ['mahja', 'spinner', 'strong', 'bather', 'chess', 'lanternman'].every((id) => miss.has(id))) say('doors');
  }
  /** where is one of those who are missing? A different one every time */
  askHer() { if (this.end && !this.free || this.saying || this.voiceEnd) return; const t = this.tip_(this.asked = (this.asked || 0) + 1); if (t) this.speak(t, 4.4); }
  /** the film: what is on it, and what is left of it */
  tally() {
    this.many.textContent = String(this.shown); if (this.free) return;
    [...this.reel.children].forEach((n, i) => { const q = this.took[i]; n.classList.toggle('used', !!q); n.classList.toggle('next', i === this.took.length); if (q && !n.dataset.n) { n.dataset.n = String(q.n); n.style.backgroundImage = `url(${q.small})`; n.firstChild.textContent = `+${q.n}`; restart(n, 'come'); } if (!q && n.dataset.n) { delete n.dataset.n; n.style.backgroundImage = ''; n.firstChild.textContent = ''; } });
  }
  /** where somebody has come back, the colour does as well */
  patch(x, z) { const l = this.patches, q = l.find((p) => Math.hypot(p.x - x, p.z - z) < 4.5); if (q) { q.r = Math.min(11, q.r + 0.5); return; } if (l.length < 30) l.push({ x, z, r: 4, k: 0 }); }

  /** one thing after another, and only to those who haven't done it before */
  teach() {
    const S = this.S, H = this.hud, w = words().stay, i = this.g.look.touch ? 1 : 0; if (this.hinting === 2) { if (this.t < this.said2) return; this.hinting = 1; }
    let t = ''; if (this.tipped === 'mouse') return; if (!save.stay.tips && !this.end) { if (!S.up) t = this.t > 2 ? w.up[i] : ''; else { this.held_ = (this.held_ || 0) + 1 / 60; t = this.held_ > 5 && !S.still ? w.wheel[i] : w.shoot[i]; } }
    if (t) { this.hinting = 1; H.hint(t); } else if (this.hinting) { this.hinting = 0; H.hint(''); }
  }

  /* how it looks -------------------------------------------------------------------------------------------- */
  now(o = {}) {
    const n = super.now(o), k = clamp(this.warm), day = skyAt('sat', lerp(lerp(0.30, 0.42, k), 1.17, this.dusk), { azimuth: lerp(0.9, -0.35, this.dusk) }); for (const q in n.sky) if (day[q] !== undefined && q !== 'uSunDir') n.sky[q] = mix(n.sky[q], day[q], k * 0.94); if (n.sky.uSunDir) n.sky.uSunDir = norm3(mix(n.sky.uSunDir, day.uSunDir, k));
    n.age = 1 - 0.86 * k; n.spots = this.patches.map((q) => [q.x, q.z, q.r, easeOut(q.k)]); if (this.risers) n.kit.push(this.risers); if (this.reading && this.pic && !this.pose.on) n.things.push({ mesh: this.g.R.meshes.me, x: this.mid.x, y: LEVEL - n.lift, z: this.mid.z, yaw: 0, scale: 1.02, color: YELLOW, squash: 1, base: 0.46, wide: 1.2, phase: 0.4 });
    if (this.lamped) { const E = this.from || this.S; this.paper ||= this.V.upload(PAPER()); for (const h of this.S.kept) { const q = h.lamp; if (!q) continue; const a = this.t - q.t, u = clamp(a / 1.4) * clamp((44 - q.y) / 9); n.kit.push({ mesh: this.paper, x: q.x, y: q.y, z: q.z, yaw: q.s + a * 0.2, tilt: 0.05 * Math.sin(a + q.s), scale: 0.35 + 0.65 * clamp(a / 1.4), age: 0, color: WARM[Math.floor(q.s * 7) % 3], lit: 0.30, fade: Math.min(u, clamp((Math.hypot(q.x - E.x, q.z - E.z) - 0.5) / 0.7)) }); n.dots.push({ x: q.x, y: q.y + 0.25 - n.lift, z: q.z, size: 1.15, color: [1, 0.50, 0.18], alpha: (0.01 + 0.08 * this.dusk * this.dusk) * u }); } }
    return n;
  }

  /* one last picture ------------------------------------------------------------------------------------------ */
  finish() {
    if (this.end || !this.S || this.g.state !== 'village') return; const w = words().stay, W = save.stay, n = this.back.n, k = this.took.length, all = !this.back.missing.length;
    this.end = { n, shots: k, all, record: !this.free && (W.rolls || 0) > 0 && n > (W.best || 0), first: !W.rolls, free: this.free }; if (!this.free) { W.rolls = (W.rolls || 0) + 1; W.best = Math.max(W.best || 0, n); } if (all) W.all = Math.min(W.all || 999, k); keep();
    this.lower(); this.busy = this.t + 99; this.speak(all ? w.full : w.out, 2.6, true); this.later(2.3, () => this.gather());
  }
  /** everybody in rows on the square, and you with the camera in front of them. Then you run: three, two, one */
  gather() {
    const S = this.S, g = this.g, live = S.kept.filter((q) => q.clock !== undefined && heads(q.m)), L = lineUp(live), [X, Z] = SQUARE, high = (L.rows - 1) * STEP_UP + 2.5, mid = X + (L.left + L.right) / 2, span = L.right - L.left + 1.1, fov = 0.80;
    for (const q of S.kept) if (q.clock !== undefined && !live.includes(q)) { q.wait = 1e9; q.show = 0; }
    for (const o of L) { const q = o.h, p = { x: X + o.x, y: LEVEL + o.y, z: Z + o.z, yaw: -o.x * 0.035 + 0.10 * Math.sin(o.x * 7 + o.r), mesh: q.p.mesh, still: true, do: o.r || !['girl', 'tot'].includes(q.id) ? ['wave', undefined, 'laugh', undefined, undefined][(q.id.length * 3 + q.id.charCodeAt(1)) % 5] : 'laugh' }; Object.assign(q, { life: null, show: 1, grow: 1, off: false, air: 0, y: p.y, wait: 1e9, next: this.t + 99 }); S.shift(q, p); }
    this.alive.list = []; const B = new Builder({}), fresh = []; this.level_();
    for (let r = 1; r < L.rows; r++) { for (const y of [0, 1]) B.box(-L.wide / 2 - 0.1, L.wide / 2 + 0.1, y ? r * STEP_UP - 0.07 : -0.1, y ? r * STEP_UP : r * STEP_UP - 0.07, -r * STEP_BACK - (y ? 0.44 : 0.40), -r * STEP_BACK + (y ? 0.44 : 0.40), y ? M.plank : M.wood, { tint: y ? 1 : 0.8, bevel: 0 }); fresh.push({ x: X, z: Z - r * STEP_BACK, yaw: 0, c: 1, s: 0, hw: L.wide / 2 + 0.1, hd: 0.46, y0: LEVEL - 0.1, y1: LEVEL + r * STEP_UP, riser: true }); }
    if (fresh.length) { this.risers = { mesh: this.V.upload(B.mesh), x: X, y: LEVEL, z: Z, yaw: 0, age: 0, fade: 1 }; for (const q of fresh) S.now.add(q); this.steps = fresh; }
    const D = Math.max(span / 2 / Math.tan(fov / 2), high * 0.60 / Math.tan(fov / 2) * 1.6) + (L.rows - 1) * STEP_BACK * 0.5, eye = [mid, LEVEL + 1.35 + high * 0.24, Z + D]; this.shotFrom = { eye, yaw: 0, pitch: Math.atan2(LEVEL + high * 0.50 - eye[1], D), roll: 0, hfov: fov, bob: 0 };
    // where you stand: near enough to fill what you see
    const near = Math.max(5.4, Math.min(D, span / 2 / S.tx + 1.5)), you = L.you; Object.assign(S, { x: mid, z: Z + near, y: LEVEL, yaw: 0, vx: 0, vz: 0, vy: 0, climb: null }); S.y = Math.max(LEVEL, S.now.floor(S.x, S.z, LEVEL + 0.3)); S.safe = [S.x, S.y, S.z]; g.look.pitch = Math.atan2(high * 0.42 - 1.52, near); this.reading = { pitch: g.look.pitch };
    g.lens.flash = 1; g.sound.play('shimmer', { gain: 0.16, wet: 0.8 }); g.hud.root.classList.add('staged'); Object.assign(this.dog, { x: X + you.x + 0.62, z: Z + 0.5, y: LEVEL }); this.dog.posed = { x: this.dog.x, z: this.dog.z, run: true, sit: true, look: 'you' };
    const from = [mid + 1.1, S.z - 0.8], at_ = { x: X + you.x, z: Z + 0.10, y: LEVEL, s: 1 }, run = clamp(Math.hypot(from[0] - at_.x, from[1] - at_.z) / 5.2, 0.7, 2.2); this.mid = at_; this.pic = this.night = null; this.later(1.1, () => { this.pose.on = { t: 0, n: -1, h: null, at: at_, from, x: from[0], z: from[1], y: LEVEL, yaw: 0, step: 0, run, cam: {} }; this.pose.shoot = () => this.click(); this.g.sound.play('swish', { gain: 0.2, rate: 1.1, wet: 0.4 }); });
  }
  /** and that is the picture. Then it gets dark over all of them, and there is a second one */
  click() {
    const g = this.g; g.sound.play('shutter', { gain: 0.9, wet: 0.2 }); this.pic = this.develop(); g.lens.flash = 1; if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.([20, 40, 20]);
    [0, 4, 7, 12, 16].forEach((n, i) => g.sound.note?.('felt', 60 + n, { gain: 0.2, at: (g.sound.ctx?.currentTime || 0) + 0.25 + i * 0.12, wet: 0.7 })); this.later(0.9, () => { this.eve ||= 0.001; }); this.later(8.6, () => this.result());
  }
  develop() { const e = this.shotFrom.eye; return deeper(this.V.picture(this.shotFrom, this.now({ from: { x: e[0], y: LEVEL, z: e[2] } }), null, null, 1600, 1000)); }
  /** whoever goes on taking pictures needs daylight */
  dawn() { if (!this.eve) return; this.eve = this.dusk = this.lamped = 0; this.alive.lamps.length = 0; for (const h of this.S.kept) h.lamp = h.lit = null; }
  /** the steps are taken away again */
  level_() { if (this.steps) this.S.now.drop(this.steps); this.steps = this.risers = null; }
  /** the picture is taken. They stand about for a while, and one after the other they go back to what they were doing */
  part() {
    const S = this.S; this.reading = null; this.g.hud.root.classList.remove('staged'); this.dog.posed = null; this.album(); let i = 0; for (const q of S.kept) if (q.wait === 1e9) q.next = this.t + 1 + Math.random() * 6, q.wait = heads(q.m) ? this.t + 8 + 0.35 * i++ + Math.random() : this.t + 8; this.goneAt = this.t + 10 + 0.35 * i;
  }

  /* paper -------------------------------------------------------------------------------------------------------- */
  halt() { const g = this.g, H = this.hud; g.state = 'paused'; g.look.on = false; g.look.stop(); g.look.unlock(); this.S.up = false; this.winds = 0; H.finder.style.opacity = '0'; H.bubbles([]); H.posing(false); H.hint(''); this.hinting = 0; this.more(0); this.mark([]); }
  resume() { const g = this.g; if (g.state !== 'paused' || !this.S) return; if (this.free && !this.end) this.dawn(); g.hud.clearScreen(); g.state = 'village'; g.look.on = true; g.look.lock(); this.hud.key = null; this.hud.e = null; this.busy = this.t + 0.2; if (this.reading) this.part(); }
  off() { this.leave(); this.g.toTitle(); }
  /** the film, the count, and her map: turn the hour, and you see where they all were */
  pauseNow() {
    const g = this.g, w = words(), W = w.stay, S = this.S; if (!S || g.state !== 'village') return; if (this.end && !this.free) { this.result(); return; } this.halt(); save.stay.map = 1; keep();
    const c = el('canvas.vmap', { role: 'img', 'aria-label': w.tabs.map }), over = el('canvas.sover'), hour = el('b'), film = el('input', { type: 'range', min: 0, max: DAY - 1, step: 0.5, value: S.tau, 'aria-label': W.turn, oninput: () => turn() }), turn = () => { S.tau = Number(film.value); S.still = true; paint(); }, all = this.back.missing; let M_ = null, at_ = null;
    const paint = () => {
      hour.textContent = w.time(...clock(S.tau)); if (!M_) return; const { X, Z, k, big } = M_, x = over.getContext('2d'), r = Math.max(4.5, big * 0.36); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, over.width, over.height); let near = null, best = 20;
      for (const h of S.kept) if (h.clock !== undefined && heads(h.m) && h.show > 0.5) { x.strokeStyle = 'rgba(77,138,68,.8)'; x.lineWidth = 1.8; x.beginPath(); x.arc(X(h.p.x), Z(h.p.z), r * 0.62, 0, 7); x.stroke(); }
      for (const m of all) { const q = m.at(S.tau); if (q.hide) continue; const a = X(q.x), b = Z(q.z); x.fillStyle = '#ffcb2b'; x.strokeStyle = '#17131f'; x.lineWidth = 2; x.beginPath(); x.arc(a, b, r * (heads(m) > 1 ? 1.3 : (m.k || 1) < 0.9 ? 0.8 : 1), 0, 7); x.fill(); x.stroke(); if (at_) { const d = Math.hypot(a - at_[0], b - at_[1]); if (d < best) { best = d; near = [a, b, this.names()[m.id]]; } } }
      if (near?.[2]) { x.font = `${big * 1.05}px Hand, "Kaiti SC", KaiTi, serif`; const n = x.measureText(near[2]).width + 18, a = clamp(near[0] - n / 2, 4, M_.W - n - 4), b = near[1] - big * 2.1; x.fillStyle = '#17131f'; x.beginPath(); x.roundRect?.(a, b, n, big * 1.6, 6); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(near[2], a + 9, b + big * 0.82); }
    };
    const point = (e) => { const q = over.getBoundingClientRect(); at_ = M_ ? [(e.clientX - q.left) / q.width * M_.W, (e.clientY - q.top) / q.height * M_.H] : null; paint(); }; over.addEventListener('pointermove', point); over.addEventListener('pointerdown', point); over.addEventListener('pointerleave', () => { at_ = null; paint(); });
    const roll = (e) => { e.preventDefault(); film.value = String(clamp(S.tau + clamp(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160) * 0.017, 0, DAY - 1)); turn(); };
    g.hud.screen(el('div.screen.placeend.smapped', el('div.sview', el('div.smap', { onwheel: roll }, c, over), el('label.sturn', hour, film)), el('div.sside', el('h2.hand', { text: W.name }), el('p.wscore', el('b', { text: String(this.shown) }), el('span', { text: W.count })), el('p.wrest', { text: `${this.free ? '' : `${W.left(this.film)}　`}${W.missing(this.back.all - this.back.n)}` }), el('p.hand.swhere', phrases(W.where)),
      el('div.row', el('button.btn.main', { onclick: () => this.resume() }, W.keep), this.took.length ? el('button.btn.light', { onclick: () => { this.resume(); this.later(0.3, () => { this.end = null; this.finish(); }); } }, W.enough) : null), el('div.row.small', el('button.btn.ghost', { onclick: () => g.screens.settings() }, w.settings), el('button.btn.ghost', { onclick: () => this.off() }, W.quit)))));
    requestAnimationFrame(() => { if (!this.S || !c.isConnected) return; M_ = drawMap(c, this, { wide: 440 }); over.width = c.width; over.height = c.height; paint(); });
  }
  /** all those who have ever come back, on any roll */
  met() { return this.back.cast.reduce((n, m) => n + (save.stay.seen[m.id] ? heads(m) : 0), 0); }
  /** who is missing, and where she last saw one of them. She asks for herself first */
  tip_(k = 0) { const w = words().stay, miss = this.back.missing.map((m) => m.id), l = miss.filter((id) => w.who[id]); if (!miss.length) return ''; if (miss.length > 30 || !l.length) return w.others; if (l.includes('girl') && k < 2) return w.who.girl; if (l.includes('brother') && k < 3) return w.who.brother; const fresh = l.filter((id) => !save.stay.seen[id]), from = fresh.length ? fresh : l; return w.who[from[((save.stay.rolls || 0) + k) % from.length]]; }
  result() {
    const g = this.g, w = words().stay, e = this.end, W = save.stay; if (!e || !this.S || g.state === 'paused') return; if (this.reading && this.eve > 0.4) this.night = this.develop(); if (g.state === 'village') this.halt(); const btn = (k, cls, f) => el(`button.btn.${cls}`, { onclick: f }, w[k]), src = this.pic ? (e.url ||= this.pic.toDataURL('image/jpeg', 0.9)) : '', late = this.night ? (e.late ||= this.night.toDataURL('image/jpeg', 0.9)) : '';
    const more = this.rival && !e.free ? w.against(this.rival, e.n) : e.record ? w.record : !e.free && W.rolls > 1 ? w.best(W.best) : null, tip = this.tip_();
    g.hud.screen(el('div.screen.placeend.wend.sres', el(`figure.spic${late ? '.two' : ''}`, el('img', { src, alt: w.card(e.n, e.shots) }), late ? el('img', { src: late, alt: '' }) : null, late && filmType() ? el('button.splay', { onclick: () => showing(this, new StayReel(this), `huli-${e.n}`) }, el('span', { html: UI_ICON.play }), words().clip) : null), el('div.sside', el('h2.hand', { text: w.verdict(e.n, this.back.all) }), el('p.wscore', el('b', { text: String(e.n) }), el('span', { text: w.count })), more ? el('p.wfacts', { text: more }) : null, el('p.wrest', { text: `${w.shots(e.shots)}${this.back.missing.length ? `　${w.missing(this.back.all - e.n)}` : ''}` }), W.rolls > 1 ? el('p.wrest', { text: w.seen(this.met(), this.back.all) }) : null, tip ? el('div.stip', el('img', { src: g.icon('granny', 'blue'), alt: '' }), el('p.hand', phrases(tip))) : null,
      el('div.row', btn('share', 'main', () => this.send()), btn('again', 'light', () => this.again())), el('div.row.small', this.back.missing.length ? btn('more', 'ghost', () => this.onwards()) : null, btn('walk', 'ghost', () => { this.resume(); }), btn('quit', 'ghost', () => this.off())))));
  }
  again() { this.leave(); this.open(this.rival); }
  /** the film doesn't matter any more: until there is nobody left in the finder */
  onwards() { this.free = true; this.end = null; this.resume(); this.busy = 0; this.reel.classList.add('free'); this.speak(words().stay.free, 4, true); }

  /* to a friend ------------------------------------------------------------------------------------------------------ */
  async send() {
    const g = this.g, all = words(), w = all.stay, e = this.end, url = g.address(`stay-${e.n}`, true), text = w.tell(e.n, e.shots), touch = g.look.touch; let close = () => {};
    const c = await groupcard({ pic: this.night || this.pic, title: w.name, line: w.card(e.n, e.shots), n: e.n, shots: this.took.slice(0, FILM).map((q) => ({ src: q.small, n: q.n })), game: all.fin.by, url, scan: w.scan, by: `${all.fin.by}　${g.address()}` }); this.sent_ = c;
    const word = async () => { if (touch && navigator.share) { try { await navigator.share({ text, url }); return; } catch (x) { if (x.name === 'AbortError') return; } } g.hud.toast((await copy(`${text}\n${url}`)) ? w.copied : all.cantSave); };
    close = g.screens.sheet(el('div.vtwo.vone.wsend', el('img', { src: c.toDataURL('image/jpeg', 0.9), alt: text }), el('div', el('p.hand', { text: w.sendHow }), el('div.row', el('button.btn.main', { onclick: async () => { const r = await saveCanvas(c, `huli-stay-${e.n}.jpg`); if (r !== 'cancel') g.hud.toast(r === 'no' ? w.hold : all.saved); } }, all.save), el('button.btn.light', { onclick: word }, w.words), el('button.btn.ghost', { onclick: () => close() }, all.close)))));
  }

  /* keys -------------------------------------------------------------------------------------------------------------- */
  key(k) {
    const g = this.g;
    if (g.state === 'village') { if (k === 'escape' || k === 'p' || k === 'm') { this.pauseNow(); return true; } if (k === 'v') { this.pose.start(); return true; } if (k === 'f' || k === 'c') { this.S.up ? this.lower() : this.raise(); return true; } if (k === 'r') { this.S.still = false; return true; } if (k === 'h') { this.askHer(); return true; } return ['tab', 'x', 'g', 'n'].includes(k); }
    if (g.state === 'paused' && (k === 'escape' || k === 'p' || k === 'm') && !document.querySelector('.sheet')) { this.resume(); return true; } return false;
  }
}
