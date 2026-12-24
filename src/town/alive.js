// A photograph has a few seconds left in it while it is fresh. Whoever has come along with one looks round, says what
// there is to say sixty years later, and does what they always did; and the people of today run, dance, queue up or get
// wet. Then it is a picture again, and stands where it was taken. None of this touches the riddles: for those, a thing
// that has come along is where the photograph says it is.
import { LAMPS, WATER } from './map.js';
import { LANE } from './houses.js';
import { says } from './sayings.js';
import { MINE, shopAt } from './day1.js';
import { save, keep } from '../save.js';
import { lang } from '../ui/i18n.js';
import { clamp, damp, lerp, smooth, wrap, lin } from '../gfx/math.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180, far = (a, b, c, d) => Math.hypot(a - c, b - d);
/** how they sound, see audio/babble.js */
const VOICE = { girl: 'child', brother: 'child', flyer: 'child', boy1: 'child', boy2: 'child', tot: 'child', sonny: 'child', herd: 'child', mother: 'woman', acrobat: 'woman', singer: 'woman', landlady: 'woman', zhen: 'woman', sunma: 'woman', auntA: 'woman', auntB: 'woman', auntC: 'woman', lamplighter: 'grandpa', fiddler: 'grandpa', uncleB: 'grandpa', ming: 'lad', dyer: 'woman', brolly: 'woman', miss: 'woman', elope: 'woman', newmum: 'woman', mahja: 'woman', mahjc: 'woman', mahjb: 'old', spinner: 'old', midwife: 'old', pila: 'child', pilb: 'child', lanternman: 'grandpa', calli: 'grandpa', chess: 'grandpa' };
/** some of them are somebody else at another hour */
export const STATE = new Set(['eater', 'sneak', 'expecting', 'dadup']);
/** nobody chases these, and they do not queue */
const SPARE = new Set(['oldlady', 'oldman', 'sitter']), SEATED = new Set(['oldlady', 'sitter', 'hooker', 'painter']);
const BOW = [[1, 0.16, 0.12], [1, 0.45, 0.10], [1, 0.86, 0.16], [0.24, 0.90, 0.30], [0.14, 0.66, 1], [0.24, 0.30, 1], [0.62, 0.22, 0.95]];
const BALL = ['#e5402f', '#ffcb2b', '#3f8fd6', '#f6f1e4'].map(lin), AGAIN = new Set(['elephant', 'clown', 'acrobat', 'singer', 'fiddler', 'brother', 'dog', 'goose']);
/** where many come along at once, two of them do what they do, and the others look on. These first */
const STARS = ['elephant', 'goose', 'bather', 'thief', 'clown', 'photoman', 'dog', 'donkey', 'acrobat', 'lamplighter', 'singer', 'teacher', 'fiddler', 'brother', 'mother', 'girl'];

export class Alive {
  constructor(v) { this.v = v; this.list = []; this.drops = []; this.lampAt = {}; }
  get lamps() { return (save.village.lamps ||= []); }

  /** a photograph has just been taken, and these have come along with it. mute: Grandma is about to speak */
  wake(list, mute = false, two = null) {
    const v = this.v, S = v.S, W = says(), said = (save.village.said ||= {}), post = S.asks.find((a) => a.id === 'post'); let n = 0; if (v.fin.on) return 0; const star = (h) => (this.owes(h) ? -99 : 0) + (STARS.indexOf(h.id) + 1 || 99), acts = new Set(list.filter((h) => ACTS[h.id]).sort((a, b) => star(a) - star(b)).slice(0, two ? 99 : 2)); this.letter = !mute && !!S.know.you && !S.know.mail && !post.shut && list.some((h) => h.id === 'postman');      // then everybody else is quiet
    for (const h of [...list].sort((a, b) => far(a.p.x, a.p.z, S.x, S.z) - far(b.p.x, b.p.z, S.x, S.z))) {
      if (!h.m.person && !ACTS[h.id] || this.letter && h.id === 'goose') continue; const mute_ = mute || this.letter && h.id !== 'postman';
      const own = S.know.you && W.you[h.id], base = STATE.has(h.p.mesh) && W.then[h.p.mesh] ? h.p.mesh : h.id, k = own && (said[`you_${h.id}`] || 0) < own.length ? `you_${h.id}` : base, l = k === base ? W.then[base] : own, text = !mute_ && n < 2 && l && ((said[k] || 0) < l.length || Math.random() < 0.35) ? l[(said[k] || 0) % l.length] : null; if (text) said[k] = (said[k] || 0) + 1;
      h.life = { at: v.t, k: 1, till: 7.5, x: h.p.x, y: h.p.y, z: h.p.z, yaw: h.p.yaw || 0, text, key: k, say: 0.8, mute: mute_, idle: !acts.has(h) }; if (mute_ && this.owes(h)) { h.life.due = v.t + 6.5; h.life.till = 40; } if (text) n++; if (!this.list.includes(h)) this.list.push(h);
    }
    if (two) this.scene(two, [...list, ...S.kept.filter((h) => two === 'late' && h.id === 'ming' && !list.includes(h))]);
    return n;
  }
  /** has he something to do that one of her sentences is waiting for? Then he does it as soon as she has finished */
  owes(h) { const S = this.v.S, K = S.know, open = (id) => S.asks.some((a) => a.id === id && !a.shut && !a.done); return h.id === 'photoman' && h.p.do !== 'mine' ? MINE.at === null && open('shop') : h.id === 'auntA' ? open('pear') && !K.have : h.id === 'postman' ? open('post') && !K.mail : h.id === 'girl' ? open('pear') && K.have === 'pear' : h.id === 'goose' ? open('grudge') && !K.goose : false; }
  /** a film that was used twice brings people together who had missed each other. They have waited long enough, so nobody else gets a word in */
  scene(id, list) {
    const v = this.v, W = says()[id === 'self' ? 'wake' : id], all = (k) => list.filter((h) => h.id === k), say = (secs, h, text) => { if (!h) return; h.life ||= { at: v.t, k: 0, x: h.p.x, y: h.p.y, z: h.p.z, yaw: h.p.yaw || 0, mute: true }; h.life.till = Math.max(h.life.till || 0, secs + 5); if (!this.list.includes(h)) this.list.push(h); v.later(secs, () => { if (h.life && v.S) this.say(h, text); }); };
    if (id === 'round') { const [a, b] = all('brother'), g = all('girl')[0]; if (g) for (const h of [a, b]) if (h) { h.life.about = g; h.life.half = h === b; } say(0.8, a, W[0]); say(1.5, b || a, W[1]); say(3.9, g, W[2]); }
    else if (id === 'late') { say(1.2, all('zhen')[0], W[0]); say(3.9, all('ming')[0], W[1]); }
    else if (id === 'seek') { const h = all('girl')[0]; say(1.0, h, W[0]); say(4.2, h, W[1]); if (h) h.life.count = true; }
    else if (id === 'whole') { const h = all('photoman')[0]; say(1.2, h, W[0]); say(4.0, h, W[1]); if (h) h.life.row = true; for (const o of list) if (o.life && o !== h) o.life.stiff = true; }
    else if (id === 'self') { const o = all('girl').find((h) => h.p.do === 'nap'), h = all('girl').find((q) => q !== o); if (o && h) { h.life.to = o; h.life.till = o.life.till = 14; } }
  }
  say(h, text) {
    const v = this.v, S = v.S, L = h.life, d = far(L.x, L.z, S.x, S.z), p = v.g.sound.murmur?.(text, { who: VOICE[h.id] || 'man', id: `then_${h.id}`, pan: clamp(Math.sin(Math.atan2(L.x - S.x, S.z - L.z) - S.yaw), -0.8, 0.8), gain: 0.85 / (1 + d * 0.10) });
    L.line = text; L.cue = save.set.calm ? null : p?.at; L.until = v.t + Math.max((p?.end || 0) + 1.3, 1.9 + text.length * (lang.id === 'zh' ? 0.15 : 0.058)); this.hush = L.until + 0.1; L.till = Math.max(L.till, L.until - L.at + 0.4);
  }
  /** their bubbles, for folk.js to hang up with the others */
  talking() { return this.list.filter((h) => h.life?.line).map((h) => ({ id: `then_${h.id}`, line: h.life.line, at: h.life.cue, x: h.life.x, y: h.life.y, z: h.life.z, h: (h.m.h || 1.7) + (h.life.up || 0), k: 1, then: true })); }
  /** how it stands at the moment, or nothing if it is only a picture */
  pose(h) { const L = h.life; if (!L) return null; return { ...h.p, x: L.x + (L.off ? L.off[0] : 0), y: L.y, z: L.z + (L.off ? L.off[1] : 0), yaw: L.yaw, roll: lerp(h.p.roll || 0, L.roll, Math.min(1, L.k + (L.step ? 1 : 0))), tip: L.tip, up: L.up, ...(L.mesh ? { mesh: L.mesh } : {}), ...(L.do ? { do: L.do } : {}), walk: L.step ? 2 : 0, line: L.line }; }

  /** some steps towards a place. true when it is there */
  walk(L, x, z, v, dt) {
    const dx = x - L.x, dz = z - L.z, l = Math.hypot(dx, dz); if (l < 0.05) return true; const m = Math.min(l, v * dt); this.stand(L, L.x + dx / l * m, L.z + dz / l * m, dt); L.look = Math.atan2(dx, dz); L.turn = 12; return l - m < 0.05;
  }
  stand(L, x, z, dt) {
    const v = this.v, S = v.S, m = far(x, z, L.x, L.z); L.x = x; L.z = z; const y = S.now.floor(x, z, L.y + 0.6); if (y > -20) L.y += (y - L.y) * Math.min(1, dt * 12); L.step = 1; L.gone = (L.gone || 0) + m;
    if (L.gone > 0.55) { L.gone = 0; if (S.water > L.y + 0.01) { v.ripples.push({ x, z, age: 0, k: 0.34 }); v.noise('plop', x, z, 0.08, 1.2 + Math.random() * 0.5, 0.2); } }
    L.up = 0.06 * Math.abs(Math.sin(v.t * 11)); L.roll = 0.07 * Math.sin(v.t * 11);
  }
  /** a round place where somebody can run in circles, with x, z on it */
  ring(x, z, y, sizes = [2.1, 1.7, 1.35]) {
    const free = (px, pz) => { const f = this.v.dog.free(px, pz, y); return f !== null && Math.abs(f - y) < 0.4; };
    for (const r of sizes) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, cx = x - Math.sin(a) * r, cz = z - Math.cos(a) * r; let ok = true; for (let k = 0; k < 12 && ok; k++) ok = free(cx + Math.sin(k / 12 * TAU) * r, cz + Math.cos(k / 12 * TAU) * r); if (ok) return { x: cx, z: cz, r, a }; }
    return null;
  }
  /** those of today who are close by and have nothing else to do */
  near(x, z, r, ok = () => true) { const F = this.v.folk; return F.list.filter((f) => !f.gone && !f.walk && !f.act && far(f.x, f.z, x, z) < r && ok(f)).sort((a, b) => far(a.x, a.z, x, z) - far(b.x, b.z, x, z)); }
  /** somebody of today does something for a while: fn writes into p what differs from the usual */
  crowd(f, secs, fn, wait = 0) { f.act = { at: this.v.t + wait, secs, fn }; }

  tick(dt) {
    const v = this.v, S = v.S, t = v.t;
    if (v.fin.on) { if (!this.over) { this.over = true; this.list.forEach((h) => { h.life = null; }); this.list = []; this.drops = []; this.away = v.dog.play = null; for (const f of v.folk.list) f.act = f.put = null; } return; }      // from here on it is only the two of you
    for (const h of this.list) {
      const L = h.life; if (!L) continue; if (L.due && t > L.due && !v.voiceEnd && !S.up) { L.due = 0; L.mute = false; L.at = t; L.till = 7.5; if (h.id === 'postman') L.key = 'you_postman'; } const a = t - L.at, b = h.p, d = far(S.x, S.z, L.x, L.z), live = a < L.till, act = L.idle ? null : ACTS[h.id];
      L.tip = L.up = L.roll = L.step = 0; L.mesh = L.do = null; L.turn = 6; L.look = h.m.person && live && d < 15 && a > 0.3 ? Math.atan2(S.x - L.x, S.z - L.z) : b.yaw || 0;
      if (L.text && live) { L.till = Math.max(L.till, Math.min(14, a + 0.4)); if (a > L.say && d < 15 && !S.up && t > (this.hush || 0) && !v.voiceEnd && t > (v.turn || 0) && !v.folk.list.some((f) => f.line && f.must)) { this.say(h, L.text); L.text = null; } } if (L.line && t > L.until) L.line = '';
      if (L.stiff || L.row) { L.look = b.yaw || 0; L.till = Math.max(L.till, 9); if (L.row) L.up = 0.10 * Math.sin(Math.PI * clamp((a - 0.6) / 0.3)); } else if (act) act.call(this, h, L, a, dt, d); else if (live && h.m.person && a > 0.2) L.up = 0.05 * Math.abs(Math.sin(a * 6)) * smooth(1.1, 0.5, a);
      if (!live && !L.step && far(L.x, L.z, b.x, b.z) > 0.05) this.walk(L, b.x, b.z, h.id === 'goose' ? 4 : 2.6, dt);
      L.yaw += wrap(L.look - L.yaw) * (1 - Math.exp(-dt * L.turn)); L.k = damp(L.k, live ? 1 : 0, 4, dt);
      if (!live && !L.step && a > L.till + 0.5 && Math.abs(wrap(L.yaw - (b.yaw || 0))) < 0.03) { h.life = null; h.next = t + 16 + Math.random() * 16; }
    }
    this.list = this.list.filter((h) => h.life && (S.held.includes(h) || S.kept.includes(h))); if (v.dog.play && !this.list.some((h) => h.id === 'dog')) v.dog.play = null; if (this.away && !this.list.some((h) => h.id === 'photoman')) this.away = null;
    // whoever has been given to somebody stays, and every now and then it is that day again
    if ((this.look = (this.look || 0) - dt) < 0) {
      this.look = 0.4;
      for (const h of S.kept) { const d = far(h.p.x, h.p.z, S.x, S.z); if (h.life || d > 20 || v.voiceEnd || h.clock !== undefined && (h.p.walk || h.show < 1)) continue; const amb = AGAIN.has(h.id) && t > (h.next ??= t + 5 + Math.random() * 8), hello = h.m.person && d < 3.4 && t > (h.saw || 0); if (!amb && !hello) continue; h.saw = t + 12; h.life = { at: t, k: 0, till: amb ? 7 : 3.2, x: h.p.x, y: h.p.y, z: h.p.z, yaw: h.p.yaw || 0, mute: true, idle: !amb, again: true }; this.list.push(h); }
    }
    this.folks(dt); this.rain(dt);
  }
  folks() {
    const v = this.v, t = v.t;
    for (const f of v.folk.list) { const A = f.act; if (!A) continue; const a = t - A.at; if (a < 0) continue; if (a > A.secs || f.gone || f.walk) { f.act = f.put = null; continue; } f.put = {}; A.fn(f.put, a, f, A); }
  }
  shout(f, W, wait = 0) { const l = W[f.id] || (f.dance !== undefined ? W.dancer : null) || W.any, go = () => this.v.folk.blurt(f, l[Math.floor(Math.random() * l.length)]); if (wait) this.v.later(wait, go); else go(); }

  // water in the air
  spray(x, y, z, vx, vy, vz, size) { if (this.drops.length < 240) this.drops.push({ x, y, z, vx, vy, vz, size, t: 0 }); }
  rain(dt) {
    const S = this.v.S; for (const q of this.drops) { q.t += dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < S.water + 0.02 && q.vy < 0) { q.dead = true; if (Math.random() < 0.07) this.v.ripples.push({ x: q.x, z: q.z, age: 0, k: 0.22 }); } }
    this.drops = this.drops.filter((q) => !q.dead && q.t < 3);
  }

  draw(things, kit, dots, lift) {
    const v = this.v, t = v.t, M = v.g.R.meshes, K = v.stock;
    const E = v.from || v.S; for (const q of this.drops) { const d = Math.hypot(q.x - E.x, q.z - E.z), k = clamp((d - 0.7) / 1.2); if (k > 0) dots.push({ x: q.x, y: q.y - lift, z: q.z, size: q.size, color: [0.80, 0.91, 1], alpha: 0.85 * k }, { x: q.x - q.vx * 0.022, y: q.y - q.vy * 0.022 - lift, z: q.z - q.vz * 0.022, size: q.size * 0.8, color: [0.72, 0.86, 1], alpha: 0.45 * k }); }
    for (const h of this.list) {
      const L = h.life; if (!L) continue; const s = Math.sin(L.yaw), c = Math.cos(L.yaw), at = (x, y, z) => ({ x: L.x + x * c + z * s, y: L.y + (L.up || 0) + y, z: L.z - x * s + z * c });
      if (L.bow > 0.02) { const [X, Y, Z, q] = L.bowAt, cx = Math.cos(q), sz = Math.sin(q); for (let j = 0; j < 7; j++) for (let i = 1; i < 46; i++) { const u = i / 46 * Math.PI, r = 5.0 - j * 0.17, y = Math.sin(u) * r; dots.push({ x: X + Math.cos(u) * r * cx, y: Y + y - lift, z: Z - Math.cos(u) * r * sz, size: 0.36, color: BOW[j], alpha: 0.050 * L.bow * smooth(0, 1.6, y), smoke: true }); } }
      if (L.fruit) kit.push({ mesh: K.pear, ...at(0.02, 0.60, 0.30), yaw: L.yaw, tilt: 0.1, scale: 0.95, age: 0, held: 0.2 });
      if (L.balls) for (let i = 0; i < 4; i++) { const u = (t * 0.95 + i / 4) % 1, up = u < 0.7 ? u / 0.7 : 1, back = u < 0.7 ? 0 : (u - 0.7) / 0.3; kit.push({ mesh: K.ball, ...at(lerp(-0.36, 0.36, up) + -0.72 * back, 1.18 + (u < 0.7 ? 4 * 1.15 * up * (1 - up) : -0.12 * Math.sin(Math.PI * back)), 0.46), yaw: 0, color: BALL[i], scale: L.balls, age: 0 }); }
      if (L.cam && v.but !== h) { kit.push({ mesh: K.tripod, x: L.cam[0], y: L.cam[1], z: L.cam[2], yaw: L.cam[3], scale: 1, age: 0, held: 0.6, fade: Math.min(1, L.cam[4]) }); if (L.puff > 0) for (let i = 0; i < 9; i++) { const u = 1 - L.puff; dots.push({ x: L.cam[0] + Math.sin(i * 2.4) * (0.1 + 0.4 * u), y: L.cam[1] + 1.75 + u * (0.5 + 0.12 * (i % 4)) - lift, z: L.cam[2] + Math.cos(i * 2.4) * (0.1 + 0.4 * u), size: 0.3 + 0.9 * u, color: [0.92, 0.90, 0.92], alpha: 0.5 * L.puff, smoke: true }); } }
    }
    // the lamps he has lit stay lit
    for (const i of this.lamps) { const [x, z, turn] = LAMPS[i], u = clamp((t - (this.lampAt[i] ?? -9)) / 0.7), pop = u < 1 ? 1 + 1.9 * (u - 1) ** 3 + 0.9 * (u - 1) ** 2 : 1, a = turn * DEG, X = x + Math.sin(a) * 0.55, Z = z + Math.cos(a) * 0.55, dusk = 0.35 + 0.65 * v.dusk; if (u <= 0) continue; kit.push({ mesh: K.lamp, x, y: LANE, z, yaw: a, scale: pop, age: 0, lit: 1, fade: v.close({ x, y: LANE, z }, 0.1) }); dots.push({ x: X, y: LANE + 2.6 - lift, z: Z, size: 1.3, color: [1, 0.72, 0.34], alpha: 0.34 * dusk * u }, { x: X, y: LANE + 2.6 - lift, z: Z, size: 3.4, color: [1, 0.66, 0.30], alpha: 0.13 * dusk * u }); }
  }
}

/* what each of them does. L.look: which way, L.tip: leaning forward, L.up: off the ground, L.mesh: another figure ------ */
const flap = (v, L) => { L.mesh = Math.floor(v.t * 9) % 2 ? 'goosefly' : 'goosefly2'; };
/** how far a place is from the line between you and whoever you are looking at */
const aside = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, k = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)); return far(x, z, a.x + dx * k, a.z + dz * k); };
const laugh = (p, a, f) => { p.hop = 0.10 * Math.abs(Math.sin(a * 7 + f.x)) * smooth(0, 0.3, a); p.tilt = 0.05 * Math.sin(a * 7 + f.x); };
const sway = (p, a, f, A) => { const k = smooth(0, 0.5, a) * smooth(A.secs, A.secs - 0.8, a), b = a * TAU / 1.04; p.hop = 0.07 * Math.abs(Math.sin(b)) * k; p.tilt = 0.11 * Math.sin(b) * k; p.turn = 0.35 * Math.sin(b / 2) * k; };

const ACTS = {
  /** it has seen somebody it doesn't like */
  goose(h, L, a, dt, d) {
    if (this.twins(h, L, a, dt)) return; const v = this.v, S = v.S, y = L.y, new_ = !S.know.goose && !L.again && S.asks.some((q) => q.id === 'grudge' && !q.shut && !q.done); if (L.mute && !L.again) { if (a < 3) { flap(v, L); L.up = 0.05 * Math.abs(Math.sin(a * 9)); if (!L.hon) { L.hon = 1; v.noise('honk', L.x, L.z, 0.4, 1.05, 0.3); } } return; }
    if (!L.plan) {
      L.plan = {}; if (new_ && d < 14 && Math.abs(S.y - y) < 1.4) L.plan = { you: true }; else for (const f of this.near(h.p.x, h.p.z, 15, (f) => !SPARE.has(f.id) && !f.path && !f.behind && Math.abs(f.y - y) < 1.2 && far(f.x, f.z, S.x, S.z) < 24).sort((p, q) => far(p.x, p.z, h.p.x, h.p.z) - far(q.x, q.z, h.p.x, h.p.z) - (p.id === 'groom' ? 4 : 0) + (q.id === 'groom' ? 4 : 0))) {
        const R = this.ring(f.x, f.z, f.y); if (!R) continue; const lead = 1.35 / R.r; let way = null; for (const s of [1, -1]) { const q = R.a - s * lead, x = R.x + Math.sin(q) * R.r, z = R.z + Math.cos(q) * R.r; if ((!way || far(x, z, L.x, L.z) < far(way.x, way.z, L.x, L.z)) && v.dog.clear(L.x, L.z, x, z, y)) way = { s, x, z, q }; } if (way) { L.plan = { f, R, ...way }; break; }
      }
      if (!L.plan.f && d < 10 && !L.again && Math.abs(S.y - y) < 1) L.plan = { you: true };
    }
    const P = L.plan; flap(v, L); L.off = null; L.up = 0.05 * Math.abs(Math.sin(a * 9)); L.till = Math.max(L.till, a + 0.1); if (a > (L.hon || 0)) { L.hon = a + 0.75 + Math.random() * 0.5; v.noise('honk', L.x, L.z, 0.42, 0.95 + Math.random() * 0.25, 0.3); }
    if (a < 0.7) { const q = P.f || (P.you ? S : null); if (q) L.look = Math.atan2(q.x - L.x, q.z - L.z); return; }
    if (P.f) {
      if (P.in === undefined) { if (this.walk(L, P.x, P.z, 5.4, dt) || a > 6) { P.in = a; const { f, R, s } = P, r = R.r, v0 = 3.5; this.shout(f, says().flee); this.shout(f, says().flee, 3.4);
        this.crowd(f, 7.6, (p, u) => { const q = R.a + s * v0 / r * Math.min(u, 6.2), back = smooth(6.2, 7.5, u), x = R.x + Math.sin(q) * r, z = R.z + Math.cos(q) * r; p.x = lerp(x, f.x, back); p.z = lerp(z, f.z, back); const fl = S.now.floor(p.x, p.z, f.y + 0.5); p.y = fl > -5 ? fl : f.y; p.yaw = back > 0 ? (u < 7.45 ? Math.atan2(f.x - x, f.z - z) : f.yaw) : q + s * Math.PI / 2; p.hop = 0.12 * Math.abs(Math.sin(u * 13)); p.tilt = 0.12 * Math.sin(u * 13); p.nod = back > 0 ? 0 : 0.10; });
        for (const o of this.near(f.x, f.z, 12, (q) => q !== f)) this.crowd(o, 6 + Math.random(), laugh, 0.5 + Math.random() * 0.8); } }
      else { const u = a - P.in, { R, s } = P; if (u < 6.2) { const q = P.q + s * 3.5 / R.r * u; this.stand(L, R.x + Math.sin(q) * R.r, R.z + Math.cos(q) * R.r, dt); L.look = q + s * Math.PI / 2; L.turn = 14; L.yaw += wrap(L.look - L.yaw) * 0.3; } else L.till = a - 0.01; }
    } else if (P.you) {
      const q = Math.atan2(L.x - S.x, L.z - S.z), x = S.x + Math.sin(q) * 2.25, z = S.z + Math.cos(q) * 2.25; if (a > 5.6) L.till = a - 0.01; else if ((d > 2.5 || d < 1.7) && v.dog.free(x, z, y) !== null) this.walk(L, x, z, 5, dt); else { L.look = Math.atan2(S.x - L.x, S.z - L.z); const n = Math.floor((a - 0.7) / 0.62); const j = Math.max(0, Math.sin((a - 0.7) / 0.62 * TAU)); L.tip = 0.30 * j; L.up += 0.16 * j; L.off = [Math.sin(L.look) * 0.34 * j, Math.cos(L.look) * 0.34 * j]; if (n !== L.n && !S.up) { L.n = n; if (n > 0 && !S.know.goose) { S.know.goose = 1; keep(); } v.g.shake = Math.max(v.g.shake || 0, 0.42); v.g.sound.play('tock', { gain: 0.25, rate: 0.7 }); } if (!save.village.heard.bite) { save.village.heard.bite = 1; v.later(2.6, () => { if (!v.voiceEnd) v.speak(says().bite, 3.6); }); } }
    } else if (a > 3.4) L.till = a - 0.01;
  },
  /** the river is right there */
  elephant(h, L, a, dt, d) {
    const v = this.v, S = v.S, s = Math.sin(L.yaw), c = Math.cos(L.yaw); L.till = Math.max(L.till, 9.5); L.look = h.p.yaw || 0; if (a > 0.5 && a < 6.3) L.mesh = 'eleup'; L.up = 0.05 * Math.sin(Math.PI * clamp((a - 0.4) / 0.3)); if (a > 0.55 && !L.blown) { L.blown = 1; v.noise('trumpet', L.x, L.z, 0.5, 1, 0.5); }
    if (a > 1.6 && a < 5.6) {
      L.due = (L.due || 0) + dt * 84; const x = L.x + s * 1.66, y = L.y + 2.80, z = L.z + c * 1.66; while (L.due > 1) { L.due--; const q = Math.random() * TAU, r = Math.random() * 1.1; this.spray(x, y, z, s * 1.2 + Math.sin(q) * r, 4.6 + Math.random() * 1.8, c * 1.2 + Math.cos(q) * r, 0.012 + Math.random() * 0.020); }
      if ((L.hiss = (L.hiss || 0) - dt) < 0) { L.hiss = 0.42; v.noise('plop', x, z, 0.16, 1.5 + Math.random() * 0.8, 0.3); v.noise('swish', x, z, 0.10, 1.5, 0.3); }
      if (!L.wet && a > 2.1) { L.wet = 1; let n = 0; for (const f of this.near(x, z, 5.2)) { this.crowd(f, 3.4, (p, u) => { p.hop = 0.09 * Math.abs(Math.sin(u * 9)); p.nod = 0.22 * smooth(0, 0.3, u) * smooth(3.4, 3, u); }, Math.random() * 0.3); if (n++ < 2 && !L.mute) { const w = says().shower[n - 1]; v.later(0.4 + n * 0.8, () => v.folk.blurt(f, w)); } } if (far(x, z, S.x, S.z) < 6.8 && !L.again) v.hud.wet(Math.max(3, Math.round(11 - far(x, z, S.x, S.z)))); }
    }
    if (a > 2.2) { L.bow = smooth(2.2, 4.2, a) * smooth(9.4, 7.2, a); if (!L.bowAt) { const q = Math.atan2(L.x - S.x, L.z - S.z); L.bowAt = [L.x + Math.sin(q) * 3.2, S.water - 0.35, L.z + Math.cos(q) * 3.2, q]; } }
  },
  /** he sees a face, he wants a picture */
  photoman(h, L, a, dt, d) {
    const v = this.v, S = v.S; if (L.mute || L.again || !L.p && v.t < (this.shutAt ?? -99) + 50) return; L.p ||= 0;      // one roll of film has to last him
    if (L.p === 0 && a > 1.0) {
      const clear = d > 1.7 && d < 8.5 && Math.abs(S.y - L.y) < 1.3 && !S.up && !S.vy && !S.now.blocked([L.x, L.y + 1.4, L.z], [S.x, S.y + 1.2, S.z], (q) => q.held);
      if (!clear) { if (a > 3.2 && !L.asked && !S.up && d < 15) { L.asked = 1; this.say(h, says().near); } L.till = Math.min(34, Math.max(L.till, a + 1.5)); return; }
      L.p = 1; L.s = a; const q = Math.atan2(S.x - L.x, S.z - L.z), k = Math.min(0.85, d * 0.4), own = [...S.held, ...S.kept].find((o) => o.id === 'tripod' && far(o.p.x, o.p.z, L.x, L.z) < 1.2); L.cam = [L.x + Math.sin(q) * k, L.y, L.z + Math.cos(q) * k, q, own ? 1 : 0]; this.away = own || null; v.busy = Math.max(v.busy, v.t + 2.7); if (L.asked) this.say(h, says().then.photoman[0]);
    }
    if (L.p >= 1 && L.cam) { if (L.p < 4) L.till = Math.max(L.till, a + 0.5); L.cam[4] = Math.min(1.01, L.cam[4] + dt * 3); const q = Math.atan2(S.x - L.x, S.z - L.z); if (L.p === 1) L.cam[3] = q; L.look = q; L.puff = Math.max(0, (L.puff || 0) - dt * 0.6); }
    if (L.p === 1) { L.tip = 0.34 * smooth(0.3, 0.8, a - L.s); if (a - L.s > 2.1) { L.p = 2; L.s = a; L.puff = 1; this.shutAt = v.t; this.portrait(h, L); } }
    else if (L.p === 2) { L.tip = 0.34 * smooth(0.5, 0.1, a - L.s); if (a - L.s > 6.4) { L.p = 3; L.s = a; this.say(h, says().ready); } } else if (L.p === 3 && a - L.s > 4.5) { L.till = a - 0.01; L.p = 4; }
    if (L.p === 4) { L.till = Math.min(L.till, a - 0.01); L.cam[4] = Math.min(1, L.cam[4]) - dt * 4; if (L.cam[4] <= 0 || this.away) { L.cam = null; L.p = 5; this.away = null; } }
  },
  singer(h, L, a) { L.do = 'sing'; this.music(h, L, a); },
  fiddler(h, L, a) { L.do = 'play'; this.music(h, L, a); },
  /** four, and never one on the ground */
  clown(h, L, a, dt, d) { if (a > 0.9 && a < 7) L.balls = smooth(0.9, 1.3, a) * smooth(7, 6.6, a); else L.balls = 0; L.till = Math.max(L.till, 7.2); L.up = 0.07 * Math.abs(Math.sin(a * 5.97)) * (L.balls || 0); if (!L.fun && a > 1.4) { L.fun = 1; for (const f of this.near(L.x, L.z, 10)) this.crowd(f, 5, laugh, Math.random() * 0.6); } if (L.balls && Math.floor(a * 3.8) !== L.n) { L.n = Math.floor(a * 3.8); this.v.g.sound.note?.('pluck', [69, 73, 76, 78][L.n % 4], { gain: 0.16 / (1 + d * 0.08), wet: 0.3 }); } },
  /** over, and over, and over */
  acrobat(h, L, a, dt, d) {
    const v = this.v, S = v.S; if (Math.abs(S.now.floor(L.x, L.z, L.y + 0.3) - L.y) > 0.3 || L.y > 3) return; L.till = Math.max(L.till, 7); if (a > 1.1 && a < 6.1) L.look = L.face ??= Math.atan2(S.x - L.x, S.z - L.z) + 0.9;
    const u = (a - 1.6) / 1.3, n = Math.floor(u), k = clamp((u - n) / 0.72); if (u > 0 && n < 3) { const q = TAU * k * k * (3 - 2 * k); L.up = 4 * 1.15 * k * (1 - k) + 0.92 * (1 - Math.cos(q)); L.tip = q; const s = -0.92 * Math.sin(q); L.off = [Math.sin(L.yaw) * s, Math.cos(L.yaw) * s]; if (n !== L.n && k > 0.02) { L.n = n; v.noise('swish', L.x, L.z, 0.3, 1.2 + n * 0.1, 0.3); } if (k >= 1 && L.down !== n) { L.down = n; v.noise('thump', L.x, L.z, 0.25, 1.3, 0.2); v.ripples.push({ x: L.x, z: L.z, age: 0, k: 0.8 }); } } else L.off = null;
    if (!L.fun && a > 2) { L.fun = 1; for (const f of this.near(L.x, L.z, 11)) this.crowd(f, 5, laugh, Math.random() * 0.6); }
  },
  /** his round takes him past all eight of them */
  lamplighter(h, L, a) {
    if (a > 0.8 && a < 5) L.do = 'lamp'; const v = this.v; if (L.go || a < 1.4 || L.again) return; L.go = 1; let n = 0;
    LAMPS.map(([x, z], i) => [far(x, z, h.p.x, h.p.z), i]).sort((p, q) => p[0] - q[0]).forEach(([l, i]) => { if (l > 18.5 || this.lamps.includes(i)) return; const k = n++; this.lamps.push(i); this.lampAt[i] = v.t + k * 0.55; v.later(k * 0.55 + 0.1, () => { v.noise('swish', LAMPS[i][0], LAMPS[i][1], 0.3, 0.8, 0.5); v.g.sound.note?.('bell', 69 + [0, 4, 7, 12, 16, 19, 24, 28][(this.lamps.length + k) % 8], { gain: 0.16, wet: 0.8 }); }); }); if (n) { L.till = Math.max(L.till, 3 + n * 0.6); keep(); }
  },
  /** everybody stood up before they knew why */
  teacher(h, L, a) {
    if (L.go || a < 1.2 || L.mute || L.again) return; L.go = 1; const l = this.near(L.x, L.z, 13); for (const f of l) this.crowd(f, 5, (p, u) => { p.yaw = f.yaw + wrap(Math.atan2(L.x - f.x, L.z - f.z) - f.yaw) * smooth(0, 0.4, u) * smooth(5, 4.5, u); p.hop = 0.10 * Math.sin(Math.PI * clamp(u / 0.3)); p.nod = 0.28 * smooth(1.6, 1.9, u) * smooth(3, 2.6, u); });
    if (l[0]) this.v.later(1.5, () => this.v.folk.blurt(l[0], says().class_));
  },
  fishman(h, L, a) { L.mesh = null; this.shop(h, L, a, says().shop); },   /** not sweet, don't pay */
  auntA(h, L, a, dt, d) {
    const v = this.v, S = v.S, q = S.asks.find((o) => o.id === 'pear'); if (L.mute || L.again || q.shut || q.done || S.know.have) { this.shop(h, L, a, says().shopOther); return; }
    L.till = Math.max(L.till, 10.5); this.come(L, a, dt, d); if (!L.gave && a > 2.4 && (d < 2.45 || L.ok === false && d < 9 || a > 6 && d < 9) && !S.up) { L.gave = a; this.hush = 0; L.text = null; this.say(h, says().then.auntA[1]); v.later(1.3, () => v.carry('pear', h)); }
  }, auntC(h, L, a) { this.shop(h, L, a, says().shopOther); }, uncleB(h, L, a) { this.shop(h, L, a, says().shopOther); },
  /** a bell for the street, and one letter that never had an address */
  postman(h, L, a, dt, d) {
    const v = this.v, mine = L.key === 'you_postman' && !v.S.know.mail; if (!L.rang && a > 0.5) { L.rang = 1; for (const i of [0, 1, 2]) v.later(i * 0.13, () => v.g.sound.note?.('bell', 91, { gain: 0.10 / (1 + d * 0.06), wet: 0.3 })); }
    if (!mine) return; L.till = Math.max(L.till, 12); this.come(L, a, dt, d); if (a > 2.6 && (d < 2.4 || L.ok === false || a > 6) && !v.S.up && !L.gave) { L.gave = a; v.mail(h); }
  },
  mother(h, L, a, dt, d) { this.come(L, a, dt, d); }, tot(h, L, a, dt, d) { this.come(L, a, dt, d); }, landlady(h, L, a, dt, d) { this.come(L, a, dt, d); },
  brother(h, L, a, dt, d) { if (L.about) this.about(h, L, a, dt); else this.round(h, L, a, dt, d); }, sonny(h, L, a, dt, d) { this.round(h, L, a, dt, d); },
  girl(h, L, a, dt, d) {
    if (L.count) { L.till = Math.max(L.till, 11); if (a > 3.8) { L.look = h.p.yaw + Math.PI * 0.86; L.do = 'count'; } return; } if (L.to) { this.rouse(h, L, a, dt); return; } if (L.woken) { const u = this.v.t - L.woken; L.do = 'still'; L.up = 0.52 * smooth(0, 0.5, u); L.tip = -0.10 * smooth(0, 0.5, u); return; }
    const v = this.v, S = v.S; if (S.know.have === 'pear' && !L.mute && !L.again && !L.gave) { L.till = Math.max(L.till, 11); if (a < 0.4) L.text = null; this.come(L, a, dt, d); if (a > 2.0 && (d < 2.45 || L.ok === false && d < 9 || a > 6 && d < 9) && !S.up) { L.gave = a; this.hush = 0; this.say(h, says().pear[0]); v.later(1.5, () => v.handover(h)); } return; }
    if (L.gave) { L.till = Math.max(L.till, L.gave + 6); L.tip = L.fruit ? 0.10 * Math.max(0, Math.sin((a - L.gave) * 3)) : 0; return; }
    if (L.key === 'you_girl' && a > 0.9 && a < 5) { L.mesh = 'girlwave'; L.do = 'wave'; }
  },
  /** the two of them */
  zhen(h, L, a) { this.pair(h, L, a, 'ming'); }, ming(h, L, a) { this.pair(h, L, a, 'zhen'); },
  /** two of the same dog, sixty years apart */
  dog(h, L, a, dt, d) {
    const v = this.v, D = v.dog; if (!D.mine || L.mute && !L.again || Math.abs(D.y - L.y) > 1) return; if (!L.R && a > 0.6) { L.R = this.ring(L.x, L.z, L.y, [1.7, 1.3, 1.0]) || 0; if (L.R) { L.a0 = L.R.a; L.go = a; v.dog.bark(2, 0.5); } }
    if (!L.R) return; const u = a - L.go; if (u < 5.4) { const q = L.a0 + 4.3 / L.R.r * u, o = q + Math.PI * smooth(0, 1.2, u) * 0.9; this.stand(L, L.R.x + Math.sin(q) * L.R.r, L.R.z + Math.cos(q) * L.R.r, dt); L.look = q + Math.PI / 2; L.turn = 14; L.till = Math.max(L.till, a + 0.1); D.play = { x: L.R.x + Math.sin(o + 0.35) * L.R.r, z: L.R.z + Math.cos(o + 0.35) * L.R.r, run: true }; D.goal = D.play; } else if (D.play) { D.play = null; L.till = a - 0.01; }
  },
  // whoever sits or lies stays where the chair is
  spinner(h, L) { L.look = h.p.yaw; }, lanternman(h, L) { L.look = h.p.yaw; }, chess(h, L) { L.look = h.p.yaw; }, newmum(h, L) { L.look = h.p.yaw; }, mahja(h, L) { L.look = h.p.yaw; }, mahjb(h, L) { L.look = h.p.yaw; }, mahjc(h, L) { L.look = h.p.yaw; }, miss(h, L) { L.look = h.p.yaw; }, elope(h, L) { L.look = h.p.yaw; },
  thief(h, L, a, dt, d) { if (h.p.mesh === 'eater') { L.look = h.p.yaw; return; } L.till = Math.max(L.till, 9); if (a > 1.6 && d < 14) { L.look = Math.atan2(L.x - this.v.S.x, L.z - this.v.S.z); L.up = 0.05 * Math.abs(Math.sin(a * 5)); } },
  brolly(h, L) { L.look = h.p.yaw; }, stirrer(h, L) { L.look = h.p.yaw; L.do = 'busy'; }, carpenter(h, L) { L.do = 'busy'; },
  calli(h, L, a) { L.look = h.p.yaw; L.do = 'busy'; }, strong(h, L, a) { L.look = h.p.yaw; L.till = 1e9; L.up = 0.05 * Math.abs(Math.sin(a * 2.2)); },
  bather(h, L, a, dt, d) { L.till = Math.max(L.till, 16); L.do = 'sing'; if (a > 2.6 && d < 9) { L.look = Math.atan2(L.x - this.v.S.x, L.z - this.v.S.z); L.turn = 4; } },      // he turns his back on you
  pila(h, L, a) { this.jump(h, L, a, 0); }, pilb(h, L, a) { this.jump(h, L, a, 1.6); },
  donkey(h, L) { const p = h.p, w = (p.yaw || 0) - Math.PI / 2; L.till = 1e9; if (!p.walk) { L.look = p.yaw; return; } const cx = p.x - Math.sin(w) * 1.55, cz = p.z - Math.cos(w) * 1.55, q = w + (this.v.t - L.at) * 0.62; L.x = cx + Math.sin(q) * 1.55; L.z = cz + Math.cos(q) * 1.55; L.yaw = L.look = q + Math.PI / 2; L.step = 0.9; },
  scarecrow(h, L, a) { if (L.go || a < 0.8) return; L.go = 1; this.v.birds.call?.(L.x, L.y, L.z, h.p.yaw || 0); },
  fish(h, L, a) { if (a > 0.4 && a < 6) { const u = (a * 1.9) % 1; L.up = 0.42 * 4 * u * (1 - u); L.roll = 0.9 * Math.sin(a * 12); L.look = (h.p.yaw || 0) + a * 1.4; if (Math.floor(a * 1.9) !== L.n) { L.n = Math.floor(a * 1.9); this.v.noise('plop', L.x, L.z, 0.2, 1.1 + Math.random() * 0.3, 0.2); this.v.ripples.push({ x: L.x, z: L.z, age: 0, k: 0.4 }); } } },
};
Object.assign(Alive.prototype, {
  /** she of the evening goes over to the jar, and she of the morning puts her head out */
  rouse(h, L, a, dt) {
    const o = L.to, v = this.v, q = Math.atan2(L.x - o.p.x, L.z - o.p.z); if (!o.life) { L.to = null; return; } L.look = q + Math.PI; if (a < 0.9) return; if (!L.at_) { const x = o.p.x + Math.sin(q) * 1.02, z = o.p.z + Math.cos(q) * 1.02; L.at_ = v.dog.clear(L.x, L.z, x, z, L.y) ? [x, z] : [L.x, L.z]; }
    if (!L.told) { if (this.walk(L, L.at_[0], L.at_[1], 1.9, dt) || a > 6) { L.told = a; v.later(0.4, () => { if (h.life) this.say(h, says().wake[0]); }); v.later(3.2, () => { if (o.life) { o.life.woken = v.t; o.life.till = Math.max(o.life.till, 14); v.noise('plop', o.p.x, o.p.z, 0.15, 1.2, 0.3); } }); v.later(3.9, () => { if (o.life) this.say(o, says().wake[1]); }); } return; }
    L.look = q + Math.PI; L.tip = 0.30 * smooth(0, 0.5, a - L.told) * smooth(3.6, 3.0, a - L.told); L.till = Math.max(L.till, L.told + 8);
  },
  /** round and round her, one of him on either side */
  about(h, L, a, dt) {
    const v = this.v, g = L.about, x = g.life?.x ?? g.p.x, z = g.life?.z ?? g.p.z, r = 1.25; if (a < 0.7) { L.look = Math.atan2(x - L.x, z - L.z); L.up = 0.12 * Math.abs(Math.sin(a * 9)); return; }
    if (L.fits === undefined) { L.fits = true; for (let i = 0; i < 12; i++) { const y = v.dog.free(x + Math.sin(i / 12 * TAU) * r, z + Math.cos(i / 12 * TAU) * r, L.y); if (y === null || Math.abs(y - L.y) > 0.5) { L.fits = false; break; } } L.a0 = Math.atan2(L.x - x, L.z - z); } L.till = Math.max(L.till, 8.6);
    if (!L.fits || a > 8) { if (a < 8) { L.look = Math.atan2(x - L.x, z - L.z); L.up = 0.16 * Math.abs(Math.sin(a * 7 + (L.half ? 1.5 : 0))); } return; }
    if (L.in === undefined) { if (this.walk(L, x + Math.sin(L.a0) * r, z + Math.cos(L.a0) * r, 3.4, dt)) L.in = a; return; } const u = L.a0 + (a - L.in) * 2.7; this.stand(L, x + Math.sin(u) * r, z + Math.cos(u) * r, dt); L.look = u + Math.PI / 2; L.turn = 14;
  },
  /** two of the same goose. Neither has ever met anybody it dislikes more */
  twins(h, L, a, dt) {
    const v = this.v; if (L.twin === undefined) { const o = L.again ? null : [...v.S.held, ...v.S.kept].find((q) => q !== h && q.id === h.id && q.life && far(q.p.x, q.p.z, h.p.x, h.p.z) < 18 && Math.abs(q.p.y - h.p.y) < 1); L.twin = null; if (o) { if (o.life.twin) { L.twin = o; L.R = o.life.R; L.half = Math.PI; } else { const R = this.ring((h.p.x + o.p.x) / 2, (h.p.z + o.p.z) / 2, L.y, [1.5, 1.2]); if (R && v.dog.clear(h.p.x, h.p.z, R.x, R.z, L.y) && v.dog.clear(o.p.x, o.p.z, R.x, R.z, L.y)) { L.twin = o; L.R = R; L.half = 0; } } } }
    if (!L.twin) return false; flap(v, L); L.up = 0.05 * Math.abs(Math.sin(a * 9)); L.till = Math.max(L.till, 11); if (a > (L.hon || 0)) { L.hon = a + 0.5 + Math.random() * 0.4; v.noise('honk', L.x, L.z, 0.42, 0.9 + Math.random() * 0.35, 0.3); } const R = L.R, w = this.v.t * 2.9 + L.half, x = R.x + Math.sin(w) * R.r, z = R.z + Math.cos(w) * R.r; if (a < 0.6) { L.look = Math.atan2(R.x - L.x, R.z - L.z); return true; }
    if (a > 10.4) { L.till = a - 0.01; return true; } if (L.in === undefined) { if (this.walk(L, x, z, 6.4, dt)) { L.in = a; if (!L.half) for (const o of this.near(R.x, R.z, 12)) this.crowd(o, 6, laugh, Math.random() * 0.8); } return true; } this.stand(L, x, z, dt); L.look = w + Math.PI / 2; L.turn = 14; return true;
  },
  /** a line of the song, and whoever has feet */
  music(h, L, a) {
    const v = this.v; if (L.go === undefined && a > 1.2) { L.go = a; L.till = Math.max(L.till, a + 8.4); if (!L.mute || L.again) { v.noise('erhu', L.x, L.z, L.again ? 0.22 : 0.5, h.id === 'singer' ? 1.122 : 1, 0.5); v.later(4.05, () => { if (h.life) v.noise('erhu', L.x, L.z, L.again ? 0.2 : 0.45, h.id === 'singer' ? 1.335 : 0.891, 0.5); }); } for (const f of this.near(L.x, L.z, 14, (q) => q.dance === undefined)) this.crowd(f, 8 + Math.random() * 0.6, sway, Math.random() * 0.7); }
  },
  /** up to you, as close as people used to come */
  /** the bed is gone, and that has never stopped anybody */
  jump(h, L, a, off) { L.till = 1e9; L.look = h.p.yaw; L.y = 1.40; L.up = 0.42 * Math.abs(Math.sin(a * 4.4 + off)); L.roll = 0.07 * Math.sin(a * 4.4 + off); },
  come(L, a, dt, d) { const S = this.v.S; if (L.again || L.mute || a < 0.5 || a > L.till - 0.2 || d < 2.25 || d > 11 || L.stay) { if (d < 2.25) L.stay = 1; return; } const q = Math.atan2(L.x - S.x, L.z - S.z), x = S.x + Math.sin(q) * 2.15, z = S.z + Math.cos(q) * 2.15; if (L.ok === undefined) L.ok = this.v.dog.clear(L.x, L.z, x, z, L.y); if (L.ok) this.walk(L, x, z, 2.7, dt); },
  /** once round you, and then into the puddle */
  round(h, L, a, dt, d) {
    const v = this.v, S = v.S; if (L.y > 3 || h.p.do === 'nap') return; if (L.mute && !L.again) return; if (!L.R && a > 2.3 && !L.no) { const R = !L.again && Math.abs(S.y - L.y) < 0.8 && d < 9 && [1.9, 1.5].map((r) => ({ x: S.x, z: S.z, r })).find((q) => { for (let k = 0; k < 12; k++) { const f = v.dog.free(q.x + Math.sin(k / 12 * TAU) * q.r, q.z + Math.cos(k / 12 * TAU) * q.r, L.y); if (f === null || Math.abs(f - L.y) > 0.4) return false; } return true; }), q = R && Math.atan2(L.x - R.x, L.z - R.z); if (R && v.dog.clear(L.x, L.z, R.x + Math.sin(q) * R.r, R.z + Math.cos(q) * R.r, L.y)) { L.R = R; L.a0 = q; L.till = Math.max(L.till, 12); } else L.no = a; }
    if (L.R && L.in === undefined) { if (this.walk(L, L.R.x + Math.sin(L.a0) * L.R.r, L.R.z + Math.cos(L.a0) * L.R.r, 4, dt)) L.in = a; return; }
    if (L.in !== undefined && !L.no) { const u = (a - L.in) * 3.9 / L.R.r; if (u < TAU * 0.98) { this.stand(L, L.R.x + Math.sin(L.a0 + u) * L.R.r, L.R.z + Math.cos(L.a0 + u) * L.R.r, dt); L.look = L.a0 + u + Math.PI / 2; L.turn = 14; } else { L.no = a; L.till = Math.max(L.till, a + 3.2); } return; }
    if (L.no && a - L.no < 2.6 && S.water > L.y + 0.02) { const k = (a - L.no) * 1.9, u = k % 1; L.up = 0.34 * 4 * u * (1 - u); if (Math.floor(k) !== L.n) { L.n = Math.floor(k); v.noise('plop', L.x, L.z, 0.3, 0.8 + Math.random() * 0.2, 0.3); v.ripples.push({ x: L.x, z: L.z, age: 0, k: 0.9 }); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU; this.spray(L.x + Math.sin(q) * 0.2, L.y + 0.12, L.z + Math.cos(q) * 0.2, Math.sin(q) * 1.3, 1.5 + Math.random() * 1.2, Math.cos(q) * 1.3, 0.012 + Math.random() * 0.016); } } }
  },
  pair(h, L, a, id) { const S = this.v.S, o = [...S.held, ...S.kept].find((q) => q.id === id && far(q.p.x, q.p.z, L.x, L.z) < 12); if (!o || a < 2.6) return; L.look = Math.atan2((o.life?.x ?? o.p.x) - L.x, (o.life?.z ?? o.p.z) - L.z); L.till = Math.max(L.till, 9); L.up = 0.05 * Math.abs(Math.sin(a * 5)) * smooth(2.6, 3.2, a) * smooth(5, 4.4, a); },
  /** it is only twenty fen */
  shop(h, L, a, W) {
    const v = this.v, S = v.S; if (L.go || a < 1.6 || L.mute || L.again) return; L.go = 1; const q = h.p.yaw || 0, go = []; L.till = Math.max(L.till, 10);
    for (const f of this.near(L.x, L.z, 13, (o) => !SEATED.has(o.id) && !o.path && !o.behind && o.dance === undefined && Math.abs(o.y - L.y) < 1)) { if (go.length > 2) break; for (const side of [0, 0.35, -0.35, 0.8, -0.8]) { const r = 1.25 + go.length * 0.85, x = L.x + Math.sin(q + side) * r, z = L.z + Math.cos(q + side) * r; if (far(x, z, S.x, S.z) > 1.0 && aside(x, z, L, S) > 0.95 && v.dog.clear(f.x, f.z, x, z, f.y)) { go.push([f, x, z]); break; } } }
    go.forEach(([f, x, z], i) => { const l = far(f.x, f.z, x, z), T = clamp(l / 2.6, 0.5, 4.2), all = T * 2 + 5.5; this.crowd(f, all, (p, u) => { const k = u < T ? smooth(0, T, u) : u > all - T ? smooth(all, all - T, u) : 1, w = k > 0.02 && k < 0.98; p.x = lerp(f.x, x, k); p.z = lerp(f.z, z, k); const fl = S.now.floor(p.x, p.z, f.y + 0.5); p.y = fl > -5 ? fl : f.y; p.yaw = u > all - T ? Math.atan2(f.x - x, f.z - z) : w ? Math.atan2(x - f.x, z - f.z) : k >= 0.98 ? Math.atan2(L.x - x, L.z - z) : f.yaw; if (w) { p.hop = 0.05 * Math.abs(Math.sin(u * 9)); p.tilt = 0.05 * Math.sin(u * 9); } }, i * 0.35); v.later(T + 0.5 + i * 1.5, () => { if (f.act && !S.up) v.folk.blurt(f, W[i]); }); if (i === 2 && h.id === 'fishman') v.later(T + 5.4, () => { if (h.life && !S.up) this.say(h, says().scan); }); });
  },
  /** black and white, and the yellow put on by hand. It hangs in his window afterwards */
  portrait(h, L) {
    const v = this.v, g = v.g, S = v.S, n = 720, e = [L.cam[0], L.cam[1] + 1.30, L.cam[2]], d = far(e[0], e[2], S.x, S.z), yaw = Math.atan2(S.x - e[0], e[2] - S.z), ty = S.y + 0.98; g.lens.flash = 1; g.sound.play('shutter', { gain: 0.7, rate: 0.7, wet: 0.3 }); g.sound.play('thump', { gain: 0.35, rate: 1.5, wet: 0.5 });
    const c = v.V.picture({ eye: e, yaw, pitch: Math.atan2(ty - e[1], d), roll: 0, hfov: clamp(2 * Math.atan(1.32 / d), 0.3, 1.5), bob: 0 }, v.now({ me: 'me', facing: e, from: { x: e[0], y: e[1] - 1.4, z: e[2] }, but: h, between: [e[0], e[2], S.x, S.z] }), null, null, n, n), k = document.createElement('canvas'); k.width = k.height = 640; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 640, 640); byHand(x, 640);
    const pic = k.toDataURL('image/jpeg', 0.84), line = says().mine, l = (save.village.poses ||= []), old = l.findIndex((q) => q.id === 'photoman1'); if (old >= 0) l.splice(old, 1); l.push({ pic, line, id: 'photoman1' }); while (l.length > 10) l.splice(l[0].id === 'photoman1' ? 1 : 0, 1);
    const shop = S.asks.find((q) => q.id === 'shop'); if (!shop.done) { const f = document.createElement('canvas'); f.width = f.height = 96; const fx = f.getContext('2d'); fx.imageSmoothingQuality = 'high'; fx.drawImage(k, 122, 78, 396, 396, 0, 0, 96, 96); save.village.face = f.toDataURL('image/jpeg', 0.92); MINE.at = save.village.mine = Math.min(h.tau + 12, 154); shopAt(shop); v.hang(save.village.face); if (v.marker?.id === 'shop') v.marker = { x: shop.stand[0], z: shop.stand[1], hours: shop.hours, id: 'shop' }; } v.stash(); v.later(1.0, () => { v.hud.posed(pic, line); g.sound.phrase?.(3, { gain: 0.2 }); });
  },
});

/** what is yellow and in the middle stays yellow; the rest is a grey morning in 1962 */
export function byHand(x, n) {
  const im = x.getImageData(0, 0, n, n), d = im.data; let s = 7;
  for (let i = 0, p = 0; p < d.length; i++, p += 4) {
    const r = d[p], g = d[p + 1], b = d[p + 2], X = (i % n) / n - 0.5, l0 = 0.34 * r + 0.55 * g + 0.11 * b, l = 255 * smooth(6, 248, l0) * 0.88 + 14; s = (s * 16807) % 2147483647; const grain = (s / 2147483647 - 0.5) * 15, y = clamp((Math.min(r, g * 1.25) - b - 44) / 60) * clamp(1.7 - Math.abs(X) * 5.5) * (r > g * 0.98 ? 1 : 0);
    d[p] = lerp(l * 1.02 + 5, l * 0.62 + 104, y) + grain; d[p + 1] = lerp(l * 0.985 + 3, l * 0.66 + 62, y) + grain; d[p + 2] = lerp(l * 0.91, l * 0.42 - 8, y) + grain;
  }
  x.putImageData(im, 0, 0); const v = x.createRadialGradient(n / 2, n / 2, n * 0.36, n / 2, n / 2, n * 0.74); v.addColorStop(0, 'rgba(30,20,10,0)'); v.addColorStop(1, 'rgba(30,20,10,.42)'); x.fillStyle = v; x.fillRect(0, 0, n, n);
}
