// A yellow dog with white socks. He belongs to nobody, and he has decided that you will do. He runs ahead, looks back,
// sits down when you stand still, and when you are lost he knows where to go.
import { N, route } from './paths.js';
import { words } from './words.js';
import { save, keep } from '../save.js';
import { clamp, lin, wrap } from '../gfx/math.js';

const COLOR = lin('#dda35c'), BEG = [-4.1, 58.3], JUMP = 1.05;
const far = (a, b, c, d) => Math.hypot(a - c, b - d);

export class Dog {
  constructor(v) {
    this.v = v; const S = v.S, d = save.village.dog, s = Math.sin(S.yaw), c = Math.cos(S.yaw);
    this.mine = !!d; this.trail = []; this.pace = 0; this.gone = 0; this.idle = 9; this.side = 1; this.t = 0; this.stuck = 0; this.next = 0; this.way = null;
    [this.x, this.z] = d && !v.fin.on ? [S.x - s * 1.7 + c * 0.6, S.z + c * 1.7 + s * 0.6] : BEG; this.y = S.now.floor(this.x, this.z, S.y + 0.6); if (this.y < -9 || !this.free(this.x, this.z, this.y)) { this.x = S.x; this.z = S.z; this.y = S.y; }
    this.yaw = d ? Math.PI - S.yaw : 1.2; this.step = 0;
  }
  /** can a dog stand here? Then how high, else null */
  free(x, z, y = this.y) {
    const S = this.v.S, f = S.now.floor(x, z, y + JUMP - 0.48); if (f < -20 || S.water - f > 0.62 || y - f > 3.4) return null;
    for (const s of S.now.around(x, z, 0.24)) { if (s.h || s.y0 > f + 0.75) continue; const ax = x - s.x, az = z - s.z, lx = ax * s.c - az * s.s, lz = ax * s.s + az * s.c, qx = clamp(lx, -s.hw, s.hw), qz = clamp(lz, -s.hd, s.hd); if (S.now.top(s, qz) > f + 0.45 && Math.hypot(lx - qx, lz - qz) < 0.22) return null; }
    return f;
  }
  clear(x0, z0, x1, z1, y) { const n = Math.ceil(far(x0, z0, x1, z1) / 0.4); let h = y; for (let i = 1; i <= n; i++) { h = this.free(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, h); if (h === null) return false; } return true; }

  bark(n = 1, gain = 0.5) { for (let i = 0; i < n; i++) this.v.later(i * 0.32, () => { this.v.noise('woof', this.x, this.z, gain, 0.96 + 0.12 * Math.random(), 0.25); this.nod = this.t; }); this.barked = this.t; }

  tick(dt) {
    const v = this.v, S = v.S, dx = S.x - this.x, dz = S.z - this.z, d = Math.hypot(dx, dz); this.t += dt;
    const last = this.trail[this.trail.length - 1], steep = S.stands?.rope || (S.stands?.ramp && Math.abs(S.stands.ramp[0] - S.stands.ramp[1]) / (2 * S.stands.hd) > 1.4) || S.vy;
    if (!last || far(last[0], last[1], S.x, S.z) > 0.45) { this.trail.push([S.x, S.z, S.y, steep]); if (this.trail.length > 160) this.trail.shift(); }
    if (!this.mine) {
      this.yaw += wrap((d < 7 ? Math.atan2(dx, dz) : -1.2) - this.yaw) * Math.min(1, dt * 4);
      if (d < 6.8 && !v.fin.on) { this.mine = true; save.village.dog = 1; keep(); this.bark(2, 0.6); v.later(3.2, () => { if (!v.voiceEnd && !v.fin.on) v.speak(words().dog.who, 4.2); else v.later(6, () => { if (!v.voiceEnd && !v.fin.on) v.speak(words().dog.who, 4.2); }); }); }
      return;
    }
    // she gives him a name, and he answers before you can
    if (save.village.dog === 1 && (this.known = (this.known || 0) + dt) > 55 && !v.voiceEnd && !v.fin.on && !S.up && d < 6) { save.village.dog = 2; keep(); v.speak(words().dog.name, 3.8); v.later(3.4, () => this.bark(2, 0.6)); v.later(5.2, () => { this.idle = 0; this.spot = null; }); }
    if ((this.next -= dt) < 0) { this.next = 0.22; this.goal = this.think(d); }
    this.run(dt, d);
    if (d > 15 && this.t - (this.far_ || this.t) > 2.5) this.fetch(); if (d < 13) this.far_ = this.t; else this.far_ ||= this.t;
    if (d > 9 && !this.goal && this.t - (this.barked || 0) > 9) this.bark(1, 0.4);
  }
  /** where he wants to be */
  think(d) {
    const v = this.v, S = v.S, m = v.marker; if (this.posed) return this.posed; if (this.play) return this.play;
    if (v.fin.on && v.fin.her) {
      const h = v.fin.her; if (v.fin.stage < 2) return this.near(S, d);
      const x = h.x + 0.95, z = h.z + 0.55; if (far(this.x, this.z, x, z) > 7 && !this.inSight(this.x, this.z)) { const f = this.free(x, z, h.y0 ?? S.y); if (f !== null) { this.x = x; this.z = z; this.y = f; this.leap = null; this.stuck = 0; } }
      return { x, z, sit: true, look: [h.x, h.z] };
    }
    // sixty years between them, and the same white socks
    const old = S.held.find((h) => h.id === 'dog'); if (old && !m && S.time - (old.born || 0) < 14 && far(old.p.x, old.p.z, S.x, S.z) < 14) return { x: old.p.x + Math.sin(old.p.yaw || 0) * 1.15, z: old.p.z + Math.cos(old.p.yaw || 0) * 1.15, run: true, sit: true, look: [old.p.x, old.p.z] };
    // some of them he likes, some of them he doesn't
    const who = S.held.find((h) => (h.id === 'goose' || h.id === 'cat' || h.id === 'fish' || h.id === 'elephant') && S.time - (h.born || 0) < 16 && far(h.p.x, h.p.z, S.x, S.z) < 11);
    if (who && !m) {
      const a = Math.atan2(S.x - who.p.x, S.z - who.p.z), new_ = this.met_ !== who; this.met_ = who; this.prey = null;
      if (who.id === 'goose') { if (new_) { this.bark(1, 0.5); this.v.later(0.5, () => this.v.noise('woof', this.x, this.z, 0.3, 1.7, 0.3)); } return { x: S.x + Math.sin(a) * 1.7, z: S.z + Math.cos(a) * 1.7, run: true, look: [who.p.x, who.p.z] }; }
      const r = who.id === 'elephant' ? 3.4 : who.id === 'cat' ? 1.5 : 0.9; if (far(this.x, this.z, who.p.x, who.p.z) < r + 1 && this.t - (this.barked || 0) > (who.id === 'fish' ? 99 : 2.6)) this.bark(2, 0.5);
      return { x: who.p.x + Math.sin(a + 0.5) * r, z: who.p.z + Math.cos(a + 0.5) * r, run: true, sit: true, look: [who.p.x, who.p.z] };
    }
    if (m) { if (this.led !== m) { if (!this.led || this.led.id !== m.id || this.led.x !== m.x) { this.way = null; this.bark(2, 0.55); } this.led = m; } return this.lead(m); } this.led = null; this.way = null;
    const h = this.hunt(); if (h) return h;
    return this.near(S, d);
  }
  /** something down there smells of somebody */
  hunt() {
    const v = this.v, S = v.S, no = (this.nosed ||= {}); let q = this.prey;
    if (q && (q.got || far(q.x, q.z, S.x, S.z) > 17 || this.t > this.till)) { no[q.id] = this.t; this.prey = q = null; this.still = 0; this.spot = null; }
    if (!q && this.t > (this.sniffs ?? 3)) {
      this.sniffs = this.t + 0.7; let bd = 12.5;
      for (const l of v.lost.list) { if (l.got || Math.abs(l.y - S.y) > 1.2 || this.t - (no[l.id] ?? -99) < 55) continue; const k = far(l.x, l.z, S.x, S.z); if (k < bd && this.clear(this.x, this.z, l.x, l.z, this.y)) { bd = k; q = l; } }
      if (q) { this.prey = q; this.till = this.t + 28; this.bark(1, 0.55); }
    }
    if (!q) return null;
    // beside it, so that you can see it too
    const a = Math.atan2(S.x - q.x, S.z - q.z); let g = null; for (const k of [1.9, -1.9, 2.8, 1.2, -1.2]) { const x = q.x + Math.sin(a + k) * 0.62, z = q.z + Math.cos(a + k) * 0.62; if (this.free(x, z) !== null) { g = { x, z }; break; } } g ||= { x: q.x, z: q.z };
    if (far(this.x, this.z, g.x, g.z) < 0.5) { const u = (this.t * 0.24) % 1; if (u > 0.72 && this.t - (this.barked || 0) > 3.4) this.bark(2, 0.6); return { ...g, run: true, look: u > 0.68 ? 'you' : [q.x, q.z], nose: u < 0.64 }; }
    return { ...g, run: true, look: [q.x, q.z] };
  }
  /** you have picked it up */
  found() { this.joy = this.t + 0.5; this.prey = null; this.v.later(0.55, () => this.bark(2, 0.5)); }
  near(S, d) {
    const s = Math.sin(S.yaw), c = Math.cos(S.yaw);
    if (S.pace > 0.8) {
      this.still = 0; const a = Math.atan2(S.vx, -S.vz), fs = Math.sin(a), fc = Math.cos(a), k = S.pace > 4 ? 3.6 : 2.9;
      for (const q of [this.side, -this.side]) { const x = S.x + fs * k + fc * q * 1.15, z = S.z - fc * k + fs * q * 1.15; if (this.clear(S.x, S.z, x, z, S.y)) { this.side = q; return { x, z, run: true }; } }
      return this.follow(1.5);
    }
    this.still = (this.still || 0) + 0.22; if (this.still < 0.7) return d > 3.4 ? this.follow(1.6) : null;
    if (this.spot && far(this.spot.x, this.spot.z, S.x, S.z) < 3.4 && this.still > 1.2) return this.spot;
    for (const q of [0.62 * this.side, -0.62 * this.side, 1.2, -1.2, 2.4, -2.4]) { const a = S.yaw + q, x = S.x + Math.sin(a) * 2.1, z = S.z - Math.cos(a) * 2.1; if (this.clear(S.x, S.z, x, z, S.y)) return (this.spot = { x, z, sit: true, look: 'you' }); }
    return d > 3 ? this.follow(1.4) : null;
  }
  /** the way you came, some steps behind */
  follow(back) { const T = this.trail; let l = 0; for (let i = T.length - 1; i > 0; i--) { l += far(T[i][0], T[i][1], T[i - 1][0], T[i - 1][1]); if (l > back) { if (T[i][3] || Math.abs(T[i][2] - this.y) > 2.4) return { wait: true }; return { x: T[i][0], z: T[i][1], run: true, sure: true }; } } return null; }
  /** along the lanes, never further ahead than you can see */
  lead(m) {
    const S = this.v.S; if (!this.way || this.t - this.made > 4) { this.made = this.t; const at = (x, z) => { let b = null; for (const k in N) if (!b || far(...N[k], x, z) < far(...N[b], x, z)) b = k; return b; }; let r = []; try { r = route(at(S.x, S.z), at(m.x, m.z)).map((k) => N[k]); } catch { /* no lane goes there */ } const P = [[S.x, S.z], ...r, [m.x, m.z]]; while (P.length > 2 && (P[1][0] - P[0][0]) * (P[2][0] - P[1][0]) + (P[1][1] - P[0][1]) * (P[2][1] - P[1][1]) < 0) P.splice(1, 1); this.way = P; }
    let best = 0, bd = 1e9, l = 0; const P = this.way, L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + far(...P[i], ...P[i - 1]));
    for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = L[i] - L[i - 1] || 1, u = clamp(((S.x - a[0]) * (b[0] - a[0]) + (S.z - a[1]) * (b[1] - a[1])) / (n * n)), q = far(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, S.x, S.z); if (q < bd) { bd = q; best = L[i - 1] + n * u; } }
    l = Math.min(L[L.length - 1], best + 6.2); let i = 1; while (i < P.length - 1 && L[i] < l) i++; const u = (l - L[i - 1]) / (L[i] - L[i - 1] || 1), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u, there = l >= L[L.length - 1] - 0.1;
    if (there && far(this.x, this.z, x, z) < 1.2 && this.t - (this.barked || 0) > 6) this.bark(1, 0.45); return { x, z, run: true, sit: there || S.pace < 0.3, look: 'you' };
  }
  run(dt, d) {
    const v = this.v, S = v.S, g = this.goal, x0 = this.x, z0 = this.z; let to = null, want = 0;
    if (g && !g.wait) { const gx = g.x - this.x, gz = g.z - this.z, l = Math.hypot(gx, gz); if (l > 0.28) { to = Math.atan2(gx, gz); want = clamp(l * 2.8, 0.8, d > 6 ? 7.6 : S.pace > 4 ? 6.8 : 4.9); } }
    this.pace += (want - this.pace) * (1 - Math.exp(-dt * 8)); if (this.pace < 0.12) this.pace = 0;
    if (this.pace && to !== null) {
      let moved = false; const l = this.pace * dt;
      for (const q of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6]) { const a = to + q * (this.bend || 1), x = this.x + Math.sin(a) * l, z = this.z + Math.cos(a) * l, px = this.x + Math.sin(a) * Math.max(l, 0.22), pz = this.z + Math.cos(a) * Math.max(l, 0.22), f = this.free(px, pz); if (f === null) continue; this.x = x; this.z = z; this.yaw += wrap(a - this.yaw) * (1 - Math.exp(-dt * 11)); moved = true; break; }
      this.stuck = !moved || far(this.x, this.z, x0, z0) < l * 0.35 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2); if (this.stuck > 0.6) { this.stuck = 0; this.bend = -(this.bend || 1); }
    }
    const f = S.now.floor(this.x, this.z, this.y + JUMP - 0.48), up = f - this.y; if (f > -20) { if (Math.abs(up) > 0.22 && !this.leap) this.leap = { t: 0, a: this.y, b: f }; if (this.leap) { const k = this.leap; k.t = Math.min(1, k.t + dt / 0.26); k.b = f; this.y = k.a + (k.b - k.a) * k.t + 0.22 * Math.sin(Math.PI * k.t); if (k.t === 1) { this.leap = null; this.y = f; } } else this.y += up * (1 - Math.exp(-dt * 18)); }
    const l = far(this.x, this.z, x0, z0); this.step += l; this.idle = l > dt * 0.25 ? 0 : this.idle + dt;
    if (this.step > 0.62) { this.step = 0; this.leg = !this.leg; if (S.water > this.y + 0.01) { v.ripples.push({ x: this.x, z: this.z, age: 0, k: 0.26 }); v.noise('plop', this.x, this.z, 0.05, 1.7 + Math.random() * 0.4, 0.2); } if (v.lost.has('bell')) v.g.sound.note?.('bell', 95 + Math.random() * 3, { gain: 0.055 / (1 + d * 0.12), pan: clamp(Math.sin(Math.atan2(this.x - S.x, S.z - this.z) - S.yaw), -0.8, 0.8), wet: 0.3 }); }
    if (this.idle > 0.12) { const look = g?.look === 'you' || !g?.look ? [S.x, S.z] : g.look; this.yaw += wrap(Math.atan2(look[0] - this.x, look[1] - this.z) - this.yaw) * (1 - Math.exp(-dt * 6)); }
  }
  inSight(x, z) { const S = this.v.S; return (x - S.x) * Math.sin(S.yaw) - (z - S.z) * Math.cos(S.yaw) > 0 && far(x, z, S.x, S.z) < 40; }
  /** you have climbed something, or you are too fast: next time you turn round he is there */
  fetch() {
    const v = this.v, S = v.S, s = Math.sin(S.yaw), c = Math.cos(S.yaw); if (this.inSight(this.x, this.z)) return;
    for (let i = this.trail.length - 1; i > 0; i--) { const [x, z, y, hard] = this.trail[i], q = far(x, z, S.x, S.z); if (q < 3.2) continue; if (q > 9) break; if (hard || Math.abs(y - S.y) > 1.2 || (x - S.x) * s - (z - S.z) * c > 0) continue; const f = this.free(x, z, y); if (f === null) continue; this.x = x; this.z = z; this.y = f; this.stuck = 0; this.far_ = 0; this.leap = null; return; }
  }
  draw(things, lift, kit) {
    if (this.hide) return;
    const v = this.v, M = v.g.R.meshes, t = this.t, joy = t - (this.joy ?? -9), glad = joy > 0 && joy < 1.5, nose = this.goal?.nose && this.idle > 0.05, run = this.pace > 1.1 && this.idle < 0.1, sits = this.idle > 0.7 && !this.prey && !glad, mesh = M[run ? (this.leg ? 'puprun' : 'puprun2') : sits || !this.mine ? 'pupsit' : 'pupstand']; if (!mesh) return;
    const wag = run ? 0 : Math.sin(t * 15) * 0.035, bark = clamp(1 - (t - (this.nod ?? -9)) / 0.22), tilt = sits && Math.sin(t * 0.6) > 0.55 ? 0.13 * Math.sign(Math.sin(t * 0.31)) : 0;
    const up = run ? 0.07 * Math.abs(Math.sin(this.step / 0.62 * Math.PI)) : glad ? 0.16 * Math.abs(Math.sin(joy * 8.4)) : 0, bow = nose ? 0.42 + 0.10 * Math.sin(t * 13) * (Math.sin(t * 2.1) > -0.2 ? 1 : 0) : 0;
    if (v.lost?.has('bell') && kit) { const s = Math.sin(this.yaw + wag), c = Math.cos(this.yaw + wag), f = sits ? 0.150 : 0.255 - bow * 0.02, h = sits ? 0.330 : 0.300 - bow * 0.16; kit.push({ mesh: v.stock.l_bell, x: this.x + s * f, y: this.y + up + h, z: this.z + c * f, yaw: this.yaw + wag, tilt: 0.20 * Math.sin(this.step * 9), scale: 0.44, age: 0 }); }
    things.push({ mesh, x: this.x, y: this.y - lift + up, z: this.z, yaw: this.yaw + wag, scale: 0.80, color: COLOR, squash: 1 + (run ? 0 : 0.012 * Math.sin(t * 5)), tilt: (this.roll = (this.roll || 0) + (tilt - (this.roll || 0)) * 0.12), nod: bow - 0.30 * bark, base: 0.34, wide: 1.1, phase: 1.3, fade: v.close({ x: this.x, y: this.y, z: this.z }, 0.12) });
  }
}
