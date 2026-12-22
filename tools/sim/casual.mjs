// A test player without a plan. It has understood the sentence, but it can't work out where to stand: it looks around,
// keeps what looks useful, walks towards things, and when two things should meet it takes a few steps and sees
// whether that made it better or worse. Where this one gets stuck, people do too.
//   node tools/sim/casual.mjs [place or 1-12] [--runs 10] [--phone] [--log]
//   node tools/sim/casual.mjs [page or 1-14] --story …
import { LEVELS, levelFor, levelIndex } from '../../src/core/levels.js';
import { STORY, pageFor, pageIndex } from '../../src/core/story.js';
import { SEAT, wrap } from '../../src/core/walk.js';
import { ASKS } from '../../src/core/asks.js';
import { Player } from './onfoot.mjs';

const LIMIT = 900;                                                       // seconds, and nobody would stay that long
const fits = (o, w) => (!w.kind || o.kind === w.kind) && (!w.color || o.color === w.color);

export class Casual extends Player {
  constructor(...a) { super(...a); this.sign = [1, 1]; this.per = []; this.t0 = 0; }

  /* small things ------------------------------------------------------------------------- */
  get ask() { return this.S.asks.find((a) => !a.done && this.S.live(a)); }
  get good() { return this.S.list.filter((o) => !o.prop && o.in > 0.5 && (o.clear ?? o.open) > 0.45); }
  count() { return this.S.asks.filter((a) => a.done).length; }
  wanted(ask) { return ASKS[ask.is].wants?.(ask, this.S) || []; }
  held(ask) { const w = this.wanted(ask); return this.S.spots.filter((s) => s.t?.pinned && w.some((q) => fits(s.t, q))).map((s) => s.t); }
  prop(kind) { const S = this.S, a = [...S.all()].filter((p) => p.kind === kind && (p.prop || S.keeps(p))); return a.sort((p, q) => Math.hypot(p.x - S.x, p.z - S.z) - Math.hypot(q.x - S.x, q.z - S.z))[0]; }
  dist(t) { return Math.hypot(t.x - this.S.x, t.z - this.S.z); }
  /** press when the marks light up; it takes a moment to notice */
  pressIfReady() {
    if (!this.S.ready().length) return false;
    this.rest(this.R.range(0.25, 0.6));
    if (!this.S.ready().length) return true;
    const n = this.count(); this.shoot();
    if (this.count() > n) { this.per.push(Math.round(this.S.time - this.t0)); this.t0 = this.S.time; this.bored = 0; }
    return true;
  }
  /** steps in one direction for a moment, eyes on something */
  steps(go, secs, eye) { for (let t = 0; t < secs && !this.S.ready().length; t += 1 / 60) { const d = eye ? wrap(this.to(eye) - this.S.yaw) : 0; this.tick({ ...go, yaw: this.S.yaw + Math.max(-0.05, Math.min(0.05, d * 0.12)) }); } }
  /** look somewhere else, and maybe walk a bit */
  about() {
    const S = this.S, R = this.R;
    if (R.chance(0.25)) { const a = R.next() * 6.283, d = R.range(1, 4); this.walk(S.x + Math.sin(a) * d, S.z - Math.cos(a) * d); }
    this.dir ||= 1; this.face(S.yaw + this.dir * R.range(0.8, 2.2), R.range(-0.08, 0.05));
    if (R.chance(0.15)) this.dir = -this.dir;
    if (Math.hypot(S.x, S.z) > this.L.radius * 0.85) this.walk(S.x * 0.5, S.z * 0.5);
  }

  /* what to do about each kind of request --------------------------------------------------- */
  /** two things that should meet: a few steps, and is it better or worse? */
  meet(g, eye) {
    const find = typeof g === 'function' ? g : () => this.S.almost(), gap = typeof g === 'function' ? g() : g;
    if (!gap) return;
    const R = this.R, S = this.S, dx = gap.a[0] - gap.b[0], dy = gap.a[1] - gap.b[1], k = Math.abs(dx) > Math.abs(dy) * (R.chance(0.8) ? 0.8 : 2) ? 0 : 1, was = Math.abs(k ? dy : dx);
    this.steps(k ? { ahead: this.sign[1] * Math.min(1, 0.35 + was * 2.5) } : { right: this.sign[0] * Math.min(1, 0.25 + was * 2.5) }, R.range(0.12, 0.35), eye);
    const now = find();
    if (!now) return;
    const is = Math.abs(k ? now.a[1] - now.b[1] : now.a[0] - now.b[0]);
    if (is > was + 0.002 && R.chance(0.85)) this.sign[k] = -this.sign[k];
  }
  /** stand back until two things fit into one picture */
  wide(a, b) {
    const S = this.S, R = this.R, m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, l = Math.hypot(a.x - b.x, a.z - b.z), w = Math.atan2(S.x - m.x, S.z - m.z) + R.range(-0.6, 0.6), d = l * 0.5 / Math.tan(S.hfov / 2) + R.range(1.5, 4.5);
    this.walk(m.x + Math.sin(w) * d, m.z + Math.cos(w) * d); this.face(this.to(m)); this.rest(0.2);
  }
  /** something far and something near: find the far one, hold on to it, bring them together */
  pair(ask) {
    const S = this.S, R = this.R, held = this.held(ask), b = this.prop(ask.b), seen = this.good.filter((o) => this.wanted(ask).some((w) => fits(o, w))), gap = S.almost();
    if (!held.length && ask.a && !S.props.some((p) => p.kind === ask.a)) {
      if (seen.length && R.chance(0.8)) { this.shoot(`keeps ${seen[0].kind}`); return; }
      if (!seen.length) { this.about(); return; }
    }
    if (gap && gap.d < 1.6) { this.meet(gap, b); return; }
    // both can't be seen at once: walk round the near one until the far one is behind it
    const t = held[0] || seen[0]?.t || this.prop(ask.a), front = ask.is === 'face';
    if (t) {
      const [n, f] = front ? [t, b] : [b, t], x = n.x - f.x, z = n.z - f.z, l = Math.hypot(x, z) || 1, d = R.range(1.6, 5);
      if (held.length && this.dist(f) < this.dist(n) + 0.4 && R.chance(0.15)) { this.shoot('gives up on that one'); return; }
      this.walk(n.x + x / l * d + R.range(-1.6, 1.6), n.z + z / l * d + R.range(-1.6, 1.6)); this.face(this.to(n));
      if (l < 1.5) this.about();
    }
  }
  do(ask) {
    const S = this.S, R = this.R, near = (t, lo, hi) => { const d = this.dist(t), r = R.range(lo, hi); if (d > hi || d < lo) this.walk(t.x + (S.x - t.x) / d * r, t.z + (S.z - t.z) / d * r, () => t); };
    if (ask.is === 'smile') {
      this.walk(...this.L.mark); this.face(this.to(S.props[0])); this.rest(3.5);
    } else if (ask.is === 'wish') {
      const t = this.prop('cake'); this.face(this.to(t) + 2.8); this.rest(0.3); this.face(this.to(t)); this.rest(0.3);
      if (S.candles <= 1) near(t, 2, 4);
    } else if (ask.is === 'share') {
      this.walk(0, 8); this.face(-0.25, -0.1); this.rest(0.3);
    } else if (ask.is === 'pack') {
      const t = R.pick(S.spots.map((s) => s.t).filter((t) => t && !S.packed?.some(([kind]) => kind === t.kind)));
      this.face(this.to(t), -0.18); this.rest(0.3);
    } else if (ask.is === 'on' && !ask.b) {                                      // anything on anything
      const D = this.duo, a = D && S.list.find((o) => o.t === D.a), b = D && S.list.find((o) => o.t === D.b);
      if (a && b && a.in > 0.4 && b.in > 0.4 && D.n++ < 24) { this.meet(() => ASKS.on.gap({ a: a.kind, b: b.kind }, S.list, S), D.b); return; }
      const near1 = S.list.filter((o) => SEAT[o.kind] && o.in > 0.6 && o.t.y < 0.4), far1 = this.good.filter((o) => near1.some((p) => p.t !== o.t && o.d > p.d * 1.15));
      if (far1.length && R.chance(0.85)) { const o = R.pick(far1), p = R.pick(near1.filter((q) => q.t !== o.t && o.d > q.d * 1.15)); this.duo = { a: o.t, b: p.t, n: 0 }; return; }
      this.duo = null; const p = R.pick(S.props.filter((q) => SEAT[q.kind] && q.y < 0.4)); near(p, 1.8, 4.5); this.face(this.to(p) + R.range(-0.3, 0.3)); if (R.chance(0.3)) this.about();
    } else if (ask.is === 'on' || ask.is === 'face' || ask.is === 'hook') this.pair(ask);
    else if (ask.is === 'sun') {
      const b = this.prop(ask.b), gap = S.almost();
      if (gap && gap.d < 1.6) { this.meet(gap, b); return; }
      const d = R.range(1.4, 4); this.walk(b.x - Math.sin(S.sun.az) * d + R.range(-1.4, 1.4), b.z + Math.cos(S.sun.az) * d + R.range(-1.4, 1.4)); this.face(this.to(b));
    } else if (ask.is === 'both') {
      const o = S.list.find((q) => q.kind === ask.kind && q.in > 0.3);
      if (!o) { this.about(); return; }
      if (!o.t.pinned && R.chance(0.5)) { this.shoot(`keeps ${o.kind}`); return; }
      if (o.in > 0.9 && o.mirror > 0.9) { near(o.t, 3, 8); return; }        // something in the way, or too far off
      const want = o.d < 6 ? 0 : R.range(-0.25, 0.05); this.face(this.to(o.t), want); if (!S.ready().length) this.steps({ ahead: -1 }, R.range(0.3, 0.9), o.t);
    } else if (ask.is === 'mirror' && ask.prop) {
      const p = this.prop(ask.kind); near(p, 1.8, Math.min(5, (ask.far || 6) - 0.3)); this.face(this.to(p) + R.range(-0.12, 0.12), -R.range(0.25, 1.1)); this.rest(0.3);
    } else if (ask.is === 'mirror') {
      const o = this.good.find((q) => this.wanted(ask).some((w) => fits(q, w))) || this.held(ask).map((t) => ({ t }))[0];
      if (o) { this.face(this.to(o.t), -R.range(0.3, 1)); this.rest(0.3); } else this.about();
    } else if (ask.is === 'each') {
      const v = S.list.filter((o) => o.kind === ask.b && o.in > 0.75).length, all = S.props.filter((p) => p.kind === ask.b), m = { x: all.reduce((n, p) => n + p.x, 0) / all.length, z: all.reduce((n, p) => n + p.z, 0) / all.length };
      this.face(this.to(m)); this.rest(0.3);
      if (S.ready().length) return;
      if (S.list.filter((o) => o.kind === ask.b && o.in > 0.75).length < all.length && v < all.length) { this.steps({ ahead: -1 }, R.range(0.4, 1.4), m); return; }
      if (S.spots.filter((s) => s.t?.kind === ask.a).length < all.length) { this.face(S.yaw + (R.chance(0.5) ? 1 : -1) * R.range(1.2, 2.8)); this.rest(0.25); return; }
      if (R.chance(0.15)) this.walk(m.x + R.range(-4, 4), m.z + R.range(8, 13), () => m); else this.steps({ right: R.range(-1, 1), ahead: R.range(-1, 0.3) }, R.range(0.3, 0.8), m);
    } else if (ask.is === 'last') {
      const r = S.spots.filter((s) => s.t?.kind === ask.kind).map((s) => s.t);
      if (r.length === 1) { this.face(this.to(r[0])); this.rest(0.2); if (!S.ready().length) near(r[0], 2, 6); return; }
      const m = r[0] || { x: 0, z: -2 }; this.face(this.to(m) + (R.chance(0.5) ? 1 : -1) * R.range(1.3, 2.8)); this.rest(0.2); this.face(this.to(m)); this.rest(0.3);
    } else if (ask.is === 'size' || ask.is === 'even') {
      if (ask.is === 'even') ask = { ...ask, lo: 0.9, hi: 1.11 };
      const A = S.list.find((o) => o.kind === ask.a && o.in > 0.5), B = S.list.find((o) => o.kind === ask.b && o.in > 0.5 && o !== A), hold = this.held(ask);
      if (ask.b === 'granny') {                                            // look away until he has grown
        const g = this.prop('granny'), s = S.spots.find((q) => q.fate === 'grow');
        if (!A || !B) { this.wide(g, s); if (S.ready().length || R.chance(0.4)) return; }
        const m = S.yaw; this.face(S.yaw + (R.chance(0.5) ? 1 : -1) * R.range(1.8, 2.8)); this.rest(0.25); this.face(m + R.range(-0.1, 0.1)); this.rest(0.2);
        return;
      }
      if (!A && !B) { const t = S.actors[0] || hold[0] || this.prop(ask.a); if (t && R.chance(0.5)) { this.face(this.to(t)); this.rest(0.2); } else this.about(); return; }
      if (A && B) {
        const r = A.h / B.h, a = A.t, b = B.t; if (![A, B].every((o) => o.t.pinned || S.keeps(o.t) || o.t.actor) && R.chance(0.7)) { this.shoot('keeps both'); return; }
        const bigger = r > (ask.hi || 99), t = bigger ? b : a, d = this.dist(t);      // too tall? go nearer to the other one
        if (r < (ask.lo || 0) || bigger) { if (d > 2) this.walk(S.x + (t.x - S.x) * 0.3 + R.range(-0.4, 0.4), S.z + (t.z - S.z) * 0.3 + R.range(-0.4, 0.4), () => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 })); else this.steps({ ahead: -1 }, 0.8); } else this.steps({ right: R.chance(0.5) ? 1 : -1 }, R.range(0.2, 0.6));
        return;
      }
      const o = A || B, other = A ? ask.b : ask.a, t = S.actors.find((q) => q.kind === other) || hold.find((q) => q.kind === other);
      if (!o.t.pinned && !o.t.actor && !S.keeps(o.t) && R.chance(0.75)) { this.shoot(`keeps ${o.kind}`); return; }
      if (t) this.wide(o.t, t); else this.about();
    } else if (ask.is === 'none' && ask.with) {
      const g = this.prop(ask.with); this.face(this.to(g)); near(g, 2.5, 6); this.rest(0.2); if (S.ready().length) return;
      if (S.list.some((o) => o.kind === ask.kind)) { this.face(S.yaw + (R.chance(0.5) ? 1 : -1) * 2.4); this.rest(0.25); this.face(this.to(g)); } else this.steps({ right: R.range(-1, 1), ahead: R.range(-1, 1) }, 0.7, g);
    } else if (ask.is === 'answer') {
      const p = this.prop(this.mine ||= R.pick(Object.values(ask.of))[0]); if (!p) { this.mine = null; return; } near(p, 2.4, 5.5); this.face(this.to(p) + R.range(-0.15, 0.15)); this.rest(0.3); if (!S.ready().length && R.chance(0.3)) this.steps({ right: R.range(-1, 1) }, 0.8, p); if (!S.ready().length && R.chance(0.1)) this.mine = null;
    } else if (ask.is === 'with') {
      const p = this.prop(ask.b), n = S.list.filter((o) => !o.prop && o.in > 0.14).length, a = R.next() * 6.283, r = R.range(3.5, 8);
      this.face(this.to(p)); this.rest(0.3); if (S.ready().length) return;
      if (n > ask.n && R.chance(0.5)) this.steps({ ahead: 1 }, 0.5, p); else if (n < ask.n && R.chance(0.4)) this.steps({ ahead: -1 }, 0.7, p); else if (R.chance(0.6)) this.walk(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, () => p); else { this.face(S.yaw + 2.2); this.face(this.to(p)); }
    } else if (ask.is === 'shade') {
      const t = this.held(ask)[0], o = this.good.find((q) => q.kind === ask.a), gap = S.almost();
      if (!t) { if (o) this.shoot(`keeps ${o.kind}`); else this.about(); return; }
      if (gap && gap.d < 1.6) { this.meet(gap, t); return; }
      const d = R.range(1.6, 5); this.walk(t.x - Math.sin(S.sun.az) * d + R.range(-1.2, 1.2), t.z + Math.cos(S.sun.az) * d + R.range(-1.2, 1.2)); this.face(this.to(t), 0.05); if (R.chance(0.1)) this.shoot('to let go');
    } else if (ask.is === 'air' && ask.over) {
      const t = this.held(ask)[0], o = this.good.find((q) => q.kind === ask.kind), p = this.prop(ask.over);
      if (!t) { if (o) this.shoot(`keeps ${o.kind}`); else this.about(); return; }
      const dx = p.x - t.x, dz = p.z - t.z, l = Math.hypot(dx, dz) || 1, d = R.range(3, 8); this.walk(p.x + dx / l * d + R.range(-1, 1), p.z + dz / l * d + R.range(-1, 1)); this.face(this.to(p), 0.06);
      for (let i = 0; i < 360 && !S.ready().length; i++) this.tick({ right: i % 60 < 14 ? Math.sign((S.list.find((q) => q.t === p)?.X || 0) - (S.list.find((q) => q.t === t)?.X || 0)) * 0.5 : 0 }); if (R.chance(0.08)) this.shoot('to let go');
    } else if (ask.is === 'crowd') {
      const t = this.held(ask)[0], o = this.good.find((q) => q.kind === ask.a), all = S.props.filter((p) => p.kind === ask.b), m = { x: all.reduce((n, p) => n + p.x, 0) / all.length, z: all.reduce((n, p) => n + p.z, 0) / all.length };
      if (!t) { if (o) this.shoot(`keeps ${o.kind}`); else this.about(); return; }
      const dx = m.x - t.x, dz = m.z - t.z, l = Math.hypot(dx, dz) || 1, d = R.range(3, 11); this.walk(m.x + dx / l * d + R.range(-1.5, 1.5), m.z + dz / l * d + R.range(-1.5, 1.5)); this.face(this.to({ x: (m.x + t.x) / 2, z: (m.z + t.z) / 2 })); this.rest(0.3); if (S.ready().length) return; this.steps({ right: R.range(-1, 1), ahead: R.range(-1, 0.4) }, R.range(0.4, 1), m); if (R.chance(0.06)) this.shoot('to let go');
    } else if (ask.is === 'nobody') {
      const p = this.prop(ask.with); near(p, 2.4, ask.n ? 7 : 5); this.face(this.to(p)); this.rest(0.3); if (S.ready().length) return;
      if (R.chance(0.5)) { this.face(S.yaw + (R.chance(0.5) ? 1 : -1) * R.range(1.8, 2.8)); this.rest(0.2); this.face(this.to(p)); } else { const a = R.next() * 6.283, d = R.range(2.4, 6); this.walk(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, () => p); }
    } else if (ask.is === 'paper') {
      const o = this.good.find((q) => (ask.kind ? q.kind === ask.kind : true) && q.in > 0.9), t = ask.kind && this.held(ask)[0];
      if (t && !o) { this.face(this.to(t)); this.rest(0.2); return; }
      if (o && !o.t.pinned) { this.shoot(`of ${o.kind}`); return; }
      if (o) { near(o.t, 2.5, 7); this.face(this.to(o.t)); this.rest(0.2); if (!S.ready().length) this.steps({ right: R.range(-1, 1) }, 0.6, o.t); } else this.about();
    } else if (ask.is === 'aboard') {
      const p = this.prop(ask.b), a = R.next() * 6.283, d = R.range(3, 9), v = this.good.filter((o) => o.d > this.dist(p));
      if (v.length >= ask.n && !v.some((o) => o.t.pinned) && R.chance(0.3)) this.shoot('keeps ' + v.map((o) => o.kind).join(', '));
      this.walk(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, () => p); this.face(this.to(p)); this.rest(0.3); if (S.ready().length) return; this.steps({ right: R.chance(0.5) ? 0.5 : -0.5 }, R.range(0.6, 1.6), p); if (R.chance(0.12)) this.shoot('to let go');
    } else if (ask.is === 'sunmoon') {
      const t = this.held(ask)[0], o = this.good.find((q) => q.kind === ask.kind);
      if (!t) { if (o) this.shoot(`keeps ${o.kind}`); else this.about(); return; }
      const d = R.range(4, 12), side = R.range(-3, 3), x = Math.sin(S.sun.az), z = -Math.cos(S.sun.az); this.walk(t.x - x * d + z * side, t.z - z * d - x * side); this.face((this.to(t) + S.sun.az) / 2, 0.06); this.rest(0.2);
      const m = S.list.find((q) => q.t === t), s = S.sunAt(S.list.cam); if (!S.ready().length && m && s) this.steps({ ahead: m.h > s.h ? -1 : 1 }, R.range(0.4, 1.2));
    } else if (ask.is === 'spook') {
      const o = S.list.find((q) => q.kind === ask.kind && q.in > 0.3); if (!o) { this.about(); return; }
      const w = this.to(o.t) + (o.X > 0 ? -1 : 1) * S.hfov * R.range(0.26, 0.40); this.walk(S.x + (o.t.x - S.x) * 0.4, S.z + (o.t.z - S.z) * 0.4, () => ({ x: S.x + Math.sin(w) * 5, z: S.z - Math.cos(w) * 5 }));
    } else if (ask.is === 'waited') { this.face(this.to(S.props[0]) + R.range(-0.15, 0.15)); if (S.ready().length) return; this.rest(R.range(3, 13)); if (R.chance(0.3)) this.about(); } else if (ask.is === 'trio') {
      const p = this.prop(ask.b); near(p, 3.4, 8); this.face(this.to(p) + R.range(-0.4, 0.4), R.range(-0.16, 0.02)); this.rest(0.3); if (S.ready().length) return; if (R.chance(0.5)) { this.face(S.yaw + 2.4); this.rest(0.2); } else { const a = R.next() * 6.283, d = R.range(4, 8); this.walk(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, () => p); }
    } else if (ask.is === 'stare') { for (let i = 0; i < 30 && !S.ready().length; i++) { const d = wrap(this.to(S.actors[0]) - S.yaw), dt = 1 / 60; for (let j = 0; j < 6; j++) this.tick({ yaw: S.yaw + Math.max(-2.6 * dt, Math.min(2.6 * dt, d * 0.12)) }); } } else if (ask.is === 'born') {
      const o = this.good.find((q) => q.kind === ask.of || q.kind === ask.kind); if (!o) { this.about(); return; } this.face(this.to(o.t)); this.rest(R.range(2, 8));
    } else if (ask.is === 'shown') { const t = S.homeward?.t || S.spots.map((s) => s.t).find((q) => q?.kind === ask.kind) || this.prop(ask.kind); if (t) { this.face(this.to(t)); near(t, 1.8, 4); } else this.about(); } else if (ask.is === 'someone') this.follow([ask]); else this.other(ask);
  }
  /** everything that is only about what turns up: look around, keep the useful ones, press when it fits */
  other(ask) {
    const S = this.S, R = this.R, w = this.wanted(ask), good = this.good.filter((o) => w.some((q) => fits(o, q))), held = this.held(ask).length, h = this.prop(ask.b || ask.with || ask.over), gap = S.almost();
    if (gap && gap.d < 1.2) { this.meet(gap); return; }
    if (good.length > held && S.time - (this.last || -9) > 2) { this.last = S.time; this.shoot('keeps ' + good.map((o) => o.kind).join(', ')); return; }
    if (good.length && R.chance(0.35)) { const t = R.pick(good).t; this.face(this.to(t)); this.steps({ ahead: this.dist(t) > 3 ? 0.8 : -0.5 }, 0.66); return; }
    if (h && R.chance(0.3)) { this.face(this.to(h) + R.range(-0.2, 0.2)); this.rest(0.3); this.steps({ right: R.range(-1, 1), ahead: R.range(-0.6, 0.6) }, 0.5); return; }
    this.about();
    if (S.spots.filter((s) => s.t?.pinned).length > 1 && !held && R.chance(0.3)) this.shoot('of something else');
  }

  play() {
    const S = this.S, R = this.R;
    this.bored = 0;
    while (S.time < LIMIT && !S.asks.every((a) => a.done)) {
      if (this.pressIfReady()) continue;
      this.rest(R.range(0.15, 0.45));                                      // thinking
      if (S.homeward?.t) { const t = S.homeward.t; this.face(this.to(t) + R.range(-0.2, 0.2)); if (t.kind !== 'door') { this.face(S.yaw + 2.6); continue; } this.walk(S.x + (t.x - S.x) * 0.3, S.z + (t.z - S.z) * 0.3, () => S.homeward.t); continue; }
      const t = S.time; this.do(this.ask);
      if (S.time - t < 0.02) this.rest(0.1);
      if ((this.bored += S.time - t) > 40) { this.bored = 0; const a = R.next() * 6.283, r = Math.sqrt(R.next()) * this.L.radius * 0.8; this.walk(Math.cos(a) * r, Math.sin(a) * r); if (R.chance(0.4)) this.shoot('to let go'); }
    }
    return { all: S.asks.every((a) => a.done), secs: S.time, shots: S.shots, per: this.per, log: this.log };
  }
}

if (process.argv[1].endsWith('casual.mjs')) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : +process.argv[i + 1] || true; }, runs = arg('runs', 10), aspect = arg('phone', false) ? 0.47 : 1.78, tale = arg('story', false), what = process.argv[2]?.startsWith('--') ? '' : process.argv[2] || '';
  const [a, b] = /^\d/.test(what) ? what.split('-').map(Number) : what ? [(tale ? pageIndex : levelIndex)(what) + 1] : [1, (tale ? STORY : LEVELS).length], mid = (l) => [...l].sort((x, y) => x - y)[l.length >> 1];
  for (let n = a; n <= (b || a); n++) {
    const L = tale ? pageFor(n - 1, { kept: [['elephant', 'blue'], ['phone', 'white'], ['cake', 'red']] }) : levelFor(n - 1, 'zh'), rs = [];
    for (let i = 1; i <= runs; i++) { const p = new Casual(L, i * 17 + n, aspect); rs.push(p.play()); if (arg('log', false)) console.log(`  run ${i}\n    ${p.log.join('\n    ')}`); }
    const ok = rs.filter((r) => r.all), secs = ok.map((r) => r.secs);
    console.log(`${String(n).padStart(2)} ${L.id.padEnd(8)} ${ok.length}/${runs}  seconds ${(secs.length ? `${Math.round(mid(secs))} (${Math.round(Math.min(...secs))}-${Math.round(Math.max(...secs))})` : '-').padEnd(16)} photographs ${String(ok.length ? mid(ok.map((r) => r.shots)) : '-').padEnd(4)} each ${L.asks.map((_, k) => { const v = rs.map((r) => r.per[k]).filter((x) => x !== undefined); return v.length ? `${mid(v)} s (${v.length})` : '-'; }).join('   ')}`);
  }
}
