// The twelve places on foot: what changes, what stays, and whether every photograph on every slip can be taken.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Walk, TALL, SEAT, HOLE, wrap } from '../src/core/walk.js';
import { LEVELS, levelFor, levelIndex } from '../src/core/levels.js';
import { ASKS } from '../src/core/asks.js';
import { COLORS } from '../src/core/kinds.js';
import { Rng } from '../src/core/rng.js';
import { MESH_INFO } from '../src/gfx/meshes.js';
import { THEME_NAMES } from '../src/gfx/sky.js';
import { T, lang } from '../src/ui/i18n.js';
import { solve, sunOf } from '../tools/sim/solve.mjs';

const DEG = Math.PI / 180, WIDE = [1.78, 76], PHONE = [0.47, 42.4];
const go = (L, seed = 1, [aspect, fov] = WIDE) => new Walk(L, { rng: new Rng(seed), info: MESH_INFO, aspect, hfov: fov * DEG, sun: sunOf(L) });
const place = (id) => levelFor(levelIndex(id), 'zh');
const kindOf = (p) => (Array.isArray(p) ? p[0] : p);
/** turn by so many degrees at the speed of a head */
const turn = (S, deg, dt = 1 / 60) => { const n = Math.max(1, Math.ceil(Math.abs(deg) / 5)); for (let i = 0; i < n; i++) S.step(dt, { yaw: S.yaw + deg / n * DEG, pitch: S.pitch }); };
const rest = (S, secs, go = {}) => { for (let t = 0; t < secs; t += 1 / 60) S.step(1 / 60, { yaw: S.yaw, pitch: S.pitch, ...go }); };
const plain = { id: 't', sky: ['mon', 0.3, 0.5, 40], start: [0, 0, 0], radius: 20, par: 9, asks: [{ is: 'count', kind: 'cat', n: 9 }], pool: ['chair', 'lamp', 'phone', 'cactus', 'owl'], props: [], spots: [[0, -5]] };

test('every place has its words, its pictures and a model for everything in it', () => {
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
  for (const id of ['zh', 'en']) {
    lang.id = id;
    for (const [i, L0] of LEVELS.entries()) {
      const L = levelFor(i, id), P = T().places[L0.id];
      assert.ok(P, `${id} ${L0.id}`);
      assert.ok(P[0] && P[1], `${id} ${L0.id}: a name and a line`);
      assert.equal(P[2].length, L.asks.length, `${id} ${L0.id}: a name for every photograph`);
      assert.equal(P[3].length, L.asks.length, `${id} ${L0.id}: a hint for every photograph`);
      assert.ok(L.sky[0] === 'fog' || THEME_NAMES.includes(L.sky[0]), L.sky[0]);
      for (const k of [...L.pool.map(kindOf), ...L.props.map((p) => p[0])]) { assert.ok(MESH_INFO[k], `a model for ${k}`); assert.ok(TALL[k], `how tall ${k} is`); }
      for (const a of L.asks) {
        assert.ok(ASKS[a.is], a.is);
        if (a.is === 'on' || (a.is === 'sun' && !a.through)) assert.ok(SEAT[a.b], `somewhere to sit on ${a.b}`);
        if (a.through) assert.ok(HOLE[a.b], `a hole in ${a.b}`);
      }
    }
  }
  lang.id = 'zh';
});

test('what you can’t see changes, what you can see doesn’t', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const S = go(plain, seed), was = S.spots[0].t;
    rest(S, 3);
    assert.equal(S.spots[0].t, was, 'nothing changes while you look at it');
    turn(S, 180); rest(S, 0.4);
    assert.notEqual(S.spots[0].t, was, 'behind your back it does');
    const now = S.spots[0].t;
    assert.ok(now.kind !== was.kind || now.color !== was.color, 'into something else');
    rest(S, 5);
    assert.equal(S.spots[0].t, now, 'once, not again and again');
  }
});

test('nothing ever changes in plain sight, wherever you walk', () => {
  for (const [i, L0] of LEVELS.entries()) {
    const L = levelFor(i, 'zh'), S = go(L, 40 + i), R = new Rng(7 + i);
    let yaw = 0, right = 0, ahead = 1;
    for (let n = 0; n < 1500; n++) {
      if (n % 40 === 0) { yaw = R.range(-3, 3); right = R.range(-1, 1); ahead = R.range(-0.6, 1); }
      const seen = S.spots.map((s) => (s.t && s.t.sees ? [s, s.t, s.t.kind, s.t.color] : null)).filter(Boolean), at = S.events.length;
      S.step(1 / 30, { yaw: S.yaw + yaw / 30, pitch: S.pitch, right, ahead });
      const shy = S.events.slice(at).filter((e) => e.type === 'shy').map((e) => e.t.spot);
      for (const [s, t, k, c] of seen) if (!shy.includes(s)) assert.ok(s.t === t && t.kind === k && t.color === c, `${L0.id}: ${k} turned into ${s.t?.kind} while in sight`);
      assert.ok(Math.hypot(S.x, S.z) <= (L.radius || 15) + 1e-6 && Number.isFinite(S.x) && Number.isFinite(S.z), 'you stay on the lake');
      if (n % 97 === 0) S.shoot();
      S.drain();
    }
  }
});

test('the lake holds on to the last photograph, and to that one only', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const S = go(plain, seed), was = S.spots[0].t;
    S.shoot();
    assert.ok(was.pinned);
    turn(S, 180); rest(S, 1); turn(S, 180); rest(S, 0.2);
    assert.equal(S.spots[0].t, was, 'what is on it waits');
    turn(S, 180); S.shoot();
    assert.ok(!was.pinned, 'a photograph of something else lets go');
    turn(S, 180); turn(S, 180); rest(S, 0.3);
    assert.notEqual(S.spots[0].t, was);
  }
});

test('behind a column counts as out of sight', () => {
  const S = go({ ...plain, props: [['column', 0, -3]], spots: [[0, -8]] }, 5), was = S.spots[0].t;
  assert.ok(!was.sees, 'the column hides it');
  S.x = 3; S.look(0.02); assert.ok(S.spots[0].t.sees, 'from the side it can be seen');
  const seen = S.spots[0].t;
  S.x = 0; rest(S, 0.4);
  assert.notEqual(S.spots[0].t, seen, 'and it changes when you step back behind the column');
});

test('a longer lens sees less, and what it doesn’t see changes', () => {
  const S = go({ ...plain, spots: [[0, -6], [3.4, -6]] }, 8), [mid, side] = S.spots.map((s) => s.t);
  assert.ok(mid.sees && side.sees);
  for (let i = 0; i < 30; i++) { S.zoomTo(1 + i / 29 * 1.4); S.step(1 / 60); }
  rest(S, 0.3);
  assert.equal(S.spots[0].t, mid, 'what is still in the picture stays');
  assert.notEqual(S.spots[1].t, side, 'the rest is out of sight');
  const o = S.outline(S.camera(), S.spots[0].t); S.zoomTo(1);
  assert.ok(o.h > S.outline(S.camera(), S.spots[0].t).h * 2, 'and it looks closer');
});

test('the picture is where the outlines say it is', () => {
  const S = go(plain, 3), c = S.camera(), o = S.outline(c, S.spots[0].t);
  assert.ok(Math.abs(o.X) < 0.12 && o.in === 1, 'straight ahead is the middle of the picture');
  assert.ok(o.b < o.e && o.m1 <= o.b + 1e-6, 'the mirror image hangs below the thing');
  turn(S, 20);
  assert.ok(S.outline(S.camera(), S.spots[0].t).X < -0.2, 'turn right and it moves to the left');
  const U = go({ ...plain, upside: true }, 3), v = U.outline(U.camera(), U.spots[0].t);
  assert.ok(v.m0 >= v.e - 1e-6 || v.m1 >= v.e, 'upside down, the mirror image is on top');
});

test('rabbits never change; there are more of them every time', () => {
  const L = place('rabbits'), S = go(L, 9);
  const count = () => S.spots.filter((s) => s.t.kind === 'rabbit').length;
  const first = S.spots[0].t;
  assert.equal(first.kind, 'rabbit');
  for (let i = 0; i < 12; i++) { turn(S, 180); rest(S, 0.5); turn(S, 180); rest(S, 0.5); }
  assert.equal(S.spots[0].t, first);
  assert.ok(count() >= 6, `only ${count()} rabbits after a dozen looks`);
  assert.ok(count() <= L.most);
});

test('whales on one photograph jump together', () => {
  const S = go({ ...plain, sync: true, pool: ['whale'], spots: [[-2, -7], [0, -8], [2, -7]] }, 4);
  S.shoot();
  assert.equal(new Set(S.spots.map((s) => s.t.phase)).size, 1);
  let up = 0;
  for (let t = 0; t < 6; t += 1 / 60) { S.step(1 / 60, { yaw: S.yaw }); const a = S.spots.map((s) => s.t.air); assert.equal(new Set(a).size, 1); up += a[0] ? 1 : 0; }
  assert.ok(up > 60);
});

test('nobody wins by opening their eyes', () => {
  for (const [i, L0] of LEVELS.entries()) {
    if (L0.gentle) continue;
    for (const shape of [WIDE, PHONE]) for (let seed = 1; seed <= 25; seed++) {
      const S = go(levelFor(i, 'zh'), seed * 31, shape), r = S.ready().filter((q) => q.ask.is !== 'air');
      assert.equal(r.length, 0, `${L0.id}, seed ${seed}: ${r.map((q) => q.ask.is)} at the very start`);
    }
  }
});

test('the way out stands behind you, and leads on', () => {
  for (const [i] of LEVELS.entries()) for (let seed = 1; seed <= 6; seed++) {
    const S = go(levelFor(i, 'zh'), seed);
    rest(S, 0.3, { ahead: 1 });
    const d = S.openDoor();
    assert.ok(Math.hypot(d.x, d.z) < S.level.radius, 'on the lake');
    const o = S.outline(S.camera(), d);
    assert.ok(Math.hypot(d.x - S.x, d.z - S.z) > 1.2, 'not on top of you');
    S.drain();
    for (let t = 0; t < 30 && !S.left; t += 1 / 60) S.step(1 / 60, { yaw: S.yaw + wrap(Math.atan2(d.x - S.x, -(d.z - S.z)) - S.yaw) * 0.2, pitch: 0, ahead: 1, right: Math.sin(t * 2) * 0.25 });
    assert.ok(S.left, `${S.level.id}: you can walk through it`);
    assert.ok(o, 'it has an outline');
  }
});

test('every photograph on every slip can be taken, on a wide screen and on a phone', () => {
  for (const [i, L0] of LEVELS.entries()) for (const ask of levelFor(i, 'zh').asks) for (const shape of [WIDE, PHONE]) {
    let r = null;
    for (let seed = 1; seed <= 6 && !r?.hits; seed++) r = solve(levelFor(i, 'zh'), ask, shape, { tries: 5000, seed });
    assert.ok(r.hits > 0, `${L0.id}: ${JSON.stringify(ask)} on ${shape[0]}`);
  }
});

test('colours on the slips are colours of the lake', () => {
  for (const L of LEVELS) for (const a of L.asks) { if (a.color) assert.ok(COLORS.includes(a.color)); for (const c of a.of || []) assert.ok(COLORS.includes(c) || MESH_INFO[c], c); }
});

test('three means three', () => {
  const S = go({ ...plain, asks: [{ is: 'count', kind: 'cat', n: 3 }], pool: ['cat'], spots: [[-2.4, -7], [-0.8, -7.4], [0.8, -7.4], [2.4, -7]] }, 2);
  assert.equal(S.spots.filter((s) => s.t.kind === 'cat').length, 4);
  assert.equal(S.ready().length, 0, 'four are too many');
  S.make(S.spots[3], ['chair', 'red']); S.look(0.02);
  assert.equal(S.ready().length, 1, 'three will do, whatever else there is');
  S.make(S.spots[2], ['chair', 'red']); S.look(0.02);
  assert.equal(S.ready().length, 0, 'two are too few');
});

test('a jump of the mouse that no hand has made is left out, a flick isn’t', async () => {
  globalThis.matchMedia ||= () => ({ matches: false });
  const { Steady } = await import('../src/input.js');
  const run = (list) => { const s = new Steady(); let x = 0, t = 1000; for (const d of list) { t += 4; x += s.feed(d, 0, t)[0]; } return x; };
  const calm = [6, 7, 7, 8, 7, 6, 7, 8];
  assert.equal(run([...calm, 560, ...calm]), 112, 'one big jump to the right');
  assert.equal(run([...calm, 560, -560, ...calm]), 112, 'there and back again');
  assert.equal(run([...calm, -430, ...calm]), 112, 'or to the left');
  const flick = [3, 9, 24, 60, 130, 190, 210, 160, 90, 40, 12, 4];
  assert.equal(run(flick), flick.reduce((a, b) => a + b, 0), 'a fast flick arrives whole');
  assert.equal(run([80, 95, 90, 70, 30]), 365, 'even from a standstill on a slow screen');
});
