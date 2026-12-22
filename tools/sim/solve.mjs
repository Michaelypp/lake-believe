// Can every request on every slip be answered, on a wide screen and on an upright phone?
//   node tools/sim/solve.mjs [level id] [--json file]     prints how many of the tried places work, and an example
import fs from 'fs';
import { LEVELS, levelFor } from '../../src/core/levels.js';
import { ASKS } from '../../src/core/asks.js';
import { Walk } from '../../src/core/walk.js';
import { Rng } from '../../src/core/rng.js';
import { MESH_INFO } from '../../src/gfx/meshes.js';
import { skyAt } from '../../src/gfx/sky.js';

const DEG = Math.PI / 180, SHAPES = { wide: [1.78, 76], square: [1, 60], phone: [0.47, 42.4] };
export const sunOf = (L, t = L.sky[1]) => { const s = skyAt(L.sky[0] === 'fog' ? 'mon' : L.sky[0], t, { azimuth: L.sky[3] * DEG }), d = s.uSunDir; return { az: Math.atan2(d[0], -d[2]), el: Math.asin(d[1]), size: s.uSunSize }; };

/** fill the places with what a request needs and look for somewhere to stand */
export function solve(L, ask, [aspect, fov], { tries = 60000, seed = 1 } = {}) {
  const rng = new Rng(seed), S = new Walk({ ...L, spots: [...L.spots, ...(L.later || [])], steps: false }, { rng, info: MESH_INFO, aspect, hfov: fov * DEG, sun: sunOf(L) });
  const R = L.radius - 0.3;
  let hits = 0, best = null, n = 0;
  for (; n < tries; n++) {
    if (n % 40 === 0) {                                            // a new lake
      S.asks = [{ ...ask, done: false }];
      S.spots.length = L.spots.length + (L.later || []).length;
      for (const s of S.spots) S.make(s, S.draw(s));
      const need = (ASKS[ask.is].wants?.(ask, S) || []).filter(Boolean), m = ask.is === 'count' || ask.is === 'air' || ask.is === 'mirror' ? ask.n || 1 : 1, free = [...S.spots].sort(() => rng.next() - 0.5);
      if (ask.is === 'alike') for (let i = 0; i < ask.n; i++) S.make(free[i], ['cat', 'red']);
      else if (ask.is === 'row') { const a = free.slice(0, need.length).sort((p, q) => p.x - q.x); a.forEach((s, i) => { const [k, c] = S.draw(s); S.make(s, [need[i].kind || k, need[i].color || c]); }); } else for (const w of need) for (let i = 0; i < m && free.length; i++) { const s = free.pop(), [k, c] = S.draw(s); S.make(s, [w.kind || k, w.color || c]); }
      if (ask.is === 'count' && !need.length) for (const s of S.spots) S.make(s, S.draw(s));
      if (L.breeds && ask.kind === 'rabbit') for (let i = 0; i < (ask.is === 'none' ? 24 : ask.n * 2); i++) { const r = S.spots.find((s) => s.t.kind === 'rabbit'); if (r) { r.t.bred = -9; for (const s of S.spots) if (s.t.kind === 'rabbit') s.t.bred = -9; S.yaw = rng.next() * 6.28; S.breed(r.t); } }
      for (const s of S.spots) if (s.t.kind === 'whale') { s.t.air = ask.is === 'air'; s.t.jump = 0.5; s.t.visible = true; }
      if (ask.is === 'someone') { const a = S.put(['photographer', rng.range(-5, 5), rng.range(-5, 5)]); a.actor = true; a.prop = false; a.aims = true; a.target = ask.kind ? S.spots.find((s) => s.t.kind === ask.kind)?.t : 'you'; S.actors = [a]; }
    }
    // stand somewhere: anywhere, or in line with two things that should meet
    const b = ask.b && S.props.filter((p) => p.kind === ask.b)[0], a = ask.a && S.spots.map((s) => s.t).filter((t) => t.kind === ask.a);
    if (b && rng.chance(0.85) && (ask.is === 'sun' || (a && a.length))) {
      const q = ask.is === 'sun' ? { x: b.x + Math.sin(S.sun.az) * 50, z: b.z - Math.cos(S.sun.az) * 50 } : rng.pick(a), dx = b.x - q.x, dz = b.z - q.z, l = Math.hypot(dx, dz) || 1, d = 0.9 + rng.next() * 9;
      S.x = b.x + dx / l * d + rng.range(-0.25, 0.25); S.z = b.z + dz / l * d + rng.range(-0.25, 0.25); S.yaw = Math.atan2(b.x - S.x, -(b.z - S.z)) + rng.range(-0.2, 0.2);
    } else { const r = Math.sqrt(rng.next()) * R, w = rng.next() * 6.283; S.x = Math.cos(w) * r; S.z = Math.sin(w) * r; S.yaw = rng.next() * 6.283; }
    S.pitch = ask.is === 'mirror' ? rng.range(-1.1, -0.2) : rng.chance(0.4) ? rng.range(-0.1, 0.12) : rng.range(-0.6, 0.45);
    if (Math.hypot(S.x, S.z) > R || [...S.all()].some((t) => t.solid && Math.hypot(t.x - S.x, t.z - S.z) < t.solid + 0.33)) continue;
    const who = ASKS[ask.is].test(ask, S.frame(), S);
    if (!who) continue;
    hits++;
    const mid = who.length ? Math.max(...who.map((o) => Math.hypot(o.X, o.Y))) : 0;
    if (!best || mid < best.mid) best = { mid, x: S.x, z: S.z, yaw: S.yaw, pitch: S.pitch, things: S.spots.map((s) => [s.x, s.z, s.t.kind, s.t.color, s.t.yaw, s.t.k]), actors: S.actors.map((t) => [t.x, t.z, t.kind]), aspect, fov };
    if (hits > 400) { n++; break; }
  }
  return { hits, rate: hits / n, best };
}

if (process.argv[1].endsWith('solve.mjs')) {
  const only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null, out = {};
  let bad = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    const L = levelFor(i, 'zh');
    if (only && L.id !== only) continue;
    for (const [k, a] of L.asks.entries()) {
      const row = [];
      for (const shape in SHAPES) { const r = solve(L, a, SHAPES[shape], { seed: 7 + i * 10 + k }); row.push(`${shape} ${(r.rate * 100).toFixed(2)}%`); if (!r.hits) bad++; out[`${L.id}-${k}-${shape}`] = r.best; }
      console.log(`${L.id.padEnd(9)} ${k + 1} ${JSON.stringify(a).padEnd(62)} ${row.join('   ')}`);
    }
  }
  const j = process.argv.indexOf('--json');
  if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify(out));
  console.log(bad ? `${bad} without an answer` : 'every request can be answered');
}
