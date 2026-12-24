// Walking about in the village, and the camera that sees what used to be there. No drawing in here: the game, the
// tests and the players who aren't there all run exactly this.
import { clamp, wrap } from '../gfx/math.js';

export const EYE = 1.52, TALL = 1.66, WIDE = 0.29, STEP = 0.48, REACH = 1.22;      // eyes, height, half width, the step you take without thinking, and the ledge you can climb
export const DEEP = 1.05;                                                          // water that is too deep to walk in
const CELL = 4;

/** boxes in a grid, so that only the near ones are asked */
export class Solids {
  constructor(list = []) { this.cells = new Map(); this.all = []; for (const s of list) this.add(s); }
  span(s) { const c = Math.abs(s.c), n = Math.abs(s.s), w = s.hw * c + s.hd * n, d = s.hw * n + s.hd * c; return [Math.floor((s.x - w) / CELL), Math.floor((s.x + w) / CELL), Math.floor((s.z - d) / CELL), Math.floor((s.z + d) / CELL)]; }
  add(s) { this.all.push(s); const [a, b, c, d] = this.span(s); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const k = i * 4096 + j; let l = this.cells.get(k); if (!l) this.cells.set(k, (l = [])); l.push(s); } }
  drop(list) { const gone = new Set(list); this.all = this.all.filter((s) => !gone.has(s)); for (const [k, l] of this.cells) if (l.some((s) => gone.has(s))) this.cells.set(k, l.filter((s) => !gone.has(s))); }
  /** the same thing in another place, for whatever is on its way: only the cells it touches are asked */
  swap(old, fresh) {
    for (const s of old) { const [a, b, c, d] = this.span(s); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = this.cells.get(i * 4096 + j), n = l ? l.indexOf(s) : -1; if (n >= 0) l.splice(n, 1); } const n = this.all.indexOf(s); if (n >= 0) this.all.splice(n, 1); }
    for (const s of fresh) this.add(s);
  }
  at(x, z) { return this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || []; }
  *around(x, z, r) { const seen = new Set(); for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const s of this.cells.get(i * 4096 + j) || []) if (!seen.has(s)) { seen.add(s); yield s; } }

  /** the height of its top over this place */
  top(s, lz) { return s.ramp ? s.ramp[0] + (s.ramp[1] - s.ramp[0]) * clamp((s.hd - lz) / (2 * s.hd)) : s.y1; }
  /** what you'd stand on here if your feet were at y. -1e9 if there is nothing */
  floor(x, z, y, slack = 0.02) {
    let best = -1e9, who = null;
    for (const s of this.at(x, z)) {
      const dx = x - s.x, dz = z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
      if (Math.abs(lx) > s.hw + slack || Math.abs(lz) > s.hd + slack) continue;
      const t = s.h ? s.h(x, z) : this.top(s, lz);                   // h: a hill, not a box
      if (t <= y + STEP && t > best) { best = t; who = s; }
    }
    this.on = who;
    return best;
  }
  /** is there room for a head? */
  room(x, z, y) { for (const s of this.around(x, z, WIDE)) { if (s.h) continue; const dx = x - s.x, dz = z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, qx = Math.max(Math.abs(lx) - s.hw, 0), qz = Math.max(Math.abs(lz) - s.hd, 0); if (Math.hypot(qx, qz) < WIDE * 0.8 && s.y0 < y + TALL - 0.15 && this.top(s, clamp(lz, -s.hd, s.hd)) > y + 0.1) return false; } return true; }
  /** does a line of sight hit anything? [x, y, z] to [x, y, z] */
  blocked(a, b, skip = null) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (CELL * 0.9))), seen = new Set();
    for (let i = 0; i <= n; i++) {
      const px = a[0] + dx * i / n, pz = a[2] + dz * i / n;
      for (const [ox, oz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) for (const s of this.at(px + ox, pz + oz)) {
        if (seen.has(s)) continue;
        seen.add(s);
        if (skip && skip(s)) continue;
        if (hits(s, a, dx, dy, dz)) return s;
      }
    }
    return null;
  }
}
/** the part of a line inside a box; ramps count as a box as high as their lower half */
function hits(s, a, dx, dy, dz) {
  if (s.h) { for (let i = 1; i < 24; i++) { const k = i / 24, x = a[0] + dx * k, z = a[2] + dz * k; if (Math.abs(x - s.x) < s.hw && Math.abs(z - s.z) < s.hd && a[1] + dy * k < s.h(x, z) - 0.05) return true; } return false; }
  const ox = a[0] - s.x, oz = a[2] - s.z, o = [ox * s.c - oz * s.s, a[1], ox * s.s + oz * s.c], d = [dx * s.c - dz * s.s, dy, dx * s.s + dz * s.c];
  const y1 = s.ramp ? Math.min(s.ramp[0], s.ramp[1]) + 0.1 : s.y1, lo = [-s.hw, s.y0, -s.hd], hi = [s.hw, y1, s.hd];
  let t0 = 0.004, t1 = 0.985;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) return false; continue; }
    const p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i];
    t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
    if (t0 > t1) return false;
  }
  return true;
}

export class Town {
  /** solids: today's; past: what stood in the way of looking then; day: { length, cast: [{ id, at(t), size, hold, … }], asks } */
  constructor({ solids, past, day, start, water = 0.735, bounds = [-46, 54, -58, 72] }) {
    this.now = solids; this.past = past; this.day = day; this.water = water; this.bounds = bounds;
    [this.x, this.z, this.y, this.yaw] = start; this.pitch = 0; this.vx = this.vz = this.vy = 0;
    this.time = 0; this.tau = day.from ?? 0; this.flow = 1;
    this.up = false; this.raise = 0;                // the camera in front of the eyes
    this.held = [];                                 // what your last photograph has brought along
    this.kept = [];                                 // what somebody else is holding on to. It stays
    this.events = []; this.stride = 0; this.pace = 0; this.walked = 0; this.safe = [this.x, this.y, this.z];
    this.asks = day.asks.map((a, i) => ({ ...a, i, done: false, lit: a.parts.map(() => false) }));
    this.know = {};                                 // what you have seen with your own eyes
    this.swap = null;                               // somebody who isn't where that day usually has them: { id: where }
    this.first = null;                              // a picture that is on the film already: the next one goes on top of it
    this.setView(1.78, 1.32);
  }
  setView(aspect, hfov, zoom = 1) {
    this.aspect = aspect; this.hfov = hfov; this.tx = Math.tan(hfov / 2); this.ty = this.tx / aspect;
    // the finder: a square in the middle, as large as the shape of the window allows
    const s = aspect > 1 ? 0.66 : Math.min(0.90 * aspect, 0.66);
    this.fy = s; this.fx = s / aspect;              // half its size, in the picture's own measure (-1 to 1)
    this.zoom = zoom;
  }
  drain() { const e = this.events; this.events = []; return e; }

  /* walking --------------------------------------------------------------------------------------- */
  step(dt, go = {}) {
    dt = Math.min(dt, 0.1); this.time += dt;
    if (go.yaw !== undefined) this.yaw = wrap(go.yaw);
    if (go.pitch !== undefined) this.pitch = go.pitch;
    this.turn(dt, go.wheel || 0);
    this.raise = clamp(this.raise + (this.up ? dt : -dt) / 0.22);
    const n = Math.hypot(go.right || 0, go.ahead || 0), k = n > 1 ? 1 / n : 1, s = Math.sin(this.yaw), c = Math.cos(this.yaw), wade = clamp(1 - Math.max(0, this.depth ?? 0) * 0.55, 0.4, 1), on = this.stands, steep = on?.ramp ? Math.abs(on.ramp[0] - on.ramp[1]) / (2 * on.hd) : on?.h ? Math.hypot(on.h(this.x + 0.3, this.z) - on.h(this.x - 0.3, this.z), on.h(this.x, this.z + 0.3) - on.h(this.x, this.z - 0.3)) / 0.6 : 0, v = Math.min((go.speed || 3.3) * (this.up ? 0.62 : 1) * wade, steep > 0.9 ? 2.5 / steep : 9);
    let wx = (c * (go.right || 0) + s * (go.ahead || 0)) * k * v, wz = (s * (go.right || 0) - c * (go.ahead || 0)) * k * v; const q = 1 - Math.exp(-dt * (n ? 10 : 13));
    if (on?.rope || (on?.ramp && steep > 1.6)) {                        // on a rope or a ladder there is only back and forth
      const a = wx * on.s + wz * on.c, side = wx * on.c - wz * on.s, w = on.rope ? 0 : Math.abs(side) > Math.abs(a) * 2.2 ? 1 : 0, dx = this.x - on.x, dz = this.z - on.z, off = (dx * on.c - dz * on.s) * (w ? 0 : -5);
      wx = a * on.s + (side * w + off) * on.c; wz = a * on.c - (side * w + off) * on.s;
    }
    this.vx += (wx - this.vx) * q; this.vz += (wz - this.vz) * q;
    if (Math.abs(this.vx) + Math.abs(this.vz) < 0.004) this.vx = this.vz = 0;
    if (this.climb) { this.climbing(dt); return; }
    const x0 = this.x, z0 = this.z, m = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vz) * dt / 0.12));
    this.wall = null; this.walls = [];
    for (let i = 0; i < m; i++) this.move(this.vx * dt / m, this.vz * dt / m);
    this.fall(dt);
    if (this.wall && n > 0.3) this.ledge(dt, wx, wz); else this.push = 0;
    const door = n > 0.3 && this.wall?.s.door;
    this.knock = door ? (this.knock || 0) + dt : 0; if (this.knock > 0.22) { this.knock = -2.4; this.events.push({ type: 'door', s: this.wall.s, inside: this.z < this.wall.s.z }); }
    const d = Math.hypot(this.x - x0, this.z - z0);
    this.walked += d; this.stride += d; this.pace = d / Math.max(dt, 1e-4);
    if (this.stride > 0.86) { this.stride = 0; this.foot = !this.foot; this.events.push({ type: 'step', wet: this.water > this.y - 0.02, on: this.stands?.id, x: this.x, z: this.z }); }
  }

  /** nothing lets you through; you slide along it. The canal and the edge of the world count as walls */
  move(dx, dz) {
    let x = this.x + dx, z = this.z + dz;
    for (let i = 0; i < 4; i++) {
      let hit = false;
      for (const s of this.now.around(x, z, WIDE + 0.05)) {
        if (s.h || s.y0 > this.y + TALL - 0.08) continue;
        const ax = x - s.x, az = z - s.z, lx = ax * s.c - az * s.s, lz = ax * s.s + az * s.c, qx = clamp(lx, -s.hw, s.hw), qz = clamp(lz, -s.hd, s.hd), top = this.now.top(s, qz);
        if (top <= this.y + STEP || (s.ramp && s.roof && top <= this.y + 0.9)) continue;
        let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
        if (d >= WIDE) continue;
        if (d < 1e-6) { const a = s.hw - Math.abs(lx), b = s.hd - Math.abs(lz); if (a < b) { ex = Math.sign(lx) || 1; ez = 0; d = -a; } else { ex = 0; ez = Math.sign(lz) || 1; d = -b; } } else { ex /= d; ez /= d; }
        const out = WIDE - d + 1e-4, ox = ex * s.c + ez * s.s, oz = -ex * s.s + ez * s.c;
        x += ox * out; z += oz * out; hit = true;
        this.wall = { s, nx: ox, nz: oz, top }; this.walls.push(this.wall);
      }
      if (!hit) break;
    }
    const [a, b, c, d] = this.bounds; x = clamp(x, a + 0.4, b - 0.4); z = clamp(z, c + 0.4, d - 0.4);
    // no stepping into deep water: try each direction by itself, so you slide along the bank
    const ok = (px, pz) => { const f = this.now.floor(px, pz, this.y); return this.water - f < DEEP; };
    if (!ok(x, z)) { if (ok(x, this.z)) z = this.z; else if (ok(this.x, z)) x = this.x; else { x = this.x; z = this.z; } if (!this.wet || this.time > this.wet + 5) { this.wet = this.time; this.events.push({ type: 'deep' }); } }
    this.x = x; this.z = z;
  }

  fall(dt) {
    let f = this.now.floor(this.x, this.z, this.y + 0.02);
    if (f < this.y - 0.3) { const on = this.now.on, e = this.now.floor(this.x, this.z, this.y + 0.02, 0.22); if (Math.abs(e - this.y) < 0.14) f = e; else this.now.on = on; }      // half a foot over the edge is still standing
    this.stands = this.now.on;
    if (f > this.y) { this.y += (f - this.y) * (1 - Math.exp(-dt * (this.stands?.ramp || this.stands?.h ? 30 : 16))); if (f - this.y < 0.004) this.y = f; this.vy = 0; } else if (this.y - f < 0.42 && this.vy === 0) { this.y += (f - this.y) * (1 - Math.exp(-dt * 18)); if (this.y - f < 0.004) this.y = f; } else {
      this.vy -= 13 * dt; this.y += this.vy * dt;
      if (f > -100 && this.y <= f) { if (this.vy < -3) this.events.push({ type: 'land', hard: -this.vy, wet: this.water > f }); this.y = f; this.vy = 0; } else if (f < -100 && this.y < this.water - 0.5) { this.events.push({ type: 'splash', x: this.x, z: this.z }); [this.x, this.y, this.z] = this.safe; this.vy = this.vx = this.vz = 0; }
    }
    this.depth = this.water - this.y;
    if (this.vy === 0 && (!this.stands?.held || this.stands.kept && !this.stands.moves) && f > -100 && this.depth < 0.9) { const k = [this.x, f, this.z]; if (!this.keep || Math.hypot(k[0] - this.keep[0], k[2] - this.keep[2]) > 0.6) { this.safe = this.keep || k; this.keep = k; } }
  }

  /** pushing against something low enough: up you go. In a corner between two things it is the low one that counts */
  ledge(dt, wx, wz) {
    let best = null; const n = Math.hypot(wx, wz) || 1; for (const w of this.walls) { const into = -(wx * w.nx + wz * w.nz) / n, up = w.top - this.y; if (into > (best?.into ?? 0.5) && up <= REACH && up > STEP) best = { ...w, into, up }; }
    if (!best || this.vy) { this.push = 0; return; }
    const { nx, nz, top, up } = best; this.wall = best;
    this.push = (this.push || 0) + dt;
    if (this.push < 0.05) return;
    const x = this.x - nx * (WIDE + 0.24), z = this.z - nz * (WIDE + 0.24), f = this.now.floor(x, z, top + 0.05);
    if (Math.abs(f - top) > 0.25 || !this.now.room(x, z, f)) return;
    this.push = 0; this.climb = { t: 0, secs: 0.22 + up * 0.22, x0: this.x, y0: this.y, z0: this.z, x, y: f, z };
    this.events.push({ type: 'climb', up });
  }
  climbing(dt) { const c = this.climb; c.t = Math.min(1, c.t + dt / c.secs); const a = clamp(c.t * 1.5), b = clamp(c.t * 1.9 - 0.9); this.y = c.y0 + (c.y - c.y0) * (1 - (1 - a) ** 2); this.x = c.x0 + (c.x - c.x0) * b; this.z = c.z0 + (c.z - c.z0) * b; this.depth = this.water - this.y; if (c.t === 1) { this.climb = null; this.y = c.y; } }

  /* the other time --------------------------------------------------------------------------------- */
  /** the past goes by; the wheel turns it by hand, and then it waits until the camera goes down */
  turn(dt, wheel) {
    const T = this.day.length;
    if (wheel) { this.tau = clamp(this.tau + wheel, 0, T - 0.01); this.hand = this.time; this.still = true; } else if (!this.up) this.still = false;
    if (!this.still) this.tau += dt * this.flow;
    if (this.tau >= T) this.tau -= T;
  }

  camera(o = {}) {
    const c = { x: this.x, y: this.y + EYE, z: this.z, yaw: this.yaw, pitch: this.pitch, ...o }, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), sp = Math.sin(c.pitch), cp = Math.cos(c.pitch);
    c.f = [sy * cp, sp, -cy * cp]; c.r = [cy, 0, sy]; c.u = [-sy * sp, cp, cy * sp];
    return c;
  }
  /** a place in the finder: x and y from -1 to 1 inside of it, and how far away */
  project(c, x, y, z) { const a = x - c.x, b = y - c.y, d = z - c.z, f = a * c.f[0] + b * c.f[1] + d * c.f[2], g = Math.max(f, 0.05); return [(a * c.r[0] + d * c.r[2]) / (g * this.tx * this.fx), (a * c.u[0] + b * c.u[1] + d * c.u[2]) / (g * this.ty * this.fy), f]; }

  /** how somebody or something looks in the finder: its outline, how much of it is there, and how large */
  view(c, m, p = this.swap?.[m.id] || m.at(this.tau)) {
    if (!p || p.hide) return null;
    const k = p.k ?? 1, w = (p.w ?? m.w ?? 0.4) * k, h = (p.h ?? m.h ?? 1.6) * k, y = (p.y ?? 0) + (m.lift || 0) * k, d = Math.hypot(p.x - c.x, p.z - c.z);
    if (d < 0.2 || d > 140) return null;
    const mid = this.project(c, p.x, y + h / 2, p.z);
    if (mid[2] < 0.3) return null;
    if (m.line) return this.along(c, m, p, k, d);
    // seen from here it is a flat piece, as wide as it is from this side
    const a = Math.atan2(p.x - c.x, -(p.z - c.z)), deep = (m.d ?? w) * k, turn = a + (p.yaw || 0), hw = Math.hypot(w * Math.cos(turn), deep * Math.sin(turn)), rx = Math.cos(a) * hw, rz = Math.sin(a) * hw;
    const B = this.project(c, p.x, y, p.z), T = this.project(c, p.x, y + h, p.z), L = this.project(c, p.x - rx, y + h / 2, p.z - rz), R = this.project(c, p.x + rx, y + h / 2, p.z + rz);
    const o = { m, p, id: m.id, d, x0: Math.min(L[0], R[0]), x1: Math.max(L[0], R[0]), y0: Math.min(B[1], T[1]), y1: Math.max(B[1], T[1]) };
    o.X = (o.x0 + o.x1) / 2; o.Y = (o.y0 + o.y1) / 2; o.size = Math.max((o.x1 - o.x0) / 2, (o.y1 - o.y0) / 2);
    if (o.x1 < -1 || o.x0 > 1 || o.y1 < -1 || o.y0 > 1) return null;
    // is anything in the way? ask along a few lines
    const eye = [c.x, c.y, c.z], cols = m.cols || [-0.6, 0, 0.6], rows = m.rows || [0.12, 0.4, 0.68, 0.92];
    let n = 0, seen = 0, clear = 0;
    for (const i of cols) for (const j of rows) {
      const q = [p.x + rx * i, y + h * j, p.z + rz * i], s = this.project(c, ...q), inside = Math.abs(s[0]) < 1 && Math.abs(s[1]) < 1;
      n++;
      if (this.past.blocked(eye, q, m.own ? (w) => w.id === m.own : null)) continue;
      clear++; if (inside) seen++;
    }
    o.seen = seen / n; o.clear = clear / n;
    return o;
  }
  /** something long and thin: a rope. What counts is how much of its length is in the picture */
  along(c, m, p, k, d) {
    const s = Math.sin(p.yaw || 0), q = Math.cos(p.yaw || 0), o = { m, p, id: m.id, d, x0: 9, x1: -9, y0: 9, y1: -9 }, eye = [c.x, c.y, c.z]; let n = 0, seen = 0, clear = 0;
    for (let i = -1; i <= 1.001; i += 0.125) {
      const w = [p.x + s * m.d * i, (p.y ?? 0) + m.line * (i + 1) / 2, p.z + q * m.d * i], a = this.project(c, ...w); n++; if (a[2] < 0.4 || this.past.blocked(eye, w)) continue;
      clear++; if (Math.abs(a[0]) > 1 || Math.abs(a[1]) > 1) continue; seen++;
      o.x0 = Math.min(o.x0, a[0]); o.x1 = Math.max(o.x1, a[0]); o.y0 = Math.min(o.y0, a[1]); o.y1 = Math.max(o.y1, a[1]);
    }
    if (!seen) return null; o.seen = seen / n; o.clear = clear / n; o.X = (o.x0 + o.x1) / 2; o.Y = (o.y0 + o.y1) / 2; o.size = Math.hypot(o.x1 - o.x0, o.y1 - o.y0) / 2; return o;
  }
  /** everything in the finder right now */
  look(c = this.camera()) { const v = []; for (const m of this.day.cast) { if (m.decor) continue; const o = this.view(c, m); if (o && o.seen > 0) v.push(o); } v.cam = c; return v; }

  /** what would come along if you pressed now */
  keeps(v) { return v.filter((o) => o.m.hold && o.seen >= (o.m.need ?? 0.5) && o.size >= (o.m.least ?? 0.10)); }
  /** her camera has a fault. If you don't wind it on, the next picture lands on top of this one */
  layer() { const v = this.look(), f = this.first = { v, tau: this.tau, x: this.x, y: this.y, z: this.z, keep: this.keeps(v) }; for (const o of v) { o.tau = f.tau; o.first = true; } return f; }
  /** with the hands of the clock, and your feet, where they were for the first of the two */
  back(f, fn) { const q = [this.tau, this.x, this.y, this.z]; [this.tau, this.x, this.y, this.z] = [f.tau, f.x, f.y, f.z]; const r = fn(); [this.tau, this.x, this.y, this.z] = q; return r; }
  /** both pictures of a film that wasn't wound on */
  both(v) { const f = this.first; if (!f || v.two) return v; const l = [...f.v, ...v]; l.cam = v.cam; l.two = true; return l; }
  /** which parts of her sentences are true in this picture */
  judge(v) {
    for (const a of this.asks) { if (a.done || a.shut) continue; a.part = a.parts.map((p) => this.part(p, v)); a.lit = a.part.map((n) => n >= 1); a.ready = a.lit.every(Boolean); }
    return this.asks.filter((a) => a.ready && !a.done && !a.shut);
  }
  /** how true one part is, from 0 to 1. Only 1 will do */
  part(q, v) {
    const f = this.first; if (q.test) { if (q.both) return +q.test(this.both(v), this); const n = +q.test(v, this); return f ? Math.max(n, this.back(f, () => +q.test(f.v, this))) : n; }
    const ids = [].concat(q.of), n = q.n ?? ids.length, each = ids.map((id) => this.both(v).reduce((m, o) => (o.id === id ? Math.max(m, this.near(q, o)) : m), 0)).sort((a, b) => b - a).slice(0, n);
    return each.length === n && each[n - 1] >= 1 ? 1 : Math.min(0.92, each.reduce((a, b) => a + b, 0) / n);
  }
  /** who in the picture makes one of its lights go on, and who would if this were the moment, or if there were more of them to see */
  whom(a, v) { const yes = [], not = []; for (const q of a.parts) if (q.of) for (const o of v) if (!o.first && [].concat(q.of).includes(o.id)) (this.near(q, o) >= 1 ? yes : not).push(o); return { yes, not: not.filter((o) => !yes.includes(o)) }; }
  /** the right one at the right moment, and enough of it? */
  near(q, o) {
    if (o.first && this.first && this.tau !== o.tau) return this.back(this.first, () => this.near(q, o));
    const k = Math.min(o.seen / (q.seen ?? 0.45), o.size / (q.size ?? 0.09), q.kept ? Math.min(o.seen / (o.m.need ?? 0.5), o.size / (o.m.least ?? 0.10)) : 1);
    return q.when && !q.when(o, this) ? Math.min(1, k) * 0.18 : k >= 1 ? 1 : Math.max(0.2, k * 0.9);
  }
  /** what is wrong with a picture that is nearly right: 'near' (go closer), 'cut' (it doesn't fit in), 'hid' (something is in the way), 'more' (not enough of them).
      tried: the button has been pressed, so now it can be said as well that it was the right one at the wrong moment ('when'), or that somebody ('who') or something ('lack') isn't in it at all */
  why(a, v, tried = false) {
    let late = null, lack = null; const some = tried && a.part?.some((n) => n >= 1); if (a.twice) { const n = a.lit.filter(Boolean).length; if (n && n < a.lit.length && !(tried ? v.some((o) => o.first) : this.first)) return tried ? 'half' : 'layer'; }
    for (const [i, q] of a.parts.entries()) {
      const n = a.part?.[i] ?? 0; if (n >= 1) continue; if (q.why) { const w = q.why(n, v, this, tried); if (w) return w; } if (some && q.of && !q.n && !v.some((o) => [].concat(q.of).includes(o.id) && o.seen > 0.1)) lack ||= this.day.cast.find((c) => c.id === [].concat(q.of)[0])?.person ? 'who' : 'lack'; if (n < (tried ? 0.02 : 0.2)) continue; if (q.few) return n >= 0.2 ? 'more' : null; if (q.test) continue;
      let good = 0;
      for (const o of v) {
        if (![].concat(q.of).includes(o.id)) continue; const seen = Math.max(q.seen ?? 0.45, q.kept ? o.m.need ?? 0.5 : 0), size = Math.max(q.size ?? 0.09, q.kept ? o.m.least ?? 0.10 : 0);
        if (q.when && !q.when(o, this)) { if (tried && !q.n && o.size >= size * 0.5 && o.seen >= seen * 0.6) late ||= q.else || 'when'; continue; }
        if (o.size < size) { if (o.size > size * (tried ? 0.15 : 0.3)) return 'near'; continue; } if (o.clear < seen) return 'hid'; if (o.seen < seen) return 'cut'; good++;
      }
      if (q.n && good && good < q.n) return 'more';
    }
    return late || lack;
  }

  /** the shutter. Whatever was here from the last photograph is let go */
  shoot() {
    const v = this.look(), hit = this.judge(v), f = this.first, old = this.held, keep = this.keeps(v), same = (o, p, r) => o.id === p.id && Math.hypot(o.p.x - p.p.x, o.p.z - p.p.z) < r && Math.abs((o.p.y || 0) - (p.p.y || 0)) < 0.5;
    // whatever hasn't moved between the two is there only once
    if (f) {
      for (const o of f.keep) if (!keep.some((p) => same(o, p, 0.4))) keep.push(o);
      for (const a of hit) if (a.twice) for (const q of a.parts) if (q.of) for (const o of this.both(v)) if (o.id === q.of && !keep.includes(o) && this.near(q, o) >= 1 && !keep.some((p) => same(o, p, 0.4))) keep.push(o);      // however little of her there is to see
      this.first = null;
    }
    const fits = (a, h) => { const q = a.parts.find((p) => [].concat(p.of || []).includes(h.id)); return !q?.when || !!q.when({ id: h.id, p: h.p, m: h.m }, Object.create(this, { tau: { value: h.tau } })); };
    this.let_go();
    for (const o of keep) if (!this.kept.some((p) => same(o, p, 0.9))) this.held.push(this.bring(o.m, o.p, o.tau ?? this.tau));
    for (const a of hit) if (a.but) this.held = this.held.filter((h) => !a.but(h));
    if (hit.some((a) => a.id === 'round')) this.mirror('brother', 'girl');
    this.free();
    const given = [];
    for (const a of hit) { a.done = true; a.at = this.tau; if (a.gives) { const ids = typeof a.gives === 'function' ? a.gives(this.held) : a.gives, l = this.held.filter((h) => ids.includes(h.id) && (a.twice || !f || fits(a, h))); this.give(l); given.push([a, l]); } }
    this.shots = (this.shots || 0) + 1;
    let all = v; if (f) { all = [...f.v.filter((o) => !v.some((p) => same(o, p, 0.4))), ...v]; all.cam = v.cam; }
    return { v: all, hit, keep, old, given, first: f };
  }
  /** he is in the picture twice, but he hadn't moved: then the other one of him stands where the picture has him, on her other side */
  mirror(id, by) {
    const l = this.held.filter((h) => h.id === id), g = this.held.find((h) => h.id === by); if (l.length !== 1 || !g) return; const p = l[0].p, dx = g.p.x - p.x, dz = g.p.z - p.z, d = Math.hypot(dx, dz) || 1, k = Math.max(1, Math.min(d, 1.6) / d);
    for (const [c, s] of [[1, 0], [0.8, 0.6], [0.8, -0.6], [0.3, 0.95], [0.3, -0.95]]) { const m = Math.min(1.5, d) / d * k, x = g.p.x + (dx * c - dz * s) * m, z = g.p.z + (dx * s + dz * c) * m, y = this.now.floor(x, z, g.p.y + 0.3); if (Math.abs(y - g.p.y) > 0.5 || !this.now.room(x, z, y)) continue; const yaw = Math.atan2(g.p.x - x, g.p.z - z), h = this.bring(l[0].m, { ...p, x, z, y, yaw }, l[0].tau); h.moved = { x, y, z, yaw }; this.held.push(h); return; }
  }
  /** out of the photograph, into today */
  bring(m, p, tau) {
    p = { ...p }; if (m.floats) p.y = this.water;                  // a boat doesn't stay at the bottom
    const h = { id: m.id, m, p, born: this.time, tau, solids: [] }; if (this.swap?.[m.id]) h.moved = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, mesh: p.mesh, do: p.do };      // not where that day has her
    if (m.solids) h.solids = m.solids(p).map((s) => ({ ...s, held: m.id }));
    for (const s of h.solids) this.now.add(s);
    return h;
  }
  /** somebody else holds this photograph now. As long as they do, it stays */
  give(list) { this.held = this.held.filter((h) => !list.includes(h)); for (const h of list) { h.kept = true; for (const s of h.solids) s.kept = true; this.kept.push(h); } }
  /** the same after you have been away: [[who, when], …] */
  regive(list) { for (const [id, tau] of list) { const m = this.day.cast.find((c) => c.id === id), p = m?.at(tau); if (p && !p.hide) this.give([this.bring(m, p.do === undefined && id === 'brother' && tau > 133 && tau < 142 ? { ...p, mesh: 'blink' } : p, tau)]); } }
  let_go() { const s = this.held.flatMap((h) => h.solids); if (s.length) this.now.drop(s); this.held = []; }
  /** it has gone a little further, and takes along whoever stands on it. Your eyes stay where they were looking */
  shift(h, p) {
    const q = h.p, turn = wrap((p.yaw || 0) - (q.yaw || 0)), i = h.solids.indexOf(this.stands);
    if (h.solids.length && Math.abs(p.x - q.x) + Math.abs(p.z - q.z) + Math.abs((p.y || 0) - (q.y || 0)) + Math.abs(turn) > 1e-5) {
      const fresh = h.m.solids(p).map((s) => ({ ...s, held: h.id, kept: h.kept, moves: true })); this.now.swap(h.solids, fresh); h.solids = fresh;
      if (i >= 0) { const c = Math.cos(turn), s = Math.sin(turn), dx = this.x - q.x, dz = this.z - q.z; this.x = p.x + dx * c + dz * s; this.z = p.z - dx * s + dz * c; this.y += (p.y || 0) - (q.y || 0); this.stands = fresh[i]; }
    }
    h.p = p;
  }
  /** something has turned up where you are standing: step aside, or on top of it */
  free() {
    for (let i = 0; i < 12; i++) {
      const s = [...this.now.around(this.x, this.z, WIDE)].find((q) => { const dx = this.x - q.x, dz = this.z - q.z, lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c; return q.held && !q.old && Math.abs(lx) < q.hw + WIDE && Math.abs(lz) < q.hd + WIDE && q.y0 < this.y + TALL && this.now.top(q, clamp(lz, -q.hd, q.hd)) > this.y + STEP; });
      if (!s) return;
      const dx = this.x - s.x, dz = this.z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, a = s.hw + WIDE - Math.abs(lx), b = s.hd + WIDE - Math.abs(lz), ex = a < b ? (Math.sign(lx) || 1) * (a + 0.02) : 0, ez = a < b ? 0 : (Math.sign(lz) || 1) * (b + 0.02);
      this.x += ex * s.c + ez * s.s; this.z += -ex * s.s + ez * s.c;
    }
  }
}
