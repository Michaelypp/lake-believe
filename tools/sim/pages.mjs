// Can every photograph in the story be taken, on a wide screen and on an upright phone?
//   node tools/sim/pages.mjs [page id] [--json file]
import fs from 'fs';
import { PAGES, pageFor } from '../../src/core/story.js';
import { ASKS } from '../../src/core/asks.js';
import { Walk } from '../../src/core/walk.js';
import { Rng } from '../../src/core/rng.js';
import { MESH_INFO } from '../../src/gfx/meshes.js';
import { sunOf } from './solve.mjs';

const DEG = Math.PI / 180, SHAPES = { wide: [1.78, 76], square: [1, 60], phone: [0.47, 42.4] };
const KEPT = [['elephant', 'blue'], ['phone', 'white'], ['cake', 'red']];

/** fill the places with what a request needs and look for somewhere to stand */
export function solvePage(i, k, [aspect, fov], { tries = 60000, seed = 1, answer = null, enough = 300 } = {}) {
  const L = pageFor(i, { kept: KEPT, answer }), rng = new Rng(seed), S = new Walk(L, { rng, info: MESH_INFO, aspect, hfov: fov * DEG, sun: sunOf(L) });
  const q = L.asks[k], R = L.radius - 0.3;
  let ask = { ...q, i: k }, hits = 0, best = null, n = 0;
  for (let j = 0; j < k; j++) { S.asks[j].done = true; }
  if (i === 3 && k > 0) for (const p of S.props) if (p.sinks) p.sunk = p.sinks;
  if (L.id === 'shore' && k === 1) L.after[0](S);
  if (q.is === 'wish') {
    L.after[0](S);
    for (let i = 0; i < 2; i++) {
      S.step(0.2, { yaw: Math.PI }); S.step(0.2, { yaw: 0 }); S.step(0.05, { yaw: 0 });
    }
  }
  if (q.is === 'pack') for (let j = 0; j < k; j++) {
    const t = S.spots[j].t;
    L.after[j](S, [{ t, kind: t.kind, color: t.color }]);
  }
  if (L.id === 'chair') L.after[0](S);
  if (q.is === 'portrait') S.step(1 / 60, { yaw: Math.PI });
  if (L.id === 'broadcast' && k === 2) S.step(1 / 60, { yaw: Math.PI });
  if (L.fogs) S.sight = L.fogs[k];
  const set = S.spots.length;
  for (; n < tries; n++) {
    if (n % 40 === 0 && L.id !== 'shore') {
      S.spots.length = set;
      for (const s of S.spots) if (!s.first && !s.still && s.fate !== 'grow') S.make(s, S.draw(s));
      const free = S.spots.filter((s) => !s.first && !s.still && s.fate !== 'grow').sort(() => rng.next() - 0.5), put = (kind) => { const s = free.pop(); if (s) S.make(s, [kind, L.tint?.[kind] || 'red']); return s; };
      for (const s of S.spots) if (s.fate === 'grow') { s.age = q.is === 'size' && q.b === 'cat' ? rng.int(3) : rng.int(5); if (q.is === 'none' && rng.chance(0.5)) { s.t = null; s.empty = true; } else { s.empty = false; S.make(s, ['kid', 'yellow']); } }
      if (q.is === 'each') { for (const s of S.spots) if (s.first) S.make(s, ['rabbit', 'white']); for (const [x, z] of L.seats.slice(1, 3 + (n / 40) % 2)) { const r = { x, z, s: 1, t: null, last: null }; S.spots.push(r); S.make(r, ['rabbit', rng.pick(['red', 'yellow', 'blue'])]); } }
      if (q.is === 'last') { S.phase = 'leave'; for (const s of S.spots) if (s.first) S.make(s, ['rabbit', 'white']); }
      if (q.kind === 'rabbit' && q.is !== 'last' || q.a === 'rabbit' && q.is === 'on') put('rabbit');
      for (const w of ASKS[q.is].wants?.(q, S) || []) if (w.kind && L.pool.some((x) => (Array.isArray(x) ? x[0] : x) === w.kind)) for (let j = 0; j < (q.n || 1); j++) put(w.kind);
      if (S.spots.some((s) => s.t)) for (const s of S.spots) if (s.t) { s.t.visible = s.t.sees = true; }
    }
    const all = [...S.all()], b = q.b && all.filter((t) => t.kind === q.b), a = q.a && all.filter((t) => t.kind === q.a);
    if (b?.length && rng.chance(0.85) && (q.is === 'sun' || a?.length)) {
      const c = rng.pick(b), o = q.is === 'sun' ? { x: c.x + Math.sin(S.sun.az) * 50, z: c.z - Math.cos(S.sun.az) * 50 } : rng.pick(a), front = q.is === 'face', m = front ? o : c, f = front ? c : o;      // in line with the two that should meet
      const h = q.is === 'hook' ? { x: c.x + 2.1 * c.k * Math.cos(c.yaw), z: c.z - 2.1 * c.k * Math.sin(c.yaw) } : m, dx = h.x - f.x, dz = h.z - f.z, l = Math.hypot(dx, dz) || 1, d = 0.9 + rng.next() * 9;
      S.x = h.x + dx / l * d + rng.range(-0.25, 0.25); S.z = h.z + dz / l * d + rng.range(-0.25, 0.25); S.yaw = Math.atan2(h.x - S.x, -(h.z - S.z)) + rng.range(-0.2, 0.2);
    } else if (q.is === 'each') { S.x = rng.range(-2, 2); S.z = rng.range(4, R); S.yaw = Math.atan2(-S.x, S.z + 2) + rng.range(-0.3, 0.3); } else { const r = Math.sqrt(rng.next()) * R, w = rng.next() * 6.283; S.x = Math.cos(w) * r; S.z = Math.sin(w) * r; S.yaw = rng.next() * 6.283; }
    S.pitch = q.is === 'mirror' ? rng.range(-1.1, -0.2) : q.is === 'hook' || q.is === 'both' ? rng.range(-0.5, 0.1) : rng.chance(0.4) ? rng.range(-0.1, 0.12) : rng.range(-0.6, 0.45);
    for (const c of S.actors) if (c.far) { c.x = 0.6; c.z = Math.min(-11, S.z - c.far); }
    if (Math.hypot(S.x, S.z) > R || [...S.all()].some((t) => t.solid && Math.hypot(t.x - S.x, t.z - S.z) < t.solid + 0.33)) continue;
    if (q.is === 'smile') { S.pose = 0; L.tide(S, 3.1); }
    const who = ASKS[q.is].test(ask, S.frame(), S);
    if (!who || (q.is === 'answer' && answer && who.answer !== answer)) continue;
    hits++;
    let mid = who.length ? Math.max(...who.map((o) => Math.hypot(o.X, o.Y))) : 0;
    if (!best || mid < best.mid) for (const [a, b, c] of [[0.05, 0, 0], [-0.05, 0, 0], [0, 0.05, 0], [0, -0.05, 0], [0, 0, 0.05], [0, 0, -0.05]]) { const was = [S.x, S.yaw, S.pitch]; S.x += c; S.yaw += a; S.pitch += b; if (!ASKS[q.is].test(ask, S.frame(), S)) mid += 1; [S.x, S.yaw, S.pitch] = was; }      // a place that leaves some room makes a better example
    if (!best || mid < best.mid) best = { mid, page: i, ask: k, x: S.x, z: S.z, yaw: S.yaw, pitch: S.pitch, things: S.spots.map((s) => s.t && [s.x, s.z, s.t.kind, s.t.color, s.t.yaw, s.t.k]), actors: S.actors.map((t) => [t.x, t.z, t.kind]), aspect, fov };
    if (hits > enough) { n++; break; }
  }
  return { hits, rate: hits / n, best };
}

if (process.argv[1].endsWith('pages.mjs')) {
  const only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null, out = {};
  let bad = 0;
  for (const [i, L] of PAGES.entries()) {
    if (only && L.id !== only) continue;
    for (const [k, a] of L.asks.entries()) for (const answer of a.is === 'answer' ? Object.keys(a.of) : [null]) {
      const row = [];
      for (const shape in SHAPES) { const r = solvePage(i, k, SHAPES[shape], { seed: 7 + i * 10 + k, answer }); row.push(`${shape} ${(r.rate * 100).toFixed(2)}%`); if (!r.hits) bad++; out[`${L.id}-${k}${answer ? '-' + answer : ''}-${shape}`] = r.best; }
      console.log(`${L.id.padEnd(8)} ${k + 1} ${(answer || JSON.stringify(a)).padEnd(62)} ${row.join('   ')}`);
    }
  }
  const j = process.argv.indexOf('--json');
  if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify(out));
  console.log(bad ? `${bad} without an answer` : 'every photograph in the album can be taken');
}
