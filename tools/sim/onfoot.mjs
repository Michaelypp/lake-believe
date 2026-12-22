// A test player for the twelve places. It turns and walks at human speed, only uses what it has seen, and decides
// the way people do: is there somewhere to stand from which this would work? If not, hold on to what helps and look away.
//   node tools/sim/onfoot.mjs [place or 1-12] [--runs 20] [--phone] [--log]
//   node tools/sim/onfoot.mjs [page or 1-14] --story …     the album instead of the twelve places
import { LEVELS, levelFor, levelIndex } from '../../src/core/levels.js';
import { ASKS } from '../../src/core/asks.js';
import { Walk, wrap, fovFor } from '../../src/core/walk.js';
import { Rng } from '../../src/core/rng.js';
import { MESH_INFO } from '../../src/gfx/meshes.js';
import { STORY, pageFor, pageIndex } from '../../src/core/story.js';
import { sunOf } from './solve.mjs';

const LIMIT = 300, DT = 1 / 60, TURN = 4.4, NOD = 2.6;                     // seconds, a frame, radians per second

export class Player {
  constructor(level, seed, aspect = 1.78) {
    this.L = level; this.R = new Rng(seed * 7919);
    this.S = new Walk(level, { rng: new Rng(seed * 977), info: MESH_INFO, aspect, hfov: fovFor(aspect), sun: sunOf(level) });
    this.log = []; this.kept = []; this.dir = 1; this.busy = 0;
  }
  say(text) { this.log.push(`${this.S.time.toFixed(0).padStart(4)} s  ${text}`); }

  /* a body ------------------------------------------------------------------------------- */
  tick(go = {}) { const S = this.S; S.step(DT, { yaw: S.yaw, pitch: S.pitch, ...go }); for (const e of S.drain()) if (e.type === 'leave') this.out = true; }
  rest(secs) { for (let t = 0; t < secs; t += DT) this.tick(); }
  face(yaw, pitch = 0) {
    const S = this.S;
    for (let i = 0; i < 240; i++) {
      const a = wrap(yaw - S.yaw), b = pitch - S.pitch;
      if (Math.abs(a) < 0.012 && Math.abs(b) < 0.012) return;
      const k = Math.min(1, 0.25 + Math.abs(a) * 1.4);                     // slows down before it arrives, like a head
      this.tick({ yaw: S.yaw + Math.max(-TURN * k * DT, Math.min(TURN * k * DT, a)), pitch: S.pitch + Math.max(-NOD * DT, Math.min(NOD * DT, b)) });
    }
  }
  /** walk to a place, keeping an eye on something if asked to */
  walk(x, z, eye) {
    const S = this.S;
    let stuck = 0, px = S.x, pz = S.z;
    for (let i = 0; i < 500; i++) {
      const dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz), t = eye?.(), k = Math.min(1, 0.2 + d * 1.4);
      if (d < 0.1) return;
      const yaw = t ? S.yaw + Math.max(-TURN * DT, Math.min(TURN * DT, wrap(this.to(t) - S.yaw) * 0.3)) : S.yaw, b = wrap(Math.atan2(dx, -dz) - yaw);
      this.tick({ yaw, right: Math.sin(b) * k * (S.roll ? -1 : 1), ahead: Math.cos(b) * k });
      if (i % 20 === 19) { if (Math.hypot(S.x - px, S.z - pz) < 0.12 && ++stuck > 2) return; px = S.x; pz = S.z; }
    }
  }
  to(t) { return Math.atan2(t.x - this.S.x, this.S.z - t.z); }
  shoot(why) {
    const S = this.S;
    if (S.time < this.busy) this.rest(this.busy - S.time);
    this.kept = S.list.filter((o) => !o.prop && (o.in > 0.3 || o.mirror > 0.6) && o.open > 0.4);
    const r = S.shoot();
    this.busy = S.time + 0.4;
    if (r.hit.length && this.L.later && !this.more) { this.more = true; for (const [x, z] of this.L.later) S.addSpot({ x, z, wait: true }); }
    if (r.all && !S.door) S.openDoor();
    this.say(`photograph ${S.shots}: ${r.hit.length ? 'answers ' + r.hit.map((a) => a.i + 1).join(' and ') : why}`);
    this.rest(0.42);
  }

  /* and a mind --------------------------------------------------------------------------- */
  /** is there somewhere to stand, given what stands there now? */
  search(ask, sure, tries = this.L.id === 'columns' ? 900 : 2200) {
    const S = this.S, R = this.R, keep = [S.x, S.z, S.yaw, S.pitch], hide = S.spots.filter((s) => s.t && !sure.has(s.t)).map((s) => [s, s.t]), far = this.L.radius - 0.4, all = [...sure];
    for (const [s] of hide) s.t = null;
    const b = ask.b && S.props.find((p) => p.kind === ask.b), over = ask.a ? all.filter((t) => t.kind === ask.a) : [];
    let best = null;
    for (let i = 0; i < tries; i++) {
      if (b && (ask.is === 'sun' || over.length)) {                        // in line with the two things that should meet
        const q = ask.is === 'sun' ? { x: b.x + Math.sin(S.sun.az) * 50, z: b.z - Math.cos(S.sun.az) * 50 } : over[i % over.length], front = ask.is === 'face', hand = ask.b === 'boy' ? 0.405 * b.k : ask.is === 'hook' ? 2.1 * b.k : 0, near = front ? q : { x: b.x + hand * Math.cos(b.yaw), z: b.z - hand * Math.sin(b.yaw) }, far = front ? b : q, dx = near.x - far.x, dz = near.z - far.z, l = Math.hypot(dx, dz) || 1, d = R.range(0.9, 9.9);
        S.x = near.x + dx / l * d + R.range(-0.2, 0.2); S.z = near.z + dz / l * d + R.range(-0.2, 0.2); S.yaw = this.to(near) + R.range(-0.15, 0.15);
      } else {
        if (ask.is === 'each') { S.x = R.range(-2, 2); S.z = R.range(4, far); S.yaw = Math.atan2(-S.x, S.z + 2) + R.range(-0.2, 0.2); } else if (i % 3) { S.x = keep[0] + R.range(-3.5, 3.5); S.z = keep[1] + R.range(-3.5, 3.5); } else { const r = Math.sqrt(R.next()) * far, w = R.next() * 6.283; S.x = Math.cos(w) * r; S.z = Math.sin(w) * r; }
        if (ask.is !== 'each') S.yaw = all.length && i % 4 ? this.to(all[i % all.length]) + R.range(-0.55, 0.55) : R.next() * 6.283;
      }
      S.pitch = ask.is === 'mirror' ? R.range(-1.1, -0.2) : ask.is === 'hook' || ask.is === 'both' ? R.range(-0.5, 0.1) : R.range(-0.25, 0.25);
      if (Math.hypot(S.x, S.z) > far || [...S.all()].some((t) => t.solid && t.y < 0.8 && Math.hypot(t.x - S.x, t.z - S.z) < t.solid + 0.42)) continue;
      const who = ASKS[ask.is].test(ask, S.frame(), S);
      if (!who) continue;
      const cost = Math.hypot(S.x - keep[0], S.z - keep[1]) + Math.abs(wrap(S.yaw - keep[2])) * 0.7;
      if (!best || cost < best.cost) best = { cost, x: S.x, z: S.z, yaw: S.yaw, pitch: S.pitch, who: who.map((o) => o.t).filter((t) => t && !t.prop) };
    }
    [S.x, S.z, S.yaw, S.pitch] = keep;
    for (const [s, t] of hide) s.t = t;
    return best;
  }
  /** how much of what is wanted is in these things? */
  worth(v, ask) {
    if (!ask) return 0;
    if (ask.is === 'alike') { const n = {}; let m = 0; for (const o of v) m = Math.max(m, (n[o.kind + o.color] = (n[o.kind + o.color] || 0) + 1)); return m; }
    if (ask.is === 'row') { const fits = (o, w) => o.color === w || o.kind === w; let m = 0; for (let i = 0; i < v.length; i++) for (let k = 0; k < ask.of.length; k++) { let j = 0; while (i + j < v.length && k + j < ask.of.length && fits(v[i + j], ask.of[k + j])) j++; m = Math.max(m, j); } return m; }
    return v.filter((o) => (ASKS[ask.is].wants?.(ask, this.S) || []).some((q) => (!q.kind || q.kind === o.kind) && (!q.color || q.color === o.color))).length;
  }

  play() {
    const S = this.S, R = this.R;
    let done = -1, since = 0, stale = 0, tries = 0;
    while (S.time < LIMIT && !S.asks.every((a) => a.done)) {
      if (S.ready().length) { this.shoot(); continue; }
      if (S.homeward?.t) { this.face(this.to(S.homeward.t)); if (S.homeward.t.kind !== 'door') { this.face(S.yaw + 2.6); continue; } if (!S.ready().length) this.walk(S.homeward.t.x, S.homeward.t.z - 0.1, () => S.homeward.t); continue; }
      const open = S.asks.filter((a) => !a.done && S.live(a)), ask = open[0], whales = S.spots.map((s) => s.t).filter((t) => t?.kind === 'whale');
      if (ask.is === 'smile') { this.walk(...this.L.mark); this.face(this.to(S.props[0])); this.rest(3.5); continue; }
      if (ask.is === 'wish' && S.candles > 1) { const w = this.to(S.props[0]); this.face(w + 2.8); this.rest(0.3); this.face(w); this.rest(0.3); continue; }
      const sure = new Set(S.spots.map((s) => s.t).filter((t) => t && (t.pinned || S.keeps(t) || (t.visible && t.o?.in > 0.2 && t.o.open > 0.4))));
      if (this.L.visitor) { this.follow(open); continue; }                // somebody else is here: keep an eye on them
      let plan = null;
      for (const a of open) if (a.is !== 'air' && (plan = this.search(a, sure))) break;
      if (plan) {
        const loose = plan.who.filter((t) => !t.pinned && !S.keeps(t));
        if (loose.length && loose.every((t) => t.visible && t.o.in > 0.4)) this.shoot('to hold on to ' + loose.map((t) => t.kind).join(', '));
        this.walk(plan.x, plan.z, () => plan.who.find((t) => !t.pinned && !S.keeps(t)));
        this.face(plan.yaw, plan.pitch); this.rest(0.12);
        if (!S.ready().length && ++tries > 3) { this.dir = -this.dir; tries = 0; this.face(S.yaw + this.dir * 1.6); }
        continue;
      }
      if (ask.is === 'air' && whales.length && this.leap(ask, whales, sure)) continue;
      // nothing works from anywhere. After a while, go and stand somewhere else
      const n = S.asks.filter((a) => a.done).length;
      if (n !== done) { done = n; since = S.time; }
      if (S.time - since > 14) { since = S.time; stale++; const w = R.next() * 6.283, r = Math.sqrt(R.next()) * this.L.radius * 0.8; this.walk(Math.cos(w) * r, Math.sin(w) * r); }
      this.face(S.yaw + this.dir * R.range(0.9, 1.7)); this.rest(0.26);
      const v = S.list.filter((o) => !o.prop && o.in > 0.5 && (o.clear ?? o.open) > 0.5), here = this.worth(v, ask), held = S.spots.filter((s) => s.t?.pinned).length, old = this.worth(this.kept, ask), have = Math.max(held ? 1 : 0, old);
      if (here > have) this.shoot('holds ' + v.map((o) => `${o.color} ${o.kind}`).join(', '));
      else if ((have < 2 && held > (old ? 2 : 0) && (!v.length || (v.length < 2 && here))) || (stale > 2 && have && here < have)) { stale = 0; this.shoot('lets go'); } else if (R.chance(0.18)) this.dir = -this.dir;
      if (Math.hypot(S.x, S.z) > this.L.radius * 0.8) this.walk(S.x * 0.4, S.z * 0.4);
    }
    const all = S.asks.every((a) => a.done), secs = S.time;
    if (all) { this.rest(0.8); this.face(this.to(S.door)); for (let i = 0; i < 4 && !this.out; i++) this.walk(S.door.x + R.range(-0.2, 0.2), S.door.z, () => S.door); }
    return { all: all && !!this.out, secs, shots: S.shots, walked: S.walked, log: this.log };
  }
  /** whales: line one up with the house, or get enough of them onto one photograph, and wait */
  leap(ask, whales, sure) {
    const S = this.S, wait = (secs) => { for (let t = 0; t < secs && !S.ready().length; t += DT) this.tick(); return S.ready().length > 0; };
    if (ask.over) {
      const h = S.props.find((p) => p.kind === ask.over), t = whales[0], dx = h.x - t.x, dz = h.z - t.z, l = Math.hypot(dx, dz);
      if (!t.pinned) { this.face(this.to(t)); if (t.visible) this.shoot('to hold on to a whale'); }
      this.walk(h.x + dx / l * 5.6, h.z + dz / l * 5.6); this.face(this.to(h), 0.1);
      return wait(6.5);
    }
    if (!(ask.n > 1)) { this.face(this.to(whales[0]), 0.08); return wait(11); }
    const k = whales.filter((t) => t.pinned).length, q = { is: 'count', kind: 'whale', n: Math.min(ask.n, k + 1) }, p = this.search(q, sure);
    if (!p) return false;
    this.walk(p.x, p.z, () => p.who.find((t) => !t.pinned)); this.face(p.yaw, p.pitch + 0.12); this.rest(0.08);
    if (k >= ask.n) return wait(6.7);
    if (!ASKS.count.test(q, S.list, S)) return false;
    this.shoot(`${q.n} whales together`);
    return true;
  }
  follow(open) {
    const S = this.S, p = S.actors[0], d = Math.hypot(p.x - S.x, p.z - S.z), want = open[0]?.kind, thing = want && p.target !== 'you' && p.target.kind === want ? p.target : null, m = thing ? { x: (p.x + thing.x) / 2, z: (p.z + thing.z) / 2 } : p;
    this.face(this.to(m));
    if (d > 6.5) for (let i = 0; i < 20; i++) this.tick({ ahead: 1 }); else if (thing && d < 4) for (let i = 0; i < 18; i++) this.tick({ ahead: -1 });
    this.rest(0.12);
  }
}

if (process.argv[1].endsWith('onfoot.mjs')) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : +process.argv[i + 1] || true; }, runs = arg('runs', 20), aspect = arg('phone', false) ? 0.47 : 1.78, tale = arg('story', false), what = process.argv[2]?.startsWith('--') ? '' : process.argv[2] || '';
  const [a, b] = /^\d/.test(what) ? what.split('-').map(Number) : what ? [(tale ? pageIndex : levelIndex)(what) + 1] : [1, (tale ? STORY : LEVELS).length], mid = (l) => [...l].sort((x, y) => x - y)[l.length >> 1];
  for (let n = a; n <= (b || a); n++) {
    const L = tale ? pageFor(n - 1, { kept: [['elephant', 'blue'], ['phone', 'white'], ['cake', 'red']] }) : levelFor(n - 1, 'zh'), good = [];
    for (let i = 1; i <= runs; i++) {
      const r = new Player(L, i * 13 + n, aspect).play();
      if (arg('log', false)) console.log(`  run ${i}\n    ${r.log.join('\n    ')}`);
      if (r.all) good.push(r);
    }
    const col = (k, d = 0) => { const v = good.map((r) => r[k]); return v.length ? `${mid(v).toFixed(d)} (${Math.min(...v).toFixed(d)}-${Math.max(...v).toFixed(d)})` : '-'; };
    console.log(`${String(n).padStart(2)} ${L.id.padEnd(8)} finished ${good.length}/${runs}   seconds ${col('secs').padEnd(14)} photographs ${col('shots').padEnd(11)} par ${String(L.par || '-').padEnd(3)} metres ${col('walked')}`);
  }
}
