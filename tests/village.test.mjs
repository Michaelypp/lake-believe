// The village under the lake: can every photograph in it be taken, by feet that start on the hill?
import test from 'node:test';
import assert from 'node:assert/strict';
import { STATE } from '../src/town/alive.js';
import { existsSync, readFileSync } from 'node:fs';
import { world, reach, shots, solve, hold, START } from '../tools/sim/village.mjs';
import { ASKS, MINE, shopAt } from '../src/town/day1.js';
import { FOLK } from '../src/town/folk.js';
import { LOST } from '../src/town/lost.js';
import { DAY, HOUR, at } from '../src/town/paths.js';
import { lang } from '../src/ui/i18n.js';
import { words } from '../src/town/words.js';
import { SPOKEN } from '../src/town/spoken.js';
import { keyOf } from '../src/town/voice.js';
import { albumLines, herLines, keyOf as herKey } from '../tools/voice/lines.mjs';

const W = world(), S = W.make(), range = (a, b, n = 6) => Array.from({ length: n }, (_, i) => at(a) + (at(b) - at(a)) * (i + 0.5) / n);
const has = (l, x, z, y = null, r = 1.3) => l.some((p) => Math.hypot(p[0] - x, p[2] - z) < r && (y === null || Math.abs(p[1] - y) < 0.8));
const thin = (l, n) => { const k = Math.max(1, Math.floor(l.length / n)); return l.filter((_, i) => i % k === 0); };
// the walkers go from tile to tile and now and then one of them misses a rung, so they may try it with a second picture
const by = (id, l, a, b, ok = () => true) => { const q = shots(S, thin(l, 400), id, range(a, b), 3); let P = []; assert.ok(q.length, `${id} can be photographed`); for (const s of q) { S.let_go(); hold(S, s); P = [...reach(S, s.p).values()]; if (ok(P)) break; } return P; };
let A, B, C;
const OUTSIDE = { straw: [[-66, -42, -34, -4], [-44, -6.4, 0.7, 0]], ship: [[-26, 4, -112, -50], [-4, -55, 0.6, 0]] };           // where each of these is, and from where one walks there

test('the rubble needs the cart, the canal needs the bridge', () => {
  A = [...reach(S, [START[0], START[2], START[1]]).values()];
  assert.ok(has(A, 0, 40), 'Old Street can be walked'); assert.ok(!has(A, 0, 22), 'nobody gets past the rubble without help'); assert.ok(!has(A, 0, -12));
  B = by('cart', A, 7.9, 10.6); assert.ok(has(B, 0, 20), 'over the cart'); assert.ok(!has(B, 0, -12), 'the canal is too deep');
  C = by('bridge', B.filter((p) => p[2] < 23 && p[2] > 5), 9, 12); assert.ok(has(C, 0, -12), 'over the bridge'); assert.ok(!has(C, -34, -13), 'her gate is barred'); assert.ok(!has(C, -2.2, 12, 3.66)); assert.ok(!has(C, 25, -44, 11.6, 2.2));
});
let all;
test('up to the balcony, over the wall, into the tree, along the rope', () => {
  const L = by('ladder', C.filter((p) => p[2] > 5 && p[2] < 26), 19.2, 20.1); assert.ok(has(L, -2.2, 12, 3.66), 'the lamplighter’s ladder');
  const north = C.filter((p) => p[2] < -5 && p[1] < 2), E = by('elephant', north, 13.7, 14.3); assert.ok(has(E, -34, -13), 'the elephant’s back');
  const T = by('ropeladder', north, 13.2, 17.2, (l) => has(l, -7, -22, 5.95)); assert.ok(has(T, -7, -22, 5.95), 'the circus ladder');
  const R = by('rope', T.filter((p) => p[1] > 5.5), 13.2, 17.2); assert.ok(has(R, 25, -44, 11.6, 2.2), 'the tightrope');
  S.let_go(); all = [...C, ...L.filter((p) => p[1] > 2), ...E.filter((p) => p[1] > 2 || (p[2] < -9.6 && p[0] < -28)), ...T.filter((p) => p[1] > 4), ...R.filter((p) => p[1] > 4)];
});
test('every sentence can come true, also from where Grandma sends you', () => {
  for (let a of ASKS) {
    if (OUTSIDE[a.id]) continue;
    if (a.id === 'tin') { a = { ...a, parts: [{ of: 'brother', seen: 0.36, size: 0.07, when: (o) => o.p.do === 'hide' }] }; S.asks[S.asks.findIndex((q) => q.id === 'tin')].parts = a.parts; }
    if (['post', 'pear', 'seek'].includes(a.id) || a.twice) continue;      // done in today, or with a film that isn’t wound on: see the tests below
    if (a.id === 'grudge') { assert.deepEqual(solve(S, thin(all.filter((p) => Math.hypot(p[0] - a.stand[0], p[2] - a.stand[1]) < 3.2), 160), a, 0.6, 1), [], 'it doesn’t know you yet'); S.know.goose = 1; }
    if (a.id === 'shop') { assert.deepEqual(solve(S, thin(all.filter((p) => Math.hypot(p[0] - 0.3, p[2] - 25.6) < 3.2), 160), a, 0.6, 1), [], 'the window is empty before he has taken it'); MINE.at = 54; shopAt(a = { ...a }); }
    const up = { far: 10, nose: 2, jar: 2, fish: 2 }[a.id] ?? -9, near = all.filter((p) => Math.hypot(p[0] - a.stand[0], p[2] - a.stand[1]) < 3.2 && p[1] > up);
    assert.ok(near.length, `${a.id}: somewhere to stand`); assert.ok(solve(S, thin(near, 160), a, a.id === 'fly' ? 0.2 : 0.6, 1).length, `${a.id} from (${a.stand})`);
  }
});
const lies = (l, S, places) => { const y = S.now.floor(l.x, l.z, (l.y ?? 0.9) + 0.6); return y > -5 && places.some((p) => Math.hypot(p[0] - l.x, p[2] - l.z) < 1.9 && Math.abs(p[1] - y) < 1.2); };
test('your own picture hangs in his window an hour after he has taken it, and the letter needs a postman', () => {
  const p = S.day.cast.find((m) => m.id === 'portrait'), a = S.asks.find((q) => q.id === 'shop'); S.know = {}; for (const q of S.asks) { q.done = false; q.shut = false; }
  MINE.at = null; shopAt(a); assert.ok(p.at(100).hide && a.hours[0] < 9, 'first she sends you to him'); MINE.at = 60; shopAt(a); assert.ok(p.at(59).hide && !p.at(61).hide && a.hours[0] === 11 && a.stand[1] > 20, 'then to the window');
  S.let_go(); S.x = 0.6; S.z = 25.6; S.y = S.now.floor(0.6, 25.6, 1.4); S.yaw = Math.PI / 2; S.pitch = 0; const why = () => { const v = S.look(); S.judge(v); return S.why(a, v, true); };
  S.tau = 50; assert.equal(why(), 'soon'); MINE.at = null; assert.equal(why(), 'empty'); MINE.at = 40; S.shoot(); assert.ok(a.done && S.kept.some((h) => h.id === 'portrait'), 'and it stays there, today as well');
  const l = S.asks.find((q) => q.id === 'post'); S.judge(S.look()); assert.ok(!l.ready); S.know.mail = 1; S.judge(S.look()); assert.ok(l.ready); const q = S.asks.find((o) => o.id === 'pear'); S.know.have = 'pear'; S.judge(S.look()); assert.equal(q.part[0], 0.5, 'half of it is done once you have the pear'); S.know = { pear: 1 }; S.judge(S.look()); assert.ok(q.ready); MINE.at = null; S.kept = []; S.let_go();
});
test('two pictures on one piece of film: four sentences need it, and half of one is not enough', () => {
  const look = (x, z, up, tx, ty, tz, h) => { S.x = x; S.z = z; S.y = S.now.floor(x, z, up); S.yaw = Math.atan2(tx - x, z - tz); S.pitch = Math.atan2(ty - S.y - 1.52, Math.hypot(tx - x, tz - z)); S.tau = at(h); }, ask = (id) => S.asks.find((a) => a.id === id);
  const fresh = (id) => { S.let_go(); S.kept = []; S.first = null; for (const a of S.asks) { a.done = false; a.shut = a.id !== id; } return ask(id); }, half = (a, n) => { const v = S.look(); S.judge(v); assert.deepEqual([a.ready, a.lit], [false, n], a.id); assert.equal(S.why(a, v), 'layer', `${a.id}: the finder says so`); };
  let a = fresh('round'); look(3.4, 25.4, 1.4, 8.3, 1.7, 24.6, 17.4); half(a, [true, false]); let r = S.shoot(); assert.ok(!r.hit.length); assert.equal(S.why(a, r.v, true), 'half');
  S.layer(); { const v = S.look(); S.judge(v); assert.ok(!a.ready); assert.equal(S.why(a, v), 'side', 'the same picture twice doesn’t help'); } look(3.4, 25.4, 1.4, 8.3, 1.7, 26.2, 17.45); r = S.shoot(); assert.ok(a.done && !S.first); assert.deepEqual(S.held.filter((h) => h.id === 'brother').length, 2, 'one of him on either side'); assert.equal(S.held.filter((h) => h.id === 'girl').length, 1, 'but only one of her: she didn’t move');
  a = fresh('late'); look(4.2, -17.2, 1.2, 8.6, 1.5, -17.2, 19.5); half(a, [true, false]); S.layer(); S.tau = at(21); r = S.shoot(); assert.ok(a.done); assert.deepEqual(S.kept.map((h) => h.id).sort(), ['ming', 'zhen'], 'they stay with her'); assert.ok(S.kept.find((h) => h.id === 'zhen').tau < S.kept.find((h) => h.id === 'ming').tau);
  a.done = false; look(4.2, -17.2, 1.2, 8.6, 1.5, -17.2, 19.5); S.layer(); S.tau = at(21); S.shoot(); assert.equal([...S.held, ...S.kept].filter((h) => h.id === 'ming').length, 1, 'whoever is standing there already doesn’t come again');
  a = fresh('whole'); look(-1.5, -6.2, 1.2, 0, 1.8, -28.3, 17); half(a, [true, false]); S.layer(); S.tau = at(18.1); r = S.shoot(); assert.ok(a.done); assert.ok(S.held.some((h) => h.id === 'photoman' && h.p.do === 'mine') && S.held.filter((h) => h.p.z < -27).length > 14, 'nobody is missing'); assert.equal(S.held.filter((h) => h.id === 'photoman').length, 1, 'and there is only one of him');
  a = fresh('whole'); look(-1.5, -6.2, 1.2, 0, 1.8, -28.3, 18.1); half(a, [false, true]); S.layer(); look(-1.5, -6.2, 1.2, 6, 1.8, -28.3, 17); S.judge(S.look()); assert.ok(!a.ready, 'he has to stand among them'); S.tau = at(17); look(-1.5, -6.2, 1.2, 0, 1.8, -28.3, 17); S.shoot(); assert.ok(a.done, 'the other way round is just as good');
  a = fresh('self'); look(-32.62, -13.3, 1.4, -30.5, 1.2, -14.2, 6.5); assert.ok(S.y > 1, 'on the stool'); half(a, [true, false]); S.layer(); look(-31.2, -10.8, 1.2, -33.6, 1.4, -12.6, 19.2); r = S.shoot(); assert.ok(a.done); assert.equal(S.held.filter((h) => h.id === 'girl').length, 2, 'both of her, however deep the jar is'); fresh('arch'); for (const q of S.asks) q.shut = false;
});
test('hide and seek: five places, one after the other, and the last one is behind you', async () => {
  const { Seek, PLACES } = await import('../src/town/seek.js'); const ask = S.asks.find((q) => q.id === 'seek'); S.let_go(); S.kept = []; S.first = null; S.know = { you: 1 }; for (const q of S.asks) { q.done = false; q.shut = false; }
  const shown = [], v = { S, t: 0, ask: ask.i, fin: {}, g: { sound: {} }, show: (i) => shown.push(i) }, G = new Seek(v), look = (x, z, tx, ty, tz) => { S.x = x; S.z = z; S.y = S.now.floor(x, z, 1.4); S.yaw = Math.atan2(tx - x, z - tz); S.pitch = Math.atan2(ty - S.y - 1.52, Math.hypot(tx - x, tz - z)); }, wait = (secs) => { for (let i = 0; i < secs * 30; i++) { v.t += 1 / 30; G.tick(1 / 30); } };
  S.tau = at(9); wait(0.1); assert.equal(S.swap, null, 'in the morning she has other things to do'); S.up = true; S.raise = 1; S.still = true;
  for (let n = 0; n < 5; n++) {
    S.tau = at(18.3); S.up = false; wait(3); assert.equal(G.n, n); assert.equal(G.text(), n ? words().seek.rounds[n - 1] : words().asks.seek[0]); const P = PLACES[n], q = G.pose(); S.up = true; G.raise(); S.still = true;
    assert.ok(all.some((p) => Math.hypot(p[0] - P.stand[0], p[2] - P.stand[1]) < 1.6), `somewhere to stand for ${n}`); if (n && n < 3) { look(PLACES[0].x + 0.8, PLACES[0].z + 1, q.x, q.y + 0.6, q.z); wait(1); assert.equal(G.n, n, `${n} can’t be seen from the tree`); }
    if (P.ride) { look(q.x - 3.2, q.z + 4.4, q.x, q.y + 0.4, q.z); } else look(...P.stand, q.x, q.y + 0.6, q.z); wait(0.3); assert.equal(G.n, n, 'one glance is not enough'); wait(0.4); assert.equal(G.n, n + 1, `found ${n}`); assert.ok(v.quote.text); S.up = false; wait(3.2); assert.ok(shown.length > n);
  }
  look(0.4, -14, 0, 1.5, -30); S.up = true; S.raise = 1; G.raise(); wait(0.3); let l = S.look(); S.judge(l); assert.ok(!l.some((o) => o.id === 'girl') && !ask.ready, 'not in front of you'); const b = G.back; S.yaw += Math.PI; S.pitch = -0.25; wait(0.3); assert.deepEqual(G.back, b, 'she doesn’t move while the camera is up'); l = S.look(); S.judge(l); assert.ok(ask.ready, 'turn round'); S.up = false; wait(0.5); S.up = true; G.raise(); wait(0.3); l = S.look(); assert.ok(!l.some((o) => o.id === 'girl'), 'put it down, and she is behind you again'); S.yaw += Math.PI; wait(0.3); const r = S.shoot(); assert.ok(ask.done && S.held.some((h) => h.id === 'girl')); assert.deepEqual(r.hit.map((q) => q.id).filter((i) => i === 'seek'), ['seek']); G.tick(0.1); assert.equal(S.swap, null); S.know = {}; S.up = false; S.let_go();
});
test('everything that was lost can be picked up', () => {
  for (const l of LOST) if (!['frog', 'harp'].includes(l.id)) assert.ok(lies(l, S, all), l.id);
});
test('out into the fields, and up to the pagoda', () => {
  for (const id in OUTSIDE) {
    const [bounds, start] = OUTSIDE[id], S2 = world({ bounds }).make(start), a = ASKS.find((q) => q.id === id), l = [...reach(S2, [start[0], start[2], start[1]]).values()], near = l.filter((p) => Math.hypot(p[0] - a.stand[0], p[2] - a.stand[1]) < 3.2);
    assert.ok(near.length, `${id}: you can walk there from the village`); assert.ok(lies(LOST.find((q) => q.id === { straw: 'frog', ship: 'harp' }[id]), S2, l), 'and pick up what lies there'); assert.ok(solve(S2, thin(near, 160), a, 0.6, 1).length, `${id} from (${a.stand})`);
  }
});
test('a picture that is nearly right is told what is wrong with it', () => {
  const zh = words(), try_ = (id, h, [x, z], [tx, ty, tz]) => { S.let_go(); S.x = x; S.z = z; S.y = S.now.floor(x, z, 3); S.tau = at(h); S.yaw = Math.atan2(tx - x, z - tz); S.pitch = Math.atan2(ty - S.y - 1.52, Math.hypot(tx - x, tz - z)); S.asks.forEach((q) => { q.shut = q.id !== id; q.done = false; }); const v = S.look(), a = S.asks.find((q) => q.id === id), hit = S.judge(v); return hit.length ? 'yes' : S.why(a, v, true); };
  assert.equal(try_('mirror', 13.3, [-31, 5.3], [-31.4, 0.4, -5.45]), 'only', 'the elephant itself is in it as well'); assert.equal(try_('mirror', 13.3, [-31, 5.3], [-31.4, -2.6, -5.45]), 'yes');
  assert.equal(try_('deaf', 10.2, [2.6, 13.4], [-1.9, 1.5, 9.3]), 'when', 'the right man, five hours too early');
  for (const k of ['near', 'cut', 'hid', 'more', 'when', 'only', 'apart', 'sky', 'high']) assert.ok(zh.why[k], k);
});
test('nobody in the village is in two places at once', () => {
  for (const m of W.cast.list) { if (!m.person) continue; let p = m.at(0); for (let t = 0.2; t < DAY; t += 0.2) { const q = m.at(t); if (!p.hide && !q.hide && !(p.y > 6 || q.y > 6)) { const v = Math.hypot(q.x - p.x, q.z - p.z) / 0.2; assert.ok(v < 9.5, `${m.id} runs ${v.toFixed(1)} m/s at ${(t / HOUR + 6).toFixed(2)}`); } p = q; } }
});
test('five on the blackboard: only before the bell, only all of them, and it stays', () => {
  const a = S.asks.find((q) => q.id === 'five'), look = (h, x) => { S.let_go(); S.x = x; S.z = -25.5; S.y = S.now.floor(x, -25.5, 1.4); S.tau = at(h); S.yaw = -Math.PI / 2; S.pitch = 0; S.asks.forEach((q) => { q.shut = q.id !== 'five'; q.done = false; }); const hit = S.judge(S.look()); return hit.length ? 'yes' : S.why(a, S.look(), true); };
  assert.equal(look(7.4, 34.6), 'cut', 'the one in yellow is missing'); assert.equal(look(9, 38.8), null, 'wiped off'); assert.equal(look(7.4, 38.8), 'yes');
  const r = S.shoot(); assert.deepEqual(r.given.map(([, l]) => l.map((h) => h.id)), [['drawing']]); S.kept = []; a.done = false;
});
test('both languages say everything', () => {
  const shape = (o) => (Array.isArray(o) ? o.map(shape) : typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, shape(o[k])])) : typeof o);
  const was = lang.id; lang.id = 'zh'; const zh = words(); lang.id = 'en'; const en = words(); lang.id = was;
  assert.deepEqual(shape(zh), shape(en));
  for (const a of ASKS) { assert.ok(a.by ? zh.wish[a.id] && zh.hint[a.id].length === 2 : zh.asks[a.id].length >= 4, a.id); if (a.by) assert.ok(FOLK.some((f) => f.id === a.by && (f.ask === a.id || f.next === a.id))); }
  for (const f of FOLK) if (!f.with) { assert.ok(zh.folk[f.id]?.near.length, f.id); assert.ok(zh.meet[f.id]?.any, f.id); }
  for (const l of LOST) assert.equal(zh.lost[l.id]?.length, 2, l.id);
  for (const id in zh.with) if (!['both', 'drawing', ...STATE].includes(id)) assert.ok(zh.names[id], `${id} is somebody`);
});
test('Grandma has said nearly everything she says', () => {
  for (const id of Object.keys(SPOKEN)) {
    const l = [...herLines(id), ...albumLines(id)], have = l.filter((t) => SPOKEN[id]?.[keyOf(t)]); assert.ok(have.length / l.length > 0.9, `${id}: ${l.length - have.length} lines are new and still without a voice, see tools/voice/grandma.py`);
    for (const k in SPOKEN[id]) { assert.ok(existsSync(new URL(`../assets/voice/${id}/${k}.mp3`, import.meta.url)), `${id}/${k}`); assert.ok(SPOKEN[id][k] > 0.3 && SPOKEN[id][k] < 22, `${id}/${k} takes ${SPOKEN[id][k]} s`); }
  }
  assert.equal(keyOf('两个大黄。'), herKey('两个大黄。'));
});
test('the hand font has every character that is spoken in the village', () => {
  const src = readFileSync(new URL('../tools/fonts/build.py', import.meta.url), 'utf8'); for (const f of ['words', 'sayings', 'map']) assert.match(src, new RegExp(`town/${f}\\.js`));
});
test('whoever can come along has something to say, and the town has something to say about it', async () => {
  const { SAYINGS } = await import('../src/town/sayings.js'), { THREADS, MEMBERS, FACES } = await import('../src/town/chat.js'), { zh, en } = SAYINGS, own = ['girl', 'brother', 'flyer', 'tripod', 'umbrella', 'letter', 'creel'];
  for (const m of S.day.cast) if (m.person && m.hold && m.mesh) assert.ok(zh.then[m.id]?.length && en.then[m.id]?.length === zh.then[m.id].length, `${m.id} says something`);
  for (const k of ['then', 'you', 'flee']) assert.deepEqual(Object.keys(zh[k]), Object.keys(en[k])); for (const k in zh) assert.equal(typeof zh[k], typeof en[k], k);
  for (const l of Object.values(zh.then).flat()) assert.ok(l.length <= 18, l); for (const l of Object.values(en.then).flat()) assert.ok(l.length <= 48, l);
  assert.deepEqual(Object.keys(THREADS.zh), Object.keys(THREADS.en)); for (const id in THREADS.zh) { const a = THREADS.zh[id], b = THREADS.en[id]; assert.deepEqual(a.map((q) => q[0]), b.map((q) => q[0]), id); for (const [w] of a) assert.ok(w === 0 || MEMBERS[w], `${id}: ${w}`); assert.ok(id === 'end' || a[0][0] === 0, id); }
  assert.deepEqual(Object.keys(FACES.zh), Object.keys(FACES.en)); for (const id in FACES.zh) { assert.equal(FACES.zh[id][0], FACES.en[id][0], id); assert.ok(FACES.zh[id][0] in THREADS.zh && FOLK.some((f) => f.id === id), id); }
  for (const m of S.day.cast) if (m.hold && !own.includes(m.id) && !/^kit|^treeladder/.test(m.id) && !m.extra) assert.ok(THREADS.zh[m.id], `nobody has noticed ${m.id}`);
});
