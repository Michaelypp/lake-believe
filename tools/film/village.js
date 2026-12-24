// The trailer of the village under the lake. The game plays it: the camera follows a few points, the day is turned by
// hand, and everything else is what would happen anyway. Cut to her song, which is counted in threes of 1.8 seconds.
import { lang } from '/src/ui/i18n.js';
import { save, visit } from '/src/save.js';
import { unpack } from '/src/town/spot.js';
import { five } from '/src/town/spots.js';
import { LIN } from '/src/stage.js';
import { at } from '/src/town/paths.js';
import { ROPE } from '/src/town/map.js';
import { clamp } from '/src/gfx/math.js';
import { talk } from '/src/town/chat.js';
import { StayReel } from '/src/town/stayreel.js';
import { el } from '/src/ui/dom.js';

export const BEAT = 1.8;
const DEG = Math.PI / 180, W = {
  zh: { stayA: '相机坏了。\n拍进去的人，一个也不走。', stayB: '人越多，\n颜色越回来。', stayC: '十张胶卷，\n能叫回来几个？', walk: '走到那儿去。', hour: '举起相机，\n转到那个时辰。', same: '拍一张一样的。', gone: '外婆的老家，在水底下。', back: '今年冬天，水退了。', lift: '举起相机，\n从前还在里头。', day: '转一转，\n那一天就往前走。', shot: '拍下来，\n它就到现在来。', bridge: '断了的桥，\n那天还没断。', climb: '那天上得去的地方，\n今天也上得去。', wait: '有人等一张照片，\n等了六十年。', find: '泥里还有东西。', pose: '跟八岁的外婆，\n合一张影。', ship: '六十年了，它还在。', alive: '照片里的，\n还能动几秒。', town: '你在拍从前。\n镇上的人在拍你。', window: '六十年前的橱窗里，\n挂着你。', pear: '给外婆一个梨。\n她八岁。', tree: '它等了六十年。', late: '他俩，\n就差了半个钟头。', twice: '一张底片，\n拍两回。', seek: '隔着六十年，\n捉迷藏。', play: '打开浏览器就能玩' },
  en: { stayA: 'The camera is broken.\nNobody in the picture leaves.', stayB: 'The more of them there are,\nthe less grey it is.', stayC: 'Ten pictures.\nHow many can you bring back?', walk: 'Walk there.', hour: 'Hold up the camera.\nTurn to that hour.', same: 'Take the same picture.', gone: 'Grandma’s village\nis at the bottom of a lake.', back: 'This winter\nthe water went down.', lift: 'Hold up the camera.\nIt’s all still in there.', day: 'Turn the film,\nand the day goes by.', shot: 'Take the picture,\nand it comes along.', bridge: 'The bridge is out.\nIt wasn’t, that day.', climb: 'Where you could climb then,\nyou can climb now.', wait: 'Some have waited sixty years\nfor a photograph.', find: 'There’s more in the mud.', pose: 'A picture with Grandma.\nShe was eight.', ship: 'Sixty years.\nIt’s still there.', alive: 'A photograph has\na few seconds left in it.', town: 'You photograph the past.\nThe town photographs you.', window: 'In a window, sixty years ago,\nthere’s a picture of you.', pear: 'Give Grandma a pear.\nShe’s eight.', tree: 'It has been waiting\nfor sixty years.', late: 'They missed each other\nby half an hour.', twice: 'So take two pictures\non one piece of film.', seek: 'Hide and seek,\nsixty years apart.', play: 'Play it in your browser' },
};
const smooth = (x) => (x = clamp(x), x * x * (3 - 2 * x));

export class Director {
  constructor(game) {
    this.g = game; this.v = game.village; this.t = 0; this.keys = null; this.hours = null; this.phrase = game.sound.phrase.bind(game.sound); game.sound.phrase = () => 0;
    game.fixedQuality = true; game.R.quality = 1; game.pause = () => {}; game.look.lock = () => {}; game.look.step = () => 0; game.look.go = () => ({});
    this.layer = document.createElement('div'); this.layer.className = 'film-layer'; document.body.append(this.layer);
    const css = document.createElement('style'); css.textContent = `.film-layer { position: fixed; inset: 0; pointer-events: none; z-index: 60; }
      .film-text { position: absolute; left: 0; right: 0; text-align: center; font-family: Hand, serif; color: #fff; line-height: 1.32; white-space: pre-line; font-size: var(--s); text-shadow: 0 .03em .34em rgba(20, 10, 44, .85), 0 0 .08em rgba(20, 10, 44, .8); animation: film-in .5s ease-out both; }
      .film-text.out { animation: film-out .35s ease-in both; } @keyframes film-in { from { opacity: 0; translate: 0 .25em; } } @keyframes film-out { to { opacity: 0; } } .film-text.url { font-family: Round, sans-serif; font-weight: 900; color: #ffcb2b; }
      .film-stay .spic.two img + img { animation: none; opacity: 1; }
      .film-town .vbox, .film-town .vtip, .film-town .voice, .film-town .halt, .film-town .vposeb, .film-town .vlayer, .film-town .vping, .film-town .vcarry, .film-town .vnote, .film-town #shutter, .film-town .stick, .film-town .vdown, .film-town .toast, .film-town .corner { display: none !important; } .film-town #screens { visibility: hidden !important; } .film-town #screens * { visibility: hidden !important; } .film-bare .vfinder, .film-bare .vlast, .film-bare .vtalk { display: none !important; } .film-where .vlast, .film-where .vtalk, .film-where .wput, .film-where .wend .row, .film-where .wnext, .film-where .wsend .row { display: none !important; } .film-town.film-where #screens, .film-town.film-where #screens * { visibility: visible !important; } .film-where .wsend > div { display: none; } .film-town.film-stay #screens, .film-town.film-stay #screens * { visibility: visible !important; } .film-stay .sside .row, .film-stay .stip, .film-stay .sside .wrest { display: none !important; }
      .film-black { position: absolute; inset: 0; background: #17131f; animation: film-black .7s ease-out both; } .film-black.end { animation: film-black .5s ease-in reverse both; } .film-chat { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(30, 20, 52, .34); backdrop-filter: blur(9px); } .film-chat .vchat { margin: 0; width: min(560px, 90vw); max-width: none; height: min(86vh, 760px); display: flex; flex-direction: column; zoom: var(--z, 1); } .film-chat .vcbody { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; overflow: hidden; } .film-chat .vmsg { animation: film-pop .34s cubic-bezier(.2, 1.4, .4, 1) both; transform-origin: 0 100%; } .film-chat .vmsg .shot img { width: 270px; } @keyframes film-pop { from { opacity: 0; scale: .8; translate: 0 14px; } } @keyframes film-black { from { opacity: 1; } to { opacity: 0; } }`; document.head.append(css);
    const draw = game.draw.bind(game); game.draw = () => { if (!window.__skip) draw(); };
    const tick = game.tick.bind(game); game.tick = (dt, i) => { this.drive(dt); tick(dt, i); if (this.after) this.after(); };
  }
  get tall() { return innerHeight > innerWidth; }
  get words() { return W[lang.id]; }
  /** above the finder */
  get top() { return this.tall ? 0.10 : 0.032; }
  wait(s) { return new Promise((r) => setTimeout(r, s * 1000)); }
  /** builds the village before the clock is stopped */
  async ready() { await this.v.load(); await this.g.where.load(); await this.g.stay.load(); this.v.shown = true; document.body.classList.add('film-town'); }

  /** a fresh village, seen from here. keys: [second, x, z, degrees, tilt, y?] */
  /** the same town, and an old photograph to find in it */
  quest(code, keys, { tau = 12, roll = null } = {}) {
    const g = this.g, w = this.v = g.where; if (g.town) g.town.leave(); g.lids = 0; g.lidsTo = 0; this.layer.replaceChildren(); document.body.classList.add('film-where'); document.body.classList.remove('film-bare'); g.hud.clearScreen();
    save.where = { days: {}, n: 9, seen: [], tips: { all: 1, near: 1, ask: 1 } }; w.quest = { code, q: unpack(code), roll }; visit(w.guest(save.village)); w.begin(); w.big = false; w.reading = null; w.card.classList.remove('on', 'first'); g.lids = 0; g.lidsTo = 0; w.queue = []; g.look.on = true; const S = w.S; S.tau = at(tau); S.still = true; S.flow = 0; this.hours = null; for (const f of w.folk.list) f.rest = 1e9;
    if (keys) { this.path(keys); this.drive(0); S.y = S.now.floor(S.x, S.z, 3); } else this.keys = null; return w;
  }
  /** the village that nobody leaves. here: who is back already, each from the hour they were last seen; film: how much of it is gone */
  stay(keys, { here = [], tau = 8.92, took = [] } = {}) {
    const g = this.g, w = this.v = g.stay; if (g.town) g.town.leave(); g.lids = 0; g.lidsTo = 0; this.layer.replaceChildren(); document.body.classList.remove('film-where', 'film-bare'); document.body.classList.add('film-stay'); g.hud.clearScreen(); save.stay = { best: 0, rolls: 0, all: 0, seen: {}, tips: 1, map: 1 };
    w.rival = 0; w.cast = g.village.cast; visit(w.guest()); w.begin(); g.lids = 0; g.lidsTo = 0; w.queue = []; w.speak = () => {}; const S = w.S, B = w.back; S.tau = at(tau); S.still = true;
    for (const [id, h] of here) { const m = B.cast.find((c) => c.id === id); let t = at(h), q = m.at(t); for (let i = 0; i < 190 && q.hide; i++) { t = (t + 1) % 192; q = m.at(t); } const k = S.bring(m, q, t), n = m.id === 'elope' || m.id === 'chess' ? 2 : 1; S.give([k]); Object.assign(k, { clock: t, due: w.t - 1, show: 1, grow: 1, y: k.p.y }); B.who.add(id); B.n += n; w.shown += n; w.patch(q.x, q.z); }
    if (here.length) { B.who.add('flyer'); B.empty(); w.without(); w.warm = Math.min(1, w.shown / 48); w.patches.forEach((q) => { q.k = 1; }); } w.took = took.map((n) => ({ n, tau: 0, small: '' })); w.film = 10 - took.length; w.tally(); if (keys) { this.path(keys); this.drive(0); S.y = this.y ?? S.now.floor(S.x, S.z, 3); } else this.keys = null; return w;
  }
  /** a picture of it: so many metres, hours and degrees beside */
  try_(back = 0, dh = 0, dyaw = 0) { const w = this.v, S = w.S, q = w.quest.q; if (w.big) w.near(false); S.up = true; S.raise = 1; w.e = 1; Object.assign(S, { x: q.x - Math.sin(q.yaw) * back, y: q.y, z: q.z + Math.cos(q.yaw) * back, yaw: q.yaw + dyaw * DEG, pitch: q.pitch, tau: q.tau + dh * 12, vx: 0, vy: 0, vz: 0, still: true }); this.g.look.pitch = q.pitch; w.busy = 0; w.press(); }
  /** nobody sees this */
  quick(secs) { for (let t = 0; t < secs; t += 1 / 30) this.g.tick(1 / 30, 1 / 30); }
  town(keys, { done = ['arch', 'bridge'], bare = false, met = [], dog = true, folk = true, tau = 6.3, glow = [] } = {}) {
    const g = this.g, v = this.v = g.village; if (g.town) g.town.leave(); document.body.classList.remove('film-where'); g.lids = 0; g.lidsTo = 0; this.layer.replaceChildren(); this.after = null; v.rect = Object.getPrototypeOf(v).rect;
    save.village = { ...v.blank(), told: true, tips: { raise: 1, shoot: 1, wheel2: 1, walk: 1, keep: 1, give: 1, list: 1, climb: 1, stuck: 1, pose: 1, posed: 1, book: 1 }, met: Object.fromEntries(met.map((k) => [k, 1])), dog: dog ? 2 : 0, crossed: true };
    v.begin(); g.lids = 0; g.lidsTo = 0; v.queue = []; const S = v.S; for (const m of S.day.cast) if (m.at_) m.at = m.at_; for (const id of done) S.asks.find((a) => a.id === id).done = true; v.gate(); for (const id of glow) { const a = S.asks.find((q) => q.id === id); a.done = true; v.glow[id] = 1; }
    if (!folk) v.folk.list.forEach((f) => { f.gone = true; }); if (!dog) v.dog.hide = true; S.tau = at(tau); S.still = true; S.flow = 0; this.hours = null;
    document.body.classList.toggle('film-bare', bare); this.path(keys); this.drive(0); S.y = this.y ?? S.now.floor(S.x, S.z, 3); return v;
  }
  /** some people of that day are in the way */
  hide(...ids) { const l = this.v.S.day.cast; for (const id of ids) { const m = l.find((c) => c.id === id); m.at_ ||= m.at; m.at = () => ({ hide: true, x: 0, y: 0, z: 0 }); } }
  way(from, to) { const q = unpack(FIND), s = Math.sin(q.yaw), c = -Math.cos(q.yaw), at_ = (d) => [q.x - s * d, q.z - c * d], a = at_(from), b = at_(to), yaw = q.yaw / DEG; return from - to < 3 ? [[0, ...a, yaw - 4, -0.02], [6, ...b, yaw - 3, -0.02]] : [[0, ...a, yaw - 9, -0.03], [2.4, ...at_(from * 0.56), yaw + 5, -0.02], [5.0, ...at_(to + 0.8), yaw + 7, q.pitch], [8.4, ...b, yaw + 2.5, q.pitch], [9.4, ...b, yaw + 2, q.pitch], [20, ...b, yaw + 2, q.pitch]]; }
  /** somebody who didn't know the way */
  get trail() { const q = unpack(FIND); return Array.from({ length: 46 }, (_, i) => { const u = i / 45; return [q.x + 46 * (1 - u) + 5 * Math.sin(u * 13), q.z + 9 * Math.sin(u * 7) * (1 - u) + 3 * Math.sin(u * 21) * (1 - u)]; }); }
  path(keys) { this.t = 0; this.keys = keys; this.y = keys[0][5]; }
  /** turns the day from one hour to the other */
  turn(a, b, secs) { this.hours = { a, b, from: this.t, secs }; }
  drive(dt) {
    const v = this.v, S = v.S; if (!this.keys || !S || this.g.state !== 'village') return; this.t += dt; const K = this.keys, t = this.t; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const a = K[i], b = K[i + 1] || a, u = b === a ? 0 : K.length === 2 ? smooth((t - a[0]) / (b[0] - a[0])) * 0.55 + 0.45 * clamp((t - a[0]) / (b[0] - a[0])) : clamp((t - a[0]) / (b[0] - a[0]));
    // a curve through all the points, with no corners in it
    const p0 = K[Math.max(0, i - 1)], p3 = K[Math.min(K.length - 1, i + 2)], at_ = (k) => { const m1 = i ? (b[k] - p0[k]) / (b[0] - p0[0] || 1) : 0, m2 = i + 2 < K.length ? (p3[k] - a[k]) / (p3[0] - a[0] || 1) : 0, h = b[0] - a[0] || 1, u2 = u * u, u3 = u2 * u; return K.length === 2 ? a[k] + (b[k] - a[k]) * u : (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m1 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * m2; };
    const x = at_(1), z = at_(2), pace = dt ? Math.hypot(x - S.x, z - S.z) / dt : 0; S.stride += pace * dt; S.pace = pace; S.x = x; S.z = z; S.yaw = at_(3) * DEG; this.g.look.pitch = at_(4); S.vx = S.vz = S.vy = 0;
    if (a[5] !== undefined && b[5] !== undefined) S.y = at_(5); else { const f = S.now.floor(x, z, S.y + 0.75); if (f > -5) S.y += (f - S.y) * (dt ? 1 - Math.exp(-dt * 12) : 1); }
    if (pace > 0.6 && (this.foot = (this.foot || 0) + pace * dt) > 0.86) { this.foot = 0; S.events.push({ type: 'step', x, z, wet: S.water > S.y + 0.01 }); }
    if (this.hours) { const h = this.hours; S.tau = at(h.a + (h.b - h.a) * smooth((this.t - h.from) / h.secs)); } S.still = true;
  }
  /** her song: n lines of it, from now on; the music box joins in on the second round */
  music(n) { const s = this.g.sound; if (!s.ctx) return; s.musicOn = false; s.applyMix(); let t = s.ctx.currentTime + 0.05; for (let i = 0; i < n; i++) { const t0 = t, k = Math.min(1, i / 9); t = this.phrase(i, { at: t0, tempo: 0.3, gain: 0.11 + 0.09 * k, box: false }); if (i > 6) this.phrase(i, { at: t0, tempo: 0.3, gain: 0.13 }); } }
  text(s, { y = this.tall ? 0.74 : 0.79, size = 1, url = false } = {}) { if (this.plain || !s) return () => {}; const n = document.createElement('div'), u = this.tall ? innerWidth / 1080 : innerHeight / 1080; n.className = `film-text${url ? ' url' : ''}`; n.textContent = this.tall ? s : s.replace(/\n/g, lang.id === 'zh' ? '' : ' '); n.style.setProperty('--s', `${(this.tall ? 74 : 66) * u * size}px`); n.style.top = `${y * 100}%`; this.layer.append(n); return () => { n.classList.add('out'); setTimeout(() => n.remove(), 360); }; }
  async say(s, secs, o) { const off = this.text(s, o); await this.wait(secs); off(); }
  black(end = false) { const n = document.createElement('div'); n.className = `film-black${end ? ' end' : ''}`; this.layer.append(n); if (!end) setTimeout(() => n.remove(), 720); }
}

export const SCENES = {
  /* a grey village in a shallow lake, and nobody in it */
  gone: { beats: 3, async run(D) {
    const T = D.tall; D.town([[0, 0.2, 62, 1, -0.03, 6.2], [5.4, 0.2, 55, 0.5, -0.05, 4.2]], { done: [], bare: true, dog: false, folk: false }); D.black(); D.music(D.lines); const w = D.words; await D.wait(0.5); await D.say(w.gone, 1.9); await D.wait(0.25); await D.say(w.back, 2.2);
  } },
  /* the camera comes up */
  lift: { beats: 3, async run(D) {
    const v = D.town([[0, 0.5, 78.4, -3, -0.09, 4.22], [5.4, 0.55, 77.0, -3, -0.075, 4.12]], { done: [], dog: false, tau: 6.24 }); D.turn(6.24, 6.42, 5.4); await D.wait(0.7); v.raise(); const off = D.text(D.words.lift, { y: D.top }); await D.wait(4.1); off();
  } },
  /* a whole day in three seconds */
  day: { beats: 2, async run(D) {
    const v = D.town([[0, 0.5, -7.2, 0, 0.05], [3.6, 0.5, -8.2, 0, 0.05]], { folk: false, dog: false, tau: 8.6 }); v.S.up = true; v.S.raise = 1; v.e = 1; const off = D.text(D.words.day, { y: D.top }); await D.wait(0.2); D.turn(8.6, 21.2, 3.0); await D.wait(3.0); off();
  } },
  /* the shutter */
  shot: { beats: 3, async run(D) {
    const v = D.town([[0, 0.45, 54.2, 0, 0.03], [5.4, 0.45, 51.6, 0, 0.0]], { met: ['streamer'], dog: false, tau: 7.02 }); D.hide('uncleB', 'carter', 'postman'); v.S.up = true; v.S.raise = 1; v.e = 1; D.turn(7.02, 7.2, 1.2); await D.wait(1.35); v.press(); await D.wait(0.5); const off = D.text(D.words.shot); await D.wait(3.1); off();
  } },
  /* no bridge, and then a bridge */
  bridge: { beats: 4, async run(D) {
    const v = D.town([[0, 0.3, 9.9, 0, 0.02], [2.4, 0.3, 9.4, 0, 0.02], [4.6, 0.3, 2.4, 0, -0.03], [7.2, 0.3, -5.6, 0, 0.04]], { done: ['arch'], dog: true, tau: 10.9 }); v.dog.x = 1.4; v.dog.z = 7.4; v.dog.y = 0.7; await D.wait(0.45); v.raise(); const off = D.text(D.words.bridge, { y: D.top }); await D.wait(1.35); v.press(); await D.wait(1.9); off();
  } },
  /* along a rope that isn't there any more */
  climb: { beats: 2, async run(D) {
    const p = (u) => [ROPE.a[0] + (ROPE.b[0] - ROPE.a[0]) * u, ROPE.a[1] + (ROPE.b[1] - ROPE.a[1]) * u], y = (u) => ROPE.y0 + (ROPE.y1 - ROPE.y0) * u, yaw = Math.atan2(ROPE.b[0] - ROPE.a[0], ROPE.a[1] - ROPE.b[1]) / DEG, a = p(0.42), b = p(0.76), v = D.town([[0, ...a, yaw - 5, -0.16, y(0.42)], [3.6, ...b, yaw + 4, -0.02, y(0.76)]], { dog: false, glow: ['wed', 'group'] }); v.S.regive([['rope', at(14.5)]]); const off = D.text(D.words.climb); await D.wait(3.1); off();
  } },
  /* somebody has been waiting for this one */
  dance: { beats: 1, async run(D) { const v = D.town([[0, 5.7, -16.7, -112, 0.0], [1.8, 5.1, -16.5, -110, 0.0]], { done: ['arch', 'bridge', 'dance'], dog: false, glow: ['dance'] }); v.S.regive([['clown', at(12.3)]]); v.folk.get('dancer').done = true; } },
  wait: { beats: 2, async run(D) { const v = D.town([[0, 5.2, -19.0, 113, -0.05], [3.6, 5.6, -18.8, 115, -0.05]], { dog: false, glow: ['wait'] }); v.S.regive([['ming', at(21.0)]]); v.folk.get('oldlady').done = true; const off = D.text(D.words.wait); await D.wait(3.1); off(); } },
  /* the dog has found something */
  find: { beats: 2, async run(D) {
    const v = D.town([[0, 11.9, -25.2, 39, -0.15], [1.2, 12.7, -26.3, 40, -0.26], [3.6, 12.8, -26.4, 40, -0.20]], { folk: false }), l = v.lost.list.find((q) => q.id === 'rattle'); for (const q of ['pen', 'wrapper', 'chess', 'marble', 'egg', 'nose']) { v.lost.list.find((o) => o.id === q).got = true; } v.dog.x = 15.1; v.dog.z = -28.3; v.dog.y = 0.7; v.dog.prey = l; v.dog.till = 99; const off = D.text(D.words.find); await D.wait(1.15); off(); v.lost.take(l); v.voiceEnd = 0;
  } },
  /* three, two, one */
  pose: { beats: 4, async run(D) {
    const v = D.town([[0, 4.35, 24.45, 92, -0.06], [7.2, 4.35, 24.45, 92, -0.06]], { glow: ['two'] }); v.S.regive([['girl', at(17.5)], ['brother', at(17.5)]]); v.dog.x = 4.9; v.dog.z = 25.4; v.dog.y = 0.95; v.dog.yaw = 1.5; const off = D.text(D.words.pose, { y: D.tall ? 0.10 : 0.07 }); await D.wait(0.5); v.pose.who = v.pose.find(); v.pose.start(); const c = v.pose.on.cam; D.path([[0, 4.35, 24.45, 92, -0.06], [0.7, 4.35, 24.45, c.yaw / DEG, c.pitch], [7, 4.35, 24.45, c.yaw / DEG, c.pitch]]); v.gaze = null; await D.wait(2.4); off();
  } },
  /* the whole of it, once */
  ship: { beats: 3, async run(D) {
    const v = D.town([[0, -13.4, -107.4, 157, -0.07, 14.0], [5.4, -12.7, -105.6, 160, -0.09, 13.7]], { bare: true, dog: false, tau: 18.9 }); v.S.up = true; let k = 0; v.e = 1; v.S.raise = 1; D.turn(18.75, 19.45, 5.4); v.rect = () => { const u = smooth((D.t - 0.9) / 0.9) ; k = Math.max(0.0001, u); return [0.5 - k / 2, 0.5 - k / 2, k, k]; }; const off = D.text(D.words.ship); await D.wait(4.4); off();
  } },
  /* the goose has seen somebody it doesn't like */
  goose: { beats: 3, async run(D) {
    const v = D.town(D.tall ? [[0, 2.6, -6.4, -34, -0.06], [5.4, 2.3, -6.8, -36, -0.05]] : [[0, 3.5, -7.6, -46, -0.06], [5.4, 3.0, -8.1, -49, -0.05]], { done: ['arch', 'bridge', 'grudge'], dog: false, tau: 10.2, glow: ['wed'] }), S = v.S; const m = S.day.cast.find((c) => c.id === 'goose'), p = m.at(at(10.2)); S.held.push(S.bring(m, { ...p, x: -2.4, z: -8.6, yaw: 2.4 }, at(10.2))); v.alive.wake(S.held); const off = D.text(D.words.alive); await D.wait(4.8); off();
  } },
  /* and the elephant has found the water */
  rain: { beats: 2, async run(D) {
    const v = D.town([[0, -2.3, 41.6, 142, 0.05], [3.6, -2.15, 41.9, 143, 0.09]], { dog: false, glow: ['arch', 'stream', 'elephant'] }); v.S.regive([['elephant', at(7.14)], ['mahout', at(7.14)]]); v.folk.get('streamer').done = true; for (const h of v.S.kept) h.next = h.id === 'elephant' ? 0 : 99; for (let i = 0; i < 66; i++) { v.g.tick(1 / 30, 1 / 30); } D.path([[0, -2.3, 41.6, 142, 0.05], [3.6, -2.15, 41.9, 143, 0.09]]);
  } },
  /* what the town makes of it */
  group: { beats: 5, async run(D) {
    const T = D.tall, v = D.town([[0, 0.5, 45.7, 153, 0.0], [9, 0.5, 45.7, 153, 0.0]], { done: [], dog: true, tau: 6.95 }), S = v.S, m = S.day.cast.find((c) => c.id === 'elephant'); S.held.push(S.bring(m, m.at(at(6.95)), at(6.95))); v.alive.wake(S.held, true); v.dog.x = -0.4; v.dog.z = 48.6; v.dog.y = 0.7; for (let i = 0; i < 124; i++) v.g.tick(1 / 30, 1 / 30);
    const q = v.chat.snap(S.held[0]); if (!q) throw new Error('nobody has seen it'); q.intro = 1; q.by = 'guide'; D.path([[0, 0.5, 45.7, 153, 0.0], [9, 0.5, 45.5, 153, 0.0]]); const body = el('div.vcbody'), box = el('div.film-chat', el('div.vchat', el('div.vchead', el('b', { text: lang.id === 'zh' ? '湖里镇互助群' : 'Lake Town Neighbours' }), el('span', { text: '(128)' })), body)); if (T) box.firstChild.style.setProperty('--z', '0.96');
    const off = T ? () => {} : () => {}; await D.wait(0.15); D.layer.append(box); let last = null; const lines = talk(q), at_ = [0.55, 1.75, 2.75, 4.0, 5.35, 6.95], post = (who, n) => { const r = v.chat.row(who, n, who !== last); last = who; body.append(r); v.g.sound.note?.('mallet', who === 'granny' ? 74 : 79, { gain: 0.16, wet: 0.2 }); };
    post(q.by, el('button.shot', el('img', { src: q.pic, alt: '' }))); let t = 0; for (let i = 0; i < lines.length; i++) { await D.wait(at_[i] - t); t = at_[i]; post(lines[i][0], el('p', { text: lines[i][1] })); } off();
  } },
  /* a stranger. He wants a picture; and then it is sixty years ago again */
  window: { beats: 5, async run(D) {
    const v = D.town([[0, 1.25, 5.35, 128, -0.03], [9, 1.15, 5.25, 128, -0.03]], { done: ['arch', 'bridge', 'two', 'five'], dog: false, tau: 9.0 }), S = v.S, m = S.day.cast.find((c) => c.id === 'photoman'); S.know.you = 1; v.gate(); Object.assign(v.folk.get('gauger'), { gone: true, rest: 1e9 }); const p = m.at(at(9.0)); S.held.push(S.bring(m, { ...p, yaw: -0.9, do: undefined }, at(9.0))); v.alive.wake(S.held); for (let i = 0; i < 52; i++) v.g.tick(1 / 30, 1 / 30); D.path([[0, 1.25, 5.35, 128, -0.03], [4.4, 1.15, 5.25, 128, -0.03]]);
    await D.wait(4.5); v.hud.unpose(); S.let_go(); v.alive.list = []; S.tau = at(11.1); D.path([[0, -0.5, 25.1, 86, 0.0], [4.5, 0.75, 25.62, 90, 0.015]]); S.y = S.now.floor(-0.5, 25.1, 1.4); v.raise(); const off = D.text(D.words.window, { y: D.top }); await D.wait(4.1); off();
  } },
  /* she had gone when he got there. The film isn't wound on, and they meet after all */
  late: { beats: 6, async run(D) {
    const T = D.tall, a = T ? [3.9, -16.9, 93, -0.15] : [4.2, -17.2, 90, -0.150], v = D.town([[0, ...a], [9, ...a]], { done: ['arch', 'bridge', 'two', 'wait'], met: ['oldlady'], dog: false, tau: 19.2 }), S = v.S, f = v.folk.get('oldlady'); S.know.twice = 1; v.gate(); f.done = true; [f.x, f.z, f.look] = f.then; f.yaw = f.look * Math.PI / 180; for (const q of v.folk.list) if (q !== f) q.rest = 1e9;
    v.S.up = true; v.S.raise = 1; v.e = 1; D.turn(19.2, 19.5, 1.5); let off = D.text(D.words.late, { y: D.top }); await D.wait(1.9); v.busy = 0; v.twice(); await D.wait(0.5); D.turn(19.5, 21.0, 1.7); await D.wait(0.5); off(); await D.wait(0.36); off = D.text(D.words.twice, { y: D.top }); await D.wait(1.5); v.busy = 0; v.press(); D.hours = null; D.path([[0, ...a], [6.1, a[0] - 0.15, a[1] + 0.25, a[2] - 1, -0.085]]); await D.wait(1.1); off();
  } },
  /* the last time she didn't hide */
  seek: { beats: 4, async run(D) {
    const v = D.town([[0, 0.4, -14, -13, 0.02], [2.2, 0.4, -14, 14, 0.02], [2.8, 0.4, -14, 95, -0.08], [3.4, 0.4, -14, 172, -0.17], [4.2, 0.4, -14, 179, -0.19], [7.3, 0.4, -14, 181, -0.20]], { done: ['arch', 'bridge', 'two', 'five'], dog: false, folk: false, tau: 18.62 }), S = v.S; for (const q of v.folk.list) q.rest = 1e9; S.know.you = 1; S.know.seek = 5; v.gate(); v.show(S.asks.findIndex((q) => q.id === 'seek')); S.yaw = 0; S.up = true; S.raise = 1; v.e = 1; v.seek.raise(); D.turn(18.62, 18.74, 5); const off = D.text(D.words.seek, { y: D.top }); await D.wait(2.5); off(); await D.wait(2.0); v.busy = 0; v.press();
  } },
  /* half of it is for her brother */
  pear: { beats: 4, async run(D) {
    const v = D.town([[0, 2.2, 5.6, 58, -0.12], [7.2, 2.3, 5.5, 58, -0.12]], { done: ['arch', 'bridge', 'two', 'five'], dog: false, tau: 10.6 }), S = v.S, m = S.day.cast.find((c) => c.id === 'girl'); S.know.you = 1; S.know.have = 'pear'; v.gate(); Object.assign(v.folk.get('gauger'), { gone: true, rest: 1e9 }); const p = m.at(at(10.6)); S.held.push(S.bring(m, { ...p, x: 4.3, z: 4.4, y: S.now.floor(4.3, 4.4, 1.4), yaw: -1.1 }, at(10.6))); v.got = () => {}; v.aside = () => ''; v.alive.wake(S.held); for (let i = 0; i < 40; i++) v.g.tick(1 / 30, 1 / 30); D.path([[0, 2.2, 5.6, 58, -0.10], [7.2, 2.35, 5.45, 58, -0.12]]); const off = D.text(D.words.pear, { y: D.tall ? 0.12 : 0.07 }); await D.wait(3.5); off();
    delete v.got; delete v.aside; S.let_go(); v.alive.list = []; v.queue = []; S.know.pear = 1; save.village.heard.tree = 1; v.unbar(true); D.path([[0, -31.6, -10.6, -72, 0.02], [3.7, -31.9, -10.75, -70, 0.20]]); S.y = S.now.floor(-31.6, -10.6, 1.4); const end = D.text(D.words.tree); await D.wait(3.4); end();
  } },
  /* where was this taken? */
  ask: { beats: 2.5, async run(D) {
    const w = D.quest(FIND, D.way(16, 15), {}); D.black(); D.music(6); w.near(true, true); await D.wait(3.5); w.near(false);
  } },
  /* there, at that hour */
  there: { beats: 6, async run(D) {
    const w = D.quest(FIND, D.way(15, 1.1)), y = D.tall ? 0.83 : 0.91, W = D.words; let off = D.text(W.walk, { y }); await D.wait(3.1); off(); await D.wait(0.4); w.raise(); await D.wait(0.6); off = D.text(W.hour, { y }); await D.wait(0.2); D.turn(12, unpack(FIND).tau / 12 + 6, 3.4); await D.wait(3.3); off(); await D.wait(0.36); off = D.text(W.same, { y }); await D.wait(1.15); w.busy = 0; w.press(); await D.wait(1.1); off();
  } },
  /* the two of them */
  same: { beats: 2.5, async run(D) { const w = D.quest(FIND, null); D.quick(0.3); D.try_(1.1, 0.03, 2); w.track = D.trail; w.secs = 68; D.quick(0.4); w.lower(); w.finish(); await D.wait(4.4); } },
  /* five, and a picture for a friend */
  five: { beats: 4, async run(D) {
    const codes = five('kq7t'), w = D.quest(codes[0], null, { roll: { id: 'kq7t', codes, i: 0, film: 8, got: [], asked: 0 } }), err = [[0.3, 0.05, 1], [1.3, 0.3, 4], [0.5, 0.06, 1], [2.2, 0.25, 5], [0.4, 0.1, 2]]; w.track = []; w.secs = 402; w.S.walked = 371; let last = null;
    for (const e of err) { const q = w.quest.q; if (last) for (let i = 1; i <= 16; i++) { const u = i / 16, k = Math.sin(u * Math.PI) * 4 * (e[0] > 1 ? 1 : -1); w.track.push([last.x + (q.x - last.x) * u + k * Math.sin(u * 5), last.z + (q.z - last.z) * u + k]); } D.try_(...e); last = { ...q }; D.quick(1.0); if (w.may()) w.next(); else D.quick(1.8); w.track = w.track.filter(([x, z]) => Number.isFinite(x + z)); w.busy = 0; }
    if (!w.end) w.tally(); await D.wait(3.4); await w.send(); await D.wait(3.7);
  } },
  /* nobody leaves */
  many: { beats: 5, async run(D) {
    const w = D.stay([[0, 1.5, 20.3, -5.7, 0.0], [9, 1.5, 19.9, -5.0, 0.0]]); D.black(); D.music(0); const off = D.text(D.words.stayA, { y: 0.82 }); await D.wait(2.3); off(); await D.wait(0.3); w.busy = 0; w.raise(); await D.wait(1.7); w.busy = 0; w.press(); await D.wait(4.6);
  } },
  square: { beats: 4, async run(D) {
    const w = D.stay([[0, 0.6, -10.2, 5, 0.02], [7.2, 1.4, -11.4, 1, 0.03]], { here: FIRST.map((id) => [id, id === 'clown' ? 15.0 : 15.25]), tau: 16.2, took: [16] }), S = w.S; w.raise(); D.turn(16.2, 17.42, 1.3); await D.wait(1.9); w.busy = 0; w.press(); await D.wait(1.1); const off = D.text(D.words.stayB, { y: 0.83 }); await D.wait(3.4); off();
  } },
  /* three rooms, one after the other */
  rooms: { beats: 3.5, async run(D) {
    for (const [id, h, took, n] of [['mahja', 12.75, [16, 13], 29], ['bather', 17.2, [16, 13, 3], 32], ['strong', 11.0, [16, 13, 3, 1], 33]]) {
      const [p, yaw, tilt] = ROOMS[id], w = D.stay([[0, p[0], p[2], yaw, tilt], [2.1, p[0], p[2], yaw, tilt]], { here: [...FIRST, ...SECOND, ...(n > 29 ? ['mahja', 'mahjb', 'mahjc'] : []), ...(n > 32 ? ['bather'] : [])].map((k) => [k, k === 'bather' ? 17.2 : /^mah/.test(k) ? 12.75 : 18.6]), tau: h, took }); w.S.y = p[1]; w.S.up = true; w.S.raise = 1; w.e = 1; await D.wait(0.7); w.busy = 0; w.press(); await D.wait(1.4);
    }
  } },
  rows: { beats: 9.5, async run(D) {
    const w = D.stay([[0, 2, -9, 2, 0.02], [1.2, 2, -9.4, 2, 0.02]], { here: LAST.map((id) => [id, ['bather', 'girl'].includes(id) ? 17.3 : id === 'strong' ? 11 : id === 'elope' ? 21.2 : 17.35]), took: [16, 13, 3, 1, 1, 3, 2, 2, 1, 1] }); D.keys = null; const off = D.text(D.words.stayC, { y: D.top + 0.02 }); w.finish(); w.queue = []; w.gather(); await D.wait(3.4); off(); await D.wait(13.6);
  } },
  /* forty-eight with ten pictures, and the upright film the game itself makes of them: --stay --scenes reel --size 1080x1920. It starts after half a second */
  reel: { beats: 9.25, async run(D) {
    const w = D.stay([[0, 2, -9, 2, 0.02]]), g = D.g, S = w.S, B = w.back; D.black(); D.keys = null; w.film = 0; g.sound.phrase = D.phrase; g.sound.musicOn = false; g.sound.applyMix(); S.setView(1.78, 1.32);
    for (const [x, y, z, tau, yaw, pitch] of TEN) { Object.assign(S, { x, y, z, yaw, pitch, tau, up: true, raise: 1, vx: 0, vy: 0, vz: 0, still: true }); w.e = 1; const src = w.print(), { live, n } = B.shoot(w.t); for (const h of live) Object.assign(h, { due: w.t - 1, show: 1, grow: 1 }); w.without(); w.took.push({ n, tau, small: src.small, who: live.map((h) => h.id) }); w.shown += n; }
    w.finish(); w.gather(); w.queue = []; const q = innerWidth * devicePixelRatio / 720, reel = new StayReel(w, q), clock = () => performance.now() / 1000, t0 = clock() + 0.5; let i = 0; await reel.prepare(); reel.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; D.layer.append(reel.canvas); g.reel = reel; g.lids = 0; if (window.__blind) w.V.render = () => {};      // nobody looks at the second pass
    const step = () => { const t = clock() - t0; while (i < reel.cues.length && reel.cues[i].at <= t) reel.cues[i++].f(); if (t >= 0) reel.draw(t); if (t < reel.length) requestAnimationFrame(step); }; requestAnimationFrame(step);
  } },
  /* the name, on the lake */
  title: { beats: 3, async run(D) {
    const g = D.g, v = D.v = D.g.village; if (g.town) g.town.leave(); document.body.classList.remove('film-where', 'film-stay'); g.hud.clearScreen(); D.layer.replaceChildren(); D.keys = null; document.body.classList.remove('film-bare'); g.lids = 1; g.aimTitle = () => (D.tall ? -0.03 : -0.028); await g.toTitle(); v.lit(); g.lids = 1; g.lidsTo = 0; g.lidSpeed = 2.4; g.titleIdle = true; const zh = lang.id === 'zh'; await D.wait(1.1); D.text(D.words.play, { y: D.tall ? 0.80 : 0.80, size: zh ? 0.92 : 0.84 }); await D.wait(0.4); D.text('michaelypp.github.io/lake-believe', { y: D.tall ? 0.86 : 0.895, size: 0.56, url: true }); await D.wait(3.3); D.black(true);
  } },
};
/** the photograph that is being looked for, and the way there: straight up to it, from so many metres behind to so many */
const FIND = 'iKCx28VE7kP';
/** who is on the first of them, and on the second; where to stand in three of the rooms; and everybody on the last picture */
const FIRST = ['girl', 'brother', 'father', 'elephant', 'mahout', 'clown', 'acrobat', 'fishman', 'landlady', 'fiddler', 'dog', 'auntA', 'auntB', 'uncleA', 'uncleB', 'mother'], SECOND = ['lamplighter', 'singer', 'teacher', 'photoman', 'postman', 'goose', 'boy1', 'boy2', 'tot', 'zhen', 'ming', 'sonny', 'auntC'];
const LAST = [...FIRST, ...SECOND, 'mahja', 'mahjb', 'mahjc', 'bather', 'strong', 'newmum', 'midwife', 'dad', 'cat', 'miss', 'spinner', 'donkey', 'noodler', 'elope'];
const ROOMS = { mahja: [[20.05, 0.95, -28.54], 207, -0.12], bather: [[-22.03, 0.95, 15.9], 38.8, -0.215], strong: [[4.17, 0.95, 42.34], 91.5, -0.213] };
/** where to stand, at what hour and which way to look for the forty-eight: the best that a search through 330,000 pictures found */
const TEN = [[4.45, 0.71, -10.43, 137, 6.126, 0], [3.66, 0.7, -5.92, 117, 5.655, 0], [19.49, 0.95, -10.88, 87, 3.299, 0], [20.05, 0.95, -28.54, 149, 3.613, -0.12], [-24.11, 0.66, 8.33, 93, 0, -0.12], [16.8, 0.95, 29.07, 189, 2.042, -0.12], [-4.48, 1.45, 50.61, 9, 0.942, 0], [16.57, 0.85, 7.62, 183, 1.414, 0], [-14.84, 0.94, 29.43, 1, 5.027, 0], [48.11, 0.58, 43.53, 5, 4.869, 0]];
/* the same two for the trailer, where the title comes right after the click */
SCENES.stays = { beats: 4.5, run: SCENES.many.run }; SCENES.allin = { beats: 7.5, run: SCENES.rows.run };
export const STAY = ['many', 'square', 'rooms', 'rows', 'title'];
export const WHERE = ['ask', 'there', 'same', 'five', 'title'];
export const TRAILER = ['gone', 'lift', 'day', 'shot', 'group', 'goose', 'bridge', 'late', 'seek', 'pear', 'stays', 'allin', 'title'];
/** for a telephone held upright, in half the time */
export const SHORT = ['shot', 'group', 'goose', 'late', 'seek', 'pear', 'title'];
export function pulse() {}
