// Many people in one place: who may talk, who has a question mark, which way it is, and when she says a bit more
import test from 'node:test';
import assert from 'node:assert/strict';
let store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const { Folk, FOLK } = await import('../src/town/folk.js'), { Guide, AREA, LATER, TELLS, UP } = await import('../src/town/guide.js'), { save } = await import('../src/save.js'), { words } = await import('../src/town/words.js'), { lang } = await import('../src/ui/i18n.js');
const { world, shots, solve, reach } = await import('../tools/sim/village.mjs'), { ASKS } = await import('../src/town/day1.js'), { at } = await import('../src/town/paths.js');

const W = world({ bounds: [-71, 71, -128, 80] }), S = W.make([0.5, 78.4, 4.2, 0]); S.regive([['arch', 24], ['bridge', 72]]); S.now.drop(S.now.all.filter((s) => s.door));
/** as much of a village as the people in it need */
function village() {
  for (const k of ['done', 'met', 'hints', 'tips', 'people']) save.village[k] = {}; save.village.done.arch = 1; for (const a of S.asks) { a.done = false; a.shut = false; } S.up = false;
  const v = { t: 0, S, e: 0, ask: -1, marker: null, voiceEnd: 0, tipped: null, queue: [], shown: null, hud: { bubbles: (l) => { v.bub = l; }, flags: (l) => { v.flag = l; }, band: (h) => { v.hours = h; }, here: (t) => { v.here = t; }, goal: (o) => { v.pin = o; } }, fin: { stage: 0, on: false }, alive: { list: [], talking: () => v.then || [] }, chat: { now: null, mention: () => null, hush() { this.now = null; } }, seek: {}, pose: {}, g: { state: 'village', look: {}, sound: { murmur: () => null, mum() {}, play() {} } }, floor: () => 0, later: (secs, fn) => v.queue.push([v.t + secs, fn]), gate() {}, show: (i) => { v.ask = i; }, tip() {}, speak() {}, spotOn: (x, y, z) => ({ x: 50, y: 50, d: Math.hypot(x - S.x, z - S.z) }), quiet: () => !v.voiceEnd && !v.folk.list.some((f) => f.line), askHer: () => { const a = S.asks[v.ask]; save.village.hints[a.id] = (save.village.hints[a.id] || 0) + 1; (v.told ||= []).push([v.t, a.id]); } };
  v.folk = new Folk(v); v.guide = new Guide(v); return v;
}
const run = (v, secs, each = () => {}) => { for (let i = 0; i < secs * 20; i++) { v.t += 0.05; const due = v.queue.filter((q) => q[0] <= v.t); v.queue = v.queue.filter((q) => q[0] > v.t); due.forEach((q) => q[1]()); v.folk.tick(0.05); v.guide.tick(0.05); each(i); } };
const stand = (x, z, tx, tz) => { S.x = x; S.z = z; S.y = S.now.floor(x, z, 4.5); S.yaw = Math.atan2(tx - x, z - tz); };

test('one of them talks at a time, and none of them while somebody else has the word', () => {
  const v = village(); let all = 0; for (const [x, z, tx, tz] of [[0.5, 60, 0, 40], [0, 9, 6, 5], [-2.4, -9.6, -7, -14], [1, -4, 0, -12], [6, -14, 9, -18]]) { stand(x, z, tx, tz); run(v, 40, (i) => { S.yaw += 0.004; const n = v.folk.list.filter((f) => f.line).length; assert.ok(n < 2 && v.bub.length < 2); if (n) all++; }); }
  assert.ok(all > 600, `they do talk: ${all}`);
  stand(-2.4, -9.6, -7, -14); v.voiceEnd = 1e9; run(v, 1); run(v, 20, () => assert.equal(v.folk.list.filter((f) => f.line).length, 0, 'she is talking')); v.voiceEnd = 0;
  const q = village(), [g, h] = [q.folk.get('dancer'), q.folk.get('snapper')]; q.t = 1; q.folk.blurt(g, 'a'); q.folk.blurt(h, 'b'); assert.ok(g.line === 'a' && !h.line, 'nor does anything slip out of the others'); q.voiceEnd = 9; g.line = ''; q.folk.blurt(h, 'b'); assert.ok(!h.line);
  // a message in the corner is not a reason to stay silent for somebody who has a question and is being looked at
  const u = village(), f = u.folk.get('dancer'); stand(f.x + 2, f.z + 3, f.x, f.z); u.chat.now = {}; run(u, 3); assert.ok(f.line && !u.chat.now, 'she says it at once');
  v.then = [{ id: 'then_girl', line: 'x', x: 0, y: 0, z: 0, h: 1 }]; run(v, 1); run(v, 20, () => assert.equal(v.folk.list.filter((f) => f.line).length, 0, 'somebody out of a photograph is talking')); v.then = null;
});
test('thanks are heard to the end, whoever else is about', () => {
  for (const [id, ask] of [['vendor', 'shout'], ['streamer', 'stream'], ['dancer', 'dance'], ['oldman', 'door']]) { const v = village(), f = v.folk.get(id), w = words().folk[id], said = new Set(); stand(f.x + 3, f.z + 2, f.x, f.z); run(v, 3); v.folk.happy(id, ask); run(v, 22, () => { if (f.line) said.add(f.line); }); assert.ok(said.has(w.done) && (!w.done2 || said.has(w.done2)), id); }
});
test('whoever wants something gets to say so when you stand in front of them, and has a question mark until then', () => {
  for (const f0 of FOLK.filter((f) => f.ask)) {
    const v = village(), f = v.folk.get(f0.id); let flagged = false; const open = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.sin(i * 0.785) * 2.9, Math.cos(i * 0.785) * 2.9]).find(([x, z]) => { const y = S.now.floor(f.x + x, f.z + z, 4.5); return y > -5 && !S.now.blocked([f.x + x, y + 1.5, f.z + z], [f.x, f.y + f.h * f.k, f.z]); }), look = () => stand(f.x + open[0], f.z + open[1], f.x, f.z); look(); v.voiceEnd = 1e9; run(v, 0.5, () => { flagged ||= v.folk.want?.includes(f) && v.flag.length > 0; }); v.voiceEnd = 0; run(v, 45, look);
    assert.ok(flagged, `${f.id} has a question mark`); assert.ok(save.village.met[f.id], `${f.id} has said what it is about`); run(v, 1, look); assert.ok(!(v.folk.want || []).includes(f), `${f.id} has none any more`);
  }
});
test('the way there, until you are close, and exactly there once she has told you when', () => {
  const v = village(), a = S.asks.find((q) => q.id === 'group'); v.ask = a.i; stand(0.4, 40, 0, 0); v.guide.point(); assert.ok(v.pin && !v.here && !v.hours, 'a pin'); assert.equal(v.pin.n, Math.round(Math.hypot(0.4 - a.stand[0], 40 - a.stand[1]) / 0.7));
  stand(a.stand[0], a.stand[1] + AREA - 2, 0, -20); v.guide.point(); assert.ok(!v.pin && v.here === words().here_[0], 'somewhere round here');
  v.marker = { x: a.stand[0], z: a.stand[1], hours: a.hours, id: a.id }; v.guide.point(); assert.ok(v.pin && v.hours === a.hours, 'she has told you when'); stand(a.stand[0], a.stand[1], 0, -20); v.guide.point(); assert.ok(!v.pin && v.here === words().here_[1], 'right here');
  // the canal is in between: without the bridge the way leads to where it was, on either bank
  v.marker = null; const k = S.kept; S.kept = k.filter((h) => h.id !== 'bridge'); stand(0.4, 30, 0, 0); v.guide.point(); assert.equal(v.pin.n, Math.round(Math.hypot(0.1, 21) / 0.7)); stand(1, 11, 0, 0); v.guide.point(); assert.ok(!v.pin && v.here === words().here_[3], 'a bridge first'); S.kept = k; v.guide.point(); assert.ok(v.here !== words().here_[3], 'there it is');
  save.set.guide = false; v.marker = null; stand(0.4, 40, 0, 0); v.guide.point(); assert.ok(!v.pin && !v.here, 'only when asked'); save.set.guide = true;
  const n = S.asks.find((q) => q.id === 'nose'); v.ask = n.i; v.marker = { x: n.stand[0], z: n.stand[1], hours: n.hours, id: n.id }; stand(n.stand[0] + 1.2, n.stand[1] + 0.6, n.stand[0], n.stand[1]); S.y = 0.7; v.guide.point(); assert.ok(v.pin && v.here === words().here_[2], 'up there');
  for (const id in UP) if (id !== 'jar') { const q = ASKS.find((b) => b.id === id); assert.ok(Math.abs(S.now.floor(q.stand[0], q.stand[1], UP[id] + 0.4) - UP[id]) < 0.35, `${id}: one can stand there`); }
});
test('she says more by herself: where, when, who, and only to somebody who is in the right place', () => {
  const v = village(), a = S.asks.find((q) => q.id === 'deaf'); v.ask = a.i; for (const f of v.folk.list) f.gone = true; stand(0, 40, 0, 0); run(v, 60); assert.ok(!v.told, 'not while you are on your way');
  stand(a.stand[0], a.stand[1], -9, -12); const t0 = v.t; run(v, LATER[2] + 30); assert.deepEqual(v.told.map((q) => q[1]), ['deaf', 'deaf', 'deaf']); v.told.forEach(([t], i) => assert.ok(Math.abs(t - t0 - LATER[i]) < 2, `${t - t0} s`));
  const u = village(); u.ask = a.i; for (const f of u.folk.list) f.gone = true; save.set.guide = false; run(u, 200); assert.ok(!u.told, 'not if you would rather ask'); save.set.guide = true;
});
test('who counts in a picture is who makes the lights go on', () => {
  for (const id of ['elephant', 'brave', 'two', 'under', 'letter', 'shout', 'door']) {
    const a = ASKS.find((q) => q.id === id), l = []; for (let x = -2.4; x <= 2.4; x += 0.4) for (let z = -2.4; z <= 2.4; z += 0.4) { const y = S.now.floor(a.stand[0] + x, a.stand[1] + z, 3); if (y > -5) l.push([a.stand[0] + x, y, a.stand[1] + z]); }
    const q = S.asks.find((b) => b.id === id); q.shut = false; q.done = false; const s = solve(S, l, a, 0.6, 1)[0]; assert.ok(s, id); [S.x, S.y, S.z] = s.p; S.yaw = s.yaw; S.pitch = s.pitch; S.tau = s.t; const v = S.look(), w = S.whom(a, v); assert.ok(w.yes.length, id); for (const p of a.parts) if (p.of) assert.ok(w.yes.filter((o) => [].concat(p.of).includes(o.id)).length >= (p.n ?? 1), `${id}: ${p.of}`);
    S.tau = at(a.hours[0] > 14 ? 8 : 20); const o = S.whom(a, S.look()); assert.ok(o.yes.length < w.yes.length || !a.parts.every((p) => p.when), id);
  }
});
test('every hint that can wait is a hint, in both languages', () => { for (const l of ['zh', 'en']) { lang.id = l; for (const id of TELLS) assert.equal(words().tips[id]?.length, 2, id); assert.equal(words().here_.length, 4); assert.ok(words().ring); } lang.id = 'zh'; });
