// "Where was this taken?"  A photograph of sixty years ago, the town it was taken in, and three pieces of film. Every day
// there is one that is the same for everybody, and any picture of your own can be sent to a friend as eleven letters. Or five
// of them on one roll: eight pieces of film, so three may be spent twice, and whoever has the same four letters gets the same five.
import { Village } from './town.js';
import { Solids } from './sim.js';
import { ASKS } from './day1.js';
import { TREE, TOWER, STAGE, HOME, WELL } from './map.js';
import { PEAK } from './country.js';
import { HOUR, at, clock } from './paths.js';
import { pack, unpack, apart, points, squares, FOUND } from './spot.js';
import { spotOf, loose, five, rollId } from './spots.js';
import { postcard } from './postcard.js';
import { drawMap } from './book.js';
import { words } from './words.js';
import { save, keep, visit, home, today } from '../save.js';
import { DAY_ONE } from '../core/daily.js';
import { el, fill, phrases, restart } from '../ui/dom.js';
import { copy, saveCanvas } from '../album.js';
import { clamp, wrap } from '../gfx/math.js';
import { lang } from '../ui/i18n.js';

const FILM = 3, ROLL = 8, far = Math.hypot, zh = () => lang.id === 'zh', comma = () => (zh() ? '，' : ', ');
/** what is alive again in the town of today while you are only visiting. The wishes have all been granted */
const LIT = ['arch', 'bridge', 'five', 'post', 'pear', 'two', 'under'];
/** where you find yourself: never too near, never at the other end */
const DOORS = [[0.4, 60], [0.5, 12.4], [-24, -6.4], [27, -6.4], [0.5, -14.5], [-16, -14.5], [0.6, 33]];
/** what somebody would call the place where the camera stood: name, x, z, how far that goes */
const PLACES = [['bridge', 0, 0, 9], ['well', ...WELL, 6.5], ['tree', ...TREE, 7.5], ['stage', STAGE[0], STAGE[1] + 5, 10], ['tower', ...TOWER, 10], ['tea', -11, 10.5, 7], ['rice', -7, 34.6, 6], ['photo', 12, 26, 8], ['arch', 0, 47, 7], ['school', 37, -24, 14], ['home', ...HOME, 12]];
const placeOf = (q) => { const l = PLACES.map(([id, x, z, r]) => [id, far(q.x - x, q.z - z) / r]).sort((a, b) => a[1] - b[1])[0]; if (l[1] < 1) return l[0]; if (Math.abs(q.z) < 9.5 && Math.abs(q.x) < 50) return 'canal'; if (Math.abs(q.x) < 5 && q.z > 8 && q.z < 46) return 'street'; if (q.z > 50 && Math.abs(q.x) < 16) return 'road'; return q.z < -62 && far(q.x - PEAK.x, q.z - PEAK.z) < 60 ? 'pagoda' : l[1] < 1.6 ? l[0] : Math.abs(q.x) > 46 || q.z < -58 || q.z > 58 ? 'fields' : q.x > 0 ? 'east' : 'west'; };
const hourOf = (h) => (h < 8.5 ? 0 : h < 11 ? 1 : h < 13.2 ? 2 : h < 17 ? 3 : h < 19.2 ? 4 : 5);
const chooseBy = (id, n) => [...id].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7) % n;

export class Where extends Village {
  constructor(g) {
    super(g); this.quest = null;
    this.pic = el('button.wpic', { onclick: () => this.near(!this.big) }, el('i')); this.foot = el('div.wfoot'); this.rows_ = el('div.wrows'); this.on_ = el('button.wnextb', { onclick: () => this.next() }); this.box = el('div.wbox', this.pic, this.foot, this.rows_, this.on_);
    this.card = el('div.wbig', { onclick: () => { this.g.look.lock(); this.near(false); } }, el('figure', el('div.wpaper'), el('figcaption.hand')), el('p.wput'));
  }
  /** the same two towns, built once */
  async load() { const v = this.g.village; await v.load(); for (const k of ['V', 'solid', 'stock', 'pieces', 'past', 'cast']) this[k] = v[k]; }

  /* which photograph -------------------------------------------------------------------------------- */
  /** the one everybody gets today, or the one they got on some other day */
  daily(day = today(), rival = 0) { const code = spotOf(day); return this.open({ code, q: unpack(code), day, old: day !== today(), rival }); }
  another() { const code = loose(save.where.seen, save.where.n); return this.open({ code, q: unpack(code) }); }
  /** the one a friend has sent */
  sent(code, rival = 0) { const q = unpack(code); if (!q) return false; this.open({ code, q, friend: true, rival }); return true; }
  make() { return this.open({ make: true }); }
  /** five of them, one after the other. rival: what the friend made of it who sent the link */
  roll(id = rollId(), rival = 0) { const codes = five(id); return this.open({ code: codes[0], q: unpack(codes[0]), rival, roll: { id, codes, i: 0, film: ROLL, got: [], asked: 0 } }); }

  async open(quest) {
    const g = this.g, k = g.go(); g.look.lock(); g.look.on = false; await g.shut(); if (k !== g.token) return;
    const wait = setTimeout(() => g.hud.screen(el('div.screen.dawn', el('p.hand', { text: words().loading }))), 260); await this.load(); clearTimeout(wait); if (k !== g.token) return;
    this.quest = quest; const T = save.village.tips; if (T.shoot && T.wheel2) save.where.tips.all = 1; visit(this.guest(save.village)); this.begin();
  }
  /** a village nobody has asked you anything in */
  guest(own) {
    const done = {}; for (const a of ASKS) if (a.by || LIT.includes(a.id) || own.done?.[a.id]) done[a.id] = 1; const tips = new Proxy({}, { get: () => 1, set: () => true, has: () => true });
    return { ...this.blank(), told: true, done, tips, gifts: { arch: [['arch', at(8)]], bridge: [['bridge', at(12)]] }, gate: true, dog: 2, pos: this.door(this.quest.q), tau: at(12) };
  }
  door(q) {
    const s = q ? DOORS.map((d) => [d, far(d[0] - q.x, d[1] - q.z)]).sort((a, b) => Math.abs(a[1] - 48) - Math.abs(b[1] - 48))[0][0] : DOORS[1], y = new Solids(this.solid.now).floor(s[0], s[1], 4);
    return [s[0], y, s[1], Math.abs(s[1]) < 20 && Math.abs(s[0]) > 10 ? (s[0] < 0 ? Math.PI / 2 : -Math.PI / 2) : -0.04];
  }

  begin() {
    super.begin(); this.queue = []; const g = this.g, S = this.S, H = this.hud, w = words().where, q = this.quest;
    this.lost = { list: [], tick() {}, draw() {}, near: () => null, has: () => false }; this.asked = new Set(); this.secs = 0; this.over = false; this.end = null; this.big = false; this.stage = 0; this.reading = null; this.told_ = false; this.track = []; this.marks = []; this.tries = [];
    H.none(); H.here(''); H.goal(null); H.hint(''); H.ping(null); H.badge(0); H.ghost(null); H.poseb.firstChild.textContent = 'E'; H.poseb.lastChild.textContent = w.askThem; H.onPose = () => this.askThem(); H.onGroup = null; H.onPause = () => this.pauseNow();
    g.hud.over.append(this.box, this.card); g.hud.root.classList.add('where'); g.hud.root.classList.toggle('making', !!q.make); fill(this.rows_); this.card.classList.remove('on'); this.on_.classList.remove('on');
    if (q.make) { this.foot.textContent = w.making; g.look.pitch = 0; return; }
    S.stands = null; this.hold(); const old = q.day && !q.old && save.where.days[q.day]; if (old) { this.end = { ...old, again: true }; this.later(0.05, () => this.result()); return; }
    this.near(true, true);
  }
  /** this is the one you are looking for now */
  hold() {
    const S = this.S, q = this.quest, R = q.roll, n = this.g.look.touch ? 512 : 720; this.tries = []; if (this.bestOf !== q.code) this.best = null; this.bestOf = q.code; this.hints = {}; this.laid = -1; this.over = false; this.hud.ghost(null);
    this.photo = this.under({ cam: [q.q.x, q.q.y, q.q.z, q.q.yaw, q.q.pitch, 2 * Math.atan(S.tx * S.fx)], tau: q.q.tau }, n); this.url = this.photo.toDataURL('image/jpeg', 0.86); this.box.classList.toggle('many', !!R); this.pic.dataset.n = R ? `${R.i + 1} / ${R.codes.length}` : ''; this.on_.classList.remove('on');
    this.pic.style.setProperty('--pic', `url(${this.url})`); this.pic.setAttribute('aria-label', words().where.name); this.card.querySelector('.wpaper').style.backgroundImage = `url(${this.url})`; this.score();
  }
  leave() {
    if (!this.S) return; const r = this.g.hud.root; this.box.remove(); this.card.remove(); r.classList.remove('where', 'making'); this.hud.ghost(null); this.hud.poseb.firstChild.textContent = 'V'; this.reading = null; super.leave(); home();
  }
  remember() { /* there is nothing to come back to */ }

  /* the photograph in your hand ------------------------------------------------------------------------ */
  /** held up in front of your face, or back in the corner */
  near(on, first = false) {
    const g = this.g, w = words().where, q = this.quest, S = this.S; if (!S || q.make || g.state !== 'village' || on === this.big) return; this.big = on; if (on && S.up) this.lower(); if (on && !first) save.where.tips.near = 1;
    const [, cap] = this.card.firstChild.children, R = q.roll, last = R?.got[R.got.length - 1], title = q.day ? w.daily(w.date(new Date(DAY_ONE + (q.day - 1) * 864e5))) : q.friend || q.rival ? w.friend : R ? w.roll : w.loose, dare = q.rival && !last ? w.rival(q.rival) + (zh() ? '' : ' ') : '';
    if (on) { fill(cap, first ? [el('b', { text: last ? w.nth(R.i + 1, R.codes.length) : R ? w.roll : w.name }), el('span', phrases(last ? w.soFar(last.p, this.sum(), R.film, this.spare() === 1) : dare + (R ? w.rollHow : w.how)))] : null); this.card.lastChild.textContent = (first ? `${last ? w.roll : title}　` : '') + w.put[g.look.touch ? 1 : 0]; }
    this.card.classList.toggle('first', first); this.card.classList.toggle('on', on); this.reading = on ? { pitch: g.look.pitch } : null; g.look.stop(); g.sound.play('swish', { gain: 0.16, rate: on ? 1.1 : 0.85, wet: 0.4 });
  }
  /** how much film there is, and how close the pictures so far have come */
  score() { const w = words().where; const R = this.quest.roll, all = R ? ROLL : FILM, gone = R ? ROLL - R.film : this.tries.length; fill(this.foot, el('span.wfilm', Array.from({ length: all }, (_, i) => el(`i${i < gone ? '.gone' : ''}`))), el('span.wtime')); fill(this.rows_, this.tries.map((t) => el('p', bar(t.p), el('span', { text: `${w.far(t.far)}${comma()}${w.late(t.late)}` })))); this.clocked = null; }
  /** laid over what the camera sees, to see whether it fits */
  lay() { const H = this.hud, n = this.quest.make || !this.S.up || this.end && !this.end.seen ? 0 : this.over ? 2 : 1; if (n === this.laid) return; this.laid = n; H.layer(0); H.layer(n); if (n) H.layer_.lastChild.textContent = words().where.over[n - 1]; }
  twice() {
    const H = this.hud, S = this.S; if (!S || this.quest.make || this.g.state !== 'village' || this.big) return; if (!S.up) { this.raise(); this.over = false; }
    this.over = !this.over; H.ghost(this.over ? this.photo : null, 0); H.first_.classList.remove('on'); this.g.sound.play('swish', { gain: 0.12, rate: this.over ? 1.3 : 0.9, wet: 0.3 }); save.where.tips.near = 1;
  }
  crank(secs) { super.crank(this.over ? secs * 0.4 : secs); if (secs && this.S?.up) this.wound = (this.wound || 0) + Math.abs(secs); }

  /* asking ---------------------------------------------------------------------------------------------- */
  /** what strangers say to a stranger */
  lines(f) { return words().folk[f.id]?.near; }
  someone() {
    const S = this.S; if (S.up || this.big || this.end || this.quest.make) return null; let best = null, b = 9;
    for (const f of this.folk.list) { if (f.gone || !words().folk[f.id]) continue; const dx = f.x - S.x, dz = f.z - S.z, d = far(dx, dz), a = Math.abs(wrap(Math.atan2(dx, -dz) - S.yaw)); if (d > 5.6 || a > 1.0 || Math.abs(f.y - S.y) > 1.6) continue; if (d + a * 2 < b) { b = d + a * 2; best = f; } } return best;
  }
  /** everybody recognises something else in it */
  hint(f) {
    const w = words().where, q = this.quest.q, h = q.tau / HOUR + 6, i = this.folk.list.filter((o) => words().folk[o.id]).indexOf(f), d = far(q.x - f.x, q.z - f.z), any = (l) => l[chooseBy(f.id, l.length)]; let kind = ['is', 'way', 'hour', 'who'][i % 4];
    if (kind === 'who') { const s = this.look2q(q), N = words().names, o = s.filter((v) => N[v.id] && v.seen > 0.4 && v.size > 0.07).sort((a, b) => b.size * b.seen - a.size * a.seen)[0]; if (o) return { t: any(w.who)(N[o.id]) }; kind = 'way'; }
    if (kind === 'way') return { t: any(w.way)(w.steps[d < 28 ? 0 : d < 65 ? 1 : 2]), to: q }; if (kind === 'hour') return { t: any(w.hour)(w.hours[hourOf(h)]) }; return { t: any(w.is)(w.places[placeOf(q)]) };
  }
  /** who is in that picture */
  look2q(q) { const S = this.S, m = [S.x, S.y, S.z, S.yaw, S.pitch, S.tau]; Object.assign(S, q); const v = S.look(); [S.x, S.y, S.z, S.yaw, S.pitch, S.tau] = m; return v; }
  askThem() {
    const f = this.someone(); if (!f || this.g.state !== 'village') return; const w = words().where, h = this.hints[f.id], n = h || (this.hints[f.id] = this.hint(f)); this.asked.add(f.id); save.where.tips.ask = 1;
    f.line = ''; f.i = 0; f.said = 0; f.rest = 0; f.must = true; for (const o of this.folk.list) if (o !== f) o.line = ''; f.queue = h ? [n.t] : [w.look[this.asked.size % w.look.length], n.t]; const S = this.S; f.look2 = { x: S.x, z: S.z, till: this.t + 1.9 }; f.startAt = this.t + 0.1; if (n.to) this.later(h ? 0.1 : 2.0, () => { f.look2 = { x: n.to.x, z: n.to.z, till: this.t + 6 }; }); this.g.sound.play('tick', { gain: 0.2, rate: 1.2 });
  }

  /* time ------------------------------------------------------------------------------------------------ */
  tick(dt, inputDt) {
    const g = this.g; this.t += dt; if (g.state !== 'village') { this.ripple(dt); return; }
    if (!this.feet(dt, inputDt)) return; const S = this.S, H = this.hud, q = this.quest;
    if (!this.end) { const T = this.track, l = T[T.length - 1]; if (!l || far(S.x - l[0], S.z - l[1]) > 0.7) T.push([Math.round(S.x * 10) / 10, Math.round(S.z * 10) / 10]); }
    if (!this.big && !this.end && !q.make) { this.secs += dt; const s = Math.floor(this.secs); if (s !== this.clocked) { this.clocked = s; const n = this.foot.lastChild; n.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; } }
    H.raise(this.e, this.rect()); H.hour(S.tau, S.still); this.lay(); if (S.up) { this.look_ = (this.look_ || 0) - dt; if (S.raise > 0.9 && this.look_ <= 0) { this.look_ = 0.09; this.naming(this.saw = S.look()); } } else if (this.saw) { this.saw = null; H.who(''); }
    this.folk.tick(dt); this.birds.tick(dt); this.dog.tick(dt); this.asks_ = (this.asks_ || 0) - dt; if (this.asks_ < 0) { this.asks_ = 0.2; const f = this.someone(); H.posing(!!f && !f.queue.length); }
    this.mouse(dt); this.teach(dt); this.listen(dt);
  }
  /** one thing after another, and only to those who haven't done it before */
  teach(dt) {
    const S = this.S, H = this.hud, w = words().where, T = save.where.tips, i = this.g.look.touch ? 1 : 0, say = (t) => { if (t) { this.hinting = 1; H.hint(t); } else if (this.hinting) { this.hinting = 0; H.hint(''); } }; if (this.tipped === 'mouse') return; if (this.big || this.end || this.quest.make && S.walked > 3) { say(''); return; }
    if (this.may()) { say(w.onward[i]); return; }
    if (!T.all) {
      if (S.walked < 3 && !S.up) say(w.walk[i]); else if (!S.up) say(this.upped ? '' : w.up[i]); else if ((this.wound || 0) < 5) { this.upped = 1; say(w.wheel[i]); } else { this.upped += dt; say(w.shoot[i]); if (this.upped > 7) T.all = 1; } return;
    }
    if (!T.near && S.up && !this.over && !this.quest.make) { say(w.near[i]); if ((this.nearing = (this.nearing || 0) + dt) > 7) T.near = 1; } else say(!T.ask && !S.up && this.secs > 45 && this.secs < 53 ? w.ask : '');
  }

  /* the shutter ------------------------------------------------------------------------------------------- */
  press() {
    const g = this.g, S = this.S; if (!S || g.state !== 'village' || this.busy > this.t || g.lids > 0.5) return;
    if (this.big) { this.near(false); return; } if (this.end) { this.pauseNow(); return; } if (!S.up) { this.raise(); return; } if (S.raise < 0.75) return;
    this.busy = this.t + 0.7; g.sound.play('shutter', { gain: 0.8, wet: 0.15 }); if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.(14);
    const src = this.print(), got = { x: S.x, y: S.y, z: S.z, yaw: S.yaw, pitch: S.pitch, tau: S.tau }; g.lens.flash = 0.9;
    if (this.quest.make) { this.later(0.5, () => this.made(src, got)); return; }
    const R = this.quest.roll, r = apart(this.quest.q, got), p = points(r); this.track.push([got.x, got.z]); this.marks.push({ x: got.x, z: got.z, n: R ? R.i + 1 : this.tries.length + 1 }); if (R) R.film--; this.tries.push({ ...r, p, got, src: src.keep, full: src.full.toDataURL('image/jpeg', 0.86) }); this.score(); restart(this.rows_, 'come'); this.hud.photo(src.small, p >= FOUND, null);
    (p >= FOUND ? [0, 4, 7, 12] : p >= 70 ? [0, 4, 7] : p >= 40 ? [0, 4] : [0]).forEach((n, i) => g.sound.note?.('felt', 64 + n, { gain: 0.2, at: (g.sound.ctx?.currentTime || 0) + 0.35 + i * 0.12, wet: 0.7 }));
    this.later(0.4, () => { this.lower(); if (p >= FOUND) g.sound.play('shimmer', { gain: 0.16, wet: 0.7 }); }); 
    if (R) { if (p >= FOUND || !this.spare()) { this.busy = this.t + 9; this.later(2.3, () => this.next()); } else this.later(0.9, () => { fill(this.on_, g.look.touch ? null : el('b', { text: 'N' }), words().where.nextOne); this.on_.classList.toggle('on', this.may()); }); } else if (p >= FOUND || this.tries.length >= FILM) { this.busy = this.t + 9; this.later(1.5, () => this.finish()); }
  }
  /** pieces of film that aren't promised to another photograph yet */
  spare() { const R = this.quest.roll; return R ? R.film - (R.codes.length - R.i - 1) : FILM - this.tries.length; }
  may() { return !!this.quest.roll && !this.end && !this.big && this.tries.length > 0 && this.busy < this.t + 3; }
  sum() { return this.quest.roll.got.reduce((n, t) => n + t.p, 0); }
  top() { return this.tries.reduce((a, t) => (!a || t.p > a.p ? t : a), null); }
  /** this one will do: on to the next */
  next() {
    const R = this.quest.roll, b = this.top(); if (!R || !b || this.end || this.g.state !== 'village') return; this.lower(); this.keep_(); if (R.i + 1 >= R.codes.length) { this.tally(); return; }
    R.i++; const code = R.codes[R.i]; this.quest = { roll: R, code, q: unpack(code), rival: this.quest.rival }; this.hold(); this.busy = this.t + 0.4; this.near(true, true);
  }
  keep_() { const R = this.quest.roll, b = this.top(), W = save.where, { code, q } = this.quest; if (!b) return; R.got.push({ ...b, code, q, url: this.url, all: this.tries.map((t) => t.p) }); W.n++; if (!W.seen.includes(code)) W.seen.push(code); if (W.seen.length > 90) W.seen.splice(0, W.seen.length - 90); }
  finish() {
    const q = this.quest, W = save.where, b = this.top(); if (q.roll) { this.keep_(); this.tally(); return; }
    this.end = { walked: Math.round(this.S.walked), p: b?.p || 0, far: b?.far, late: b?.late, off: b?.off, secs: Math.round(this.secs), asked: this.asked.size, tries: this.tries.map((t) => t.p) }; this.best = b;
    if (q.day && !q.old && !W.days[q.day]) W.days[q.day] = { ...this.end }; W.n++; if (!W.seen.includes(q.code)) W.seen.push(q.code); if (W.seen.length > 90) W.seen.splice(0, W.seen.length - 90); keep(); this.result();
  }
  /** how many days in a row, today included */
  run() { const D = save.where.days; let n = 0, d = today(); if (!D[d]) d--; while (D[d]) { n++; d--; } return n; }

  /* paper ---------------------------------------------------------------------------------------------------- */
  halt() { const g = this.g, H = this.hud; this.near(false); g.state = 'paused'; g.look.on = false; g.look.stop(); g.look.unlock(); this.S.up = false; this.winds = 0; H.finder.style.opacity = '0'; H.bubbles([]); H.posing(false); H.layer(0); this.laid = -1; H.hint(''); this.hinting = 0; H.ghost(null); this.over = false; }
  resume() { const g = this.g; if (g.state !== 'paused' || !this.S) return; g.hud.clearScreen(); g.state = 'village'; g.look.on = true; g.look.lock(); this.hud.key = null; this.hud.e = null; }
  pauseNow() {
    const g = this.g, w = words(), W = w.where; if (!this.S || g.state !== 'village') return; if (this.end) { this.halt(); this.end.roll ? this.tally() : this.result(); return; } this.halt();
    const c = el('canvas.vmap', { role: 'img', 'aria-label': w.tabs.map });
    g.hud.screen(el('div.screen.placeend.book.vbook.onmap.whalt', el('div.wrap', el('div.vhead', el('h2.hand', { text: this.quest.make ? W.make : this.quest.roll ? W.nth(this.quest.roll.i + 1, 5) : W.name })), el('div.wtwo', this.quest.make ? null : el('img', { src: this.url, alt: '' }), c),
      el('div.row.vrow', el('button.btn.main', { onclick: () => this.resume() }, W.keep), this.quest.make ? null : el('button.btn.light', { onclick: () => this.finish() }, this.quest.roll ? W.enough : W.give), el('button.btn.ghost', { onclick: () => g.screens.settings() }, w.settings), el('button.btn.ghost', { onclick: () => this.off() }, W.quit)))));
    requestAnimationFrame(() => drawMap(c, this));
  }
  off() { this.leave(); this.g.toTitle(); }

  /** the two of them one after the other in the same frame, so that whatever is different jumps */
  result() {
    const g = this.g, w = words().where, e = this.end, q = this.quest, b = this.best; if (g.state === 'village') this.halt(); e.seen = true;
    const box = el(`div.vcmp.wcmp${save.set.calm ? '.calm' : ''}`, el('img', { src: this.url, alt: w.theirs }), b ? el('img.mine', { src: b.full, alt: w.yours }) : null, el('b.a', { text: w.theirs }), b ? el('b.b', { text: w.yours }) : null);
    if (b) { let still = false; box.addEventListener('pointerdown', (ev) => { ev.preventDefault(); still = !still; box.classList.toggle('held', still); }); }
    const map = el('canvas.vmap', { role: 'img', 'aria-label': words().tabs.map }), days = q.day && !q.old ? this.run() : 0, left = q.day && !q.old ? this.tomorrow() : null;
    const facts = [e.far === undefined ? null : w.far(e.far), e.late === undefined ? null : w.late(e.late), e.off > 8 && e.far < 5 ? w.off : null].filter(Boolean).join(comma()), rest = [e.tries.length ? w.used(e.tries.length) : null, w.took(e.secs), w.asked(e.asked), days > 1 ? w.days(days) : null].filter(Boolean).join(comma()), against = q.rival ? w.against(q.rival, e.p) : null;
    const btn = (k, cls, f) => el(`button.btn.${cls}`, { onclick: f }, w[k]);
    g.hud.screen(el('div.screen.placeend.wend', el('div.vtwo.wres', box, map, el('div', this.she(w.verdict(e.p)), el('p.wscore', el('b', { text: String(e.p) }), el('span', { text: w.points(e.p).replace(String(e.p), '').trim() }), el('i', e.tries.map((p) => bar(p)))), facts ? el('p.wfacts', { text: facts }) : null, el('p.wrest', { text: rest }), against && el('p.wfacts.vs', { text: against }),
      el('div.row', btn('share', 'main', () => this.send()), btn('roll', 'light', () => this.roll())), el('div.row.small', btn('more', 'ghost', () => this.another()), btn('there', 'ghost', () => this.there()), btn('make', 'ghost', () => this.make()), btn('quit', 'ghost', () => this.off())), left && el('p.wnext', { text: w.next(...left) })))));
    this.around(map, [{ want: q.q, got: this.tries.map((t, i) => ({ x: t.got.x, z: t.got.z, n: i + 1 })) }]);
  }
  /** the five of them side by side */
  tally() {
    const g = this.g, w = words().where, q = this.quest, R = q.roll, W = save.where; if (g.state === 'village') this.halt();
    if (!this.end) { const p = this.sum(), had = W.best || 0; this.end = { roll: true, p, secs: Math.round(this.secs), asked: this.asked.size, walked: Math.round(this.S.walked), record: !!W.rolls && p > had }; W.rolls = (W.rolls || 0) + 1; W.best = Math.max(had, p); keep(); R.got.forEach((t, i) => g.sound.note?.('felt', 60 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 19][Math.round(t.p / 10)], { gain: 0.2, at: (g.sound.ctx?.currentTime || 0) + 0.45 + i * 0.17, wet: 0.7 })); }
    const e = this.end, map = el('canvas.vmap', { role: 'img', 'aria-label': words().tabs.map }), btn = (k, cls, f) => el(`button.btn.${cls}`, { onclick: f }, w[k]), more = q.rival ? w.against(q.rival, e.p) : e.record ? w.record : W.rolls > 1 ? w.bestRoll(W.best) : null;
    const one = (code, i) => { const t = R.got[i]; return el(`figure.wone${t ? '' : '.none'}`, { style: { '--i': String(i) } }, el('div', { style: { '--d': `${i * -0.4}s` } }, el('img', { src: t ? t.url : `assets/where/${code}.jpg`, alt: w.theirs }), t ? el('img.mine', { src: t.full, alt: w.yours }) : null), el('figcaption', el('b', { text: t ? String(t.p) : '–' }), t ? el('span', { text: this.how(t) }) : null)); };
    g.hud.screen(el('div.screen.placeend.wend.wtally', el('div.wtop', el('div', this.she(w.walkedIt(e.p)), el('p.wscore', el('b', { text: String(e.p) }), el('span', { text: w.outOf(R.codes.length * 100) })), more ? el('p.wfacts', { text: more }) : null, el('p.wrest', { text: this.trip() }),
      el('div.row', btn('share', 'main', () => this.send()), btn('again', 'light', () => this.roll())), el('div.row.small', btn('make', 'ghost', () => this.make()), btn('quit', 'ghost', () => this.off()))), map), el(`div.wfive${save.set.calm ? '.calm' : ''}`, R.codes.map(one))));
    this.around(map, R.got.map((t, i) => ({ want: { ...t.q, n: i + 1 }, got: [{ x: t.got.x, z: t.got.z }] })));
  }
  /** she has seen it, too */
  she(text) { return el('h2.hand', el('img.wher', { src: this.chat?.face('granny') || '', alt: '' }), text); }
  how(t) { const w = words().where; return t?.far === undefined ? '' : `${w.far(t.far)}${comma()}${w.late(t.late)}`; }
  trip() { const e = this.end, w = words().where; return [e.walked > 1 ? w.walked(e.walked) : null, w.took(e.secs), w.asked(e.asked)].filter(Boolean).join(comma()); }
  /** the piece of her map that matters: where they were, and where you have been looking */
  around(c, pins) {
    const all = document.createElement('canvas'), { X, Z, k, W, H } = drawMap(all, this, { pins, track: this.track }), spots = pins.flatMap((q) => [q.want, ...q.got]), a = spots.map((q) => X(q.x)), b = spots.map((q) => Z(q.z)), side = a.length ? Math.min(W, H, Math.max(330, Math.max(...a) - Math.min(...a) + 130, Math.max(...b) - Math.min(...b) + 130)) : Math.min(W, H), x0 = a.length ? clamp((Math.max(...a) + Math.min(...a) - side) / 2, 0, W - side) : 0, y0 = b.length ? clamp((Math.max(...b) + Math.min(...b) - side) / 2, 0, H - side) : H - side;
    c.width = c.height = 720; c.getContext('2d').drawImage(all, x0 * k, y0 * k, side * k, side * k, 0, 0, 720, 720);
  }
  tomorrow() { const d = new Date(), m = 1440 - d.getHours() * 60 - d.getMinutes(); return [Math.floor(m / 60), m % 60]; }
  /** and this is where it was */
  there() { const q = this.quest.q, S = this.S, g = this.g; this.resume(); Object.assign(S, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, pitch: q.pitch, tau: q.tau, vx: 0, vz: 0, vy: 0, climb: null, still: true, hand: S.time }); S.safe = [q.x, q.y, q.z]; g.look.pitch = q.pitch; this.busy = 0; this.later(0.25, () => { S.still = true; S.tau = q.tau; this.raise(); }); }

  /* to a friend ------------------------------------------------------------------------------------------------ */
  /** the link that brings somebody to the same one, or the same five, and tells them what there is to beat */
  link() { const q = this.quest, p = this.end?.p, vs = p ? `.${p}` : ''; return this.g.address(q.roll ? `five-${q.roll.id}${vs}` : q.day ? `where-${q.day}${vs}` : `w-${q.code}${vs}`, true); }
  /** how it went in a few words, without giving anything away */
  tell() {
    const w = words().where, e = this.end, q = this.quest, R = q.roll, day = q.day ? (zh() ? '　' : '  ') + w.date(new Date(DAY_ONE + (q.day - 1) * 864e5)) : '';
    return [R ? `${w.roll}${zh() ? '　' : '  '}${e.p} / ${R.codes.length * 100}` : w.name + day, ...(R ? R.got.map((t) => t.p) : e.tries).map((p) => `${squares(p)} ${p}`), R ? this.trip() : [this.how(e), w.took(e.secs), w.asked(e.asked)].filter(Boolean).join(comma())].join('\n');
  }
  send() {
    const w = words().where, q = this.quest, R = q.roll, e = this.end, when = q.day ? w.date(new Date(DAY_ONE + (q.day - 1) * 864e5)) : '';
    return this.offer({ title: R ? w.roll : w.name, sub: R ? w.rollSub : when || w.loose, total: R ? [e.p, w.outOf(R.codes.length * 100)] : [e.p, w.unit], track: this.track, marks: R ? R.got.map((t, i) => ({ x: t.got.x, z: t.got.z, n: i + 1 })) : this.marks, facts: this.trip(),
      shots: R ? R.codes.map((code, i) => { const t = R.got[i]; return t ? { theirs: t.url, mine: t.full, p: t.p, line: this.how(t) } : { theirs: `assets/where/${code}.jpg`, line: '' }; }) : [{ theirs: this.url, mine: this.best?.full, p: e.p, line: this.how(e) }] }, this.tell(), this.link());
  }
  /** a photograph for somebody to find */
  dare(src, q) { const w = words().where; return this.offer({ title: w.dareText, sub: w.how, facts: w.stood, shots: [{ theirs: src }] }, w.dareText, this.g.address(`w-${pack(q)}`, true)); }
  /** as a picture, for those who send pictures, and in words */
  async offer(card, text, url) {
    const g = this.g, all = words(), w = all.where, c = await postcard({ ...card, game: all.fin.by, url, scan: w.scan, by: `${all.fin.by}　${g.address()}` }), touch = g.look.touch; let close = () => {}; this.sent_ = c;
    const word = async () => { if (touch && navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } } g.hud.toast((await copy(`${text}\n${url}`)) ? w.copied : all.cantSave); };
    close = g.screens.sheet(el('div.vtwo.vone.wsend', el('img', { src: c.toDataURL('image/jpeg', 0.9), alt: text }), el('div', el('p.hand', { text: w.sendHow }), el('div.row', el('button.btn.main', { onclick: async () => { const r = await saveCanvas(c, `huli-${url.split('#')[1].replace(/[^\w-]/g, '-')}.jpg`); if (r !== 'cancel') g.hud.toast(r === 'no' ? w.hold : all.saved); } }, all.save), el('button.btn.light', { onclick: word }, w.words), el('button.btn.ghost', { onclick: () => close() }, all.close)))));
  }
  /** this one? */
  made(src, got) {
    const g = this.g, w = words().where, pic = src.full.toDataURL('image/jpeg', 0.88); this.halt();
    g.hud.screen(el('div.screen.placeend.wend', el('div.vtwo.wres', el('div.vcmp.wcmp.calm', el('img', { src: pic, alt: '' })), el('div', el('h2.hand', { text: w.made }), el('p.wfacts', phrases(w.madeHow)), el('p.wrest', { text: words().time(...clock(got.tau)) }), el('div.row', el('button.btn.main', { onclick: () => this.dare(pic, got) }, w.share), el('button.btn.light', { onclick: () => this.resume() }, w.retake)), el('div.row.small', el('button.btn.ghost', { onclick: () => this.off() }, w.quit))))));
  }

  /* keys ---------------------------------------------------------------------------------------------------------- */
  key(k) {
    const g = this.g;
    if (g.state === 'village') {
      if (this.big) { if (['tab', 'escape', 'enter', ' ', 'f'].includes(k)) this.near(false); return true; }
      if (k === 'escape' || k === 'p' || k === 'm') { this.pauseNow(); return true; } if (k === 'tab') { this.near(true); return true; } if (k === 'x') { this.twice(); return true; } if (k === 'n' && this.may()) { this.next(); return true; } if (k === 'v' || k === 'e' && !this.S.up) { this.askThem(); return true; } if (k === 'f' || k === 'c') { this.S.up ? this.lower() : this.raise(); return true; } if (k === 'r') { this.S.still = false; return true; } return false;
    }
    if (g.state === 'paused' && (k === 'escape' || k === 'p' || k === 'm') && !document.querySelector('.sheet') && !this.end) { this.resume(); return true; } return false;
  }
}
const bar = (p) => { const n = p >= FOUND ? 10 : Math.min(9, Math.round(clamp(p, 0, 100) / 10)); return el('span.wbar', { 'aria-label': String(p) }, Array.from({ length: 5 }, (_, i) => el(`i${n >= i * 2 + 2 ? '.full' : n === i * 2 + 1 ? '.half' : ''}`))); };
