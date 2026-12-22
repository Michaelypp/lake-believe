// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { Rng } from '../src/core/rng.js';
import { KINDS, GEAR, COLORS, BASICS, SPECIALS, WEATHER, WEATHER_BY_DAY } from '../src/core/kinds.js';
import { scorePhoto } from '../src/core/score.js';
import { Lake } from '../src/core/lake.js';
import { Week, DAYS, target } from '../src/core/week.js';
import { REQUESTS, meets } from '../src/core/requests.js';

const ctx = (gear = [], o = {}) => ({ gear: new Set(gear), grow: 3, sunk: 0, left: 50, filmsLeft: 3, shot: 1, waited: 0, still: 0, spin: 0, deckSize: 26, photos: 0, ...o });
const T = (s) => s.split(' ').map((x, i, a) => { const [c, kind] = x.split(':'); return { kind, color: { r: 'red', y: 'yellow', b: 'blue', w: 'white', k: 'black' }[c], memo: 0, seen: 0, points: 1, centre: Math.abs(i / Math.max(1, a.length - 1) * 2 - 1) }; });
const score = (s, g, o) => scorePhoto(typeof s === 'string' ? T(s) : s, ctx(g, o));

test('links: same colour or same kind, +1 each; both counts twice', () => {
  assert.equal(score('r:chair b:lamp').mult, 1);
  assert.equal(score('r:chair r:lamp').mult, 2);
  assert.equal(score('r:chair b:chair').mult, 2);
  assert.equal(score('r:chair r:chair').mult, 3);
  const five = score('r:chair r:lamp r:door r:tub r:cactus');
  assert.equal(five.lines, 10);
  assert.equal(five.total, 50 * 11);
});
test('an empty picture is worth nothing', () => assert.equal(score([]).total, 0));
test('wild cards match everything of their sort', () => {
  assert.equal(score('r:chair b:chameleon w:door').lines, 2);
  assert.equal(score('r:chair b:octopus w:door').lines, 2);
});
test('spider ties neighbours together', () => assert.equal(score('r:chair b:spider w:door').lines, 2));
test('mirror becomes what stands opposite', () => {
  const r = score('r:chair b:door w:mirror');
  assert.equal(r.nodes[2].kind, 'chair');
  assert.equal(r.lines, 2);
  assert.equal(score('r:mirror b:door w:mirror').adds[0].src, 'infinity');
});
test('black hole eats its neighbours', () => {
  const r = score('r:chair b:blackhole r:lamp r:door');
  assert.equal(r.pts, 10 * 4 + 10 * 4 + 10);
  assert.equal(r.lines, 0);
});
test('timing: whale in the air, green light, last-frame cake', () => {
  const w = T('b:whale'); w[0].air = true;
  assert.equal(score(w).pts, KINDS.whale.pts * KINDS.whale.x);
  const s = T('r:signal'); s[0].light = 'green';
  assert.equal(score(s).mult, 1 + KINDS.signal.add);
  assert.equal(score('r:cake', [], { filmsLeft: 1 }).mult, 1 + KINDS.cake.add);
});
test('rain washes out colour links but not kind links', () => assert.equal(score('r:chair r:lamp b:chair', [], { colorless: true }).lines, 1));
test('photographed things are worth more for good', () => { const t = T('r:chair'); t[0].memo = 4; assert.equal(score(t).pts, 10 + 12); });
test('every lens changes something in a picture made for it', () => {
  const base = 'r:chair r:lamp b:chair y:door w:tub r:chair';
  const o = { shot: 0, filmsLeft: 1, left: 5, waited: 20, still: 5, spin: 200, photos: 20, deckSize: 20 };
  const plain = score(base, [], o).total;
  for (const g of Object.keys(GEAR)) {
    if (['wide', 'note', 'watch', 'roll', 'heart'].includes(g)) continue;                 // these act on the lake or the week
    let s = base;
    if (g === 'loner') s = 'r:chair b:lamp y:door';
    if (g === 'bluef') s = 'b:chair b:lamp';
    if (g === 'yellowf') s = 'y:chair y:lamp';
    if (g === 'whitef') s = 'w:chair w:lamp';
    if (g === 'hoard') { assert.ok(score(base, [g], { ...o, deckSize: 40 }).total > plain, g); continue; }
    assert.notEqual(score(s, [g], o).total, score(s, [], o).total, g);
  }
});

const lake = (extra = [], opts = {}, gear = []) => {
  const w = new Week({ seed: 42 });
  for (const [k, c] of extra) w.add(k, c);
  for (const g of gear) w.gear.add(g);
  return new Lake(w, opts);
};
const turn = (L, rad, dt = 1 / 60) => { const n = Math.ceil(Math.abs(rad) / 0.03); for (let i = 0; i < n; i++) L.step(dt, L.yaw + rad / n); };
const put = (L, slot, kind, color = 'red') => { const t = L.make({ id: 'x' + kind + slot, kind, color, memo: 0 }, slot); L.slots[slot] = t; L.out.add(t.id); return t; };

test('what you cannot see is forgotten, what you can see stays', () => {
  const L = lake(), before = L.inView().map((t) => t.uid);
  L.step(1, L.yaw);
  assert.deepEqual(L.inView().map((t) => t.uid), before);
  turn(L, 2.4); turn(L, -2.4);
  const after = L.inView().map((t) => t.uid);
  assert.equal(after.filter((u) => before.includes(u)).length, 0);
});
test('no card stands in two places at once', () => {
  const L = lake(), r = new Rng(3);
  for (let i = 0; i < 400; i++) { L.step(1 / 30, L.yaw + (r.next() - 0.5) * 0.5); const ids = L.slots.filter((t) => t && t.id).map((t) => t.id); assert.equal(new Set(ids).size, ids.length); }
});
test('a thing never comes back as itself', () => {
  const L = lake();
  for (let i = 0; i < 30; i++) { const id = L.slots[0].id; turn(L, 2.2, 0); turn(L, -2.2, 0); assert.notEqual(L.slots[0].id, id); }
});
test('elephants stay, and are happier each time', () => { const L = lake(), e = put(L, 0, 'elephant'); turn(L, 2.5); turn(L, -2.5); assert.equal(L.slots[0], e); assert.equal(e.away, 1); });
test('cats follow', () => { const L = lake(), c = put(L, 0, 'cat'); turn(L, 2.5); assert.ok(L.slots.includes(c) || L.follow.includes(c)); L.step(0, L.yaw + 0.3); assert.ok(L.slots.includes(c)); });
test('fridges keep their neighbours fresh', () => { const L = lake(); put(L, 0, 'fridge'); const a = put(L, 1, 'chair'), b = put(L, 23, 'door'); turn(L, 2.8); turn(L, -2.8); assert.equal(L.slots[1], a); assert.equal(L.slots[23], b); });
test('rabbits multiply when you look back', () => { const L = lake(); put(L, 0, 'rabbit'); for (let i = 0; i < 3; i++) { turn(L, 2.2); turn(L, -2.2); } assert.ok(L.slots.filter((t) => t && t.kind === 'rabbit').length >= 4); });
test('eggs hatch only while watched', () => { const L = lake(), e = put(L, 0, 'egg'); for (let i = 0; i < 130; i++) L.step(0.05, L.yaw); assert.equal(e.kind, 'dino'); });
test('a goldfish turns into its neighbour', () => { const L = lake(), f = put(L, 0, 'goldfish', 'blue'), n = put(L, L.S - 1, 'door', 'yellow'); for (let i = 0; i < 150; i++) L.step(0.05, L.yaw); assert.equal(f.kind, n.kind); assert.equal(f.color, 'yellow'); });
test('ghosts vanish when stared at', () => { const L = lake(), g = put(L, 0, 'ghost'); for (let i = 0; i < 20; i++) L.step(0.05, 0); assert.notEqual(L.slots[0], g); });
test('clocks slow the sun, eyes speed it up', () => {
  const run = (k) => { const L = lake([], {}); for (let i = 0; i < L.S; i++) if (L.slots[i]) put(L, i, 'chair'); if (k) put(L, 0, k); const a = L.left; for (let i = 0; i < 20; i++) L.step(0.05, 0); return a - L.left; };
  assert.ok(run('clock') < run() * 0.6); assert.ok(run('eye') > run() * 2);
});
test('lenses change how much you see', () => { const n = lake().viewSlots; assert.ok(lake([], {}, ['wide']).viewSlots > n); assert.ok(lake([], {}, ['tele']).viewSlots < n); assert.ok(lake([], {}, ['fish']).viewSlots > lake([], {}, ['wide']).viewSlots); });
test('the shutter pays out: hourglass, present, vending, copier, UFO', () => {
  const L = lake(), W = L.run, n = W.deck.length;
  for (let i = 0; i < 200; i++) L.step(0.05, L.yaw);
  for (const t of [...L.slots]) if (t) L.forget(t);
  const cards = [W.add('chair', 'red'), W.add('copier', 'red'), W.add('ufo', 'red'), W.add('door', 'red'), W.add('gift', 'red')];
  cards.forEach((c, i) => { const s = (i - 2 + L.S) % L.S, t = L.make(c, s); L.slots[s] = t; L.out.add(c.id); });
  L.yaw = 0; const films = L.films, r = L.photograph();
  assert.equal(L.films, films + 1); assert.equal(r.gains.copied.length, 1); assert.equal(r.gains.taken.length, 1);
  assert.equal(W.deck.length, n + 5); assert.ok(!W.deck.includes(cards[3]));
});

test('the same seed gives the same week', () => {
  const play = () => { const w = new Week({ seed: 7 }), out = []; for (let d = 0; d < 3; d++) { const L = w.startDay(); for (let i = 0; i < 60; i++) L.step(0.05, L.yaw + 0.05); out.push(L.preview().total, L.photograph().result.total); w.endDay(); out.push(...w.shop.offers.map((o) => o.kind || o.id)); w.buy(w.shop.offers[0]); } return JSON.stringify(out); };
  assert.equal(play(), play());
});
test('targets rise, weather is announced, money adds up', () => {
  for (let d = 2; d < 20; d++) assert.ok(target(d) > target(d - 1));
  const w = new Week({ seed: 1 });
  for (const d in WEATHER_BY_DAY) assert.ok(WEATHER_BY_DAY[d].includes(w.weather(+d)) && WEATHER[w.weather(+d)]);
  const L = w.startDay(); L.total = 1e6; const pay = w.endDay();
  assert.equal(pay.total, pay.base + pay.secs + pay.frames + pay.extra + pay.thanks); assert.equal(w.light, pay.total);
  assert.equal(w.shop.offers.length, 5); assert.equal(DAYS, 7);
});
test('letters: none on the first day, never the same question twice running, paid once', () => {
  const asked = new Set();
  for (let seed = 0; seed < 60; seed++) {
    const w = new Week({ seed }); let last = null;
    for (const c of COLORS) w.add('owl', c);                                               // living things, so that every letter can come up
    for (let d = 1; d <= DAYS; d++) {
      w.startDay();
      if (d === 1) assert.equal(w.request, null); else { assert.ok(w.request, `seed ${seed} day ${d}`); assert.notEqual(w.request.id, last); last = w.request.id; asked.add(last); assert.ok(!(REQUESTS[last].not || []).includes(w.weather())); }
      w.endDay();
    }
  }
  assert.equal(asked.size, Object.keys(REQUESTS).length);
  const w = new Week({ seed: 9 }); w.startDay(); w.endDay(); w.startDay();
  const pay = w.request.pay, light = w.light; w.answer();
  assert.equal(meets(w.request, w.lake.inView(), w.lake.preview(), w.lake), false);
  const got = w.endDay(); assert.equal(got.thanks, pay); assert.equal(w.light, light + got.total); assert.equal(w.thanks, 0);
});
test('letters recognise the picture they asked for', () => {
  const at = (q, s, res = { total: 0 }, L = { left: 40 }) => meets(q, typeof s === 'string' ? T(s) : s, res, L);
  assert.ok(at({ id: 'card', kind: 'chair', color: 'red' }, 'b:door r:chair')); assert.ok(!at({ id: 'card', kind: 'chair', color: 'red' }, 'r:door b:chair'));
  assert.ok(at({ id: 'pair', kinds: ['cat', 'moon'] }, 'b:cat r:chair w:moon')); assert.ok(!at({ id: 'pair', kinds: ['cat', 'moon'] }, 'b:cat r:chair'));
  assert.ok(at({ id: 'trio', kind: 'door' }, 'b:door r:door y:lamp w:door')); assert.ok(!at({ id: 'trio', kind: 'door' }, 'b:door r:door'));
  assert.ok(at({ id: 'color', color: 'blue' }, 'b:door b:tub b:lamp y:chameleon')); assert.ok(!at({ id: 'color', color: 'blue' }, 'b:door b:tub b:lamp y:chair'));
  assert.ok(at({ id: 'four' }, 'r:door y:tub b:lamp w:chair')); assert.ok(!at({ id: 'four' }, 'r:door y:tub b:lamp r:chair'));
  assert.ok(at({ id: 'ends' }, 'r:door y:tub b:door')); assert.ok(!at({ id: 'ends' }, 'r:door y:door b:tub'));
  assert.ok(at({ id: 'without', color: 'red' }, 'b:door y:tub b:lamp w:cat')); assert.ok(!at({ id: 'without', color: 'red' }, 'b:door y:tub b:lamp r:cat'));
  const jump = T('b:whale r:chair'); assert.ok(!at({ id: 'air' }, jump)); jump[0].air = true; assert.ok(at({ id: 'air' }, jump));
  assert.ok(at({ id: 'dusk', secs: 12 }, 'r:door', {}, { left: 11 })); assert.ok(!at({ id: 'dusk', secs: 12 }, 'r:door', {}, { left: 13 }));
  assert.ok(at({ id: 'big', pts: 500 }, 'r:door', { total: 500 })); assert.ok(!at({ id: 'big', pts: 500 }, 'r:door', { total: 499 }));
  assert.ok(at({ id: 'alive' }, 'r:cat b:whale y:owl')); assert.ok(!at({ id: 'alive' }, 'r:cat b:whale y:door'));
});
test('somebody else turns up now and then, never on the first day, and is gone when you look away', () => {
  const w = new Week({ seed: 3 }), one = w.startDay(); let met = 0;
  for (let i = 0; i < 4000; i++) { one.left = 50; one.step(0.05, one.yaw + 0.2); if (one.guest) met++; }
  assert.equal(met, 0);
  w.endDay(); const L = w.startDay();
  for (let i = 0; i < 9000 && !L.guest; i++) { L.left = 50; L.step(0.05, L.yaw + 0.2); }
  assert.ok(L.guest); assert.equal(L.guest.card, null);
  const p = T('y:photographer r:chair'); const quiet = score(p).total; p[0].flash = true; assert.equal(score(p).total, quiet * KINDS.photographer.x);
  turn(L, 2.6); assert.ok(!L.slots.some((t) => t && t.kind === 'photographer') || L.guest.born > 0);
});
test('on a slipping day even what you look at changes, except what never forgets', () => {
  const L = lake([], { weather: 'slip' }), e = put(L, 0, 'elephant'), a = put(L, 1, 'chair'), was = L.inView().map((t) => t.uid);
  for (let i = 0; i < 240; i++) L.step(0.05, L.yaw);
  assert.equal(L.slots[0], e); assert.notEqual(L.slots[1], a); assert.equal(L.inView().filter((t) => was.includes(t.uid)).length, 1);
});
test('cameras: one roll lasts all week, a pinhole multiplies', () => {
  const w = new Week({ seed: 4, camera: 'roll' }), L = w.startDay();
  assert.equal(L.films, 24); assert.equal(w.share, 4); L.photograph(); L.photograph(); L.total = 1e6;
  const pay = w.endDay(); assert.equal(pay.frames, 0); assert.equal(w.startDay().films, 22);
  w.endDay(); const b = Week.fromJSON(JSON.parse(JSON.stringify(w))); assert.equal(b.startDay().films, 22);
  const p = new Week({ seed: 4, camera: 'pinhole' }).startDay(); assert.equal(p.films, 2); assert.equal(p.preview().muls[0].x, 2.2);
  assert.equal(new Week({ seed: 4 }).startDay().preview().muls.length, 0);
});
test('looking at another tab counts as looking away, and costs a little sun', () => {
  const L = lake(); put(L, 1, 'elephant'); const before = L.inView().filter((t) => t.kind !== 'elephant').map((t) => t.uid), left = L.left;
  L.absent();
  assert.equal(L.inView().filter((t) => before.includes(t.uid)).length, 0); assert.ok(L.slots.some((t) => t && t.kind === 'elephant')); assert.equal(L.left, left - 3);
  L.left = 2; L.absent(); assert.equal(L.left, 1);
});
test('a week can be put away between two days and picked up again', () => {
  const a = new Week({ seed: 77 }); a.startDay(); for (let i = 0; i < 80; i++) a.lake.step(0.05, a.lake.yaw + 0.06); a.lake.photograph(); a.endDay(); a.light = 200; a.buy(a.shop.offers[4]); a.buy(a.shop.offers[0]);
  const b = Week.fromJSON(JSON.parse(JSON.stringify(a)));
  assert.deepEqual(JSON.parse(JSON.stringify(b)), JSON.parse(JSON.stringify(a)));
  const go = (w) => { const L = w.startDay(), out = [w.target, w.request, L.weather]; for (let i = 0; i < 60; i++) L.step(0.05, L.yaw + 0.07); out.push(L.preview().total); w.endDay(); out.push(w.shop.offers.map((o) => o.kind || o.id)); return JSON.stringify(out); };
  assert.equal(go(b), go(a));
  assert.equal(Week.fromJSON({ v: 0 }), null); assert.equal(Week.fromJSON(null), null);
});
test('a photograph survives being turned into a link', async () => {
  const { encode, decode } = await import('../src/album.js'), r = new Rng(8), all = Object.keys(KINDS);
  for (let i = 0; i < 300; i++) {
    const list = Array.from({ length: 1 + r.int(9) }, () => ({ kind: r.pick(all), color: r.pick([...COLORS, 'black']), angle: r.range(-0.5, 0.5), air: r.chance(0.3), points: r.chance(0.5) ? 1 : -1 }));
    const p = { theme: r.pick(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']), light: r.next(), weather: r.pick(Object.keys(WEATHER)), total: r.int(1e6), list }, q = decode('#' + encode(p));
    assert.ok(q); assert.deepEqual(q.list.map((t) => [t.kind, t.color, t.air, t.points]), list.map((t) => [t.kind, t.color, t.air, t.points])); assert.equal(q.total, p.total); assert.equal(q.weather, p.weather); assert.equal(q.theme, p.theme);
  }
  for (const bad of ['', '#', '#p-', '#p-9zz-xx-1', '#p-111-!!!!-1', '#x']) assert.equal(decode(bad), null);
});
test('the lake of the day is the same for everyone, and knows its holidays', async () => {
  const { dailyLake, holiday, dayNumber, HOLIDAYS } = await import('../src/core/daily.js'), { lang, T: words } = await import('../src/ui/i18n.js');
  assert.equal(dayNumber(new Date(2026, 11, 21, 0, 5)), 1); assert.equal(dayNumber(new Date(2026, 11, 21, 23, 55)), 1); assert.equal(dayNumber(new Date(2027, 0, 1, 12)), 12);
  assert.equal(holiday(dayNumber(new Date(2026, 11, 25))), 'christmas'); assert.equal(holiday(dayNumber(new Date(2027, 1, 6))), 'spring'); assert.equal(holiday(dayNumber(new Date(2027, 2, 9))), null);
  for (let n = 1; n < 900; n++) {
    const a = dailyLake(n); assert.deepEqual(a, dailyLake(n));
    assert.equal(a.kinds.length, 6); assert.equal(new Set(a.gear).size, 2); assert.ok(WEATHER[a.weather]);
    for (const [k, c] of a.kinds) assert.ok(KINDS[k]?.tier > 0 && COLORS.includes(c)); for (const g of a.gear) assert.ok(GEAR[g]);
  }
  for (const id of ['zh', 'en']) { lang.id = id; for (const h in HOLIDAYS) assert.ok(words().holidays[h]?.[1], `${id} ${h}`); }
});
test('every kind, lens and weather has words in both languages', async () => {
  const { T: words, lang, caption, letter } = await import('../src/ui/i18n.js');
  for (const id of ['zh', 'en']) {
    lang.id = id;
    for (const k of Object.keys(KINDS)) { assert.ok(words().kinds[k]?.[0] && words().kinds[k][2], `${id} ${k}`); assert.ok(!/NaN|undefined/.test(words().kinds[k].join())); }
    for (const g of Object.keys(GEAR)) { assert.ok(words().gear[g]?.[1], `${id} ${g}`); assert.ok(!/NaN|undefined/.test(words().gear[g].join())); }
    for (const w of Object.keys(WEATHER)) assert.ok(words().weather[w], `${id} ${w}`);
    for (const c of COLORS) assert.ok(words().colors[c]);
    const r = new Rng(5), all = [...BASICS, ...SPECIALS, 'dino', 'shadow', 'photographer'];
    for (let seed = 0; seed < 80; seed++) { const w = new Week({ seed }); w.startDay(); w.endDay(); w.startDay(); for (let v = 0; v < 6; v++) { const l = letter({ ...w.request, voice: v }); assert.ok(l.say && l.tag && !/undefined|NaN|null/.test(l.say + l.tag), l.say); } }
    for (let i = 0; i < 300; i++) { const list = Array.from({ length: r.int(8) }, () => ({ kind: r.pick(all), color: r.pick(COLORS), air: r.chance(0.2) })); const c = caption(list, { total: r.int(900), lines: r.int(20) }, r.pick(Object.keys(WEATHER))); assert.ok(c && !/undefined|NaN/.test(c), c); }
  }
  assert.deepEqual(Object.keys(words().ui).sort(), (lang.id = 'zh', Object.keys(words().ui).sort()));
});
test('everything that can stand in the lake has a model, and the models unpack whole', async () => {
  const { unpack, MESH_INFO } = await import('../src/gfx/meshes.js'), first = await import('../assets/things.js'), rest = await import('../assets/more.js'), { gunzipSync } = await import('node:zlib');
  for (const k in KINDS) assert.ok(MESH_INFO[k], k);
  for (const [data, heads] of [[first.DATA, first.HEAD], [rest.DATA, first.MORE]]) {
    const b = gunzipSync(Buffer.from(data, 'base64')), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
    for (const { h, vb, idx } of unpack(buf, heads)) {
      const v = new Int16Array(vb), used = new Set(idx);
      assert.equal(used.size, h.nv, `${h.name}: every corner belongs to a triangle`); assert.ok(Math.max(...used) < h.nv, h.name);
      for (let d = 0; d < 3; d++) {
        let lo = 9, hi = -9;
        for (let i = 0; i < h.nv; i++) { const x = v[i * 6 + d] / 32767 * h.scale; lo = Math.min(lo, x); hi = Math.max(hi, x); }
        assert.ok(Math.abs(lo - h.lo[d]) < 0.003 && Math.abs(hi - h.hi[d]) < 0.003, `${h.name} is as big as it was sculpted`);
      }
    }
    assert.throws(() => [...unpack(buf, heads.slice(1))], /version/);
  }
});
test('the page asks for all its files at once', async () => {
  const fs = await import('node:fs'), at = new URL('../', import.meta.url), page = fs.readFileSync(new URL('index.html', at), 'utf8');
  const listed = [...page.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort(), files = fs.readdirSync(new URL('src', at), { recursive: true }).map((f) => 'src/' + String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('.js'));
  assert.deepEqual(listed, [...files, 'assets/things.js'].sort());
  for (const [, f] of page.matchAll(/(?:href|src)="((?!data:|https?:)[^"]+)"/g)) assert.ok(fs.existsSync(new URL(f, at)), f);
});
