// Can the village be finished? Walks into every corner it can reach, tries the camera from there, brings things along
// and walks on.  node tools/sim/village.mjs [--phone] [--map]
import { build, WATER } from '../../src/town/map.js';
import { Town, Solids } from '../../src/town/sim.js';
import { castFor, ASKS, setSpan } from '../../src/town/day1.js';
import { spanSolids } from '../../src/town/stock.js';
import { at, DAY, HOUR } from '../../src/town/paths.js';
import { fovFor } from '../../src/core/walk.js';

export const START = [0.4, 76.4, 4.2, 0], BOUNDS = [-46, 54, -58, 80];      // the village itself. The fields around it would take the walkers an hour
export function world({ phone = false, bounds = BOUNDS } = {}) {
  const T = build(false, false), past = new Solids(T.solids), N = build(true, false);
  setSpan(spanSolids());
  const cast = castFor((x, z, y) => past.floor(x, z, y)), aspect = phone ? 0.47 : 1.78;
  return { make(start = START) { const S = new Town({ solids: new Solids(N.solids), past, day: { length: DAY, from: 0, cast: cast.list, asks: ASKS }, start, water: WATER.now, bounds }); S.setView(aspect, fovFor(aspect)); return S; }, cast, past };
}
const G = 0.6, key = (x, y, z) => `${Math.round(x / G)},${Math.round(z / G)},${Math.round(y / 1.1)}`;
/** everywhere the feet can get from here, with what is held right now. The real walking, a third of a second at a time */
export function reach(S, from) {
  const seen = new Map(), todo = [from]; seen.set(key(...from), from);
  while (todo.length) {
    const [x, y, z] = todo.pop();
    for (let d = 0; d < 8; d++) {
      const yaw = d * Math.PI / 4;
      S.x = x; S.y = y; S.z = z; S.vx = Math.sin(yaw) * 3; S.vz = -Math.cos(yaw) * 3; S.vy = 0; S.climb = null; S.push = 0; S.keep = null; S.safe = [x, y, z];
      const T = d % 2 ? 0.30 : 0.22;
      for (let t = 0; t < T; t += 1 / 30) S.step(1 / 30, { yaw, ahead: 1, pitch: 0 });
      if (S.wall && S.push) for (let i = 0; i < 6 && !S.climb; i++) S.step(1 / 30, { yaw, ahead: 1 });
      for (let i = 0; i < 40 && (S.climb || S.vy); i++) S.step(1 / 30, {});
      const p = [S.x, S.y, S.z], k = key(...p);
      if (!seen.has(k) && p[1] > -2) { seen.set(k, p); todo.push(p); }
    }
  }
  return seen;
}
const open = (S) => { const d = S.now.all.filter((s) => s.door); if (d.length) S.now.drop(d); };
const aim = (S, p, x, y, z) => { S.x = p[0]; S.y = p[1]; S.z = p[2]; const dx = x - p[0], dz = z - p[2], d = Math.hypot(dx, dz) || 0.01; S.yaw = Math.atan2(dx, -dz); S.pitch = Math.max(-1.15, Math.min(0.95, Math.atan2(y - (p[1] + 1.52), d))); return d; };

/** places from which something can be brought along: [where, when, yaw, pitch] */
export function shots(S, places, id, times, max = 1) {
  const m = S.day.cast.find((c) => c.id === id), out = [];
  for (const t of times) { const q = m.at(t); if (q.hide) continue; for (const p of places) { const d = aim(S, p, q.x, (q.y || 0) + (m.h || 1) * 0.5, q.z); if (d < 1.2 || d > 42) continue; S.tau = t; const o = S.view(S.camera(), m); if (!o || o.seen < (m.need ?? 0.5) || o.size < (m.least ?? 0.10)) continue; out.push({ p, t, yaw: S.yaw, pitch: S.pitch, o }); if (out.length >= max) return out; } }
  return out;
}
/** can this sentence come true from any of these places? */
export function solve(S, places, ask, step = 1.5, limit = 400) {
  const who = ask.parts.flatMap((p) => p.of || []), out = []; let tried = 0;
  const main = S.day.cast.find((c) => c.id === (who[0] || 'acrobat'));
  const [h0, h1] = ask.hours || [6, 22];
  for (let t = Math.max(0, at(h0) - 1.5); t < Math.min(DAY, at(h1) + 1.5); t += step) {
    const q = main.at(t); if (q.hide) continue;
    if (places.length) S.y = places[0][1];
    if (who.length && !ask.parts.every((p) => !p.when || !p.of || [].concat(p.of).filter((id) => { const m = S.day.cast.find((c) => c.id === id), w = m.at(t); S.tau = t; return !w.hide && (p.when.length < 2 || true) && when(p, m, w, S); }).length >= (p.n ?? [].concat(p.of).length))) continue;
    for (const p of places) {
      const aims = who.map((id) => S.day.cast.find((c) => c.id === id)).map((m) => [m, m.at(t)]).filter(([, w]) => !w.hide), c = aims.length ? aims.reduce((a, [m, w]) => [a[0] + w.x, a[1] + (w.y || 0) + (m.h || 1) * 0.5, a[2] + w.z], [0, 0, 0]).map((v) => v / aims.length) : [0, 1.5, -18], c0 = ask.aim || c;
      const between = (a, b) => { const u = Math.hypot(a[0] - p[0], a[2] - p[2]), w = Math.hypot(b[0] - p[0], b[2] - p[2]); return [p[0] + ((a[0] - p[0]) / u + (b[0] - p[0]) / w) * 5, p[1] + 1.52 + ((a[1] - p[1] - 1.52) / u + (b[1] - p[1] - 1.52) / w) * 5, p[2] + ((a[2] - p[2]) / u + (b[2] - p[2]) / w) * 5]; };
      for (const target of ask.id === 'far' ? [between([aims[0][1].x, aims[0][1].y + 1.0, aims[0][1].z], [-34, 5, -21])] : [c0]) {
        const d = aim(S, p, ...target); if (d < 0.8 || (d > 60 && !ask.aim)) continue;
        S.tau = t; S.asks.forEach((a) => { a.shut = a.id !== ask.id; a.done = false; a.ready = false; }); tried++;
        const v = S.look(); if (S.judge(v).length) { const l = v.filter((o) => who.includes(o.id)); out.push({ p: [...p], t, h: t / HOUR + 6, yaw: S.yaw, pitch: S.pitch, nice: l.reduce((n, o) => n + Math.min(0.55, o.size) * o.seen - 0.4 * Math.hypot(o.X, o.Y), 0) / Math.max(1, l.length) }); if (out.length >= limit) return out; }
      }
    }
  }
  return out;
}
const when = (p, m, w, S) => { try { return p.when({ p: w, id: m.id, m }, S); } catch { return true; } };

export function hold(S, s) { S.x = s.p[0]; S.y = s.p[1]; S.z = s.p[2]; S.yaw = s.yaw; S.pitch = s.pitch; S.tau = s.t; S.asks.forEach((a) => { a.shut = true; }); return S.shoot(); }
const range = (a, b, n = 12) => Array.from({ length: n }, (_, i) => at(a) + (at(b) - at(a)) * (i + 0.5) / n);
const bbox = (places) => { let a = [1e9, -1e9, 1e9, -1e9, -1e9]; for (const [x, y, z] of places) a = [Math.min(a[0], x), Math.max(a[1], x), Math.min(a[2], z), Math.max(a[3], z), Math.max(a[4], y)]; return a.map((v) => v.toFixed(0)).join(' '); };
const has = (places, x, z, y = null, r = 1.2) => places.some((p) => Math.hypot(p[0] - x, p[2] - z) < r && (y === null || Math.abs(p[1] - y) < 0.7));

if (process.argv[1]?.endsWith('village.mjs')) {
  const phone = process.argv.includes('--phone'), W = world({ phone }), S = W.make(), t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
  const all = new Map(), grow = (from, label) => { const r = reach(S, from); let n = 0; for (const [k, p] of r) if (!all.has(k)) { all.set(k, p); n++; } say(label.padEnd(34), `${r.size} places, ${n} new; x ${bbox(r.values())}`); return [...r.values()]; };
  const A = grow([START[0], START[2], START[1]], 'from the hill');
  say('  past the rubble already?', has(A, 0, 20), ' over the canal?', has(A, 0, -12));
  const thin = (l, n) => { const k = Math.max(1, Math.floor(l.length / n)); return l.filter((_, i) => i % k === 0); };
  const cart = shots(S, thin(A, 500), 'cart', range(7.9, 10.6, 4), 1)[0]; if (!cart) throw new Error('the cart cannot be photographed'); say('  kept', hold(S, cart).keep.map((o) => o.id).join(' '));
  const B = grow(cart.p, 'with the cart'); say('  past the rubble?', has(B, 0, 20));
  const north = B.filter((p) => p[2] < 24), br = shots(S, thin(north, 400), 'bridge', [30], 1)[0]; if (!br) throw new Error('the bridge cannot be photographed'); hold(S, br);
  const C = grow(br.p, 'with the bridge'); say('  over the canal?', has(C, 0, -12), ' yard?', has(C, -34, -13), ' balcony?', has(C, -2.2, 12, 3.66), ' perch?', has(C, -7, -22, 5.95), ' gallery?', has(C, 25, -40.8, 7), ' belfry?', has(C, 25, -44, 11.6, 2.2));
  const tryAll = (id, a, b, label, side, check) => { let best = null; for (const s of shots(S, thin(C.filter(side), 700), id, range(a, b, 10), 14)) { hold(S, s); const r = reach(S, s.p), l = [...r.values()]; if (check(l)) { best = l; for (const [k, p] of r) if (!all.has(k)) all.set(k, p); say(label.padEnd(34), 'yes, at', (s.t / HOUR + 6).toFixed(2), 'from', s.p.map((v) => v.toFixed(1)).join(' ')); break; } } if (!best) say(label.padEnd(34), 'NO'); return best; };
  const D = tryAll('ladder', 19.15, 20.1, 'the ladder up to the balcony', (p) => p[2] > 5 && p[2] < 26, (l) => has(l, -2.2, 12, 3.66));
  const E = tryAll('elephant', 13.75, 14.4, 'the elephant over the wall', (p) => p[2] < -5 && p[1] < 2, (l) => has(l, -34, -13));
  const F = tryAll('ropeladder', 13, 17.4, 'the ladder up the tree', (p) => p[2] < -5 && p[1] < 2, (l) => has(l, -7, -22, 5.95));
  if (F) { const up = F.filter((p) => p[1] > 5.5); const r = shots(S, up, 'rope', range(13, 17.4, 3), 1)[0]; if (!r) say('the rope', 'NO'); else { hold(S, r); const l = grow(r.p, 'over the rope'); say('  gallery?', has(l, 25, -40.8, 7), ' belfry?', has(l, 25, -44, 11.6, 2.2)); } }
  S.let_go();
  const P = [...all.values()]; say('altogether', P.length, 'places');
  for (let a of ASKS) {
    if (a.id === 'tin') { a = { ...a, parts: [{ of: 'brother', seen: 0.36, size: 0.07, when: (o) => o.p.do === 'hide' }] }; S.asks[S.asks.findIndex((q) => q.id === 'tin')].parts = a.parts; }      // what counts is that you can watch him
    const near = P.filter((p) => a.id === 'far' ? p[1] > 10 : a.id === 'nose' ? p[1] > 4 && p[2] < 0 : true), r = solve(S, thin(near, a.id === 'far' ? 400 : 1500), a, a.id === 'fly' ? 0.4 : 1.0, 60);
    if (process.argv.includes('--json')) (globalThis.ways ||= {})[a.id] = [...solve(S, thin(near, a.id === 'far' ? 400 : 900), a, a.id === 'fly' ? 0.4 : 2.0, 500)].sort((x, y) => y.nice - x.nice).slice(0, 5);
    const by = P.filter((p) => Math.hypot(p[0] - a.stand[0], p[2] - a.stand[1]) < 3 && (!['far', 'nose', 'jar'].includes(a.id) || p[1] > (a.id === 'far' ? 10 : 2))), q = solve(S, thin(by, 200), a, a.id === 'fly' ? 0.2 : 0.6, 1)[0];
    say(a.id.padEnd(10), r.length ? `${String(r.length).padStart(2)}${r.length >= 60 ? '+' : ' '} ways, e.g. at ${r[0].h.toFixed(2)} from ${r[0].p.map((v) => v.toFixed(1)).join(' ')} yaw ${(r[0].yaw * 57.3).toFixed(0)} pitch ${(r[0].pitch * 57.3).toFixed(0)}` : 'NO WAY', q ? '' : `  BUT NOT from where the hint sends you (${by.length} places there)`);
  }
  if (globalThis.ways) { const f = process.argv[process.argv.indexOf('--json') + 1]; (await import('node:fs')).writeFileSync(f, JSON.stringify(globalThis.ways)); say('written to', f); }
}
