// The sayings: their words, whether each of them can be photographed, and whether a friend gets to see the same thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAYINGS, sayingsIn, sayingFor, parts, packSaying, unpackSaying, restage } from '../src/core/sayings.js';
import { Walk, TALL, fovFor } from '../src/core/walk.js';
import { ASKS } from '../src/core/asks.js';
import { Rng } from '../src/core/rng.js';
import { MESH_INFO } from '../src/gfx/meshes.js';
import { T, lang } from '../src/ui/i18n.js';
import { WORDS, phrase, tiles } from '../src/ui/words.js';
import { solveSaying } from '../tools/sim/sayings.mjs';
import { sunOf } from '../tools/sim/solve.mjs';

const WIDE = [1.78, 76], PHONE = [0.47, 42.4], DEG = Math.PI / 180, kindOf = (p) => (Array.isArray(p) ? p[0] : p);
const at = (id, l, aspect = 1.78, seed = 1) => { const L = sayingFor(id, l); return new Walk(L, { rng: new Rng(seed), info: MESH_INFO, aspect, hfov: fovFor(aspect), sun: sunOf(L) }); };
const rest = (S, secs, go = {}) => { for (let t = 0; t < secs; t += 1 / 60) S.step(1 / 60, { yaw: S.yaw, pitch: S.pitch, ...go }); };

test('two dozen sayings in each language, every piece of them can light up', () => {
  for (const l of ['zh', 'en']) {
    lang.id = l;
    const all = sayingsIn(l);
    assert.equal(all.length, 24, l);
    assert.equal(new Set(all.map((id) => phrase(id, l))).size, 24);
    for (const id of all) {
      const w = WORDS[l][id], S = at(id, l), L = S.level, on = parts(L, S.list, S);
      assert.ok(w?.[1] && w[2], `${l} ${id}: a word about it and a hint`);
      for (const [text, key] of w[0]) { assert.ok(text); assert.ok(key in on, `${l} ${id}: nothing lights "${text}" (${key})`); }
      assert.ok(ASKS[L.asks[0].is], id);
      for (const k of [...L.pool.map(kindOf), ...L.props.map((p) => p[0])]) { assert.ok(MESH_INFO[k], `a model for ${k}`); assert.ok(TALL[k], `how tall ${k} is`); }
      if (l === 'zh') assert.ok(tiles(id, l).every((c) => c.length === 1));
    }
    for (const id of Object.keys(WORDS[l])) if (Array.isArray(WORDS[l][id])) assert.ok(all.includes(id), `${l} ${id} is never asked for`);
  }
  lang.id = 'zh';
  assert.equal(phrase('feast', 'zh'), '画饼充饥'); assert.equal(phrase('over', 'en'), 'Moonstruck'); assert.equal(phrase('apple', 'en'), 'The apple of his eye');
  assert.ok(T().title);
});

test('every saying can be photographed, on wide screens and on phones', () => {
  for (const l of ['zh', 'en']) for (const id of sayingsIn(l)) for (const shape of [WIDE, PHONE]) { const r = solveSaying(id, l, shape, { seed: 3, enough: 3 }); assert.ok(r.hits > 2, `${l} ${id} at ${shape[0]}: ${r.hits}`); }
});

test('nobody wins by opening their eyes', () => {
  for (const l of ['zh', 'en']) for (const id of sayingsIn(l)) for (let seed = 1; seed <= 5; seed++) { const S = at(id, l, 1.78, seed); assert.equal(S.ready().length, 0, `${l} ${id}`); }
});

test('a friend sees the same picture, and it says the same', () => {
  for (const l of ['zh', 'en']) for (const id of sayingsIn(l)) for (const [aspect, fov] of [WIDE, PHONE]) {
    const b = solveSaying(id, l, [aspect, fov], { seed: 7, enough: 12 }).best, S = at(id, l, aspect);
    Object.assign(S, { x: b.x, z: b.z, yaw: b.yaw, pitch: b.pitch });
    b.things.forEach((t, j) => { const s = S.spots[j] || S.addSpot({ x: 0, z: 0 }); if (!t) { s.t = null; s.empty = true; return; } s.x = t[0]; s.z = t[1]; s.empty = false; S.make(s, [t[2], t[3]], { yaw: t[4], k: t[5], pinned: t[6], air: t[7] > 0, jump: t[7], hatched: t[8], visible: true, fresh: false }); });
    for (let j = b.things.length; j < S.spots.length; j++) { S.spots[j].t = null; S.spots[j].empty = true; }
    b.actors.forEach((t, j) => Object.assign(S.actors[j], { x: t[0], z: t[1], held: 99 }));
    assert.ok(ASKS[S.asks[0].is].test(S.asks[0], S.frame(), S), `${l} ${id}: a good example`);
    const code = packSaying(S, l, 0.4), d = unpackSaying('#' + code);
    assert.ok(d && d.id === id && d.lang === l, code);
    assert.ok(code.length < 180, `${code.length} letters`);
    const F = at(id, l, 1.4, 99); restage(F, d); if (F.actors[0]) F.actors[0].held = 99;
    const who = ASKS[F.asks[0].is].test(F.asks[0], F.frame(), F);
    assert.ok(who, `${l} ${id}: still true for the friend`);
  }
  for (const bad of ['g-z0', 'g-zzz-0000000000000-', 'g-z0-0000000000000-!!!!!!!!!!!', 'g-x0-0000000000000-', 'g-e3-0000000000000-']) assert.equal(unpackSaying(bad), null, bad);
});

test('watch an egg for long enough', () => {
  const S = at('dragon', 'zh'), s = S.spots[0]; S.make(s, ['egg', 'white']);
  S.yaw = Math.atan2(s.x - S.x, S.z - s.z); rest(S, 0.2);
  assert.ok(parts(S.level, S.list, S).egg); rest(S, 3); assert.ok(parts(S.level, S.list, S).watch); assert.equal(S.ready().length, 0);
  rest(S, 5); assert.equal(s.t.kind, 'dino'); assert.ok(S.ready().length);
});

test('stand still by the tree and a hare runs into it; move, and you wait again', () => {
  const S = at('stump', 'zh'), kinds = () => S.spots.filter((s) => s.t?.kind === 'rabbit').length;
  rest(S, 6); assert.equal(kinds(), 0); rest(S, 0.5, { right: 1 }); rest(S, 6); assert.equal(kinds(), 0, 'it noticed you');
  rest(S, 5); assert.equal(kinds(), 1); rest(S, 2.5); assert.ok(S.ready().length, 'bump');
});

test('a photograph is what makes him a man of paper', () => {
  const S = at('paper', 'zh'), s = S.spots[1]; S.make(s, ['soldier', 'blue']);
  S.yaw = Math.atan2(s.x - S.x, S.z - s.z); rest(S, 0.2);
  if (S.list.find((o) => o.t === s.t)?.clear < 0.8) return;
  assert.ok(parts(S.level, S.list, S).it); assert.ok(!parts(S.level, S.list, S).paper); assert.equal(S.ready().length, 0);
  S.shoot(); rest(S, 0.1); assert.ok(parts(S.level, S.list, S).paper); assert.ok(S.ready().length);
});
