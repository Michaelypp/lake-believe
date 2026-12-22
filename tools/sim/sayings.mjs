// The sayings: can every one of them be photographed, on a wide screen and on an upright phone, and how long does it take?
//   node tools/sim/sayings.mjs [id] [--lang en] [--play 8] [--json file]
import fs from 'fs';
import { sayingsIn, sayingFor } from '../../src/core/sayings.js';
import { ASKS } from '../../src/core/asks.js';
import { Walk } from '../../src/core/walk.js';
import { Rng } from '../../src/core/rng.js';
import { MESH_INFO } from '../../src/gfx/meshes.js';
import { sunOf } from './solve.mjs';

const DEG = Math.PI / 180, SHAPES = { wide: [1.78, 76], phone: [0.47, 42.4] };

/** put what is wanted somewhere and look for a place to stand */
export function solveSaying(id, lang, [aspect, fov], { tries = 40000, seed = 1, enough = 200 } = {}) {
  const L = sayingFor(id, lang), rng = new Rng(seed), S = new Walk(L, { rng, info: MESH_INFO, aspect, hfov: fov * DEG, sun: sunOf(L) }), q = L.asks[0], ask = { ...q, i: 0 }, R = L.radius - 0.4;
  let hits = 0, best = null, n = 0;
  for (; n < tries; n++) {
    if (n % 40 === 0) {
      for (const s of S.spots) s.t = null;
      for (const s of S.spots) { const k = S.draw(s); if (!L.unique || ![q.a, q.kind].includes(k[0])) S.make(s, k); }
      const free = rng.shuffle([...S.spots]), put = (kind, color) => { const s = free.pop(), t = S.make(s, [kind, color || L.tint?.[kind] || 'red']); t.visible = t.sees = true; return t; };
      if (q.is === 'born') put('dino').hatched = true;
      if (q.is === 'waited') { const t = put('rabbit', 'white'), b = S.props[0], w = rng.next() * 6.283; t.x = b.x + Math.sin(w) * 0.95; t.z = b.z + Math.cos(w) * 0.95; }
      if (q.is === 'nobody') for (const s of free.slice(0, 5)) S.make(s, ['chair', 'red']);
      if (q.is === 'aboard') for (const k of rng.shuffle(L.pool.map((p) => (Array.isArray(p) ? p[0] : p))).slice(0, 5)) put(k);
      for (const w of ASKS[q.is].wants?.(q, S) || []) if (L.pool.some((p) => (Array.isArray(p) ? p[0] : p) === w.kind)) for (let j = 0; j < (q.a === q.b ? 2 : 1); j++) { const t = put(w.kind, w.color); if (q.is === 'paper') t.pinned = true; if (q.is === 'air') { t.air = true; t.jump = rng.range(0.2, 0.8); } }
      if (q.is === 'paper' && !q.kind) for (const s of S.spots) if (s.t) s.t.pinned = true;
    }
    const all = [...S.all()], c = S.actors[0]?.held !== undefined && S.actors[0];
    if (c) { const a = rng.next() * 6.283, d = rng.range(2, 8); c.x = Math.sin(a) * d; c.z = Math.cos(a) * d; c.held = 99; }
    const kinds = [q.a, q.kind, q.of && 'dino'].filter(Boolean), as = all.filter((t) => kinds.includes(t.kind)), bs = all.filter((t) => t.kind === (q.b || q.over || q.with)), a = as.length && rng.pick(as), b = bs.length && rng.pick(bs);
    const sun = q.is === 'shade' || q.is === 'sunmoon', far = sun ? { x: a.x + Math.sin(S.sun.az) * 50, z: a.z - Math.cos(S.sun.az) * 50 } : q.is === 'face' ? b : a, near = sun ? a : q.is === 'face' ? a : b;
    if (far && near && far !== near && rng.chance(0.8) && ['on', 'face', 'shade', 'hook', 'framed', 'air', 'trio', 'crowd', 'sunmoon'].includes(q.is)) {
      const h = q.is === 'hook' ? { x: near.x + 2.1 * near.k * Math.cos(near.yaw), z: near.z - 2.1 * near.k * Math.sin(near.yaw) } : near, dx = h.x - far.x, dz = h.z - far.z, l = Math.hypot(dx, dz) || 1, d = rng.range(0.9, 11), wide = q.is === 'crowd' || q.is === 'air' || q.is === 'trio' || q.is === 'sunmoon' ? 0.9 : 0.25;
      S.x = h.x + dx / l * d + rng.range(-wide, wide); S.z = h.z + dz / l * d + rng.range(-wide, wide); S.yaw = Math.atan2(h.x - S.x, -(h.z - S.z)) + rng.range(-0.3, 0.3);
    } else { const r = Math.sqrt(rng.next()) * R, w = rng.next() * 6.283, m = b || a; S.x = Math.cos(w) * r; S.z = Math.sin(w) * r; S.yaw = m && rng.chance(0.8) ? Math.atan2(m.x - S.x, -(m.z - S.z)) + rng.range(-0.5, 0.5) : rng.next() * 6.283; }
    S.pitch = q.is === 'mirror' ? rng.range(-1.1, -0.2) : q.is === 'hook' || q.is === 'both' || q.is === 'trio' ? rng.range(-0.5, 0.1) : rng.range(-0.2, 0.25);
    if (Math.hypot(S.x, S.z) > R || all.some((t) => t.solid && t.y < 0.8 && Math.hypot(t.x - S.x, t.z - S.z) < t.solid + 0.33)) continue;
    const who = ASKS[q.is].test(ask, S.frame(), S);
    if (!who) continue;
    hits++;
    let mid = who.length ? Math.max(...who.map((o) => Math.hypot(o.X, o.Y))) - Math.min(0.5, ...who.filter((o) => !o.sun).map((o) => o.h)) : 0;
    if (!best || mid < best.mid) for (const [a, b, x, z] of [[0.04, 0, 0, 0], [-0.04, 0, 0, 0], [0, 0.03, 0, 0], [0, -0.03, 0, 0], [0, 0, 0.06, 0], [0, 0, -0.06, 0], [0, 0, 0, 0.06], [0, 0, 0, -0.06]]) { const was = [S.x, S.z, S.yaw, S.pitch]; S.yaw += a; S.pitch += b; S.x += x; S.z += z; if (!ASKS[q.is].test(ask, S.frame(), S)) mid += 0.4; [S.x, S.z, S.yaw, S.pitch] = was; }      // a place that leaves some room makes a better example
    if (!best || mid < best.mid) best = { mid, id, lang, x: S.x, z: S.z, yaw: S.yaw, pitch: S.pitch, things: S.spots.map((s) => s.t && [s.t.x, s.t.z, s.t.kind, s.t.color, s.t.yaw, s.t.k, s.t.pinned, s.t.air ? s.t.jump : 0, !!s.t.hatched]), actors: S.actors.map((t) => [t.x, t.z]), aspect };
    if (hits > enough) { n++; break; }
  }
  return { hits, rate: hits / n, best };
}

if (process.argv[1].endsWith('sayings.mjs')) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, only = process.argv[2]?.startsWith('--') ? null : process.argv[2], out = {}, runs = +arg('play', 0);
  const { Casual } = runs ? await import('./casual.mjs') : {}, { Player } = runs ? await import('./onfoot.mjs') : {}, mid = (l) => [...l].sort((x, y) => x - y)[l.length >> 1];
  let bad = 0;
  for (const lang of arg('lang', null) ? [arg('lang')] : ['zh', 'en']) for (const id of sayingsIn(lang)) {
    if (only && id !== only) continue;
    const row = [];
    for (const shape in SHAPES) { const r = solveSaying(id, lang, SHAPES[shape], { seed: 5 }); row.push(`${shape} ${(r.rate * 100).toFixed(2)}%`.padEnd(13)); if (!r.hits) bad++; out[`${lang}-${id}-${shape}`] = r.best; }
    for (const [name, P] of runs ? [['plan', Player], ['casual', Casual]] : []) for (const [shape, [aspect]] of Object.entries(SHAPES)) {
      const rs = []; for (let i = 1; i <= runs; i++) rs.push(new P(sayingFor(id, lang), i * 19 + 3, aspect).play());
      const ok = rs.filter((r) => r.all || r.done); row.push(`${name} ${shape[0]} ${ok.length}/${runs} ${ok.length ? Math.round(mid(ok.map((r) => r.secs))) + 's' : '-'}`.padEnd(20));
    }
    console.log(`${lang} ${id.padEnd(8)} ${row.join(' ')}`);
  }
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(out));
  console.log(bad ? `${bad} without an answer` : 'every saying can be photographed');
}
