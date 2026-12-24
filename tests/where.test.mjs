// "Where was this taken?": eleven letters for a photograph, how close the second one is, and the list of the days
import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack, apart, points, squares, FOUND } from '../src/town/spot.js';
import { ALL, spotOf, loose, five, rollId } from '../src/town/spots.js';
import { DAY, HOUR } from '../src/town/paths.js';
import { qr } from '../src/qr.js';
import { createHash } from 'node:crypto';
import { world } from '../tools/sim/village.mjs';
import fs from 'node:fs';

const rnd = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
test('a photograph fits into eleven letters and comes out the same', () => {
  const r = rnd(5); for (let i = 0; i < 3000; i++) {
    const q = { x: -71 + r() * 142, z: -128 + r() * 208, y: 0.4 + r() * 17, yaw: (r() - 0.5) * 6.283, pitch: -1.15 + r() * 2.1, tau: r() * (DAY - 0.1) }, s = pack(q), o = unpack(s); assert.match(s, /^[0-9a-zA-Z_-]{11}$/); assert.ok(o); const a = apart(q, o);
    assert.ok(a.far < 0.1 && Math.abs(a.late) < 1 && a.off < 0.6, JSON.stringify([q, o, a])); assert.equal(points(a), 100);
  }
});
test('nonsense is not a photograph', () => { for (const s of [null, '', 'abc', 'w-0Aty8EU12J5', '***********', 'zzzzzzzzzzzz']) assert.equal(unpack(s), null); });
test('nearer is never worse, and the very same picture is a hundred', () => {
  assert.equal(points({ far: 0, late: 0, off: 0 }), 100); assert.ok(points({ far: 70, late: 500, off: 170 }) < 3);
  for (const [k, max] of [['far', 60], ['late', 600], ['off', 180]]) { let last = 101; for (let i = 0; i <= 60; i++) { const p = points({ far: 1, late: 0, off: 0, [k]: max * i / 60 }); assert.ok(p <= last, k); last = p; } }
  assert.ok(points({ far: 1.5, late: 20, off: 6 }) >= FOUND); assert.ok(points({ far: 8, late: 0, off: 0 }) < FOUND); assert.ok(points({ far: 0, late: 120, off: 0 }) < FOUND);
  assert.equal(points({ far: 3, late: -40, off: 5 }), points({ far: 3, late: 40, off: 5 }));
});
test('five squares, however it went', () => { for (let p = 0; p <= 100; p++) assert.equal([...squares(p)].length, 5, String(p)); assert.equal(squares(0), '⬜⬜⬜⬜⬜'); assert.equal(squares(FOUND), '🟩🟩🟩🟩🟩'); assert.notEqual(squares(FOUND - 1), squares(FOUND)); });
test('every day has a photograph: Monday is easy, Sunday is not, and there is a small picture of each', () => {
  const all = ALL.flat(); assert.equal(new Set(all).size, all.length); for (const c of all) { assert.ok(unpack(c), c); assert.ok(fs.existsSync(new URL(`../assets/where/${c}.jpg`, import.meta.url)), c); }
  for (let d = -20; d < 800; d++) assert.ok(all.includes(spotOf(d))); for (let w = 0; w < 30; w++) { const l = Array.from({ length: 7 }, (_, i) => ALL.findIndex((q) => q.includes(spotOf(w * 7 + i + 1)))); assert.deepEqual(l, [0, 0, 1, 1, 1, 2, 2]); }
  const seen = new Set(); for (let d = 1; d <= 90; d++) { assert.ok(!seen.has(spotOf(d)), `day ${d}`); seen.add(spotOf(d)); }
  for (let i = 0; i < 50; i++) { assert.ok(!ALL[0].slice(0, 20).includes(loose(ALL[0].slice(0, 20), 0))); assert.ok(ALL[0].includes(loose([], 0))); }
});
test('you can stand where each of them was taken, and there is something to look at', () => {
  const W = world({ bounds: [-71, 71, -128, 80] }), S = W.make([0.5, 78.4, 4.2, 0]); S.regive([['arch', 24], ['bridge', 72]]); S.now.drop(S.now.all.filter((s) => s.door));
  for (const c of ALL.flat()) { const q = unpack(c), y = S.now.floor(q.x, q.z, q.y + 0.2); assert.ok(Math.abs(y - q.y) < 0.2, `${c}: the ground is at ${y}, the camera at ${q.y}`); assert.ok([[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].some(([a, b]) => S.now.room(q.x + a, q.z + b, y) || S.now.room(q.x + a, q.z + b, y + 0.28)), `${c}: no room`); Object.assign(S, q); assert.ok(S.look().some((o) => o.seen > 0.3 && o.size > 0.03), `${c}: nothing there`); }
});
test('visitors don’t touch the story of the one who lives here', async () => {
  let store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }; const m = await import('../src/save.js?guest'), mine = m.save.village; mine.done.arch = 1;
  m.visit({ told: true, done: { bridge: 1 } }); m.save.where.n = 4; m.keep(); let d = JSON.parse(store['lake-believe.v1']); assert.deepEqual(Object.keys(d.village.done), ['arch']); assert.equal(d.where.n, 4); m.visit({ done: {} }); m.home(); assert.equal(m.save.village, mine); m.home(); assert.equal(m.save.village, mine);
  m.keep(); d = JSON.parse(store['lake-believe.v1']); assert.deepEqual(Object.keys(d.village.done), ['arch']);
});
test('four letters are five photographs, the same five for everybody, each a walk away from the one before', () => {
  const r = rnd(11); for (let i = 0; i < 400; i++) {
    const id = rollId(r), l = five(id), q = l.map(unpack); assert.match(id, /^[a-z0-9]{4}$/); assert.deepEqual(five(id), l); assert.equal(new Set(l).size, 5); assert.deepEqual(l.map((c) => ALL.findIndex((a) => a.includes(c))), [0, 0, 1, 1, 2]);
    for (let k = 1; k < 5; k++) { const d = Math.hypot(q[k].x - q[k - 1].x, q[k].z - q[k - 1].z); assert.ok(d > 18 && d < 72, `${id}: ${d} m`); assert.ok(Math.abs(q[k].tau - q[k - 1].tau) > HOUR, id); }
  }
  assert.deepEqual(five('bcdf'), ['ywrky22U5ir', 'JCubyu-U10k', 'LYM9y39UAts', 'MKCoyb9npNo', 'CKNt22Y7XHP'], 'links that have been sent must go on leading to the same five');
});
test('the square on a picture is one that phones can read', () => {
  // compared with two other encoders and a reader when it was written; it may not change by a single dot
  const of = (t) => createHash('sha1').update(qr(t).map((r) => r.join('')).join('\n')).digest('hex').slice(0, 12);
  for (const [t, size, hash] of [['https://michaelypp.github.io/lake-believe/#w-IQFF20281_o', 33, 'd7e18fb78920'], ['https://michaelypp.github.io/lake-believe/#five-bcdf.412', 33, '90fcb8c79ff4'], ['湖里湖涂', 21, 'cb856a3a2690'], ['x'.repeat(106), 41, '799e670fc573']]) { assert.equal(qr(t).length, size); assert.equal(of(t), hash, t); }
  assert.equal(qr('x'.repeat(107)), null);
});
