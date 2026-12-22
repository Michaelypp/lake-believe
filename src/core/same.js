// Take the same picture. A photograph becomes a short code, the code becomes a place on the lake with that
// photograph to match, and two photographs can be compared. Every day there is one for everybody.
import { KINDS, COLORS, BASICS } from './kinds.js';
import { LEVELS, levelFor } from './levels.js';
import { Walk, SEAT, fovFor } from './walk.js';
import { ASKS } from './asks.js';
import { HOLIDAYS, holiday } from './daily.js';
import { Rng } from './rng.js';

const DEG = Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** from here on two photographs count as the same */
export const ENOUGH = 0.8;

/* places ------------------------------------------------------------------------------------ */
const SKIES = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'], SCENERY = ['house', 'boat', 'stairs', 'tree', 'column', 'column', 'frame', 'palm', 'tree', 'plinth'];

/** a piece of lake that nobody laid out. The same number always gives the same place */
export function wild(seed) {
  const R = new Rng('wild-' + seed), at = [];
  const spot = (gap) => {
    for (let i = 0; i < 200; i++) {
      const a = R.next() * 6.283, r = R.next() ** 0.62 * 17, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x, z - 8) > 3.4 && at.every((p) => Math.hypot(p[0] - x, p[1] - z) > gap)) { at.push([x, z]); return [x, z]; }
    }
    return null;
  };
  const props = SCENERY.map((kind) => { const p = spot(3.7), color = kind === 'column' ? 'white' : R.pick(COLORS), turn = R.next() * 360; return p && [kind, p[0], p[1], { color, turn }]; }).filter(Boolean);
  return { id: 'free', sky: [R.pick(SKIES), 0.62, 0.62, R.next() * 360], start: [0, 8, 0], radius: 19, props, spots: Array.from({ length: 24 }, () => spot(2.3)).filter(Boolean), asks: [] };
}

/** the place a photograph was taken in, without the tricks it may have played there */
function place(world) {
  if (world.level === undefined) return wild(world.seed);
  const L = levelFor(world.level, 'zh');
  return { id: L.id, sky: L.sky, start: L.start, radius: L.radius, props: L.props, spots: [...L.spots, ...(L.later || [])].map((s) => [s[0], s[1]]), fog: L.fog, sight: L.sight, upside: L.upside, night: L.night, clear: L.clear, asks: [] };
}

/* codes ---------------------------------------------------------------------------------------- */
export const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const N = 62;
const LIST = Object.keys(KINDS), LETTERS = ['zh0', 'zh1', 'zh2', 'enL', 'enA', 'enK', 'enE'];      // new kinds go at the end of their list; letters are counted from the other side
const kindTo = (k) => { const i = LIST.indexOf(k), j = LETTERS.indexOf(k); return i >= 0 ? ABC[i] : j >= 0 ? ABC[N - 1 - j] : null; };
const kindFrom = (c) => { const i = ABC.indexOf(c); return LIST[i] || LETTERS[N - 1 - i] || null; };
const LAMPS = ['red', 'green', 'yellow'];
/** a number between lo and hi in n letters */
export const put = (v, lo, hi, n = 2) => { let k = Math.round(clamp((v - lo) / (hi - lo)) * (N ** n - 1)), s = ''; for (let i = 0; i < n; i++) { s = ABC[k % N] + s; k = Math.floor(k / N); } return s; };
export const get = (s, lo, hi) => lo + (hi - lo) * [...s].reduce((k, c) => k * N + ABC.indexOf(c), 0) / (N ** s.length - 1);
export const turn = (a) => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };

export function encode(d) {
  const w = d.world.level === undefined ? 'w' + d.world.seed.toString(36) : 'l' + d.world.level.toString(36), c = d.cam;
  const things = d.things.slice(0, 12).map((t) => kindTo(t.kind) && put(t.x, -25, 25) + put(t.z, -25, 25) + kindTo(t.kind) + ABC[COLORS.indexOf(t.color)] + put(turn(t.yaw), -Math.PI, Math.PI) + put(t.s, 0.4, 1.8, 1) + (t.kind === 'whale' ? put(t.jump || 0, 0, 1, 1) : t.kind === 'signal' ? ABC[LAMPS.indexOf(t.light)] : t.points < 0 ? '1' : '0')).filter(Boolean).join('');
  return `s-${w}-${put(d.t, 0, 1.3) + put(c.x, -25, 25) + put(c.z, -25, 25) + put(turn(c.yaw), -Math.PI, Math.PI) + put(c.pitch, -1.3, 1.3) + put(d.aspect, 0.3, 3) + put(d.zoom || 1, 1, 2.6, 1)}-${things}`;
}
export function decode(hash) {
  const m = /^#?s-([wl])([0-9a-z]{1,8})-([0-9a-zA-Z]{13})-((?:[0-9a-zA-Z]{10}){0,12})$/.exec(hash || '');
  if (!m) return null;
  const n = parseInt(m[2], 36), h = m[3], world = m[1] === 'w' ? { seed: n } : { level: n };
  if (world.level !== undefined && !LEVELS[n]) return null;
  const things = (m[4].match(/.{10}/g) || []).map((q) => { const kind = kindFrom(q[4]), color = COLORS[ABC.indexOf(q[5])], e = q[9]; return kind && color && { x: get(q.slice(0, 2), -25, 25), z: get(q.slice(2, 4), -25, 25), kind, color, yaw: get(q.slice(6, 8), -Math.PI, Math.PI), s: get(q[8], 0.4, 1.8), jump: kind === 'whale' ? get(e, 0, 1) : 0, light: kind === 'signal' ? LAMPS[ABC.indexOf(e)] || 'green' : 'green', points: e === '1' && kind !== 'whale' && kind !== 'signal' ? -1 : 1 }; });
  if (things.some((t) => !t)) return null;
  return { world, t: get(h.slice(0, 2), 0, 1.3), cam: { x: get(h.slice(2, 4), -25, 25), z: get(h.slice(4, 6), -25, 25), yaw: get(h.slice(6, 8), -Math.PI, Math.PI), pitch: get(h.slice(8, 10), -1.3, 1.3) }, aspect: get(h.slice(10, 12), 0.3, 3), zoom: get(h[12], 1, 2.6), things };
}

/** what a photograph taken now would need to be taken again; null if there is nothing on it */
export function note(S, world, t) {
  const v = S.frame().filter((o) => !o.prop && !o.t.actor && o.in > 0.12 && o.open > 0.15 && kindTo(o.kind)).sort((a, b) => b.w * b.h * b.in - a.w * a.h * a.in).slice(0, 12);
  const q = study(S);
  if (!q.toys.length && !q.props.length) return null;
  return { world, t, cam: { x: S.x, z: S.z, yaw: S.yaw, pitch: S.pitch }, aspect: S.aspect, zoom: S.zoom || 1, things: v.map(({ t: o }) => ({ x: o.x, z: o.z, kind: o.kind, color: o.color, yaw: o.yaw, s: o.k / S.size(o.kind), jump: o.air ? o.jump : 0, light: o.light, points: o.points })) };
}

/* the photograph to match ----------------------------------------------------------------------- */
/** the place, with things of the photograph likely to turn up again */
export function sameLevel(d) {
  const P = place(d.world), kinds = [...new Set(d.things.map((t) => t.kind))], R = new Rng('pool-' + d.things.length + kinds.join()), more = R.shuffle(BASICS.filter((k) => !kinds.includes(k))).slice(0, 5);
  return { ...P, same: true, sky: [P.sky[0], d.t, d.t, P.sky[3]], pool: [...kinds.map((k) => [k, 1.5]), ...more], asks: [{ is: 'same', view: null }] };
}

/** put the lake back the way it was when the photograph was taken, and the camera with it */
export function recreate(S, d) {
  for (const s of S.spots) s.t = null;
  for (const q of d.things) {
    let s = S.spots.find((p) => Math.hypot(p.x - q.x, p.z - q.z) < 0.3 && !p.t);
    if (!s) S.spots.push((s = { x: q.x, z: q.z, s: q.s, t: null, last: null }));
    S.make(s, [q.kind, q.color], { yaw: q.yaw, k: S.size(q.kind, q.s), air: q.jump > 0, jump: q.jump, light: q.light, points: q.points, fresh: false, visible: true });
  }
  Object.assign(S, { x: d.cam.x, z: d.cam.z, yaw: d.cam.yaw, pitch: d.cam.pitch });
  S.lens = null; S.zoom = d.zoom || 1; S.setView(d.aspect, fovFor(d.aspect));
}
/** and let it go again: S is somewhere else, other things are about, and the photograph is what is asked for */
export function forget(S, view, shape) {
  const L = S.level, from = (p) => [Math.atan2(p.x - S.x, S.z - p.z), Math.hypot(p.x - S.x, p.z - S.z)], ends = view.toys.map((q) => from(q.spot));
  // nothing may turn up where you have to stand, in front of what has to be seen, or where the photograph shows only water
  const c = S.camera(), wet = (s) => { const p = S.project(c, s.x, 0.7, s.z); return !s.t && p[2] > 0.3 && Math.abs(p[0]) < 1.06 && Math.abs(p[1]) < 1.2; };
  S.spots = S.spots.filter((s) => { if (view.toys.some((q) => q.spot === s)) return true; const [a, d] = from(s); return d > 1.5 && !wet(s) && !ends.some(([b, e]) => d < e + 0.4 && Math.abs(turn(a - b)) < Math.atan2(1, d) + Math.atan2(0.5, e)); });
  for (const s of S.spots) { const q = view.toys.find((p) => p.spot === s); s.due = q ? [q.kind, q.color, q.yaw] : null; }
  Object.assign(S, { x: L.start[0], z: L.start[1], yaw: L.start[2] * DEG, pitch: 0 });
  S.zoom = 1; S.lens = { tx: view.tx, ty: view.tx / view.aspect }; S.setView(...shape);
  S.asks[0].view = view;
  S.deal(true);
}

/** what matters on a photograph: up to four things and up to four pieces of scenery, measured the same way for every screen */
export function study(S, v = S.frame()) {
  const big = (o) => Math.min(1, o.w) * Math.min(1, o.h * S.aspect ** -0.5) * o.in * (o.clear ?? o.open) * (1.3 - 0.5 * Math.min(1, Math.abs(o.X)));
  const pick = (list, n, least) => { const a = list.map((o) => [big(o), o]).sort((p, q) => q[0] - p[0]); return a.filter(([k], i) => i < n && k > a[0][0] * least).map(([, o]) => o).sort((p, q) => p.X - q.X); };
  const as = (o) => ({ kind: o.kind, color: o.color, spot: o.t.spot, yaw: o.t.yaw, at: S.props.indexOf(o.t), X: o.X * S.tx, Y: o.Y * S.ty, h: o.h * S.ty });
  return { tx: S.tx, aspect: S.aspect, toys: pick(v.filter((o) => !o.prop && !o.t.actor && o.in > 0.5 && o.clear > 0.4), 4, 0.1).map(as), props: pick(v.filter((o) => o.prop && o.in > 0.3 && o.open > 0.4), 4, 0.05).map(as) };
}

/** how much a photograph looks like the wanted one, 0 to 1. On a narrower screen it may be smaller, since you have to stand further back */
export function likeness(q, v, S) {
  const pairs = [], missing = [], used = new Set();
  let lost = 0;
  for (const a of q.toys) {
    let best = null;
    for (const o of v) if (!o.prop && !used.has(o) && o.kind === a.kind && o.color === a.color && o.in > 0.45 && (o.clear ?? o.open) > 0.3) { const d = Math.hypot(o.X * S.tx - a.X, o.Y * S.ty - a.Y); if (!best || d < best.d) best = { d, o }; }
    if (best) { used.add(best.o); pairs.push([a, best.o, 1]); } else missing.push(a);
  }
  for (const a of q.props) { const o = v.find((p) => p.t === S.props[a.at]); if (o) pairs.push([a, o, 0.4]); else lost += 0.4; }
  let up = 0, down = 1e-9;
  for (const [a, o, w] of pairs) { const x = o.X * S.tx, y = o.Y * S.ty; up += w * (x * a.X + y * a.Y); down += w * (x * x + y * y); }
  const zoom = clamp(up / down, 1, Math.max(1, q.tx / S.tx));
  let e = lost * 0.35 ** 2, sum = lost;
  for (const [a, o, w] of pairs) { const x = o.X * S.tx * zoom, y = o.Y * S.ty * zoom, h = Math.log(o.h * S.ty * zoom / a.h); e += w * (((x - a.X) ** 2 + (y - a.Y) ** 2) / (q.tx * q.tx) + 0.22 * h * h); sum += w; }
  // which of them stand where they should
  const right = new Set(pairs.filter(([a, o, w]) => w === 1 && (o.t.spot === a.spot || Math.hypot(o.X * S.tx * zoom - a.X, o.Y * S.ty * zoom - a.Y) < 0.12 * q.tx)).map(([a]) => a));
  return { like: sum ? Math.exp(-Math.sqrt(e / sum) / 0.4) : 0, missing, right, who: pairs.filter((p) => p[2] === 1).map((p) => p[1]) };
}

ASKS.same = {
  test(q, v, S) { if (!q.view) return null; const r = likeness(q.view, v, S); return !r.missing.length && r.like >= ENOUGH ? r.who : null; },
  wants: () => [],                    // the right things in the wrong places would be no help: see spot.due
};

/* one for everybody, every day ------------------------------------------------------------------------ */
const NICE = ['cat', 'elephant', 'whale', 'flamingo', 'rabbit', 'owl', 'chair', 'phone', 'cactus', 'goldfish', 'octopus', 'dino', 'snowman', 'egg', 'clock', 'candle', 'cake', 'gift', 'lamp', 'moon', 'hourglass', 'streetlamp', 'tub', 'fridge'];

/** the photograph of day n: tries a few thousand pictures of one place and keeps the best looking one */
export function dailyPicture(n, info) {
  const R = new Rng('picture-' + n), h = HOLIDAYS[holiday(n)], world = { seed: 1e6 + n }, P = wild(world.seed);
  const cast = h ? R.shuffle(h.kinds).slice(0, 3) : R.shuffle(NICE).slice(0, 3).map((k) => [k, R.pick(COLORS)]), count = h ? 3 : R.pick([2, 2, 3]), aspect = 1.24, t = R.pick([0.24, 0.42, 0.6, 0.78, 0.86]);
  const S = new Walk({ ...P, pool: BASICS, gentle: true }, { rng: R, info, aspect, hfov: fovFor(aspect) });
  for (const s of S.spots) s.t = null;
  const stand = R.chance(0.4), seats = S.props.filter((p) => SEAT[p.kind] && p.kind !== 'column' && (stand || p.kind !== 'plinth'));      // the stand is easy, so it mustn't win every day
  let best = null;
  for (let i = 0, good = 0; i < 16000 && good < 50; i++) {
    const many = i > 7000 && !best ? 2 : count;                    // some companies are hard to get into one picture
    if (i % 30 === 0) { for (const s of S.spots) s.t = null; const free = R.shuffle(S.spots); R.shuffle(cast).slice(0, many).forEach(([k, c], j) => { S.make(free[j], [k, c]); }); }
    // stand where one of them lines up with a piece of scenery, or anywhere from which it looks good
    const toys = S.spots.map((s) => s.t).filter(Boolean), a = R.pick(toys), b = R.chance(0.7) ? R.pick(seats) : null, m = b || a, d = R.range(b ? 1.6 : 2.4, 6.5), w = b ? Math.atan2(b.x - a.x, b.z - a.z) + R.range(-0.12, 0.12) : R.next() * 6.283;
    S.x = m.x + Math.sin(w) * d; S.z = m.z + Math.cos(w) * d; S.yaw = Math.atan2(m.x - S.x, S.z - m.z) + R.range(-0.32, 0.32); S.pitch = R.range(-0.08, 0.1);
    if (Math.hypot(S.x, S.z) > P.radius - 1 || [...S.all()].some((o) => o.solid && Math.hypot(o.x - S.x, o.z - S.z) < o.solid + 0.5)) continue;
    for (const o of toys) o.yaw = Math.atan2(S.x - o.x, S.z - o.z) + (Math.abs(Math.round(o.x * 9 + o.z * 5)) % 7 - 3) * 0.09;
    const v = S.frame(), seen = v.filter((o) => !o.prop);
    if (seen.length < many || seen.some((o) => o.in < 0.99 || o.clear < 0.86 || Math.max(o.w, o.h) < 0.13 || Math.max(o.w, o.h) > 0.8)) continue;
    const things = v.filter((o) => o.in > 0.4 && o.open > 0.5), scene = things.filter((o) => o.prop), wide = Math.max(...seen.map((o) => o.x1)) - Math.min(...seen.map((o) => o.x0)), mid = things.reduce((k, o) => k + o.X * o.w * o.h, 0) / things.reduce((k, o) => k + o.w * o.h, 0);
    if (!scene.length || scene.some((o) => o.w > 0.75) || study(S, v).toys.length < many) continue;
    const trick = seats.some((p) => seen.some((o) => ASKS.on.test({ a: o.kind, b: p.kind }, Object.assign(v.filter((q) => q === o || q.t === p), { cam: v.cam }), S))), through = seen.some((o) => ASKS.framed.test({ a: o.kind, fill: 0.2 }, v, S));
    const score = (trick ? 1.5 : 0) + (through ? 1.3 : 0) + Math.min(0.5, Math.max(...seen.map((o) => o.h))) + (wide > 0.5 && wide < 1.5 ? 0.4 : 0) - Math.abs(mid) * 0.8 + Math.min(3, scene.length) * 0.12 + scene.reduce((k, o) => k + (o.in > 0.95 ? 0.1 : -0.05), 0);
    good++;
    if (!best || score > best.score) best = { score, trick, through, d: note(S, world, t) };
  }
  return best && { ...best.d, trick: best.trick || best.through };
}
