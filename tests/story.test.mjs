// The album, its words, and whether every photograph she asks for can be taken.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Walk, TALL, SEAT, HEAD, HOOK, AGES } from '../src/core/walk.js';
import { STORY, PAGES, PHOTOS, LETTER, pageFor, pageIndex, endingFor } from '../src/core/story.js';
import { ASKS } from '../src/core/asks.js';
import { Rng } from '../src/core/rng.js';
import { MESH_INFO } from '../src/gfx/meshes.js';
import { T, lang } from '../src/ui/i18n.js';
import { TALE, tale, words, pageText, lastLetter } from '../src/ui/tale.js';
import { solvePage } from '../tools/sim/pages.mjs';
import { decorate } from '../src/atmosphere.js';
import { rate } from '../tools/sim/spots.mjs';
import { sunOf } from '../tools/sim/solve.mjs';

const DEG = Math.PI / 180, WIDE = [1.78, 76], PHONE = [0.47, 42.4], KEPT = [['cat', 'yellow'], ['elephant', 'blue'], ['cake', 'red']], kindOf = (p) => (Array.isArray(p) ? p[0] : p);

test('the letter waits for the last page and answers every choice in both languages', () => {
  for (const t of Object.values(TALE)) {
    assert.equal(lastLetter({ through: false, ending: 'tomorrow' }, t), null);
    assert.equal(lastLetter({ through: true, ending: null }, t), null);
    const letters = new Set();
    for (const answer of [null, ...Object.keys(LETTER)]) for (const ending of Object.keys(t.endings)) {
      const lines = lastLetter({ through: true, answer, ending }, t);
      assert.ok(lines.every((line) => typeof line === 'string' && line.trim().length));
      assert.equal(lines[2], t.postscript.sign);
      letters.add(lines.join('\n'));
    }
    assert.equal(letters.size, 20);
  }
});

const page = (id, seed = 1, [aspect, fov] = WIDE) => { const L = pageFor(pageIndex(id), { kept: KEPT }); return new Walk(L, { rng: new Rng(seed), info: MESH_INFO, aspect, hfov: fov * DEG, sun: sunOf(L) }); };
const turn = (S, deg, dt = 1 / 60) => { const n = Math.max(1, Math.ceil(Math.abs(deg) / 5)); for (let i = 0; i < n; i++) S.step(dt, { yaw: S.yaw + deg / n * DEG, pitch: S.pitch }); };
const rest = (S, secs, go = {}) => { for (let t = 0; t < secs; t += 1 / 60) S.step(1 / 60, { yaw: S.yaw, pitch: S.pitch, ...go }); };
const look = (S, t) => { S.yaw = Math.atan2(t.x - S.x, S.z - t.z); S.pitch = 0; S.look(1 / 60); };

test('a candle only goes out after a full look away, and cannot go below one', () => {
  const s = page('birthday');
  s.z = 3.4; look(s, s.props[0]); rest(s, 0.2);
  assert.equal(s.shoot().hit.length, 1);
  turn(s, 10); rest(s, 0.6); assert.equal(s.candles, 3);
  turn(s, 170); rest(s, 5); assert.equal(s.candles, 2);
  turn(s, 180); rest(s, 0.3); assert.equal(s.ready().length, 0);
  turn(s, 360); rest(s, 0.3); turn(s, 360); rest(s, 0.3);
  assert.equal(s.candles, 1);
  assert.equal(s.shoot().hit[0].is, 'wish');
});

test('packing selects three distinct objects and brings them to the shore', () => {
  const s = page('moving');
  for (const kind of ['clock', 'cat', 'radio']) {
    const item = s.spots.find((p) => p.t?.kind === kind);
    look(s, item.t); rest(s, 0.4);
    assert.equal(s.shoot().hit.length, 1);
    assert.equal(s.shoot().hit.length, 0);
    turn(s, 180); rest(s, 0.3);
    assert.equal(item.t, null);
  }
  assert.deepEqual(s.packed.map(([kind]) => kind), ['clock', 'cat', 'radio']);
  const shore = pageFor(pageIndex('shore'), { packed: s.packed, kept: KEPT });
  assert.deepEqual(shore.spots.map((p) => p[2].first[0]), ['sitter', 'cat', 'clock', 'radio']);
});

test('the song, the memories and the door give four distinct endings', () => {
  const packed = [['cat'], ['radio'], ['clock']];
  assert.equal(endingFor({}), 'goodbye');
  assert.equal(endingFor({ both: true, packed: packed.slice(0, 2) }), 'together');
  assert.equal(endingFor({ both: true, packed }), 'remember');
  assert.equal(endingFor({ stayed: true, packed }), 'tomorrow');
});

test('her shutter waits for three uninterrupted seconds facing her by the chair', () => {
  const s = page('herturn');
  s.z = 2.65; look(s, s.props[0]); rest(s, 0.3);
  assert.equal(s.shoot().hit[0].kind, 'granny');
  [s.x, s.z] = s.level.mark;
  rest(s, 2.8); assert.equal(s.ready().length, 0);
  turn(s, 90); assert.equal(s.pose, 0);
  turn(s, -90); rest(s, 3.1);
  assert.equal(s.shoot().hit[0].is, 'smile');
});

test('old albums retain pictures and their ending when the three extra pages arrive', async (t) => {
  const old = globalThis.localStorage;
  t.after(() => { if (old === undefined) delete globalThis.localStorage; else globalThis.localStorage = old; });
  for (const both of [true, false]) {
    const story = { through: true, both, done: { shore: { pics: ['print'] } }, answer: 'boat', at: 10 };
    globalThis.localStorage = { getItem: () => JSON.stringify({ story, set: { sens: 1.2 } }) };
    const { save } = await import('../src/save.js?legacy=' + both);
    assert.equal(save.story.ending, both ? 'together' : 'goodbye');
    assert.ok(save.story.endings[save.story.ending]);
    assert.deepEqual(save.story.done, story.done);
    assert.equal(save.story.answer, 'boat');
    assert.equal(STORY[save.story.at].id, 'birthday');
    assert.equal(save.set.sens, 1.2); assert.equal(save.set.inertia, 0.3);
  }
});

test('the standing mark stays visible with reduced motion and cannot accumulate across frames', () => {
  const s = page('herturn'), dots = [];
  s.skip();
  for (let i = 0; i < 5; i++) {
    const scene = { dots, things: [] };
    decorate(scene, s, true, {});
    assert.ok(scene.dots.length > 0);
    assert.equal(dots.length, 0);
  }
});

test('every page has its words in both languages, and a model for everything on it', () => {
  assert.equal(PHOTOS, 40);
  for (const id of ['zh', 'en']) {
    lang.id = id;
    const t = tale(), other = TALE[id === 'zh' ? 'en' : 'zh'];
    assert.deepEqual(Object.keys(t).sort(), Object.keys(other).sort());
    assert.deepEqual(Object.keys(t.any).sort(), Object.keys(other.any).sort());
    for (const L of PAGES) {
      const P = t.pages[L.id];
      assert.ok(P?.name && P.cover, `${id} ${L.id}`);
      assert.equal(P.asks.length, L.asks.length, `${id} ${L.id}`);
      for (const [k, a] of L.asks.entries()) {
        assert.ok(ASKS[a.is], a.is);
        assert.ok(P.asks[k][0] || L.id === 'shore', `${id} ${L.id} ${k}: a sentence`);
        assert.ok(P.asks[k][2], `${id} ${L.id} ${k}: a plain hint`);
        if (a.is === 'on' && a.b) assert.ok(SEAT[a.b], a.b);
        if (a.is === 'face') assert.ok(HEAD[a.b], a.b);
        if (a.is === 'hook') assert.ok(HOOK[a.b], a.b);
        for (const [key] of L.says?.[k] || []) assert.ok(P.says[key], `${id} ${L.id} ${k}: a line for "${key}"`);
      }
      const used = new Set(Object.values(L.says || {}).flat().map(([k]) => k));
      for (const k in P.says) assert.ok(used.has(k) || (L.id === 'shore' && k === 'both') || k === 'in_cat', `${id} ${L.id}: "${k}" is never said`);
      for (const k of [...L.pool.map(kindOf), ...L.props.map((p) => p[0])]) { assert.ok(MESH_INFO[k], `a model for ${k}`); assert.ok(TALL[k], `how tall ${k} is`); }
      for (const k of L.pool.map(kindOf)) { assert.ok(t.any[k], `${id}: a word about ${k}`); assert.ok(t.names[k] || T().kinds[k], `${id}: a name for ${k}`); }
    }
  }
  lang.id = 'zh';
  assert.equal(words('我们带了{a}和{b}。', { a: '猫', b: '船' }), '我们带了猫和船。');
});

test('every photograph in the album can be taken, on wide screens and on phones', () => {
  for (const [i, L] of STORY.entries()) for (const [k, a] of L.asks.entries()) for (const shape of [WIDE, PHONE]) for (const answer of a.is === 'answer' ? Object.keys(a.of) : [null]) {
    const r = solvePage(i, k, shape, { seed: 3, answer, enough: 3 });
    assert.ok(r.hits > 2, `${L.id} ${k + 1} ${answer || ''} at ${shape[0]}: ${r.hits}`);
  }
});

test('all four answers in the fog can be posted on both sides of the frame', () => {
  const i = pageIndex('letter');
  assert.deepEqual(Object.keys(LETTER), Object.keys(STORY[pageIndex('names')].asks[2].of));
  assert.equal(pageFor(i).answer, 'home');
  for (const id of ['zh', 'en']) {
    lang.id = id;
    const lines = Object.keys(LETTER).map((answer) => pageText(pageFor(i, { answer })).asks[0]);
    for (const k of [0, 1, 2]) assert.equal(new Set(lines.map((l) => l[k])).size, 4);
  }
  lang.id = 'zh';
  for (const [answer, [kind]] of Object.entries(LETTER)) for (const [aspect, fov] of [WIDE, PHONE]) {
    const L = pageFor(i, { answer }), S = new Walk(L, { rng: new Rng(8), info: MESH_INFO, aspect, hfov: fov * DEG, sun: sunOf(L) });
    const take = (x, z, yaw, pitch) => {
      S.x = x; S.z = z; S.step(1 / 60, { yaw, pitch });
      return S.shoot().hit[0]?.who.map((o) => o.sun ? 'sun' : o.kind);
    };
    assert.deepEqual(take(-1.62, 4.3, 0.36, 0), [kind, 'frame']);
    assert.equal(take(0, 3.8, Math.PI, 0), undefined, 'the children alone need a frame');
    assert.deepEqual(take(0, -4.4, Math.PI, 0), ['boy', 'girl', 'frame']);
    assert.deepEqual(take(0, 3.55, 0, 0.055), ['frame', 'sun']);
  }
});

test('Grandma joins off camera just once, and both childhood reflections must fit', () => {
  for (const shape of [WIDE, PHONE]) {
    const S = page('portrait', 3, shape), phone = shape === PHONE;
    S.x = 0.95; S.z = phone ? 0.08 : 2.7;
    S.step(1 / 60, { pitch: phone ? -0.31 : -0.13 });
    assert.equal(S.shoot().hit[0]?.i, 0);
    turn(S, 360); assert.ok(!S.joined);
    S.z = 2.65; S.step(1 / 60, { pitch: phone ? -1.05 : -0.71 });
    assert.equal(S.shoot().hit[0]?.i, 1);
    rest(S, 1); assert.ok(!S.joined, 'looking down is not turning away');
    turn(S, 180); assert.equal(S.joined?.twin, 'girl');
    turn(S, 540); assert.equal(S.props.filter((p) => p.kind === 'granny').length, 1);
    S.x = 0; S.z = phone ? 3.45 : 5.1;
    S.step(1 / 60, { pitch: phone ? 0.42 : 0.1 });
    assert.equal(S.ready().length, 0, 'the people without their reflections are not enough');
    S.step(1 / 60, { pitch: phone ? -0.28 : -0.2 });
    const shot = S.shoot();
    assert.ok(shot.all);
    assert.deepEqual(shot.hit[0].who.map((o) => o.t.twin), ['girl', 'kid']);
  }
});

test('what she asks for only turns up where it is any use', () => {
  for (const [i, L] of STORY.entries()) for (const [kind, spots] of Object.entries(L.where || {})) for (const [k, a] of L.asks.entries()) if (a.a === kind || (a.kind === kind && !a.prop)) for (const at of spots) for (const shape of [WIDE, PHONE]) assert.ok(rate(i, k, kind, at, shape, 2500) > 2, `${L.id} ${k + 1}: ${kind} at ${L.spots[at]}`);
});

test('whichever child is the last one, the telephone is within reach', () => {
  const L = pageFor(pageIndex('dinner')), q = L.asks[2], rng = new Rng(9);
  for (const shape of [WIDE, PHONE]) for (const [x, z] of L.seats) {
    const S = page('dinner', 1, shape), b = S.props.find((p) => p.kind === 'phone');
    for (const s of S.spots) { s.t = null; s.empty = true; }
    const t = S.addSpot({ x, z, first: ['rabbit', 'white'] }).t;
    let hits = 0;
    for (let n = 0; n < 700; n++) {
      const dx = b.x - t.x, dz = b.z - t.z, l = Math.hypot(dx, dz), d = rng.range(0.9, 9);
      S.x = b.x + dx / l * d + rng.range(-0.15, 0.15); S.z = b.z + dz / l * d + rng.range(-0.15, 0.15);
      if (Math.hypot(S.x, S.z) > L.radius - 0.4) continue;
      S.yaw = Math.atan2(b.x - S.x, S.z - b.z) + rng.range(-0.1, 0.1); S.pitch = rng.range(-0.15, 0.1);
      if (ASKS.on.test(q, S.frame(), S)) hits++;
    }
    assert.ok(hits > 30, `from ${x}, ${z}: ${hits}`);
  }
});

test('there is one of everything', () => {
  for (const L of STORY) for (let seed = 1; seed <= 6; seed++) {
    const S = page(L.id, seed);
    for (let i = 0; i < 40; i++) { turn(S, 47); const n = S.spots.filter((s) => s.t && ['cat', 'moon', 'fullmoon', 'elephant', 'kid'].includes(s.t.kind)).map((s) => s.t.kind); assert.equal(new Set(n).size, n.length, `${L.id}: ${n}`); }
  }
});

test('the water rises to the roofs, and they carry three things out', () => {
  const S = page('water'), house = S.props.find((p) => p.kind === 'house');
  rest(S, 5); const slow = house.sunk; assert.ok(slow > 0 && slow < 0.3, 'slowly at first');
  const boat = S.props.find((p) => p.kind === 'boat'), a = S.asks[0];
  a.done = true; S.level.after[0](S, [{ kind: 'cat', color: 'yellow' }, { kind: 'hen', color: 'white' }, { kind: 'cake', color: 'red' }, { kind: 'boat', prop: true }]);
  rest(S, 25);
  assert.deepEqual(S.kept, [['cat', 'yellow'], ['hen', 'white'], ['cake', 'red']]);
  assert.ok(Math.abs(house.sunk - house.sinks) < 0.01, 'up to the roof');
  assert.equal(boat.sunk, undefined, 'boats float');
  const o = S.outline(S.camera(), house);
  assert.ok(o.y1 > 0.5 && o.y1 < 1.4, `the roof still shows: ${o.y1.toFixed(2)} m`);
});

test('children: one more each time, then one less, and the last one stays if you hold on', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const S = page('dinner', seed), count = () => S.spots.filter((s) => s.t?.kind === 'rabbit').length;
    assert.equal(count(), 1);
    for (let i = 0; i < 24 && count() < 4; i++) { turn(S, 180); rest(S, 0.3); turn(S, 180); rest(S, 0.3); }
    assert.ok(count() >= 4, `more and more: ${count()}`);
    S.asks[0].done = true; S.level.after[0](S, S.spots.filter((s) => s.t?.kind === 'rabbit').slice(0, 4).map((s) => ({ t: s.t })));
    let was = 9;
    for (let i = 0; i < 40 && count() > 1; i++) { for (const s of S.spots) if (s.t?.kind === 'rabbit') { look(S, s.t); rest(S, 0.2); break; } turn(S, 180); rest(S, 0.3); assert.ok(count() <= was, 'never more'); was = count(); }
    assert.equal(count(), 1, 'until there is one');
    look(S, S.spots.find((s) => s.t?.kind === 'rabbit').t); S.step(1 / 60, { yaw: S.yaw, pitch: 0 });
    const r = S.ready();
    if (!r.length) continue;                                    // something stands in front: another time
    S.shoot(); turn(S, 180); rest(S, 1); turn(S, 180); rest(S, 0.3);
    assert.equal(count(), 1, 'the one on the photograph stays');
  }
});

test('if you let the last one go, she starts again', () => {
  const S = page('dinner', 5), count = () => S.spots.filter((s) => s.t?.kind === 'rabbit').length;
  S.asks[0].done = true; S.level.after[0](S, S.spots.filter((s) => s.t?.kind === 'rabbit').map((s) => ({ t: s.t })));
  look(S, S.spots[0].t); rest(S, 0.3); turn(S, 180); rest(S, 0.5);
  assert.equal(count(), 0);
  rest(S, 2.5);
  assert.ok(count() > 0, 'here they are again');
});

test('a child grows every time you look away, unless there is a photograph', () => {
  const S = page('you', 2), s = S.spots.find((q) => q.fate === 'grow');
  assert.equal(s.age, 0);
  look(S, s.t); rest(S, 0.3); turn(S, 180); rest(S, 0.4);
  assert.equal(s.age, 1);
  look(S, s.t); rest(S, 0.3); S.shoot(); turn(S, 180); rest(S, 2);
  assert.equal(s.age, 1, 'held by the photograph');
  for (const q of S.spots) if (q.t) q.t.pinned = false;
  for (let i = 0; i < AGES.length && s.t; i++) { look(S, s.t); rest(S, 0.3); turn(S, 180); rest(S, 0.4); }
  assert.equal(s.t, null, 'and one day there is nobody');
});

test('once you were as tall as the cat, no photograph keeps you small', () => {
  const S = page('you', 3), s = S.spots.find((q) => q.fate === 'grow');
  look(S, s.t); rest(S, 0.3); S.shoot();
  S.asks[0].done = true; S.level.after[0](S);
  for (let i = 1; i < 4; i++) { turn(S, 180); rest(S, 0.4); assert.equal(s.age, i); look(S, s.t); rest(S, 0.3); }
});

test('the fog gets thicker with every photograph, and anything may sit on anything', () => {
  const S = page('names', 2), far = S.sight;
  S.asks[0].done = true; rest(S, 12); const mid = S.sight; S.asks[1].done = true; rest(S, 12);
  assert.ok(far > mid && mid > S.sight, `${far} ${mid} ${S.sight}`);
  for (const L of STORY) if (L.asks.some((a) => a.is === 'on' && !a.b)) for (const k of L.pool.map(kindOf)) assert.ok(SEAT[k], `somewhere to sit on a ${k}`);
});

test('she is there as long as she is on the last photograph, and the door is no better than anything else', () => {
  const S = page('shore', 4), her = S.spots[0];
  look(S, her.t); assert.ok(S.ready().length); S.shoot();
  assert.ok(S.homeward?.t.kind === 'door', 'a door behind you');
  assert.equal(S.door, null, 'but it is not the way out yet');
  turn(S, 180); rest(S, 1); turn(S, 180); rest(S, 0.2);
  assert.equal(her.t?.kind, 'sitter', 'the photograph holds her');
  look(S, S.homeward.t); for (let i = 0; i < 12 && S.homeward.t.kind !== 'door'; i++) { turn(S, 180); rest(S, 0.3); look(S, S.homeward.t); rest(S, 0.1); }
  const d = S.homeward.t; S.x = d.x + Math.sin(d.yaw) * 3; S.z = d.z + Math.cos(d.yaw) * 3; look(S, d); rest(S, 0.1);
  assert.ok(S.ready().length, 'photograph the door'); S.shoot();
  assert.ok(S.door?.open, 'now it leads out');
  assert.ok(!S.both);
  turn(S, 180); rest(S, 0.5);
  assert.equal(her.t, null, 'and she is gone');
});

test('or both of them on one picture', () => {
  const S = page('shore', 6), her = S.spots[0];
  look(S, her.t); S.shoot();
  const s = S.homeward, h = her.t; s.t.x = s.x = h.x + 1.8; s.t.z = s.z = h.z; s.t.yaw = 0; S.x = h.x + 0.9; S.z = h.z + 5; S.yaw = 0; S.look(1 / 60);
  assert.ok(S.ready().length); S.shoot();
  assert.ok(S.both, 'she is on it too');
  turn(S, 180); rest(S, 1); turn(S, 180); rest(S, 0.2);
  assert.equal(her.t?.kind, 'sitter');
});

test('somebody who is leaving can’t be caught up with', () => {
  const S = page('helmet', 3), him = S.actors[0];
  S.yaw = 0;
  for (let i = 0; i < 60 * 14; i++) { S.step(1 / 60, { yaw: 0, pitch: 0, ahead: 1, speed: 4.6 }); assert.ok(Math.hypot(him.x - S.x, him.z - S.z) > 6, 'never close'); }
  const z = him.z; rest(S, 4); assert.ok(Math.abs(him.z - z) < 6, 'he stops when you stop');
});

test('a picture she can’t place may be skipped', () => {
  const S = page('moons', 1);
  assert.equal(S.skip().i, 0); assert.ok(S.asks[0].skipped);
  assert.equal(S.asks.find((a) => !a.done).i, 1);
});
