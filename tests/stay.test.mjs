import test from 'node:test';
import assert from 'node:assert/strict';
import { world, reach, shots } from '../tools/sim/village.mjs';
import { at, DAY } from '../src/town/paths.js';
import { Back, heads, lineUp, FILM } from '../src/town/back.js';
import { words } from '../src/town/words.js';
import { lang } from '../src/ui/i18n.js';

const W = world({ bounds: [-72, 72, -128, 80] }), HERE = [1.5, 20.3, 0.7, -0.10];
const begin = () => { const S = W.make([...HERE]); S.setView(1.78, S.hfov); S.asks.forEach((a) => { a.shut = true; a.done = false; }); S.regive([['arch', at(8)], ['bridge', at(12)]]); return { S, B: new Back(S, W.cast.list) }; };
const look = (S, tau) => { S.tau = tau; S.still = true; return S.keeps(S.look()); };

test('everybody has a name, and she knows where to look for those who never went out', () => {
  const { B } = begin(), ids = W.cast.list.filter((m) => heads(m)).map((m) => m.id); assert.equal(B.all, 59); assert.ok(!ids.includes('flyer'));
  for (const l of ['zh', 'en']) { lang.id = l; const N = words().names, H = words().stay.who; for (const id of ids) assert.ok(N[id], `${l} ${id}`); for (const id in H) assert.ok(ids.includes(id), `${l} ${id}`); assert.equal(words().stay.hello.length, 2); }
  lang.id = 'zh';
});

test('the first look is full of people, and whoever is in the picture is gone from that day and here instead', () => {
  const { S, B } = begin(), k = look(S, at(8.92)), n = B.count(k); assert.ok(n >= 12, `${n} of them`);
  const q = B.shoot(1); assert.equal(q.n, n); assert.equal(B.n, n); assert.equal(B.missing.reduce((a, m) => a + heads(m), 0), 59 - n);
  for (const h of q.live) { assert.ok(S.kept.includes(h)); assert.ok(!S.day.cast.some((m) => m.id === h.id)); } assert.equal(S.held.length, 0);
  assert.equal(B.count(look(S, at(8.92))), 0, 'nobody comes twice'); const again = B.shoot(3); assert.equal(again.n, 0); assert.equal(B.n, n);
  // the nearest first, and none of them too late
  const due = q.live.map((h) => h.due); assert.deepEqual(due, [...due].sort((a, b) => a - b)); assert.ok(due[due.length - 1] - due[0] < 2);
});

test('the boy in the air is her brother, and he is only counted once', () => {
  const { S, B } = begin(), fly = W.cast.list.find((m) => m.id === 'flyer'); let done = false;
  for (let t = at(13.32); t < at(13.7) && !done; t += 0.4) { const p = fly.at(t); for (const [dx, dz] of [[6, 1], [5, -3], [7, 3], [4, 5]]) { Object.assign(S, { x: p.x + dx, z: p.z + dz, y: 0.7, tau: t, yaw: Math.atan2(-dx, dz), pitch: 0.12 }); const k = S.keeps(S.look()).filter((o) => o.id === 'flyer'); if (!k.length) continue; const q = B.shoot(1); assert.ok(q.live.some((h) => h.id === 'brother')); assert.ok(!S.kept.some((h) => h.id === 'flyer')); assert.ok(!S.day.cast.some((m) => m.id === 'flyer' || m.id === 'brother')); assert.equal(q.n, q.live.reduce((a, h) => a + heads(h.m), 0)); done = true; break; } }
  assert.ok(done, 'he can be caught');
});

test('their day goes on: they walk, nobody disappears for good, and nobody ends up in the ground', () => {
  const { S, B } = begin(); look(S, at(17.4)); Object.assign(S, { x: 0.96, y: 0.71, z: -8.63, yaw: 0, pitch: 0, tau: at(17.42) }); const { live } = B.shoot(0); assert.ok(live.length > 15);
  const from = new Map(live.map((h) => [h, [h.p.x, h.p.z]])), gone = new Map(); let moved = 0;
  for (let t = 0; t < DAY / 0.55 + 20; t += 1 / 15) { B.go(1 / 15, t); for (const h of live) { assert.ok(Number.isFinite(h.p.x + h.p.y + h.p.z), h.id); if (t > 4) gone.set(h, h.show < 0.5 ? (gone.get(h) || 0) + 1 / 15 : 0); assert.ok((gone.get(h) || 0) < 1.5, `${h.id} is away for too long`); assert.ok(h.p.y > 0.2, `${h.id} at ${h.p.y}`); } if (Math.abs(t - 30) < 0.04) for (const h of live) if (Math.hypot(h.p.x - from.get(h)[0], h.p.z - from.get(h)[1]) > 5) moved++; }
  assert.ok(moved > 8, `${moved} have gone somewhere after half a minute`);
});

test('you can stand on the elephant while it walks, and it takes you along', () => {
  const { S, B } = begin(), m = W.cast.list.find((c) => c.id === 'elephant'), t0 = at(9.72), h = S.bring(m, m.at(t0), t0); S.give([h]); Object.assign(h, { clock: t0, due: -1, show: 1, grow: 1, y: h.p.y });
  Object.assign(S, { x: h.p.x + 0.1, z: h.p.z, y: h.p.y + 1.72, vx: 0, vz: 0, vy: 0 }); S.step(1 / 60, { yaw: 1, pitch: 0 }); assert.equal(S.stands?.held, 'elephant'); const at0 = [S.x, S.z]; let far = 0;
  for (let i = 0; i < 60 * 14; i++) { B.go(1 / 60, i / 60); S.step(1 / 60, { yaw: 1, pitch: 0 }); far = Math.max(far, Math.hypot(S.x - at0[0], S.z - at0[1])); assert.ok(Math.hypot(S.x - h.p.x, S.z - h.p.z) < 0.6, `fell off after ${(i / 60).toFixed(1)} s`); assert.ok(Math.abs(S.y - h.p.y - 1.7) < 0.35); }
  assert.ok(far > 10, `${far.toFixed(1)} m on its back`); assert.equal(S.yaw, 1, 'and nobody turns your head'); assert.equal(S.now.all.filter((s) => s.held === 'elephant').length, h.solids.length, 'it leaves nothing behind');
});

test('the last picture: everybody has a place of their own, however many they are', () => {
  const all = W.cast.list.filter((m) => heads(m)).map((m) => ({ id: m.id, m }));
  for (const n of [1, 2, 5, 11, 20, 33, 46, all.length]) for (const by of [1, 3]) {
    const l = Array.from({ length: n }, (_, i) => all[(i * by * 7 + by) % all.length]).filter((h, i, a) => a.indexOf(h) === i), L = lineUp(l); assert.equal(new Set(L.map((o) => o.h)).size, l.length); assert.ok(L.you);
    for (const [i, a] of L.entries()) { for (const b of L.slice(i + 1)) if (a.r === b.r && a.z === b.z) assert.ok(Math.abs(a.x - b.x) > 0.6, `${a.h.id} and ${b.h.id} on one spot`); if (!a.r) assert.ok(Math.abs(a.x - L.you.x) > 0.6, `${a.h.id} stands on you`); }
    assert.ok(L.right - L.left < 17, `${L.length} of them are ${(L.right - L.left).toFixed(1)} m wide`);
  }
});

test('every one of them can be brought back, from places you can walk to', () => {
  const S = W.make([...HERE]); S.asks.forEach((a) => { a.shut = true; }); S.regive([['arch', at(8)], ['bridge', at(12)]]); const A = [...reach(S, [HERE[0], HERE[2], HERE[1]]).values()]; assert.ok(FILM === 10 && A.length > 20000);
  for (const m of W.cast.list.filter((c) => heads(c))) { let ok = false; for (let t = 1; t < DAY && !ok; t += 3) { const q = m.at(t); if (q.hide) continue; ok = shots(S, A.filter((p) => { const d = Math.hypot(p[0] - q.x, p[2] - q.z); return d > 1.4 && d < 14; }).filter((_, i) => i % 5 === 0), m.id, [t], 1).length > 0; } assert.ok(ok, m.id); }
});
