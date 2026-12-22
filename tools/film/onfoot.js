// The trailer's scenes on foot. The camera follows a path; everything else is the game itself.
import { SCENES, BEAT, Director } from './scenes.js';
import { levelFor, levelIndex } from '/src/core/levels.js';
import { dailyPicture, recreate } from '/src/core/same.js';
import { ASKS } from '/src/core/asks.js';
import { MESH_INFO } from '/src/gfx/meshes.js';
import { lang } from '/src/ui/i18n.js';
import { clamp } from '/src/gfx/math.js';

const DEG = Math.PI / 180, COLOR = { r: 'red', y: 'yellow', b: 'blue', w: 'white' };
const inOut = (x) => (x = clamp(x), x * x * (3 - 2 * x)), sharp = (x) => (x = clamp(x), x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), glide = (x) => 1 - (1 - clamp(x)) ** 2.4, line = (x) => clamp(x);
const card = (s) => { const [c, kind] = s.split(':'); return [kind, COLOR[c]]; };
const W = {
  zh: { hidden: '凡是你看不见的，', turns: '都会变成别的东西。', stand: '站对了地方，', fits: '大象也能坐船。', twelve: '十二关，三十六张照片。', more: '有的只会越来越多。', shy: '有的怕人盯着看。', other: '湖上还有一个人。', same: '拍一张一样的，', send: '发给朋友。' },
  en: { hidden: 'Whatever\nyou can’t see', turns: 'turns into\nsomething else.', stand: 'Stand in\nthe right place', fits: 'and an elephant\nfits in a boat.', twelve: 'Twelve places.\nThirty-six photographs.', more: 'Some just multiply.', shy: 'Some can’t stand\nbeing stared at.', other: 'You’re not alone\nout here.', same: 'Take\nthe same picture.', send: 'Dare a friend to.' },
};

Object.defineProperties(Director.prototype, Object.getOwnPropertyDescriptors({
  /** a place to film in. spots: [x, z, 'r:cat', { turn }]; cam: [x, z, degrees, tilt] */
  foot({ id = 'shore', change = {}, spots = null, cam, hud = false, light = null }) {
    const g = this.g, i = levelIndex(id), w = g.walk;
    this.clear(); g.go(); g.week = null; g.titleLake = null; g.view = null; g.tut = null; g.lake = null; g.stage.clear(); g.hud.clearScreen();
    w.hud.hide();
    w.i = i; w.world = { level: i }; w.level = { ...levelFor(i, lang.id), gentle: true, ...change };
    if (light !== null) w.level.sky = [w.level.sky[0], light, light, w.level.sky[3]];
    w.build();
    this.shoot(w, { spots, cam, hud });
    return w.sim;
  },
  /** put the things and the camera where the picture wants them, and let the camera follow the curves */
  shoot(w, { spots, cam, hud }) {
    const g = this.g, S = w.sim;
    if (spots) { S.spots = []; for (const [x, z, what, o = {}] of spots) { const s = { x, z, s: o.s || 1, t: null, last: null, still: o.still !== false }; S.spots.push(s); const t = S.make(s, card(what), { ...(o.turn === undefined ? { yaw: Math.atan2(cam[0] - x, cam[1] - z) } : { yaw: o.turn * DEG }), fresh: false, visible: true, ...o.with }), v = g.stage.view(t); v.born = -9; v.age = 9; } }
    this.go = { x: [], z: [], p: [] }; this.at = { x: cam[0], z: cam[1], p: cam[3] || 0 };
    this.base = this.last = cam[2] * DEG; this.curves = [];
    Object.assign(S, { x: cam[0], z: cam[1], yaw: cam[2] * DEG, pitch: cam[3] || 0 });
    const D = this, sum = (k) => { const t = D.now(); return D.at[k] + D.go[k].reduce((a, c) => a + c.by * c.shape(c.secs ? (t - c.at) / c.secs : 1), 0); };
    S.walk = (dt) => {
      const x = sum('x'), z = sum('z'), far = Math.hypot(x - S.x, z - S.z);
      Object.assign(S, { vx: (x - S.x) / dt, vz: (z - S.z) / dt, x, z, pace: far / dt }); S.walked += far; S.stride += far;
      if (S.stride > 0.82) { S.stride = 0; S.foot = !S.foot; const l = S.foot ? 0.16 : -0.16; S.events.push({ type: 'step', x: x + Math.cos(S.yaw) * l, z: z + Math.sin(S.yaw) * l }); }
    };
    g.look.go = () => ({ right: 0, ahead: 0 });
    const turn = () => { const y = D.yawAt(D.now()), d = y - D.last; D.last = y; return d; };
    g.look.step = () => { g.look.pitch = sum('p'); return turn(); };
    g.look.touch = this.tall; g.look.flip = 1;
    document.body.classList.toggle('film-hide', !hud); document.body.classList.toggle('film-foot', !!hud);
    if (hud) w.hud.show(w, () => {}); else { w.hud.cards = []; w.hud.marks = []; }
    S.openDoor = () => {};                                        // no way out of a film
    g.state = 'walk'; g.lids = 0; g.lidsTo = 0; S.look(0); S.drain();
  },
  /** walk by so many metres */
  step(dx, dz, secs, shape = inOut) { const at = this.now(); this.go.x.push({ at, by: dx, secs, shape }); this.go.z.push({ at, by: dz, secs, shape }); return this.wait(secs); },
  /** lift the head by so many degrees */
  tilt(by, secs, shape = inOut) { this.go.p.push({ at: this.now(), by: by * DEG, secs, shape }); return this.wait(secs); },
  /** the words; only an upright picture needs more than one line */
  get foots() { return Object.fromEntries(Object.entries(W[lang.id]).map(([k, v]) => [k, this.tall ? v : v.replace(/\n/g, ' ')])); },
}));

/** where to stand for a trick photograph: the solver's way, but only along the line of the two things that should meet */
function stand(S, ask, want) {
  const b = S.props.find((p) => p.kind === (ask.b || ask.over)), other = ask.a || ask.kind, a = other && S.spots.find((q) => q.t.kind === other).t, keep = [S.x, S.z, S.yaw, S.pitch];
  const far = a ? [a.x, a.z] : [b.x + Math.sin(S.sun.az) * 60, b.z - Math.cos(S.sun.az) * 60], dx = b.x - far[0], dz = b.z - far[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
  let best = null;
  for (let d = 1.4; d < 11; d += 0.08) for (let o = -0.4; o <= 0.4; o += 0.08) for (const p of [-0.06, 0, 0.06, 0.12]) {
    S.x = b.x + ux * d - uz * o; S.z = b.z + uz * d + ux * o; S.yaw = Math.atan2(b.x - S.x, S.z - b.z); S.pitch = p;
    if (a) { if (a.kind === 'whale') { a.air = true; a.jump = 0.5; } }
    const who = ASKS[ask.is].test(ask, S.frame(), S);
    if (!who) continue;
    const miss = ASKS[ask.is].gap?.(ask, S.frame(), S)?.d || 0, c = Math.abs(d - want) + miss * 30 + Math.abs(p) * 2;
    if (!best || c < best.c) best = { c, x: S.x, z: S.z, yaw: S.yaw, pitch: p };
  }
  [S.x, S.z, S.yaw, S.pitch] = keep;
  if (!best) throw new Error('nowhere to stand for ' + JSON.stringify(ask));
  return best;
}
/** a trick photograph: arrive from a little to one side, line it up, take it. side and back in metres */
const trick = (id, n, spots, { want = 4, side = 1.8, back = 0.6, beats = 2, mood = 'mon', change, light = null, set } = {}) => ({
  beats,
  async run(D) {
    const g = D.g, ask = levelFor(levelIndex(id), 'zh').asks[n], opt = { id, change, spots, hud: true, light };
    let S = D.foot({ ...opt, cam: [0, 6, 0] });
    const to = stand(S, ask, want * (D.tall ? 1.25 : 1)), cs = Math.cos(to.yaw), sn = Math.sin(to.yaw), from = [cs * side - sn * back, sn * side + cs * back], off = -Math.sign(side) * 11;
    S = D.foot({ ...opt, cam: [to.x + from[0], to.z + from[1], to.yaw / DEG + off, to.pitch] });
    g.sound.setMood(mood); g.sound.play('swish', { gain: 0.25 });
    for (const a of S.asks) if (a.i !== n) a.done = true;
    if (set) set(S, D);
    D.text(D.foots.twelve, { y: D.tall ? 0.70 : 0.79, size: D.tall ? 0.66 : 0.6 });
    const secs = BEAT * (beats - 0.95);
    D.turn(-off * DEG, secs, glide); D.step(-from[0], -from[1], secs, glide);
    await D.wait(secs + BEAT * 0.12);
    g.press();
  },
});

Object.assign(SCENES, {
  /* 13 beats: around a ring of columns. Each time one of them passes, there is something else in the middle */
  behind: {
    beats: 13,
    async run(D) {
      const g = D.g, w = D.foots, n = 9, r = 2.9, far = D.tall ? 7.4 : 5.9, things = 'r:chair b:cat y:flamingo w:snowman r:octopus b:lamp y:owl r:cactus b:phone'.split(' ').map(card), half = Math.PI / n;
      const S = D.foot({ id: 'columns', change: { props: Array.from({ length: n }, (_, i) => ['column', Math.sin(half * (2 * i + 1)) * r, Math.cos(half * (2 * i + 1)) * r, { color: 'white', s: 0.8 }]), radius: 60 }, spots: [[0, 0, 'r:chair', { turn: 0 }]], cam: [0, far, 0], light: 0.2 });
      const spot = S.spots[0]; let last = 0;
      S.asks = [];
      // the camera walks around the ring, slowly at first
      const secs = BEAT * (D.loop ? 12 : 13), t0 = D.now(), total = (D.loop ? n : n + 1.4) * 2 * half, ease = D.loop ? line : (x) => { x = clamp(x); return 0.5 * x + 0.5 * x * x; }, angle = () => total * ease((D.now() - t0) / secs);
      D.go.x.push({ at: 0, by: 1, secs: 0, shape: () => Math.sin(angle()) * far }); D.go.z.push({ at: 0, by: 1, secs: 0, shape: () => Math.cos(angle()) * far - far });
      D.yawAt = () => -angle(); D.last = 0;
      S.habits = () => { const c = Math.floor(angle() / (2 * half) + 0.5); if (c <= last) return; last = c; const t = S.make(spot, things[c % n], { yaw: angle(), fresh: false, visible: true }), v = g.stage.view(t); v.born = -9; v.age = 9; S.events.push({ type: 'enter', t }); };
      g.sound.setMood('mon');
      const o = { y: D.tall ? 0.13 : 0.12, size: D.tall ? 0.86 : 0.82 }, off = D.text(w.hidden, o); await D.beats(5.4); off(); await D.beats(0.2);
      const off2 = D.text(w.turns, o); await D.beats(6.6); off2();
    },
  },
  /* 9 beats: the elephant gets into the boat */
  boat: {
    beats: 9,
    async run(D) {
      const g = D.g, w = D.foots, tall = D.tall, opt = { id: 'tricks', spots: [[-1.7, -6.2, 'b:elephant', { turn: 38 }], [5.2, -7.4, 'r:flamingo', { turn: 10 }], [-7.4, -6, 'y:whale']], hud: true, light: 0.3 };
      let S = D.foot({ ...opt, cam: [0, 6, 0] });
      const to = stand(S, S.asks[0], tall ? 4.6 : 3.3);
      S = D.foot({ ...opt, cam: [to.x + (tall ? 3.2 : 4.4), to.z + 1.6, to.yaw / DEG - (tall ? 14 : 20), 0] });
      for (const a of S.asks) if (a.i) a.done = true;
      g.sound.setMood('mon');
      const o = { y: tall ? 0.70 : 0.79, size: tall ? 0.8 : 0.72 }, off = D.text(w.stand, o);
      await D.beats(0.9);
      D.step(to.x - S.x, to.z - S.z, BEAT * 4.6, inOut); D.tilt(to.pitch / DEG, BEAT * 4.6); await D.turn(to.yaw - S.yaw, BEAT * 4.6, inOut); off();
      await D.beats(0.25); g.press(); await D.beats(0.5);
      const off2 = D.text(w.fits, { ...o, color: '#ffcb2b' }); await D.beats(2.4); off2();
    },
  },
  /* 2 beats each: more of the same kind */
  stand: trick('tricks', 1, [[0.2, -7.6, 'r:flamingo', { turn: 30 }], [6.6, -4.8, 'w:snowman'], [-6.4, -5.6, 'y:octopus']], { want: 2.6, light: 0.42 }),
  hold: trick('sun', 1, [[7.6, 4.6, 'r:flamingo']], { want: 4.6, side: 2, mood: 'sun' }),
  roof: trick('night', 1, [[-4.8, -8, 'y:moon'], [0.8, -6, 'b:cat'], [4.6, -5, 'r:candle']], { want: 6, side: 2.2, mood: 'sun', change: { shy: false } }),
  leap: trick('whales', 1, [[0, -8.4, 'b:whale'], [5.8, -7.4, 'y:flamingo'], [-6, -6, 'r:octopus']], { want: 6.4, side: -2, beats: 2.5, set(S) { S.spots[0].t.phase = -S.time + 5.4 - 0.22; } }),
  /* 4 beats: rabbits */
  rabbits: {
    beats: 4,
    async run(D) {
      const g = D.g, S = D.foot({ id: 'rabbits', change: { most: 40, breeds: false }, spots: [[0.3, -2.4, 'w:rabbit']], cam: [0, 3.4, 4, -0.03] }), off = D.text(D.foots.more, { size: D.tall ? 0.8 : 0.72, y: 0.12 });
      g.sound.setMood('mon'); S.asks = [];
      const R = [[-1.8, -4.6, 'y'], [2.3, -4.2, 'b'], [-0.9, -7, 'r'], [3.6, -7.4, 'w'], [-3.9, -6.6, 'b'], [1.4, -5.4, 'r'], [-2.4, -2.2, 'w'], [2.9, -2, 'y'], [0.9, -9.6, 'b'], [-5.4, -9, 'y'], [5.6, -9.4, 'r'], [-2.2, -10.4, 'w'], [4.6, -4.4, 'w'], [-4.6, -3.8, 'r'], [0.1, -4.4, 'y']];
      const add = (n) => { for (const [x, z, c] of R.splice(0, n)) { const s = { x, z, s: 0.92, t: null, last: null, still: true }; S.spots.push(s); const t = S.make(s, ['rabbit', COLOR[c]], { yaw: Math.atan2(S.x - x, S.z - z), fresh: false, visible: true }), v = g.stage.view(t); v.born = -9; v.age = 9; g.sound.enter('rabbit', COLOR[c], clamp(x / 5, -1, 1), 40); } };
      await D.beats(0.7);
      for (const n of [3, 12]) { await D.turn(D.tall ? 1.3 : 1.8, BEAT * 0.5, sharp); add(n); await D.turn(D.tall ? -1.3 : -1.8, BEAT * 0.5, sharp); await D.beats(0.42); }
      off();
    },
  },
  /* 4 beats: a ghost */
  ghost: {
    beats: 4,
    async run(D) {
      const g = D.g, S = D.foot({ id: 'night', spots: [[1.9, -2.6, 'w:ghost', { still: false }], [-5.4, -4, 'b:cat'], [5.8, -6.4, 'y:owl'], [2.6, -8.6, 'y:moon']], cam: [0.4, 3.2, -26], light: 1.15 }), off = D.text(D.foots.shy, { size: D.tall ? 0.8 : 0.72, y: 0.12 });
      g.sound.setMood('sun'); S.asks = [];
      const at = Math.atan2(1.9 - 0.4, 3.2 + 2.6); let gone = false;
      S.draw = () => { gone = true; return ['chair', 'red']; };
      await D.beats(0.5);
      await D.turn(at + 26 * DEG, BEAT * 1.0); await D.beats(1.9); void gone; off();
    },
  },
  /* 2 beats: the other way up */
  over: {
    beats: 2,
    async run(D) {
      const g = D.g; D.foot({ id: 'upside', spots: [[-1.7, -2.4, 'r:chair', { turn: 14 }], [1.7, -2.8, 'y:flamingo', { turn: -20 }], [-3.8, -6, 'b:cat'], [4.6, -6.4, 'w:elephant', { turn: -30 }], [0.4, -8.6, 'r:lamp']], cam: [-1.3, 4.4, 8] });
      g.sound.setMood('mon'); g.sound.play('swish', { gain: 0.35 });
      D.step(2.2, -0.4, BEAT * 2.2, line); D.turn(-16 * DEG, BEAT * 2.2, line);
    },
  },
  /* 6 beats: somebody else */
  other: {
    beats: 6,
    async run(D) {
      const g = D.g, S = D.foot({ id: 'someone', spots: [[-3.4, -3.6, 'b:cat'], [4.6, -5.2, 'r:flamingo', { turn: -20 }], [-6.4, -8, 'w:elephant', { turn: 30 }], [1.6, -9.4, 'y:chair']], cam: [-1.2, 5, -34] });
      g.sound.setMood('sun'); S.asks = [];
      const a = S.actors[0]; Object.assign(a, { x: 2.7, z: -1.9, walks: true, aims: false, visible: true, fresh: false, yaw: 0 });
      let pose = 0; a.step = (dt) => { a.flash = Math.max(0, a.flash - dt * 5); if (pose === 0) { a.x -= 1.5 * dt; a.yaw = -Math.PI / 2; a.walks = true; } else { a.walks = false; const to = Math.atan2(S.x - a.x, S.z - a.z), d = Math.atan2(Math.sin(to - a.yaw), Math.cos(to - a.yaw)); a.yaw += d * Math.min(1, dt * 7); a.aims = Math.abs(d) < 0.1; } };
      const off = D.text(D.foots.other, { size: D.tall ? 0.8 : 0.72, y: 0.12 });
      await D.turn(48 * DEG, BEAT * 2.4); pose = 1;
      D.step(0.9, -2.2, BEAT * 2.4); await D.beats(2.1);
      a.flash = 1; S.events.push({ type: 'snap', t: a }); g.sound.play('shutter', { gain: 0.5, wet: 0.7 });
      await D.wait(0.09); off(); D.white(); g.sound.play('shimmer', { gain: 0.25, wet: 0.6 });
    },
  },
  /* 9 beats: the photograph of the day */
  same: {
    beats: 9,
    async run(D) {
      const g = D.g, w = g.walk, d = D.day ||= dailyPicture(20, MESH_INFO);
      D.clear(); g.go(); g.week = null; g.titleLake = null; g.stage.clear(); g.hud.clearScreen(); w.hud.hide(); g.sleep = () => Promise.resolve(); g.lids = 1;
      const real = g.screens.same; g.screens.same = () => {}; await w.same(d, { day: 3 }); g.screens.same = real;
      const S = w.sim, lens = S.lens; recreate(S, d); S.lens = lens; S.setView(g.aspect, g.baseFov);
      for (const s of S.spots) if (s.t) { const v = g.stage.view(s.t); v.born = -9; v.age = 9; s.still = true; }
      const c = d.cam, side = 1.5, back = 1.3, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), from = [cs * side - sn * back, sn * side + cs * back];
      D.shoot(w, { spots: null, cam: [c.x + from[0], c.z + from[1], c.yaw / DEG - 13, c.pitch], hud: true });
      for (const s of S.spots) if (s.t?.kind === 'whale') s.t.phase = 1.9 - S.time;      // under water until the picture is taken
      g.sound.setMood('mon');
      const off = D.text(D.foots.same, { y: D.tall ? 0.70 : 0.8, size: D.tall ? 0.8 : 0.72 });
      await D.beats(1);
      D.step(-from[0], -from[1], BEAT * 3.9, inOut); await D.turn(13 * DEG, BEAT * 3.9, inOut); off();
      await D.beats(0.3); w.endSame = () => {}; g.press(); await D.beats(0.6);
      const off2 = D.text(D.foots.send, { y: D.tall ? 0.70 : 0.8, size: D.tall ? 0.8 : 0.72, color: '#ffcb2b' }); await D.beats(2.8); off2();
    },
  },
});
/** once around at an even pace and back to the chair: a picture that never has to stop */
SCENES.ring = { beats: 12, run(D) { D.loop = D.plain = true; return SCENES.behind.run(D); } };

const css = document.createElement('style');
css.textContent = '.film-foot #screens, .film-foot .halt, .film-foot .corner, .film-foot #shutter { display: none !important; } .film-foot .say, .film-hide #shutter { display: none !important; }';
document.head.append(css);

export const ONFOOT = ['behind', 'boat', 'stand', 'hold', 'roof', 'leap', 'rabbits', 'ghost', 'over', 'other', 'same', 'title'];
