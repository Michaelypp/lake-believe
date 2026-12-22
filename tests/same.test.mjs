// "Take the same picture": the code has to bring back the very photograph, for everybody, every day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Walk, fovFor } from '../src/core/walk.js';
import { LEVELS, levelFor } from '../src/core/levels.js';
import { wild, note, encode, decode, sameLevel, recreate, study, forget, likeness, dailyPicture, ENOUGH } from '../src/core/same.js';
import { Rng } from '../src/core/rng.js';
import { MESH_INFO } from '../src/gfx/meshes.js';

const make = (L, seed, aspect = 1.78) => new Walk(L, { rng: new Rng(seed), info: MESH_INFO, aspect, hfov: fovFor(aspect), sun: { az: 0.4, el: 0.2, size: 0.1 } });
/** walk about at random until there is something to photograph */
const wander = (S, R) => { for (let i = 0; i < 400; i++) { S.x = R.range(-8, 8); S.z = R.range(-8, 8); S.yaw = R.range(-3, 3); S.pitch = R.range(-0.3, 0.2); if (study(S).toys.length > 1) return; } };

test('a code brings back the same photograph, from anywhere on the lake', () => {
  let done = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const R = new Rng(seed * 3), i = seed % 3 ? -1 : (seed / 3) % LEVELS.length, world = i < 0 ? { seed: 1000 + seed } : { level: i }, L = i < 0 ? { ...wild(1000 + seed), pool: ['cat', 'whale', 'elephant', 'signal', 'hand', 'chair'] } : levelFor(i, 'zh');
    const S = make({ ...L, asks: [] }, seed, R.pick([0.47, 1, 1.78]));
    S.zoomTo(R.chance(0.4) ? R.range(1, 2.6) : 1);
    wander(S, R);
    for (const s of S.spots) if (s.t?.kind === 'whale') { s.t.air = R.chance(0.5); s.t.jump = s.t.air ? R.range(0.2, 0.8) : 0; }
    const d = note(S, world, R.range(0, 1.2)), seen = S.frame().filter((o) => !o.prop && !o.t.actor && o.in > 0.5 && o.w > 0.05).map((o) => [o.kind, o.color, o.X, o.Y, o.h]);
    if (!d) continue;                                              // nothing in sight, as happens in fog
    done++;
    const code = encode(d), e = decode('#' + code);
    assert.ok(code.length < 160 && /^[0-9a-zA-Z-]+$/.test(code), code);
    assert.ok(e, code);
    const B = make(sameLevel(e), seed + 500);
    recreate(B, e);
    const there = B.frame().filter((o) => !o.prop);
    for (const [kind, color, X, Y, h] of seen) assert.ok(there.some((o) => o.kind === kind && o.color === color && Math.abs(o.X - X) < 0.05 && Math.abs(o.Y - Y) < 0.08 && Math.abs(o.h / h - 1) < 0.06), `${kind} is not where it was (seed ${seed})`);
    const v = study(B), r = likeness(v, B.frame(), B);
    assert.ok(r.like > 0.999 && !r.missing.length);
  }
  assert.ok(done > 50);
});

test('nonsense is not a photograph', () => {
  for (const h of ['', '#', '#s-', '#s-w1-abc-', '#s-l99-aaaaaaaaaaaaa-', '#s-w1-aaaaaaaaaaaaa-aaaaZZaaaa', '#l-3', '#p-000-xx-1', '#s-w1-aaaaaaaaaaaaa-' + 'a'.repeat(131), null, undefined]) assert.equal(decode(h), null, String(h));
});

test('there is a photograph for every day, it is the same for everybody, and it can be taken again', () => {
  const codes = new Set();
  for (let n = 1; n <= 90; n++) {
    const d = dailyPicture(n, MESH_INFO);
    assert.ok(d, `day ${n} has none`);
    codes.add(encode(d));
    if (n % 15 === 0) assert.equal(encode(dailyPicture(n, MESH_INFO)), encode(d), 'the same again');
    for (const aspect of [1.78, 0.47]) {
      const S = make(sameLevel(d), n, aspect);
      recreate(S, d);
      const v = study(S);
      assert.ok(v.toys.length >= 2 && v.props.length >= 1, `day ${n}: something to look at and something to go by`);
      forget(S, v, [aspect, fovFor(aspect)]);
      assert.equal(S.ready().length, 0, 'not from the start');
      assert.ok(Math.hypot(d.cam.x, d.cam.z) < S.level.radius, 'the spot is on the lake');
      // everything in its place, whatever else there is; and nobody standing where you have to stand
      for (const s of S.spots) S.make(s, s.due || S.draw(s));
      Object.assign(S, d.cam);
      for (const t of S.all()) assert.ok(!t.solid || t.y > 0.8 || Math.hypot(t.x - S.x, t.z - S.z) > t.solid + 0.3, `day ${n}: ${t.kind} stands in the way`);
      const r = likeness(v, S.frame(), S);
      assert.ok(!r.missing.length && r.like > 0.99 && r.right.size === v.toys.length, `day ${n} on ${aspect}: ${r.like}`);
      S.look(0.02);
      assert.equal(S.ready().length, 1);
      S.x += Math.cos(S.yaw) * 2.4; S.z += Math.sin(S.yaw) * 2.4; S.look(0.02);
      assert.ok(likeness(v, S.frame(), S).like < ENOUGH, 'a big step to the side is not the same picture');
    }
  }
  assert.equal(codes.size, 90, 'no two days alike');
});
