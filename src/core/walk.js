// Walking on the lake. What you cannot see turns into something else, unless it is on your last photograph.
// Pure simulation: the game, the tests and the solver run exactly this code.
import { COLORS } from './kinds.js';
import { ASKS } from './asks.js';

export const EYE = 1.4;                    // how high the camera is held, in metres
/** how wide the lens is for the shape of the window, in radians */
export function fovFor(aspect) {
  const k = [[0.45, 42], [0.7, 50], [1, 60], [1.4, 70], [1.8, 76], [2.4, 80]], a = clamp(aspect, 0.45, 2.4), i = Math.max(1, k.findIndex((q) => a <= q[0]));
  return (k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (a - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * DEG;
}
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const wrap = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/** how tall things are when you can walk up to them, in metres */
export const TALL = {
  chair: 1.55, lamp: 1.9, door: 2.35, tub: 1.35, cactus: 1.9, phone: 1.0, whale: 1.6, cat: 1.35, elephant: 2.3, goldfish: 1.45, rabbit: 1.3, egg: 1.3, chameleon: 1.35, octopus: 1.5, spider: 1.35,
  ghost: 1.7, owl: 1.45, flamingo: 1.95, dino: 1.7, clock: 1.5, candle: 1.5, snowman: 1.8, signal: 2.3, mirror: 2.0, streetlamp: 2.7, fridge: 1.9, hourglass: 1.6, vending: 2.0, moon: 1.75, blackhole: 1.5,
  ufo: 1.5, copier: 1.35, hand: 1.7, cake: 1.35, gift: 1.25, eye: 1.7, shadow: 2.4, photographer: 1.65,
  boy: 1.72, angler: 1.75, soldier: 1.85, helmet: 0.44, hat: 0.36, fullmoon: 0.86, grandpa: 1.95, wick: 1.13, table: 1.0, kid: 1.55, granny: 1.5, sitter: 1.66, girl: 1.25, hen: 1.15, sewing: 1.5, radio: 1.15, thermos: 1.25, city: 11, apple: 0.98, leaf: 1.8, well: 0.86, frog: 1.15,
  column: 3.9, palm: 1.9, frame: 2.7, boat: 0.72, print: 0.036, plinth: 1.05, stairs: 2.9, tree: 3.6, house: 2.7, zh0: 2.0, zh1: 2.0, zh2: 2.0, enL: 1.7, enA: 1.7, enK: 1.7, enE: 1.7, enB: 1.7, enI: 1.7, enV: 1.7,
};
/** how high floating things hang */
const LIFT = { moon: 2.6, ufo: 1.5, ghost: 0.25, blackhole: 0.7 };
export const LEAP = 3.1;                   // how high a whale jumps

/** where something can be put, or seem to be put, in the model's own units: x, y, half width, half depth.
    into: the front edge hides whatever stands behind it, so things look as if they were inside */
export const SEAT = {
  boat: { x: 0, y: 0.49, w: 0.95, d: 0.42, into: true }, tub: { x: 0, y: 1.1, w: 0.86, d: 0.42, into: true }, palm: { x: 0.12, y: 1.36, w: 0.46, d: 0.3 }, plinth: { x: 0, y: 1.0, w: 0.48, d: 0.48 },
  chair: { x: 0, y: 1.15, w: 0.46, d: 0.42, back: true }, boy: { x: 0.405, y: 2.19, w: 0.26, d: 0.10 }, helmet: { x: 0, y: 0.50, w: 0.50, d: 0.50, into: true }, wick: { x: 0, y: 1.72, w: 0.15, d: 0.1 }, phone: { x: -0.05, y: 1.41, w: 0.72, d: 0.24 },
  table: { x: 0, y: 0.93, w: 0.9, d: 0.9 }, sewing: { x: -0.03, y: 1.71, w: 0.42, d: 0.10 }, radio: { x: 0, y: 1.15, w: 0.72, d: 0.24 }, elephant: { x: 0, y: 1.68, w: 0.42, d: 0.5 }, fridge: { x: 0, y: 2.0, w: 0.55, d: 0.5 }, gift: { x: 0, y: 1.2, w: 0.7, d: 0.6 },
  cake: { x: 0, y: 1.34, w: 0.46, d: 0.46 }, candle: { x: 0, y: 1.72, w: 0.15, d: 0.1 }, house: { x: 0, y: 1.92, w: 0.34, d: 0.6 }, column: { x: 0, y: 2.97, w: 0.52, d: 0.52 }, moon: { x: 0.22, y: 1.26, w: 0.3, d: 0.15 },
  well: { x: 0, y: 0.80, w: 0.76, d: 0.74, into: true }, stairs: { x: 0.90, y: 2.43, w: 0.24, d: 0.66 }, grandpa: { x: 0, y: 2.20, w: 0.34, d: 0.34 },
  // for the page where anything may sit on anything
  lamp: { x: 0, y: 2.2, w: 0.32, d: 0.32 }, whale: { x: -0.1, y: 1.15, w: 0.6, d: 0.4 }, cat: { x: 0, y: 1.9, w: 0.36, d: 0.15 }, octopus: { x: 0, y: 1.96, w: 0.34, d: 0.3 }, flamingo: { x: -0.62, y: 2.4, w: 0.24, d: 0.12 },
  clock: { x: 0, y: 2.16, w: 0.45, d: 0.12 }, snowman: { x: 0.08, y: 2.46, w: 0.3, d: 0.26 }, granny: { x: 0, y: 1.68, w: 0.26, d: 0.26 }, hen: { x: -0.1, y: 1.2, w: 0.4, d: 0.3 },
};
/** what you can look through: half width, bottom and top of the opening */
export const HOLE = { frame: { w: 0.95, lo: 0.36, hi: 2.27 }, door: { w: 0.58, lo: 0.12, hi: 2.36 } };
/** where faces are: height of the middle, and radius */
export const HEAD = { grandpa: { y: 1.83, r: 0.36 }, granny: { y: 1.43, r: 0.28 }, soldier: { y: 1.52, r: 0.3 }, kid: { y: 1.46, r: 0.25 }, photographer: { y: 1.49, r: 0.24 }, girl: { y: 1.45, r: 0.31 }, eye: { y: 1.31, r: 0.40 }, leaf: { y: 1.36, r: 0.56 }, hand: { y: 1.52, r: 0.37 } };
/** where the line goes into the water */
export const HOOK = { angler: 2.1 };
/** how big a child is, each time you look again */
export const AGES = [0.62, 0.80, 0.98, 1.16, 1.34];
/** what hides the things behind it, as boxes in the model's own units: middle, half width, half depth, and the top if it isn't the model's */
const WALL = { column: [[0, 0.34, 0.34]], house: [[0, 0.80, 0.66]], stairs: [[0.45, 0.62, 0.6], [-0.75, 0.6, 0.6, 1.2]], tree: [[0, 0.10, 0.10]], fridge: [[0, 0.62, 0.6]], vending: [[0, 0.7, 0.55]] };
/** how wide things are at your feet, where the model's outline says too much */
const FOOT = { column: 0.55, palm: 0.42, tree: 0.3, frame: 0, door: 0, print: 0, boat: 1.0, flamingo: 0.3, streetlamp: 0.3, signal: 0.35, spider: 0.8, angler: 1.0, fullmoon: 0, boy: 0.35, soldier: 0.4, hat: 0.5, helmet: 0.5, apple: 0, leaf: 0.25 };

/** there is never more than one of these in the album */
const ONLY = new Set(['cat', 'moon', 'fullmoon', 'elephant', 'kid', 'rabbit', 'soldier']);

let uid = 5e6;

export class Walk {
  /** level: see levels.js; info: measurements of the models (MESH_INFO) */
  constructor(level, { rng, info, aspect = 1.78, hfov = 76 * DEG, sun = null } = {}) {
    Object.assign(this, { level, rng, info, sun });
    this.x = level.start?.[0] || 0; this.z = level.start?.[1] || 0; this.yaw = (level.start?.[2] || 0) * DEG; this.pitch = 0;
    this.vx = this.vz = 0;
    this.roll = level.upside ? Math.PI : 0;
    this.time = 0; this.shots = 0; this.turned = 0; this.walked = 0; this.changes = 0; this.stride = 0;
    this.events = []; this.list = []; this.spots = []; this.actors = []; this.door = null;
    this.sight = level.fogs?.[0] || level.sight || 0;
    this.dry = 0; this.luck = 0;             // how long the lake hasn't been kind, and when a request was last answered
    this.setView(aspect, hfov);
    this.asks = level.asks.map((a, i) => ({ ...a, i, done: false }));
    this.props = (level.props || []).map((p) => this.put(p));
    for (const s of level.spots) this.addSpot(s);
    if (level.visitor) this.actors.push(new Visitor(this));
    if (level.leaver) this.actors.push(new Leaver(this, level.leaver));
    if (level.roamer) this.actors.push(new Roamer(this, level.roamer));
    this.deal();
  }

  /** the first things you see. Nobody should win by opening their eyes */
  deal(again) {
    this.fair = true;
    if (again) for (const s of this.spots) this.make(s, this.draw(s));
    this.look(0);
    for (let i = 0; i < 40 && !this.level.gentle && this.ready().length; i++) { for (const s of this.spots) if (s.t?.sees && !s.first) this.make(s, this.draw(s)); this.look(0); }
    this.fair = false;
    for (const s of this.spots) if (s.t) s.t.visible = s.t.sees;
    this.events.length = 0;
  }

  /** the window, and how much of the lake fits into it. While a photograph is being taken again, always all of that */
  setView(aspect, hfov) {
    this.aspect = aspect; this.wide = hfov; this.tx = Math.tan(hfov / 2) / (this.zoom || 1);
    if (this.lens) this.tx = Math.min(1.2, Math.max(this.tx, this.lens.tx * 1.04, this.lens.ty * aspect * 1.04));
    this.hfov = 2 * Math.atan(this.tx); this.ty = this.tx / aspect;
  }
  /** closer: what no longer fits into the picture is out of sight, and changes */
  zoomTo(z) { if (z === this.zoom) return; this.zoom = z; this.setView(this.aspect, this.wide); }
  /** is enough of it on the photograph, if that shows less than the window? */
  onFilm(o) { const L = this.lens; if (!L) return true; const w = Math.min(o.x1 * this.tx, L.tx) - Math.max(o.x0 * this.tx, -L.tx), h = Math.min(o.e * this.ty, L.ty) - Math.max(o.b * this.ty, -L.ty); return w > 0 && h > 0 && w * h > 0.3 * (o.x1 - o.x0) * this.tx * (o.e - o.b) * this.ty; }

  /* things ------------------------------------------------------------------------------ */
  /** k: from the model's own units to metres */
  size(kind, times = 1) { return TALL[kind] / this.info[kind].hi[1] * times * (this.level.scale?.[kind] || 1); }
  /** how high it hangs */
  lift(kind) { return this.level.lift?.[kind] ?? LIFT[kind] ?? 0; }

  put(p) {
    const [kind, x, z, o = {}] = p, k = this.size(kind, o.s || 1);
    return { uid: uid++, kind, color: o.color || 'white', x, z, y: (o.y || 0) + this.lift(kind) * (o.s || 1), twin: o.twin, sinks: o.sinks, yaw: (o.turn || 0) * DEG, k, prop: true, phase: this.rng.range(0, 20), born: -9, seen: 0, visible: true, sees: true, points: 1, light: 'green', solid: (FOOT[kind] ?? this.width(kind) * 0.42) * k };
  }
  width(kind) { const m = this.info[kind]; return Math.max(m.hi[0] - m.lo[0], m.hi[2] - m.lo[2]); }

  addSpot(s) {
    const o = Array.isArray(s) ? { x: s[0], z: s[1], ...(s[2] || {}) } : s, spot = { x: o.x, z: o.z, s: o.s || 1, pool: o.pool, still: o.still, at: o.at, first: !!o.first, turn: o.turn, fate: o.fate, age: o.fate === 'grow' ? 0 : undefined, t: null, last: null };
    this.spots.push(spot);
    if (!o.wait) spot.t = this.make(spot, o.first || this.draw(spot));      // the ones that wait turn up when nobody is looking
    return spot;
  }

  make(spot, [kind, color], extra) {
    if (!extra && spot.due?.[2] !== undefined && spot.due[0] === kind && spot.due[1] === color) extra = { yaw: spot.due[2] };      // it even faces the same way
    const s = spot.s * (this.level.sizes ? this.rng.pick(this.level.sizes) : 1) * (spot.age === undefined ? 1 : AGES[spot.age]), k = this.size(kind, s);
    if (!extra && spot.turn !== undefined) extra = { yaw: spot.turn * DEG };
    const t = {
      uid: uid++, kind, color, spot, x: spot.x, z: spot.z, y: this.lift(kind) * s, k, yaw: Math.atan2(this.x - spot.x, this.z - spot.z) + (this.rng.next() - 0.5) * 0.5, phase: this.rng.range(0, 20),
      born: this.time, seen: 0, gone: 0, stare: 0, visible: false, sees: false, fresh: true, air: false, jump: 0, points: this.rng.chance(0.5) ? 1 : -1, light: 'green', pinned: false,
      solid: (FOOT[kind] ?? this.width(kind) * 0.40) * k, ...extra,
    };
    if (!extra && (kind === 'hand' || kind === 'mirror')) t.yaw -= 0.2;
    if (!extra && this.level.word && /^(zh|en)/.test(kind)) t.yaw = -Math.atan2(spot.x, 14) * 0.5;       // letters are written to be read from the south
    spot.t = t;
    return t;
  }

  /** what is still asked for: every open request says which things would help */
  wants() { return this.asks.filter((a) => !a.done && this.live(a)).flatMap((a) => ASKS[a.is].wants?.(a, this) || []); }
  /** in a level that goes step by step only the first open request counts */
  live(a) { return !this.level.steps || a === this.asks.find((b) => !b.done); }

  draw(spot) {
    const pool = spot.pool || this.level.pool, colors = this.level.colors || COLORS, was = spot.last || [], R = this.rng;
    const fits = (kind) => pool.some((p) => (Array.isArray(p) ? p[0] : p) === kind);
    // in the album there is one of everything: the cat, not a cat. Only when it runs out of ideas does the lake repeat itself
    const here = (this.level.story || this.level.unique) && new Set([...this.props.map((p) => p.kind), ...this.spots.filter((s) => s !== spot && s.t).map((s) => s.t.kind)]), at = this.spots.indexOf(spot), W = this.level.where, taken = (kind) => (!!here && here.has(kind)) || !!(W?.[kind] && !W[kind].includes(at));      // and it only turns up where it is any use (tools/sim/spots.mjs)
    let kind = null, color = null;
    // some things like to stand where they belong
    const due = spot.due || (spot.at !== undefined && this.level.spell && [this.level.spell[spot.at]]);
    if (!this.fair && due && R.chance((spot.due ? 0.42 : 0.48) + clamp((this.time - this.luck - 20) / 60) * 0.4)) return (spot.last = [due[0], due[1] || R.pick(colors)]);
    // now and then the lake is kind: what is asked for turns up, the sooner the longer it hasn't
    const w = this.fair ? [] : this.wants().filter((x) => !x.kind || (fits(x.kind) && !taken(x.kind)));
    if (w.length && R.chance((this.level.lucky || 0.26) + this.dry * 0.09 + clamp((this.time - this.luck - 30) / 60) * 0.35)) { const p = R.pick(w); kind = p.kind || null; color = p.color || null; this.dry = 0; } else this.dry++;
    for (let i = 0; i < 12 && !kind; i++) {
      let sum = 0;
      for (const p of pool) sum += Array.isArray(p) ? p[1] : 1;
      let r = R.next() * sum, got = null;
      for (const p of pool) { r -= Array.isArray(p) ? p[1] : 1; if (r <= 0) { got = Array.isArray(p) ? p[0] : p; break; } }
      if (got && (got !== was[0] || i > 8) && (!taken(got) || (i > 9 && !ONLY.has(got) && !W?.[got]))) kind = got;
    }
    kind ||= pool.map((p) => (Array.isArray(p) ? p[0] : p)).find((k) => !here || !ONLY.has(k));
    color ||= this.level.tint?.[kind] || null;
    for (let i = 0; i < 9 && (!color || (kind === was[0] && color === was[1] && !this.level.tint?.[kind])); i++) color = R.pick(colors);
    return (spot.last = [kind, color]);
  }

  /** things that don't change behind your back */
  keeps(t) {
    if (t.pinned || t.spot?.still) return true;
    if (this.level.breeds && t.kind === 'rabbit') return true;
    if (this.level.stays?.includes(t.kind)) return true;
    return this.actors.some((a) => a.holds(t));
  }

  change(t, why) {
    const s = t.spot;
    this.changes++;
    const n = this.make(s, this.draw(s));
    this.events.push({ type: 'change', from: t, t: n, why });
    return n;
  }

  /* what the camera sees ------------------------------------------------------------------ */
  camera(o = {}) {
    const c = { x: this.x, y: EYE, z: this.z, yaw: this.yaw, pitch: this.pitch, tx: this.tx, ty: this.ty, ...o }, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), sp = Math.sin(c.pitch), cp = Math.cos(c.pitch), s = this.roll ? -1 : 1;
    c.f = [sy * cp, sp, -cy * cp]; c.r = [cy * s, 0, sy * s]; c.u = [-sy * sp * s, cp * s, cy * sp * s];
    return c;
  }
  /** world to picture: x and y run from -1 to 1 inside the frame */
  project(c, x, y, z) {
    const a = x - c.x, b = y - c.y, d = z - c.z, f = a * c.f[0] + b * c.f[1] + d * c.f[2], g = Math.max(f, 0.05);
    return [(a * c.r[0] + b * c.r[1] + d * c.r[2]) / (g * c.tx), (a * c.u[0] + b * c.u[1] + d * c.u[2]) / (g * c.ty), f];
  }

  /** height above the water right now */
  height(t) { return t.y - (t.sunk || 0) + (t.air ? Math.sin(clamp(t.jump) * Math.PI) * LEAP : t.kind === 'whale' ? -0.3 * t.k : 0); }

  /** the outline of a thing in the picture, its mirror image, and how much of both can be seen */
  outline(c, t) {
    const m = this.info[t.kind], k = t.k, dx = t.x - c.x, dz = t.z - c.z, d = Math.hypot(dx, dz) || 0.01, a = Math.atan2(dx, -dz) + t.yaw;
    const cs = Math.cos(t.yaw), sn = Math.sin(t.yaw), ox = (m.lo[0] + m.hi[0]) / 2 * k, oz = (m.lo[2] + m.hi[2]) / 2 * k, X = t.x + ox * cs + oz * sn, Z = t.z - ox * sn + oz * cs;
    const hw = 0.5 * k * Math.hypot((m.hi[0] - m.lo[0]) * Math.cos(a), (m.hi[2] - m.lo[2]) * Math.sin(a)) * 0.96, h0 = this.height(t) + m.lo[1] * k, y0 = t.sunk ? Math.max(0, h0) : h0, y1 = Math.max(y0 + 1e-3, this.height(t) + m.hi[1] * k), yw = t.twin ? this.size(t.twin) * this.info[t.twin].hi[1] : y1;
    const nx = -dz / d * hw, nz = dx / d * hw, ym = (y0 + y1) / 2;
    const L = this.project(c, X - nx, ym, Z - nz), R = this.project(c, X + nx, ym, Z + nz), B = this.project(c, X, y0, Z), T = this.project(c, X, y1, Z), M = this.project(c, X, -yw, Z), N = this.project(c, X, -Math.max(0, y0), Z);
    const o = { t, kind: t.kind, color: t.color, prop: !!t.prop, d, hw, y0, y1, front: Math.min(L[2], R[2], B[2], T[2]) > 0.06 };
    o.x0 = Math.min(L[0], R[0]); o.x1 = Math.max(L[0], R[0]); o.b = Math.min(B[1], T[1]); o.e = Math.max(B[1], T[1]);
    o.X = (o.x0 + o.x1) / 2; o.Y = (o.b + o.e) / 2; o.w = (o.x1 - o.x0) / 2; o.h = (o.e - o.b) / 2; o.foot = B; o.top = T;
    o.m0 = Math.min(M[1], N[1]); o.m1 = Math.max(M[1], N[1]);
    const cut = (lo, hi) => (hi - lo < 1e-6 ? 0 : Math.max(0, Math.min(hi, 1) - Math.max(lo, -1)) / (hi - lo));
    o.in = o.front ? cut(o.x0, o.x1) * cut(o.b, o.e) : 0;
    o.mirror = o.front ? cut(o.x0, o.x1) * cut(o.m0, o.m1) : 0;
    o.face = Math.cos(a);
    o.open = 1 - this.hidden(c, t, X, Z, nx, nz, d, y1);
    if (this.sight) o.open *= clamp((this.sight - d) / 1.2);
    return o;
  }

  /** how much of it stands behind walls and columns, 0 to 1 */
  hidden(c, t, X, Z, nx, nz, d, top) {
    let n = 0;
    for (const w of this.walls()) {
      if (w === t) continue;
      const dw = Math.hypot(w.x - c.x, w.z - c.z), cs = Math.cos(w.yaw), sn = Math.sin(w.yaw);
      if (dw > d) continue;
      for (const [mid, hw, hd, high = this.info[w.kind].hi[1]] of WALL[w.kind]) {
        if (EYE + (top - EYE) * dw / d > high * w.k - (w.sunk || 0)) continue;          // it looks over the top
        const ax = c.x - w.x, az = c.z - w.z, p = [ax * cs - az * sn - mid * w.k, ax * sn + az * cs], h = [hw * w.k, hd * w.k];
        let k = 0;
        for (const s of [-0.92, -0.46, 0, 0.46, 0.92]) {
          // does the line of sight cross the box?
          const bx = X + nx * s - w.x, bz = Z + nz * s - w.z, q = [bx * cs - bz * sn - mid * w.k, bx * sn + bz * cs];
          let t0 = 0, t1 = 1;
          for (let i = 0; i < 2; i++) {
            const v = q[i] - p[i];
            if (Math.abs(v) < 1e-9) { if (Math.abs(p[i]) > h[i]) t0 = 2; continue; }
            const u0 = (-h[i] - p[i]) / v, u1 = (h[i] - p[i]) / v;
            t0 = Math.max(t0, Math.min(u0, u1)); t1 = Math.min(t1, Math.max(u0, u1));
          }
          if (t0 <= t1) k++;
        }
        n = Math.max(n, k / 5);
        if (n === 1) return 1;
      }
    }
    return n;
  }
  *walls() { for (const p of this.props) if (WALL[p.kind]) yield p; for (const s of this.spots) if (s.t && WALL[s.t.kind]) yield s.t; }
  *all() { yield* this.props; for (const s of this.spots) if (s.t) yield s.t; for (const a of this.actors) yield a; if (this.door) yield this.door; }
  get slots() { return [...this.all()]; }

  /** what a photograph taken now would show, from left to right */
  frame(c = this.camera()) {
    const v = [];
    for (const t of this.all()) { const o = this.outline(c, t); if (o.front && (o.in > 0.03 || o.mirror > 0.03) && o.open > 0.05) v.push(o); }
    v.sort((a, b) => a.X - b.X);
    for (const o of v) {                                        // clear: how much is left when nearer things stand in the way
      o.clear = o.open;
      for (const p of v) {
        if (p === o || p.d > o.d - 0.2 || HOLE[p.kind]) continue;
        const w = Math.min(o.x1, p.x1 - p.w * 0.12) - Math.max(o.x0, p.x0 + p.w * 0.12), h = Math.min(o.e, p.e - p.h * 0.06) - Math.max(o.b, p.b);
        if (w > 0 && h > 0) o.clear -= o.open * Math.min(1, w * h / Math.max(1e-6, o.w * o.h * 4)) * 0.92;
      }
    }
    v.cam = c;
    return v;
  }

  /** where the sun stands in the picture, and how big */
  sunAt(c) {
    if (!this.sun) return null;
    const { az, el, size } = this.sun, d = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], f = d[0] * c.f[0] + d[1] * c.f[1] + d[2] * c.f[2];
    if (f < 0.1) return null;
    const r = Math.tan(size) / f;
    return { X: (d[0] * c.r[0] + d[1] * c.r[1] + d[2] * c.r[2]) / (f * c.tx), Y: (d[0] * c.u[0] + d[1] * c.u[1] + d[2] * c.u[2]) / (f * c.ty), w: r / c.tx, h: r / c.ty };
  }
  /** the place on top of something, in the picture */
  seat(c, t) {
    const s = SEAT[t.kind], cs = Math.cos(t.yaw), sn = Math.sin(t.yaw), at = (x, z, y = s.y) => this.project(c, t.x + (x * cs + z * sn) * t.k, this.height(t) + y * t.k, t.z + (-x * sn + z * cs) * t.k);
    const p = at(s.x, 0), dx = t.x - c.x, dz = t.z - c.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, -dz) + t.yaw, hw = Math.hypot(s.w * Math.cos(a), s.d * Math.sin(a)) * t.k, hd = Math.hypot(s.d * Math.cos(a), s.w * Math.sin(a)) * t.k;
    const cx = t.x + s.x * cs * t.k, cz = t.z - s.x * sn * t.k, y = this.height(t) + s.y * t.k, n = this.project(c, cx - dx / d * hd, y, cz - dz / d * hd), f = this.project(c, cx + dx / d * hd, y, cz + dz / d * hd);
    return { X: p[0], Y: p[1], near: n[1], far: f[1], w: hw / (p[2] * c.tx), d, into: s.into };
  }
  /** could something on the water seem to stand on it? Not if its top is above the horizon */
  low(t) { return this.height(t) + SEAT[t.kind].y * t.k < EYE - 0.12; }
  /** where a face is in the picture, and how big */
  head(c, t) {
    const h = HEAD[t.kind], y = this.height(t) + h.y * t.k, d = Math.hypot(t.x - c.x, t.z - c.z), p = this.project(c, t.x, y, t.z);
    return { X: p[0], Y: p[1], w: h.r * t.k / (d * c.tx), h: h.r * t.k / (d * c.ty), d, front: p[2] > 0.06 };
  }
  /** where a fishing line meets the water, in the picture */
  hook(c, t) { const x = HOOK[t.kind] * t.k; return this.project(c, t.x + x * Math.cos(t.yaw), 0, t.z - x * Math.sin(t.yaw)); }
  /** 1 when a chair looks at you, -1 when it turns its back */
  facing(c, t) { const s = Math.sin(t.yaw), k = Math.cos(t.yaw), x = -0.469 * k + 0.883 * s, z = 0.469 * s + 0.883 * k, d = Math.hypot(c.x - t.x, c.z - t.z) || 1; return (x * (c.x - t.x) + z * (c.z - t.z)) / d; }

  /** the opening of a frame or a door, in the picture */
  hole(c, t) {
    const h = HOLE[t.kind], cs = Math.cos(t.yaw), sn = Math.sin(t.yaw), at = (x, y) => this.project(c, t.x + x * cs * t.k, t.y + y * t.k, t.z - x * sn * t.k), a = at(-h.w, h.lo), b = at(h.w, h.lo), e = at(-h.w, h.hi), g = at(h.w, h.hi);
    if (Math.min(a[2], b[2], e[2], g[2]) < 0.1) return null;
    const lr = [[a[0] + e[0], a, e], [b[0] + g[0], b, g]].sort((p, q) => p[0] - q[0]);
    return { x0: lr[0][0] / 2, x1: lr[1][0] / 2, b: Math.max(Math.min(a[1], e[1]), Math.min(b[1], g[1])), e: Math.min(Math.max(a[1], e[1]), Math.max(b[1], g[1])), d: Math.hypot(t.x - c.x, t.z - c.z) };
  }

  /** what is in sight is safe; what is out of sight is forgotten */
  look(dt) {
    const c = this.camera();
    for (const s of this.spots) if (!s.t && !s.empty && this.away(s)) this.make(s, this.draw(s));
    for (const t of this.all()) {
      const o = this.outline(c, t), any = o.front && o.x1 > -1.01 && o.x0 < 1.01 && Math.max(o.e, o.m1) > -1.01 && Math.min(o.b, o.m0) < 1.01 && o.open > 0.02;
      t.sees = any || (o.d < 1.3 && Math.abs(wrap(Math.atan2(t.x - c.x, -(t.z - c.z)) - c.yaw)) < this.hfov / 2 + 0.7);
      t.o = o;
      if (t.prop) continue;
      if (t.sees) {
        t.gone = 0;
        if (o.in > 0.5) t.seen += dt;
        if (!t.visible) {
          t.visible = true;
          this.events.push({ type: t.fresh ? 'enter' : 'back', t });
          if (t.kind === 'rabbit' && (this.phase === 'leave' || this.level.seats)) this.counted = true;
          else if (!t.fresh && this.level.breeds && t.kind === 'rabbit' && !this.grown) this.breed(t);
          t.fresh = false;
        }
      } else {
        t.visible = false; t.gone += dt; t.seen = 0; t.stare = 0;
        if (t.gone > 0.12 && !t.fresh && t.spot) this.unseen(t);
      }
    }
    this.list = this.frame(c);
  }

  /** nobody is looking at it */
  unseen(t) {
    const s = t.spot;
    if (this.level.seats && t.kind === 'rabbit' && !this.grown) {          // somebody else has come to the table
      const at = this.counted && this.level.seats.find(([x, z]) => !this.spots.some((q) => q.t && Math.hypot(q.x - x, q.z - z) < 0.5) && this.away({ x, z }));
      if (at) { this.counted = false; const q = { x: at[0], z: at[1], s: 1, t: null, last: null }; this.spots.push(q); this.make(q, ['rabbit', this.rng.pick(COLORS)]); this.events.push({ type: 'breed', t: q.t }); }
    } else if (this.phase === 'leave' && t.kind === 'rabbit') {               // they go one at a time, photograph or not
      if (!this.counted) return;
      this.counted = false; this.lose(t, 'left');
    } else if (s.fate === 'grow') { if (!t.pinned || s.free) this.grow(t); } else if (s.fate === 'vanish') { if (!t.pinned) this.lose(t, 'gone'); } else if (s.fate === 'door') { if (!t.pinned) this.make(s, t.kind === 'door' ? this.draw(s) : ['door', this.level.door || 'red']); } else if (!this.keeps(t)) this.change(t, 'away');
  }
  /** gone, and nothing comes instead */
  lose(t, why) { const s = t.spot; s.t = null; s.empty = true; this.events.push({ type: 'lose', from: t, why }); }
  /** a child is bigger every time you look again. One day there is nobody */
  grow(t) {
    const s = t.spot;
    if (++s.age < AGES.length) { this.make(s, [t.kind, t.color], { yaw: t.yaw }); this.events.push({ type: 'grow', from: t, t: s.t }); return; }
    this.lose(t, 'grown'); s.age = 0; s.back = this.time + 3;
  }

  /** is this place out of sight? */
  away(s) { const dx = s.x - this.x, dz = s.z - this.z, d = Math.hypot(dx, dz); return Math.abs(wrap(Math.atan2(dx, -dz) - this.yaw)) - Math.atan2(1.3, d) > this.hfov / 2; }

  /* time ------------------------------------------------------------------------------------ */
  /** go: { yaw, pitch, right, ahead } — where the head points and which way the feet go */
  step(dt, go = {}) {
    this.time += dt;
    if (go.yaw !== undefined) { this.turned += Math.abs(wrap(go.yaw - this.yaw)); this.yaw = wrap(go.yaw); }
    if (go.pitch !== undefined) this.pitch = go.pitch;
    this.walk(dt, go.right || 0, go.ahead || 0, go.speed || 2.9);
    for (const s of this.spots) if (s.t) this.habits(s.t, dt);
    if (this.level.saying) for (const p of this.props) if (p.kind === 'moon') p.yaw = Math.atan2(this.x - p.x, this.z - p.z);
    for (const a of this.actors) a.step?.(dt);
    const still = Math.abs(wrap(this.yaw - (this.lastYaw ?? this.yaw))) < 0.0035 && Math.abs(this.pitch - (this.lastPitch ?? this.pitch)) < 0.0035 && Math.abs(this.vx) + Math.abs(this.vz) < 0.05;
    this.calm = still ? (this.calm || 0) + dt : Math.max(0, (this.calm || 0) - dt * 6); this.lastYaw = this.yaw; this.lastPitch = this.pitch;      // how long nobody has moved
    this.level.tide?.(this, dt);
    for (const s of this.spots) if (s.back && this.time > s.back && this.away(s) && !this.asks.some((a) => a.is === 'none' && a.kind === 'kid' && this.live(a) && !a.done)) { s.back = 0; s.empty = false; this.make(s, ['kid', 'yellow']); }      // from the beginning, then
    this.look(dt);
    if (this.door && !this.left && this.door.open && Math.hypot(this.door.x - this.x, this.door.z - this.z) < 1.0) { this.left = true; this.events.push({ type: 'leave' }); }
  }

  walk(dt, right, ahead, speed) {
    const n = Math.hypot(right, ahead), k = n > 1 ? 1 / n : 1, s = Math.sin(this.yaw), c = Math.cos(this.yaw), m = this.roll ? -1 : 1;
    const wx = (c * right * m + s * ahead) * k * speed, wz = (s * right * m - c * ahead) * k * speed, q = 1 - Math.exp(-dt * (n ? 9 : 12));
    this.vx += (wx - this.vx) * q; this.vz += (wz - this.vz) * q;
    if (Math.abs(this.vx) + Math.abs(this.vz) < 0.004) { this.vx = this.vz = 0; return; }
    const px = this.x, pz = this.z;
    let x = px + this.vx * dt, z = pz + this.vz * dt;
    for (let i = 0; i < 3; i++) {                             // nothing lets you through; you slide around it
      for (const t of this.all()) {
        if (!t.solid || (t.air && t.jump > 0.1 && t.jump < 0.9) || t.y > 0.8) continue;
        const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), r = t.solid + 0.34;
        if (d < r && d > 1e-4) { x = t.x + dx / d * r; z = t.z + dz / d * r; }
      }
    }
    const R = this.level.radius || 15, d = Math.hypot(x, z);
    if (d > R) { x *= R / d; z *= R / d; if (!this.edge) { this.edge = true; this.events.push({ type: 'edge' }); } } else if (d < R - 1.5) this.edge = false;
    this.x = x; this.z = z;
    const moved = Math.hypot(x - px, z - pz);
    this.walked += moved; this.stride += moved;
    this.pace = moved / Math.max(dt, 1e-4);
    if (this.stride > 0.82) { this.stride = 0; this.foot = !this.foot; const l = this.foot ? 0.16 : -0.16; this.events.push({ type: 'step', x: x + c * l, z: z + s * l }); }
  }

  /** the habits of living things */
  habits(t, dt) {
    const q = this.time + t.phase;
    if (t.run) {                                                         // on its way somewhere, in hops
      const r = t.run, k = clamp((this.time - r.at) / r.secs);
      t.x = r.x + (t.spot.x - r.x) * k; t.z = r.z + (t.spot.z - r.z) * k; t.y = Math.abs(Math.sin(k * Math.PI * r.hops)) * 0.42; t.yaw = Math.atan2(t.spot.x - r.x, t.spot.z - r.z);
      if (k === 1) { t.run = null; t.y = 0; t.yaw = Math.atan2(this.x - t.x, this.z - t.z); this.events.push({ type: 'bump', t }); }
    }
    if (t.kind === 'whale') { const c = q % 5.4, was = t.air; t.air = c < 1.8; t.jump = c / 1.8; if (t.air !== was) this.events.push({ type: t.air ? 'jump' : 'splash', t }); }
    if ((this.level.story || this.level.saying) && (t.kind === 'moon' || t.kind === 'fullmoon')) t.yaw = Math.atan2(this.x - t.x, this.z - t.z);      // the moon always shows the same face
    if (t.kind === 'signal') { const c = q % 4.1; t.light = c < 1.9 ? 'red' : c < 3.4 ? 'green' : 'yellow'; }
    if (t.kind === 'hand' && Math.floor(q / 3) !== t.turn) { if (t.turn !== undefined) t.points *= -1; t.turn = Math.floor(q / 3); }
    if (t.kind === 'ghost' && this.level.shy && t.visible && !t.pinned && t.o) {      // it can't bear to be looked at
      const o = t.o, on = o.in > 0.3 && Math.abs(o.X) < 0.36 && Math.abs(o.Y) < 0.7 && o.open > 0.5;
      t.stare = on ? t.stare + dt : Math.max(0, t.stare - dt);
      if (t.stare > 0.5) { this.events.push({ type: 'shy', t }); const n = this.change(t, 'shy'); n.fresh = false; n.visible = true; n.sees = true; }
    }
    if (t.kind === 'egg' && this.level.hatch && t.visible && t.o?.in > 0.5 && t.seen > this.level.hatch) { t.kind = 'dino'; t.k = this.size('dino', t.spot.s); t.hatched = true; t.seen = 0; this.events.push({ type: 'hatch', t }); }
  }

  /** rabbits don't change when you look away. There are just more of them */
  breed(t) {
    if (this.spots.filter((s) => s.t?.kind === 'rabbit').length >= (this.level.most || 12) || t.bred > this.time - 0.6) return;
    for (let i = 0; i < 40; i++) {
      const a = this.rng.next() * TAU, r = 1.5 + this.rng.next() * 2.6, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
      if (Math.hypot(x, z) > (this.level.radius || 15) - 2.5 || Math.hypot(x - this.x, z - this.z) < 2.2) continue;
      if ([...this.all()].some((o) => Math.hypot(o.x - x, o.z - z) < 1.25)) continue;
      const spot = { x, z, s: 0.82 + this.rng.next() * 0.3, t: null, last: null }, kid = this.make(spot, ['rabbit', this.rng.pick(COLORS)]), o = this.outline(this.camera(), kid);
      if (o.front && o.in > 0 && o.open > 0.05 && i < 30) continue;                 // never where you can see it happen
      for (const s of this.spots) if (s.t?.kind === 'rabbit') s.t.bred = this.time;
      kid.bred = this.time;
      this.spots.push(spot);
      this.events.push({ type: 'breed', t: kid });
      return;
    }
  }

  /** everything at once, except what is on the photograph: another tab, a blink */
  blink() { for (const s of this.spots) if (s.t && !this.keeps(s.t)) { const v = s.t.visible, n = this.change(s.t, 'blink'); if (v) { n.fresh = false; n.visible = true; n.sees = true; this.events.push({ type: 'enter', t: n }); } } }

  /* photographs --------------------------------------------------------------------------------- */
  /** which open requests would a photograph taken now answer? */
  ready(v = this.list) { const out = []; if (this.hush > this.time) return out; for (const a of this.asks) if (!a.done && this.live(a)) { const who = ASKS[a.is].test(a, v, this); if (who) out.push({ ask: a, who }); } return out; }
  /** the two things that should meet, and how far apart they still are, for the first request that has both in the picture */
  almost(v = this.list) { for (const a of this.asks) if (!a.done && this.live(a) && ASKS[a.is].gap) { const g = ASKS[a.is].gap(a, v, this); if (g) return { ask: a, ...g }; } return null; }

  /** press the shutter: the lake lets go of the last photograph and holds on to this one */
  shoot() {
    const v = this.frame(), hit = this.ready(v);
    this.shots++;
    for (const t of this.all()) t.pinned = false;
    const list = v.filter((o) => (o.in > 0.3 || (o.mirror > 0.6 && !this.level.mirrorless)) && o.open > 0.4 && this.onFilm(o));
    for (const o of list) if (!o.prop && !o.t.packed) o.t.pinned = true;
    if (this.level.sync) { const w = list.map((o) => o.t).filter((t) => t.kind === 'whale'), up = w.find((t) => t.air) || w[0]; for (const t of w) t.phase = up.phase; }      // photographed together, they jump together
    for (const h of hit) { h.ask.done = true; this.luck = this.time; h.ask.who = h.who; this.level.after?.[h.ask.i]?.(this, h.who); }
    return { list, hit: hit.map((h) => h.ask), all: this.asks.every((a) => a.done) };
  }

  /** she can't remember this one: on to the next */
  skip() { const a = this.asks.find((b) => !b.done); if (!a) return null; a.done = true; a.skipped = true; this.luck = this.time; this.level.after?.[a.i]?.(this, null); return a; }

  /** the way out stands where you weren't looking */
  openDoor() {
    const best = this.behind(), c = this;
    const d = this.put(['door', best.x, best.z, { color: this.level.door || 'red', s: 1.12 }]);
    d.yaw = Math.atan2(c.x - best.x, c.z - best.z); d.open = true; d.solid = 0; d.born = this.time; d.exit = true;
    this.door = d;
    this.events.push({ type: 'door', t: d });
    return d;
  }
  /** a free place behind you */
  behind() {
    const R = (this.level.radius || 15) - 2;
    let best = null;
    for (let i = 0; i < 90; i++) {
      const a = this.yaw + Math.PI + (this.rng.next() - 0.5) * (1.2 + i * 0.04), r = 4.4 + this.rng.next() * 2.4, x = this.x + Math.sin(a) * r, z = this.z - Math.cos(a) * r;
      if (Math.hypot(x, z) > R) continue;
      const room = Math.min(...[...this.all()].map((o) => Math.hypot(o.x - x, o.z - z) - (o.solid || 0.3)));
      if (!best || room > best.room) best = { x, z, room };
      if (room > 1.5) break;
    }
    return best || { x: -this.x * 0.3, z: -this.z * 0.3 };
  }

  drain() { const e = this.events; this.events = []; return e; }
}

/** somebody else with a camera. They walk up to things, look at them for a while, and take a picture.
    What they look at doesn't change either: you aren't the only one who can hold on to something */
class Visitor {
  constructor(S) {
    const a = S.yaw + Math.PI + (S.rng.chance(0.5) ? 1 : -1) * S.rng.range(0.6, 1.1), r = S.rng.range(4, 5.5);      // behind you: you hear them first
    Object.assign(this, { S, uid: uid++, kind: 'photographer', color: 'yellow', actor: true, x: S.x + Math.sin(a) * r, z: S.z - Math.cos(a) * r, y: 0, k: S.size('photographer'), yaw: 0, phase: 3, solid: 0.36, points: 1, light: 'green', visible: false, sees: false, fresh: true, gone: 0, seen: 0, aims: false, walks: false, flash: 0, target: null, until: 0, born: 0 });
    this.pick();
  }
  pick() {
    const S = this.S, things = S.spots.map((s) => s.t).filter(Boolean), wants = S.asks.filter((a) => !a.done && a.is === 'someone'), w = wants.length ? S.rng.pick(wants) : {};
    const liked = w.kind ? things.filter((t) => t.kind === w.kind) : [];
    this.target = w.you || S.rng.chance(0.3) || !things.length ? 'you' : S.rng.pick(liked.length ? liked : things);
    this.aims = false; this.shot = false; this.until = S.time + 9; this.side = S.rng.range(-0.7, 0.7); this.range = S.rng.range(3.1, 4.2);
  }
  /** what they are looking at stays the way it is */
  holds(t) { const dx = t.x - this.x, dz = t.z - this.z; return this.aims && Math.hypot(dx, dz) < 9 && Math.abs(wrap(Math.atan2(dx, dz) - this.yaw)) < 0.5; }
  step(dt) {
    const S = this.S, you = this.target === 'you', t = you ? S : this.target;
    this.flash = Math.max(0, this.flash - dt * 5);
    if (!you && t.spot?.t !== t) { this.pick(); return; }                   // it turned into something else before they got there
    const dx = t.x - this.x, dz = t.z - this.z, d = Math.hypot(dx, dz), face = Math.atan2(dx, dz);
    if (!this.aims && (d > this.range + 0.3 || d < 2.2) && S.time < this.until) {
      const a = Math.atan2(this.x - t.x, this.z - t.z) + this.side * 0.4, gx = t.x + Math.sin(a) * this.range, gz = t.z + Math.cos(a) * this.range, ex = gx - this.x, ez = gz - this.z, e = Math.hypot(ex, ez) || 1, v = 1.7 * dt;
      this.walks = true;
      this.x += ex / e * Math.min(v, e); this.z += ez / e * Math.min(v, e);
      for (const o of S.all()) { if (o === this || !o.solid) continue; const px = this.x - o.x, pz = this.z - o.z, q = Math.hypot(px, pz), r = o.solid + 0.4; if (q < r && q > 0.01) { this.x = o.x + px / q * r + pz / q * v * 0.8; this.z = o.z + pz / q * r - px / q * v * 0.8; } }
      const R = (S.level.radius || 15) - 0.5, l = Math.hypot(this.x, this.z);
      if (l > R) { this.x *= R / l; this.z *= R / l; }
      this.yaw += wrap(Math.atan2(ex, ez) - this.yaw) * Math.min(1, dt * 5);
      return;
    }
    this.walks = false;
    this.yaw += wrap(face - this.yaw) * Math.min(1, dt * 6);
    if (!this.aims && Math.abs(wrap(face - this.yaw)) < 0.12) { this.aims = true; this.until = S.time + 4.2; }
    if (this.aims && !this.shot && S.time > this.until - 1.7) { this.shot = true; this.flash = 1; S.events.push({ type: 'snap', t: this }); }
    if (S.time > this.until) this.pick();
  }
}

/** somebody who is going away. Walk towards them and they are further off; stand still and they turn round and wave */
class Leaver {
  constructor(S, o) { Object.assign(this, { S, uid: uid++, kind: o.kind, color: o.color, actor: true, x: o.x, z: o.z, y: 0, k: S.size(o.kind), yaw: Math.atan2(S.x - o.x, S.z - o.z), phase: 1, solid: 0, points: 1, light: 'green', visible: false, sees: false, fresh: true, gone: 0, seen: 0, walks: false, flash: 0, born: 0, far: o.far || 13, most: o.most || 32 }); }
  holds() { return false; }
  step(dt) {
    const S = this.S, dx = this.x - S.x, dz = this.z - S.z, d = Math.hypot(dx, dz) || 1, out = Math.hypot(this.x, this.z);
    this.walks = d < this.far + (this.walks ? 1.2 : 0) && out < this.most;
    if (this.walks) { const v = Math.min(3.4, 1.2 + (this.far + 1.2 - d) * 1.6) * dt; this.x += dx / d * v * 0.35; this.z -= v; }
    const face = this.walks ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz);
    this.yaw += wrap(face - this.yaw) * Math.min(1, dt * 3);
  }
}

/** something that wanders about and won't be kept in the picture easily */
class Roamer {
  constructor(S, o) { Object.assign(this, { S, uid: uid++, kind: o.kind, color: o.color, actor: true, x: o.x, z: o.z, y: 0, k: S.size(o.kind, o.s || 1), yaw: 0, phase: 1, solid: 0.4, points: 1, light: 'green', visible: false, sees: false, fresh: true, gone: 0, seen: 0, walks: true, flash: 0, born: 0, held: 0, at: 0, speed: o.speed || 1.9 }); this.aim(); }
  holds() { return false; }
  /** somewhere else, on this side or the other */
  aim() { const S = this.S, a = Math.atan2(this.x - S.x, S.z - this.z) + (S.rng.chance(0.5) ? 1 : -1) * S.rng.range(0.5, 1.5), d = S.rng.range(3.6, 7), R = (S.level.radius || 13) - 1.5; let x = S.x + Math.sin(a) * d, z = S.z - Math.cos(a) * d; const l = Math.hypot(x, z); if (l > R) { x *= R / l; z *= R / l; } this.goal = [x, z]; this.at = S.time + S.rng.range(1.6, 3.2); this.v = this.speed * S.rng.range(0.7, 1.35); }
  step(dt) {
    const S = this.S, o = this.o, dx = this.goal[0] - this.x, dz = this.goal[1] - this.z, d = Math.hypot(dx, dz);
    if (d < 0.3 || S.time > this.at) this.aim();
    if (d > 0.05) { this.x += dx / d * this.v * dt; this.z += dz / d * this.v * dt; }
    for (const p of S.props) { if (!p.solid) continue; const px = this.x - p.x, pz = this.z - p.z, q = Math.hypot(px, pz), r = p.solid + 0.5; if (q < r && q > 0.01) { this.x = p.x + px / q * r; this.z = p.z + pz / q * r; } }
    const near = Math.hypot(this.x - S.x, this.z - S.z); if (near < 2) { this.x = S.x + (this.x - S.x) / near * 2; this.z = S.z + (this.z - S.z) / near * 2; }
    this.yaw += wrap(Math.atan2(S.x - this.x, S.z - this.z) - this.yaw) * Math.min(1, dt * 5);
    const on = o && o.in > 0.8 && Math.abs(o.X) < 0.5 && Math.abs(o.Y) < 0.75 && o.open > 0.5;
    this.held = on ? this.held + dt : Math.max(0, this.held - dt * 2.5);
  }
}

export { wrap };
