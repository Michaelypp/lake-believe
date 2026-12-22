// Where in the album can the thing that is asked for stand, so that the photograph works from somewhere?
//   node tools/sim/spots.mjs [page id]     per thousand tries, wide / phone; a spot with 0 is no good
import { STORY, pageFor } from '../../src/core/story.js';
import { ASKS } from '../../src/core/asks.js';
import { Walk } from '../../src/core/walk.js';
import { Rng } from '../../src/core/rng.js';
import { MESH_INFO } from '../../src/gfx/meshes.js';
import { sunOf } from './solve.mjs';
const DEG = Math.PI / 180;
export function rate(i, k, kind, at, [aspect, fov], tries = 6000, seed = 3) {
  const L = pageFor(i), rng = new Rng(seed), q = L.asks[k], S = new Walk(L, { rng, info: MESH_INFO, aspect, hfov: fov * DEG, sun: sunOf(L) }), R = L.radius - 0.4;
  if (L.id === 'chair') L.after[0](S);
  if (L.id === 'water') for (const p of S.props) if (p.sinks) p.sunk = p.sinks;
  S.spots.forEach((s, j) => { if (j === at) S.make(s, [kind, L.tint?.[kind] || 'red']); else if (!s.still) { s.t = null; s.empty = true; } });
  const t = S.spots[at].t;
  let hits = 0;
  for (let n = 0; n < tries; n++) {
    const bs = q.b && [...S.all()].filter((p) => p.kind === q.b && p !== t), b = bs?.length && rng.pick(bs);
    if (b && q.is !== 'size') {
      const front = q.is === 'face', hand = q.b === 'boy' ? 0.405 * b.k : q.is === 'hook' ? 2.1 * b.k : 0, near = front ? t : { x: b.x + hand * Math.cos(b.yaw), z: b.z - hand * Math.sin(b.yaw) }, far = front ? b : t, dx = near.x - far.x, dz = near.z - far.z, l = Math.hypot(dx, dz) || 1, d = rng.range(0.9, 12);
      S.x = near.x + dx / l * d + rng.range(-0.2, 0.2); S.z = near.z + dz / l * d + rng.range(-0.2, 0.2); S.yaw = Math.atan2(near.x - S.x, -(near.z - S.z)) + rng.range(-0.15, 0.15);
    } else { const r = Math.sqrt(rng.next()) * R, w = rng.next() * 6.283; S.x = Math.cos(w) * r; S.z = Math.sin(w) * r; S.yaw = Math.atan2(t.x - S.x, -(t.z - S.z)) + rng.range(-0.5, 0.5); }
    S.pitch = q.is === 'hook' || q.is === 'both' ? rng.range(-0.5, 0.1) : rng.range(-0.25, 0.3);
    for (const c of S.actors) if (c.far) { c.x = 0.6; c.z = Math.min(-11, S.z - c.far); }
    if (Math.hypot(S.x, S.z) > R || [...S.all()].some((o) => o.solid && Math.hypot(o.x - S.x, o.z - S.z) < o.solid + 0.36)) continue;
    if (ASKS[q.is].test({ ...q, i: k }, S.frame(), S)) hits++;
  }
  return hits / tries * 1000;
}
if (process.argv[1].endsWith('spots.mjs')) for (const [i, L] of STORY.entries()) {
  if (process.argv[2] && L.id !== process.argv[2]) continue;
  for (const [k, q] of L.asks.entries()) {
    const kind = q.is === 'size' && q.b === 'cat' && q.a !== 'kid' ? 'cat' : q.is === 'size' || q.is === 'none' ? null : q.a || q.kind;
    if (!kind || !L.pool.some((p) => (Array.isArray(p) ? p[0] : p) === kind)) continue;
    const S = new Walk(pageFor(i), { rng: new Rng(1), info: MESH_INFO, sun: sunOf(L) }); if (L.id === 'chair') L.after[0](S);
    console.log(L.id, k + 1, kind, S.spots.map((s, j) => (s.still || s.first ? '' : `[${s.x},${s.z}] ${rate(i, k, kind, j, [1.78, 76]).toFixed(0)}/${rate(i, k, kind, j, [0.47, 42.4]).toFixed(0)}`)).filter(Boolean).join('  '));
  }
}
