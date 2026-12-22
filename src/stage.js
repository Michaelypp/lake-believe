// Turns the state of the lake into something to look at: where things stand, how they move, splashes and links.
import { lin, clamp, lerp, damp, wrap, smooth, backOut, TAU } from './gfx/math.js';
import { MESH_INFO } from './gfx/meshes.js';
import { KINDS } from './core/kinds.js';
import { LEAP } from './core/walk.js';

export const HEX = { red: '#ee4b34', yellow: '#ffcb2b', blue: '#2b62ea', white: '#f3efe6', black: '#17131f', kind: '#35d39a', web: '#e9e4f5', gray: '#d8d4dc' };
export const LIN = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, lin(v)]));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const LINK = { red: rgb('#ff5a42'), yellow: rgb('#ffd23f'), blue: rgb('#5f93ff'), white: rgb('#ffffff'), black: rgb('#7a6f8c'), kind: rgb('#3be8ad'), web: rgb('#f2eeff'), gray: rgb('#e4e0e8') };

// a little taste on top of the measured sizes: [scale, height above water]
const FIT = { whale: [1.22, 0], moon: [0.98, 0.35], ufo: [1.08, 0.55], blackhole: [1.05, 0.25], ghost: [1, 0.25], octopus: [1.16, 0], spider: [1.18, 0], chameleon: [1.12, 0], elephant: [1.12, 0], tub: [1.12, 0], copier: [1.08, 0], dino: [1.04, 0], egg: [0.92, 0], shadow: [1.16, 0], eye: [1, 0], cat: [1.02, 0] };
export function fit(kind) {
  const m = MESH_INFO[kind], w = m.hi[0] - m.lo[0], h = m.hi[1], f = FIT[kind] || [1, 0];
  return { s: Math.min(1.12, 1.95 / w, 2.2 / h) * f[0], y: f[1], w };
}
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export class Stage {
  constructor(R) {
    this.R = R;
    this.views = new Map();
    this.dots = [];
    this.ripples = [];
    this.time = 0;
    this.clock = 0;
    this.blown = 0;
    this.linkFx = [];
    this.near = { d: 7, s: 1 };
    this.far = { d: 10.6, s: 1.32 };
    this.gapK = 1;
  }

  clear() { this.views.clear(); this.dots.length = 0; this.ripples.length = 0; this.linkFx = []; this.blown = 0; }

  /** rows of things: in a tall frame the near row sits lower and closer so both rows read clearly */
  layout(aspect, lake) {
    const p = smooth(1.5, 0.62, aspect);
    this.near = { d: lerp(7, 5.5, p), s: lerp(1, 0.70, p) };
    this.far = { d: lerp(10.6, 11.2, p), s: lerp(1.32, 1.12, p) };
    const base = lake ? lake.fov0 / lake.viewSlots : 0.26, want = lerp(15, 9, p) * Math.PI / 180;
    this.gapK = Math.pow(clamp(base / want, 0.4, 1.3), 0.85);
    this.aspect = aspect;
  }

  view(t) {
    let v = this.views.get(t.uid);
    if (!v) {
      const r = hash(t.uid), r2 = hash(t.uid + 0.5);
      v = { uid: t.uid, age: 0, jx: (r - 0.5) * 0.09, jd: (r2 - 0.5) * 0.7, turn: (r - 0.5) * 0.42, excite: 0, flash: 0, bounce: 0, gone: 0, flip: t.points < 0 ? 1 : 0, jump: 0, born: this.clock, lift: 0, hot: 0, kind: t.kind };
      this.views.set(t.uid, v);
    }
    return v;
  }

  place(lake, t, v) {
    if (lake.placed) { v.a = -t.yaw; v.d = 5; v.x = t.x; v.z = t.z; v.turn = 0; v.k = t.k / fit(t.kind).s; return; }      // on foot, things stand where they stand
    const row = t.slot % 2 ? this.far : this.near, a = t.slot * lake.gap - this.blown + v.jx * lake.gap, d = row.d + v.jd;
    v.a = a; v.d = d;
    v.x = Math.sin(a) * d; v.z = -Math.cos(a) * d;
    v.k = row.s * this.gapK;
  }

  ripple(x, z, k = 1) { this.ripples.push({ x, z, age: 0, k }); if (this.ripples.length > 12) this.ripples.shift(); }

  spray(x, y, z, n, { color = [1, 1, 1], up = 3, out = 1.4, size = 0.09, g = 9, life = 0.8 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = Math.random();
      this.dots.push({ x: x + Math.cos(a) * 0.2, y: y + 0.05, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * out * r, vy: up * (0.5 + Math.random() * 0.7), vz: Math.sin(a) * out * r, size: size * (0.5 + Math.random()), color, g, life: life * (0.6 + Math.random() * 0.6), age: 0, alpha: 1 });
    }
    if (this.dots.length > 420) this.dots.splice(0, this.dots.length - 420);
  }

  /** react to what happened on the lake */
  handle(e, lake) {
    const t = e.t;
    if (!t) return;
    if (e.type === 'forget') { if (e.why === 'away' || e.why === 'flash') { this.views.delete(t.uid); return; } const v = this.views.get(t.uid); if (v) { this.spray(v.x, 0.5, v.z, 14, { color: LIN[t.color] || [1, 1, 1], up: 2.4 }); this.views.delete(t.uid); } return; }
    const v = this.view(t);
    this.place(lake, t, v);
    if (e.type === 'enter' || e.type === 'back') { v.born = this.clock; v.age = 0; this.ripple(v.x, v.z, 0.9); if (e.type === 'enter') this.views.set(t.uid, v); }
    if (e.type === 'breed') { v.born = this.clock; this.ripple(v.x, v.z, 0.8); }
    if (e.type === 'jump') { this.ripple(v.x, v.z, 1.4); this.spray(v.x, 0, v.z, 26, { up: 5, out: 2.2, size: 0.12 }); }
    if (e.type === 'splash') { this.ripple(v.x, v.z, 1.6); this.spray(v.x, 0, v.z, 34, { up: 4.2, out: 3, size: 0.13 }); }
    if (e.type === 'hatch') { v.flash = 1; v.born = this.clock; this.spray(v.x, 1, v.z, 34, { color: [1, 0.95, 0.85], up: 4, out: 2.6, size: 0.13 }); this.ripple(v.x, v.z, 1.4); }
    if (e.type === 'become') { v.flash = 1; v.born = this.clock; this.spray(v.x, 0.8, v.z, 20, { up: 3, size: 0.08 }); }
    if (e.type === 'snap') { const h = this.lens(t, v); this.dots.push({ ...h, vx: 0, vy: 0, vz: 0, g: 0, size: 1.5, color: [1, 1, 1], life: 0.26, age: 0, alpha: 1 }); v.bounce = Math.max(v.bounce, 0.5); }
    if (e.type === 'meteor') { v.flash = 1; this.star = { v, age: 0 }; this.ripple(v.x, v.z, 1.8); this.spray(v.x, 0.3, v.z, 30, { color: [1, 0.85, 0.5], up: 5, out: 2.5, size: 0.11 }); }
  }

  update(dt, lake, { frozen = false } = {}) {
    this.clock += dt;
    this.time += frozen ? dt * 0.12 : dt;
    for (const r of this.ripples) r.age += dt * (frozen ? 0.2 : 1);
    this.ripples = this.ripples.filter((r) => r.age < 3.2);
    const k = frozen ? 0.35 : 1;
    for (const p of this.dots) { p.age += dt * k; p.vy -= p.g * dt * k; p.x += p.vx * dt * k; p.y += p.vy * dt * k; p.z += p.vz * dt * k; if (p.y < 0) { p.y = 0; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; p.age += dt * 2; } p.alpha = clamp(1 - p.age / p.life) ** 0.6; }
    this.dots = this.dots.filter((p) => p.age < p.life);
    for (const l of this.linkFx) l.age += dt;
    if (this.star) { this.star.age += dt; if (this.star.age > 0.6) this.star = null; }
    if (!lake) return;
    if (!frozen) this.blown += lake.drift || 0;
    lake.drift = 0;
    for (const t of lake.slots) {
      if (!t) continue;
      const v = this.view(t);
      v.age += dt;
      v.excite = damp(v.excite, 0, 4, dt);
      v.flash = damp(v.flash, 0, 6, dt);
      v.bounce = Math.max(0, v.bounce - dt * 2.4);
      v.flip = damp(v.flip, t.points < 0 ? 1 : 0, 14, dt);
      v.hot = damp(v.hot, v.wantHot || 0, 10, dt);
    }
  }

  /** what the renderer needs for one thing */
  model(lake, t, v, out) {
    const f = fit(t.kind), kind = t.kind, c = this.clock, K = KINDS[kind];
    this.place(lake, t, v);
    const pop = clamp((c - v.born) / 0.42), grow = pop < 1 ? 0.55 + 0.45 * backOut(pop, 2.2) : 1;
    const b = v.bounce > 0 ? Math.sin(v.bounce * Math.PI) : 0;
    let scale = v.k * f.s * (0.9 + 0.1 * grow), y = lake.placed ? t.y : f.y * v.k, squash = (pop < 1 ? lerp(0.72, 1, backOut(pop, 2.6)) : 1) + b * 0.16, tilt = 0, jelly = (pop < 1 ? (1 - pop) * 0.12 : 0) + v.excite * 0.05, melt = 0, fade = 1, extra = null, base = f.w * f.s * v.k * 0.40;
    y += b * 0.28 * v.k;
    const q = this.time + t.phase;
    if (kind === 'whale') {
      if (t.air) { const j = clamp(t.jump); y += Math.sin(j * Math.PI) * (lake.placed ? LEAP : 2.25 * v.k) - 0.55 * v.k * Math.cos(j * Math.PI) ** 2 * 0.4; tilt = lerp(-0.62, 0.55, j); base = 0; } else y += (-0.34 + 0.05 * Math.sin(q * 1.3)) * v.k;
    } else if (kind === 'ghost') { y += Math.sin(q * 1.6) * 0.10; fade = clamp(1 - (t.stare || 0) / (lake.placed ? 0.55 : K.secs) * 0.85, 0.12, 1); base = 0.01; tilt = Math.sin(q * 0.9) * 0.06; } else if (kind === 'ufo' || kind === 'moon' || kind === 'blackhole') { y += Math.sin(q * 1.1) * 0.08; base *= 0.4; } else if (kind === 'snowman' && !lake.placed) melt = clamp((t.seen || 0) * K.rate / K.pts) * 0.95;
    else if (kind === 'egg' && !lake.placed) { const s = clamp(t.seen / K.secs); jelly += s * s * 0.09; tilt = Math.sin(q * 26) * s * s * 0.09; } else if (kind === 'goldfish' && !lake.placed) { const s = clamp((t.seen - K.secs + 1.6) / 1.6); jelly += s * 0.1; } else if (kind === 'eye') { v.excite = Math.max(v.excite, 0.2); }
    if (t.limit) { const s = clamp((t.seen - t.limit + 1.7) / 1.7); jelly += s * s * 0.14; tilt += Math.sin(q * 30) * s * s * 0.05; }     // about to slip away
    if (kind === 'signal') out.signal = t.light === 'red' ? 0 : t.light === 'yellow' ? 1 : 2;
    if (kind === 'candle') out.excite = clamp((t.seen || 0) / 12) * 1.6;
    const fl = kind === 'hand' ? v.flip : 0;
    out.mesh = this.R.meshes[kind];
    out.x = v.x; out.y = y; out.z = v.z; out.yaw = -v.a + v.turn * (kind === 'photographer' ? 0 : kind === 'hand' || kind === 'mirror' ? 0.3 : 1);
    if (kind === 'hand') { out.yaw += Math.sin(fl * Math.PI) * 1.2; out.flip = fl > 0.5; }
    out.scale = scale; out.squash = squash; out.tilt = tilt; out.jelly = jelly; out.melt = melt; out.fade = fade;
    out.phase = t.phase; out.excite = Math.max(out.excite || 0, v.excite); out.flash = v.flash; out.base = base; out.hot = v.hot + (kind === 'moon' ? (lake.sunk || 0) * 0.5 : 0);
    out.color = LIN[t.color] || LIN.black; out.dark = t.color === 'black'; out.rainbow = kind === 'chameleon'; out.ghost = kind === 'ghost';
    out.gold = clamp((t.memo || 0) / 12);
    out.wide = f.w * scale / v.d;
    if (lake.W && lake.W.dark) out.far = smooth(0.30, 0.62, Math.abs(lake.angle(t.slot)) / (lake.fov / 2)) * (this.reveal ? 0 : 1);
    if (this.spill && t.color !== 'black') out.color = LIN[t.color];
    return out;
  }

  /** the glass of somebody else's camera, a step in front of them */
  lens(t, v) { const h = MESH_INFO[t.kind].hi[1] * fit(t.kind).s * v.k * 0.78, d = v.d - 0.45 * v.k; return { x: Math.sin(v.a) * d, y: h, z: -Math.cos(v.a) * d }; }

  /** where a link attaches, in the world */
  heart(t) {
    const v = this.views.get(t.uid);
    if (!v) return null;
    const m = MESH_INFO[t.kind], f = fit(t.kind), h = m.hi[1] * f.s * v.k;
    let y = f.y * v.k + h * 0.62;
    if (t.kind === 'whale' && t.air) y += Math.sin(clamp(t.jump) * Math.PI) * 2.1 * v.k;
    return [v.x, y + (v.bounce > 0 ? Math.sin(v.bounce * Math.PI) * 0.25 : 0), v.z];
  }

  things(lake) {
    const list = [];
    if (!lake) return list;
    for (const t of lake.slots) if (t && t.visible) list.push(this.model(lake, t, this.view(t), {}));
    return list;
  }

  /** arcs between linked things. mode: live (faint) or an array of revealed links with ages */
  arcs(list, links, w, h, { alpha = 0.6, upto = links.length, pluckAt = -1 } = {}) {
    const out = [], R = this.R, px = Math.max(1, Math.min(w, h * 1.4) / 900), pos = list.map((t) => { const p = this.heart(t); return p && R.project(...p); });
    const pairN = {}, crowd = Math.min(1, Math.sqrt(9 / Math.max(1, links.length)));
    alpha *= 0.35 + 0.65 * crowd;
    links.forEach((l, i) => {
      if (i >= upto) return;
      const a = pos[l.a], b = pos[l.b];
      if (!a || !b) return;
      const key = l.a + '-' + l.b, k = pairN[key] = (pairN[key] || 0) + 1, dx = Math.abs(a[0] - b[0]);
      const lift = 0.05 + dx * 0.20 + (k - 1) * 0.06 + (l.type === 'kind' ? 0.05 : 0), fx = this.linkFx[i], age = fx ? fx.age : 9, amp = fx ? 0.05 * Math.exp(-age * 5) : 0.0035;
      const pts = [], N = 22, on = fx ? clamp(age / 0.12) : 1;
      for (let s = 0; s <= N; s++) {
        const u = (s / N) * on, e = 4 * u * (1 - u);
        pts.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + lift * e + Math.sin(this.clock * (fx ? 62 : 9) + i * 1.7 + u * 9) * amp * Math.sin(u * Math.PI), 1, 1]);
      }
      const hot = fx ? Math.exp(-age * 3.2) : 0;
      out.push({ pts, color: LINK[l.color] || LINK.gray, width: px * (2.6 * (0.6 + 0.4 * crowd) + 3.4 * hot), alpha: alpha * (1 - hot) + hot });
      if (l.type === 'kind') out.push({ pts, color: [1, 1, 1], width: px * 1.0, alpha: alpha * 0.55 });
    });
    return out;
  }

  /** things leaving in a puff of light when the shutter resets the view */
  allDots() {
    const out = this.dots;
    if (this.star) {
      const { v, age } = this.star, u = clamp(age / 0.16);
      if (u < 1) for (let i = 0; i < 14; i++) { const w = u - i * 0.03; if (w > 0) out.push({ x: v.x + (1 - w) * 5, y: (1 - w) * 11 + 0.6, z: v.z, size: 0.34 * (1 - i / 15), color: [1, 0.86, 0.5], alpha: 1 - i / 15, age: 9, life: 9.01, vx: 0, vy: 0, vz: 0, g: 0 }); }
    }
    return out;
  }
}
