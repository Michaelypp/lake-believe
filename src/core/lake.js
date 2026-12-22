// One day on the lake. Whatever you cannot see is forgotten and comes back as something else.
// Pure simulation: the game and the balance bots run exactly this code.
import { KINDS, GEAR, WEATHER, GROW } from './kinds.js';
import { scorePhoto } from './score.js';

const TAU = Math.PI * 2;
const wrap = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };

export const VIEW_SLOTS = 5;       // things across an ordinary view
const RIM = 0.12;                  // a thing counts once this much of a slot is inside the frame

let uid = 1;

export class Lake {
  /** run: { deck, gear:Set, rng, photos, grow }, opts: { weather, secs, films, baseFov } */
  constructor(run, { weather = 'clear', secs = 60, films = 4, baseFov = 75 * Math.PI / 180, yaw = 0, script = null, only = null, guests = 0 } = {}) {
    this.run = run;
    this.rng = run.rng;
    this.weather = weather;
    this.W = WEATHER[weather];
    this.secs = secs * (this.W.secs || 1);
    this.left = this.secs;
    this.films = films;
    this.shot = 0;
    this.total = 0;
    this.time = 0;
    this.waited = 0;
    this.still = 0;
    this.spin = 0;
    this.yaw = yaw;
    this.turned = 0;
    this.forgotten = 0;
    this.only = only;              // when set, only these places hold anything (tutorial)
    this.guests = guests;          // how often somebody else turns up (times the usual rate)
    this.script = script;          // forced draws, for the first minutes of a first game
    this.events = [];
    this.extra = (this.W.add || []).map((kind) => ({ id: 'n' + uid++, kind, color: 'black', memo: 0, night: true }));
    this.out = new Set();          // ids of cards standing in the lake right now
    this.setView(baseFov);
    this.slots = new Array(this.S).fill(null);
    this.lastHere = new Array(this.S).fill(null);
    this.follow = [];
    this.owlFov = 1;
    this.nextBlink = this.W.every || 0;
    this.wind = this.rng.chance(0.5) ? 1 : -1;
    this.step(0, yaw);
    this.events.length = 0;
  }

  setView(baseFov) {
    const g = this.run.gear;
    let n = VIEW_SLOTS;
    if (g.has('wide')) n *= GEAR.wide.fov;
    if (g.has('tele')) n *= GEAR.tele.fov;
    if (g.has('fish')) n *= GEAR.fish.fov;
    this.viewSlots = n;
    // a wider lens opens the camera a little and packs things closer for the rest
    const open = Math.pow(n / VIEW_SLOTS, n > VIEW_SLOTS ? 0.55 : 0.8);
    const fov = Math.min(baseFov * open, 104 * Math.PI / 180);
    let S = Math.round(TAU * n / fov);
    if (S % 2) S++;
    this.S = S;
    this.gap = TAU / S;
    this.fov0 = n * this.gap;
    this.fov = this.fov0;
  }

  /** the window changed shape: lay the ring out again */
  reshape(baseFov) {
    this.setView(baseFov);
    this.slots = new Array(this.S).fill(null);
    this.lastHere = new Array(this.S).fill(null);
    this.out.clear(); this.follow = []; this.hole = null; this.pinned = null; this.focus = null; this.guest = null;
    this.step(0, this.yaw);
  }

  angle(i) { return wrap(i * this.gap - this.yaw); }
  get grow() { return this.run.grow ?? GROW; }
  /** half the width that counts, in radians */
  get rim() { return this.fov * (0.5 - (this.W.sides || 0)) - this.gap * RIM * (this.W.sides ? 0 : 1); }

  draw(i) {
    if (this.only && !this.only.has(i)) return null;
    if (this.follow.length) {                         // the cat is already there
      const t = this.follow.shift();
      t.slot = i; t.seen = 0; t.born = this.time;
      this.slots[i] = t;
      this.events.push({ type: 'enter', t });
      return t;
    }
    if (this.guests && !this.guest && this.time > 4 && this.rng.chance(KINDS.photographer.rate * this.guests)) {
      const t = this.guest = this.make({ kind: 'photographer', color: 'yellow' }, i, true);
      this.slots[i] = t;
      this.events.push({ type: 'enter', t });
      return t;
    }
    const pool = [...this.run.deck, ...this.extra].filter((c) => !this.out.has(c.id));
    if (!pool.length) return null;
    let card = null;
    if (this.script && this.script.length) {
      const want = this.script.shift();
      card = pool.find((c) => c.kind === want.kind && (!want.color || c.color === want.color)) || null;
    }
    if (!card) {
      const other = pool.filter((c) => c.id !== this.lastHere[i]);
      card = this.rng.pick(other.length ? other : pool);
    }
    const t = this.make(card, i);
    this.out.add(card.id);
    this.lastHere[i] = card.id;
    this.slots[i] = t;
    this.events.push({ type: 'enter', t });
    return t;
  }

  make(card, slot, temp = false) {
    return {
      uid: uid++, card: temp ? null : card, id: temp ? null : card.id, kind: card.kind, color: card.color, memo: card.memo || 0,
      slot, seen: 0, stare: 0, born: this.time, phase: this.rng.range(0, 20), temp, points: this.rng.chance(0.5) ? 1 : -1, air: false, light: 'red', visible: true, centre: 1,
    };
  }

  forget(t, why = 'away') {
    if (this.slots[t.slot] === t) this.slots[t.slot] = null;
    if (t === this.guest) this.guest = null;
    if (t.id) this.out.delete(t.id);
    this.forgotten++;
    this.events.push({ type: 'forget', t, why });
  }

  /** does a thing survive when you look away? */
  keeps(t) {
    if (t.kind === 'elephant' || t.kind === 'fridge') return true;
    if (this.run.gear.has('note') && this.pinned === t) return true;
    if (t.kind === 'rabbit') return true;
    for (const d of [-1, 1]) { const o = this.slots[(t.slot + d + this.S) % this.S]; if (o && o.kind === 'fridge') return true; }
    return false;
  }

  inView() {
    const r = this.rim, out = [];
    for (const t of this.slots) if (t && Math.abs(this.angle(t.slot)) < r) out.push(t);
    out.sort((a, b) => this.angle(a.slot) - this.angle(b.slot));
    return out;
  }

  step(dt, yaw) {
    const dy = wrap(yaw - this.yaw);
    let drift = 0;
    if (this.W.speed) {
      drift = this.wind * this.W.speed * dt * (0.55 + 0.45 * Math.sin(this.time * 0.9));
      if (dt && Math.floor(this.time / 9) !== Math.floor((this.time + dt) / 9)) this.wind *= -1;
    }
    this.drift = drift;
    this.yaw = wrap(this.yaw + dy + drift);
    this.turned += Math.abs(dy);
    this.time += dt;
    this.waited += dt;
    if (dt > 0) {
      const v = Math.abs(dy) / dt * 180 / Math.PI;
      this.spin += (v - this.spin) * Math.min(1, dt * 14);
      this.still = v < 2.5 ? this.still + dt : 0;
    }
    // the owl widens your eyes
    const owl = this.slots.some((t) => t && t.kind === 'owl' && Math.abs(this.angle(t.slot)) < this.rim);
    const f = owl ? KINDS.owl.fov : 1;
    this.owlFov += (f - this.owlFov) * Math.min(1, dt * 5);
    this.fov = this.fov0 * this.owlFov;

    const half = this.fov / 2, gone = half + this.gap * 0.52, come = half + this.gap * 0.50, rim = this.rim;
    let sun = 1;
    for (let i = 0; i < this.S; i++) {
      const a = Math.abs(this.angle(i)), t = this.slots[i];
      if (t && a > gone) {
        if (t.kind === 'cat') { this.slots[i] = null; this.follow.push(t); t.visible = false; this.events.push({ type: 'follow', t }); continue; }
        if (this.keeps(t)) { if (t.visible) { t.visible = false; t.seen = 0; t.stare = 0; t.away = (t.away || 0) + 1; } } else this.forget(t);
      } else if (!t && a < come) {
        if (!this.hole || !this.hole.has(i)) this.draw(i);
      } else if (t && a < come && !t.visible) {
        t.visible = true;
        this.events.push({ type: 'back', t });
        if (t.kind === 'rabbit') this.breed(t);
      }
      if (!t && this.hole && this.hole.has(i) && a > gone) this.hole.delete(i);
    }
    let near = null, nd = 9;
    for (let i = 0; i < this.S; i++) {
      const t = this.slots[i];
      if (!t || !t.visible) continue;
      const a = this.angle(i), inside = Math.abs(a) < rim, k = KINDS[t.kind];
      t.centre = a / half;
      if (inside) t.seen += dt;
      if (inside && Math.abs(a) < nd) { nd = Math.abs(a); near = t; }
      const q = this.time + t.phase;
      if (t.kind === 'whale') { const c = q % k.period; const was = t.air; t.air = c < k.air; t.jump = c / k.air; if (t.air && !was && inside) this.events.push({ type: 'jump', t }); if (!t.air && was && inside) this.events.push({ type: 'splash', t }); }
      if (t.kind === 'signal') { const c = q % (k.red + k.green + k.yellow), l = c < k.red ? 'red' : c < k.red + k.green ? 'green' : 'yellow'; if (l !== t.light) { t.light = l; if (inside) this.events.push({ type: 'light', t }); } }
      if (t.kind === 'hand' && Math.floor(q / k.period) !== t.turn) { if (t.turn !== undefined) { t.points *= -1; if (inside) this.events.push({ type: 'point', t }); } t.turn = Math.floor(q / k.period); }
      if (t.kind === 'photographer') { const was = t.flash; t.flash = (this.time - t.born + 1) % k.period < k.flash; if (t.flash && !was && inside) this.events.push({ type: 'snap', t }); }
      if (!inside || !dt) continue;
      if (t.kind === 'clock') sun *= k.slow;
      if (t.kind === 'eye') sun *= k.fast;
      if (t.kind === 'egg' && t.seen >= k.secs) { t.kind = 'dino'; t.hatched = true; t.seen = 0; this.events.push({ type: 'hatch', t }); }
      if (t.kind === 'goldfish' && t.seen >= k.secs) {
        const l = this.neighbour(t, -1) || this.neighbour(t, 1);
        if (l) { t.kind = l.kind; t.color = l.color; t.memo = l.memo; t.seen = 0; t.fish = true; this.events.push({ type: 'become', t, from: l }); }
      }
      if (t.kind === 'ghost') {
        t.stare = Math.abs(a) < half * 0.33 ? t.stare + dt : Math.max(0, t.stare - dt);
        if (t.stare > k.secs) { (this.hole ||= new Set()).add(i); this.forget(t, 'shy'); }
      }
    }
    if (dt && this.W.slip) {
      for (const t of [...this.slots]) {
        if (!t || !t.visible || t.kind === 'cat' || this.keeps(t)) continue;
        t.limit ??= this.W.slip * this.rng.range(0.8, 1.35);
        if (t.seen < t.limit) continue;
        const i = t.slot;
        this.forget(t, 'slip');
        const n = this.draw(i);
        if (n) this.events.push({ type: 'become', t: n });
      }
    }
    if (near && nd < half * 0.22) { this.focusT = this.focus === near ? this.focusT + dt : 0; this.focus = near; if (this.focusT > 0.25) this.pinned = near; }
    // weather
    if (dt && this.weather === 'blink') {
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) { this.nextBlink = this.W.every; this.reroll('blink'); this.events.push({ type: 'blink' }); }
    }
    if (dt && this.weather === 'meteor') {
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) {
        this.nextBlink = this.W.every * this.rng.range(0.75, 1.25);
        const v = this.inView();
        if (v.length) { const t = this.rng.pick(v), i = t.slot; this.forget(t, 'meteor'); const n = this.draw(i); this.events.push({ type: 'meteor', t: n, slot: i }); }
      }
    }
    this.sunSpeed = Math.max(0.2, Math.min(3, sun));
    this.left -= dt * this.sunSpeed;
    if (this.left <= 0) this.left = 0;
  }

  /** the player looked at something else entirely: another tab. The rule doesn't stop at the edge of the window */
  absent(cost = 3) {
    this.left = Math.max(Math.min(this.left, 1), this.left - cost);
    this.reroll('absent');
  }

  neighbour(t, d) {
    const o = this.slots[(t.slot + d + this.S) % this.S];
    return o && o.visible && o !== t ? o : null;
  }

  breed(t) {
    const fam = this.slots.filter((x) => x && x.kind === 'rabbit').length;
    if (fam >= KINDS.rabbit.max || t.bred === this.time) return;
    for (let r = 1; r < 5; r++) for (const d of [1, -1]) {
      const i = (t.slot + d * r + this.S) % this.S, o = this.slots[i];
      if (o && (o.kind === 'rabbit' || o.kind === 'elephant' || o.kind === 'fridge' || o.kind === 'cat')) continue;
      if (o) this.forget(o, 'rabbit');
      const kid = this.make({ kind: 'rabbit', color: this.rng.pick(['red', 'yellow', 'blue', 'white']), memo: 0 }, i, true);
      kid.visible = false; kid.bred = this.time;
      this.slots[i] = kid;
      this.events.push({ type: 'breed', t: kid });
      // the whole family waits for the next look
      for (const x of this.slots) if (x && x.kind === 'rabbit') x.bred = this.time;
      return;
    }
  }

  /** forget everything in sight that can be forgotten */
  reroll(why) {
    for (const t of [...this.slots]) {
      if (!t || !t.visible) continue;
      if (why !== 'flash' && (this.keeps(t) || t.kind === 'cat')) continue;
      const i = t.slot;
      this.forget(t, why);
      this.draw(i);
    }
  }

  context() {
    return {
      gear: this.run.gear, grow: this.grow, sunk: 1 - this.left / this.secs, left: this.left, filmsLeft: this.films - this.shot, shot: this.shot, waited: this.waited,
      still: this.still, spin: this.spin, deckSize: this.run.deck.length, photos: this.run.photos || 0, colorless: !!this.W.colorless, camX: this.run.camX,
    };
  }

  preview() { const v = this.inView(); return scorePhoto(v, this.context()); }

  /** press the shutter. Returns { list, result, gains } */
  photograph() {
    if (this.shot >= this.films) return null;
    const list = this.inView(), result = scorePhoto(list, this.context());
    this.shot++;
    this.waited = 0;
    this.still = 0;
    this.total += result.total;
    this.run.photos = (this.run.photos || 0) + 1;
    const gains = { secs: 0, light: 0, films: 0, taken: [], copied: [] };
    list.forEach((t, i) => {
      const card = t.card;
      if (card) { card.memo = (card.memo || 0) + 1; card.shots = (card.shots || 0) + 1; }
      if (t.kind === 'hourglass') { const s = Math.min(KINDS.hourglass.secs, this.secs - this.left); this.left += s; gains.secs += s; }
      if (t.kind === 'vending') gains.light += KINDS.vending.light;
      if (t.kind === 'gift' && card && !this.gifted?.has(card.id)) { (this.gifted ||= new Set()).add(card.id); this.films++; gains.films++; }
      if (t.kind === 'ufo') { const o = list[i + 1]; if (o && o.card && !o.card.night && this.run.deck.length > 8) { const k = this.run.deck.indexOf(o.card); if (k >= 0) { this.run.deck.splice(k, 1); gains.taken.push(o); } } }
      if (t.kind === 'copier') { const o = list[i - 1]; if (o && o.card && !o.card.night) { const c = { id: 'c' + uid++, kind: o.card.kind, color: o.card.color, memo: 0 }; this.run.deck.push(c); gains.copied.push(o); } }
    });
    return { list: list.map((t) => ({ ...t, card: undefined, angle: this.angle(t.slot) / this.fov })), things: list, result, gains };
  }

  /** after the flash everything you photographed goes home and the world moves on */
  flash() {
    for (const t of [...this.slots]) {
      if (!t) continue;
      if (t.visible) { const i = t.slot; this.forget(t, 'flash'); this.draw(i); }
    }
    this.pinned = null;
  }

  drain() { const e = this.events; this.events = []; return e; }
  get over() { return this.left <= 0 || this.shot >= this.films; }
}

export { wrap };
