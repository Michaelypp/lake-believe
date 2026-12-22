// The trailer, played by the game itself. Everything is counted in beats of 0.6 s, and because every kind of thing has
// its own note, the order in which things come into view is also the tune.
import { Week } from '/src/core/week.js';
import { lang, EN_TITLE } from '/src/ui/i18n.js';
import { TitleLake } from '/src/title.js';
import { clamp } from '/src/gfx/math.js';
import { makePhoto } from '/src/album.js';

export const BEAT = 0.6;
const COLOR = { r: 'red', y: 'yellow', b: 'blue', w: 'white' };
const cards = (s) => s.trim().split(/\s+/).map((x) => { const [c, kind] = x.split(':'); return { kind, color: COLOR[c] }; });
const inOut = (x) => (x = clamp(x), x * x * (3 - 2 * x));
const sharp = (x) => (x = clamp(x), x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const W = {
  zh: { look: '看着它。', away: '转过头去。', back: '再转回来。', wow: '它变了。', rule: '凡是你看不见的，\n都会变成别的东西。', hold: '好东西，\n别放手。', days: { upside: '重力会出错。', rain: '颜色会褪掉。', meteor: '星星会掉下来。', eclipse: '太阳会不见。' }, dark: '晚上回暗房，\n洗出新东西。', someone: '湖上\n不止你一个人。', play: '浏览器打开就能玩' },
  en: { look: 'Look at it.', away: 'Look away.', back: 'Look back.', wow: 'It changed.', rule: 'Everything you\nlook away from\nturns into\nsomething else.', hold: 'So hold on\nto the good ones.', days: { upside: 'Gravity gets it wrong.', rain: 'Colours wash off.', meteor: 'Stars fall.', eclipse: 'The sun goes missing.' }, dark: 'At night,\nprint new things.', someone: 'You’re not\nalone out here.', play: 'Free, in your browser' },
};

export class Director {
  constructor(game) {
    this.g = game; this.curves = []; this.base = 0; this.last = 0;
    game.fixedQuality = true; game.R.quality = 1; game.look.touch = this.tall;
    game.look.step = () => { const y = this.yawAt(performance.now() / 1000), d = y - this.last; this.last = y; return d; };
    game.pause = () => {}; game.hold = () => {};
    game.keepWeek = () => {};
    this.layer = document.createElement('div'); this.layer.className = 'film-layer';
    document.body.append(this.layer);
    const css = document.createElement('style');
    css.textContent = `
      .film-layer { position: fixed; inset: 0; pointer-events: none; z-index: 60; }
      .film-text { position: absolute; left: 0; right: 0; text-align: center; font-family: Round, sans-serif; font-weight: 900; color: #fff; line-height: 1.16; white-space: pre-line; paint-order: stroke; -webkit-text-stroke: var(--w) #17131f; font-size: var(--s); animation: film-in .34s cubic-bezier(.2, 1.5, .4, 1) both; letter-spacing: .01em; }
      .film-text.out { animation: film-out .2s ease-in both; }
      @keyframes film-in { from { transform: scale(.62) translateY(14px); opacity: 0; } 40% { opacity: 1; } }
      @keyframes film-out { to { transform: scale(1.06); opacity: 0; } }
      .film-hide .corner, .film-hide .tag, .film-hide .toast, .film-hide .say, .film-hide #screens { display: none !important; }
      .film-white { position: absolute; inset: 0; background: #fff; animation: film-white .5s ease-out both; } @keyframes film-white { from { opacity: 1; } to { opacity: 0; } }
      .toast { display: none !important; }`;
    document.head.append(css);
  }
  /** the words; a wide picture has room for them on one line */
  get words() { const fix = (v) => (typeof v === 'string' ? (this.tall ? v : v.replace(/\n/g, lang.id === 'zh' ? '' : ' ')) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]))); return fix(W[lang.id]); }
  get tall() { return innerHeight > innerWidth; }
  now() { return performance.now() / 1000; }
  yawAt(t) { let y = this.base; for (const c of this.curves) y += c.by * c.shape(c.secs ? (t - c.at) / c.secs : 1) + 0; return y; }
  turn(by, secs, shape = inOut) { this.curves.push({ at: this.now(), by, secs, shape }); return this.wait(secs); }
  wait(s) { return new Promise((r) => setTimeout(r, s * 1000)); }
  beats(n) { return this.wait(n * BEAT); }
  text(s, { y = 0.15, size = 1, color = '' } = {}) {
    if (this.plain) return () => {};                             // pictures for the read-me go without words
    const n = document.createElement('div'), u = this.tall ? innerWidth / 1080 : innerHeight / 1080, px = (this.tall ? 112 : 116) * u * size;
    n.className = 'film-text'; n.textContent = s;
    n.style.setProperty('--s', px + 'px'); n.style.setProperty('--w', px * 0.2 + 'px');
    n.style.top = y * 100 + '%'; if (color) n.style.color = color;
    for (const o of this.layer.querySelectorAll('.film-text')) if (o.style.top === n.style.top) o.remove();      // one line at a time in one place
    this.layer.append(n);
    return () => { n.classList.add('out'); setTimeout(() => n.remove(), 240); };
  }
  async say(s, secs, o) { const off = this.text(s, o); await this.wait(secs); off(); }
  white() { const n = document.createElement('div'); n.className = 'film-white'; this.layer.append(n); setTimeout(() => n.remove(), 600); }
  clear() { this.layer.replaceChildren(); this.curves = []; this.base = 0; this.last = 0; }

  /** a lake with exactly the things we ask for. view: left to right; next: what comes in after that */
  lake({ view = '', next = '', more = '', theme = 'mon', light = 0.2, weather = 'clear', play = false, films = 4, secs = 60, target = Infinity, gear = [], only = null, seed = 5, azimuth = 0.25, cloud = 1, memo = 0, bare = false, zoom = 1 }) {
    const g = this.g, v = view ? cards(view) : [], after = next ? cards(next) : [], spare = more ? cards(more) : [];
    this.clear();
    g.go();
    g.week = new Week({ seed }); g.mode = 'week'; g.week.noPost = true; g.week.deck.length = 0;
    const had = new Set();
    for (const c of [...v, ...after, ...spare]) { const k = c.kind + c.color; if (!had.has(k)) { had.add(k); g.week.add(c.kind, c.color, memo); } }
    for (const x of gear) g.week.gear.add(x);
    g.week.plan = { 1: weather }; g.week.targetFor = () => target; g.week.baseFilms = films; g.week.baseSecs = secs;
    g.titleLake = null; g.view = null; g.stage.clear(); g.hud.clearScreen(); g.photos = []; g.dayPhotos = []; g.tut = null;
    document.body.classList.toggle('film-hide', !play || bare);
    g.body(play);
    const L = g.lake = g.week.startDay({ baseFov: g.baseFov * zoom, script: v.length ? null : after, only: only && new Set(only), guests: 0 });
    if (v.length) {                                           // put everything exactly where the picture wants it
      const card = (c) => g.week.deck.find((d) => d.kind === c.kind && d.color === c.color && !L.out.has(d.id));
      for (const t of [...L.slots]) if (t) L.forget(t);
      const place = (o, c) => { const d = c && card(c), i = (o + L.S) % L.S; if (!d) return; L.slots[i] = L.make(d, i); L.out.add(d.id); };
      v.forEach((c, i) => place(i - 2, c));
      place(3, after.shift()); place(-3, spare[0] || after[after.length - 1]);      // the next one each way waits just outside
      L.script = after; L.events.length = 0;
    }
    g.stage.layout(g.aspect, g.lake);
    g.skyName = theme; g.fx = g.weatherFx(weather); g.cloudSet = cloud; g.azimuth = azimuth; g.skyBase = 0; g.sunset = 0; g.sunFrom = undefined;
    if (play) { g.paintDay(); g.beginDay(); g.hud.say(''); g.sayUntil = 0; g.lake.left = secs * (1 - light); } else { g.strollState = { t: light }; g.skyT = light; g.state = 'stroll'; g.look.on = true; g.look.flip = 1; g.look.pitch = 0; }
    g.lids = 0; g.lidsTo = 0; g.roll = g.fx.roll || 0; g.pitch0 = 0.012;
    return g.lake;
  }
  gap() { return this.g.lake.gap; }
  /** far enough that nothing in view survives */
  past() { const L = this.g.lake; return L.fov / 2 + L.gap * 0.62; }
}

const S = (g) => g.sound;

export const SCENES = {
  /* 12 beats: the rule, shown */
  hook: {
    beats: 12,
    async run(D) {
      const g = D.g, w = D.words, L = D.lake({ next: 'r:chair b:whale y:door r:octopus w:snowman b:ufo', only: [0], light: 0.12, theme: 'mon', zoom: D.tall ? 0.74 : 0.74 });
      S(g).setMood('mon');
      g.lids = 1; g.open(420);
      const off = D.text(w.look);
      await D.beats(2.6); off();
      const a = D.past() + 0.1, off2 = D.text(w.away);
      await D.turn(a, BEAT * 1.15, sharp); off2();
      const off3 = D.text(w.back); await D.beats(0.55);
      const t = D.turn(-a, BEAT * 1.1, sharp); await D.beats(0.75); off3(); await t;
      const whale = L.slots[0]; if (whale) whale.phase = -L.time + 4.86;          // so that it jumps right away
      S(g).play('whale', { gain: 0.16, wet: 0.8 });
      const off4 = D.text(w.wow, { color: '#ffcb2b' }); await D.beats(1.85); off4();
      for (let i = 0; i < 4; i++) { const s = i % 2 ? -1 : 1; await D.turn(a * s, BEAT * 0.44, sharp); D.turn(-a * s, BEAT * 0.44, sharp); await D.beats(0.56); }
    },
  },
  /* 8 beats: once around, sixteen notes to the bar */
  around: {
    beats: 8,
    async run(D) {
      const g = D.g; D.lake({
        theme: 'mon', light: 0.24, cloud: 0, azimuth: -0.5, seed: 11,
        view: 'y:lamp r:tub b:chair w:elephant y:owl',
        next: 'r:cactus b:moon y:octopus w:cake r:flamingo b:snowman y:phone r:whale w:chair b:ufo y:gift r:candle w:door b:spider y:goldfish r:signal b:tub w:fridge y:clock r:streetlamp b:cactus y:dino w:vending r:egg y:door b:elephant w:lamp r:owl b:whale y:chair w:snowman r:octopus y:ufo b:fridge r:moon w:spider y:cactus b:phone r:door',
      });
      S(g).setMood('mon');
      const speed = D.gap() / (BEAT / 4), secs = BEAT * 7.6;
      D.curves.push({ at: D.now(), by: speed * secs, secs, shape: (x) => { x = clamp(x); const k = 0.10; return x < k ? x * x / (2 * k) / (1 - k) : x > 1 - k ? 1 - (1 - x) ** 2 / (2 * k) / (1 - k) : (x - k / 2) / (1 - k); } });
      await D.beats(0.4);
      await D.say(D.words.rule, BEAT * 6.4, { size: D.tall ? 0.94 : lang.id === 'zh' ? 0.86 : 0.60, y: D.tall ? 0.1 : 0.15 });
    },
  },
  /* 12 beats: hold on, link, shoot */
  photo: {
    beats: 11,
    async run(D) {
      const g = D.g, L = D.lake({ play: true, theme: 'mon', light: 0.36, cloud: 1, azimuth: -0.2, target: 6500, gear: ['redf', 'first', 'still'], memo: 4, view: 'y:door b:cactus r:chair r:lamp r:tub', next: 'r:cat r:flamingo', more: 'w:moon b:phone y:tub w:owl y:cactus b:lamp w:door y:cake b:octopus' });
      S(g).setMood('mon');
      const off = D.text(D.words.hold, { y: D.tall ? 0.2 : 0.17 });
      await D.beats(1.6);
      await D.turn(D.gap() * 2, BEAT * 1.5); off();
      await D.beats(0.35);
      g.press();
    },
  },
  /* 2.5 beats: the shop */
  dark: {
    beats: 3,
    async run(D) {
      const g = D.g, prints = [];
      for (const [i, [view, theme, light]] of [['b:whale b:chair y:lamp b:tub b:cat', 'tue', 0.25], ['r:tub r:lamp r:door y:cactus r:phone', 'fri', 0.7], ['w:owl y:moon w:door w:lamp y:cat', 'thu', 0.5]].entries()) {
        const L = D.lake({ view, theme, light, seed: 40 + i }); for (const t of L.slots) if (t && t.kind === 'whale') { t.air = true; t.jump = 0.45; }
        g.stage.update(0.6, L); g.stage.update(0.6, L);
        const shot = L.photograph(); prints.push(makePhoto(g.capture(), shot, { day: 3, weather: 'clear', theme, light, fov: L.fov }));
        prints[i].total = [2480, 1960, 3120][i];
      }
      D.lake({ view: 'b:chair b:lamp y:door b:tub b:cactus', theme: 'thu', light: 0.5, seed: 21 });
      const w = g.week; w.day = 3; w.light = 47; w.gear.add('redf'); w.gear.add('first'); w.gear.add('still'); w.plan = { 3: 'upside', 5: 'rain', 7: 'eclipse' }; w.openShop();
      w.targetFor = () => 6500;
      w.shop.offers = [{ type: 'thing', kind: 'octopus', color: 'red', price: 12 }, { type: 'thing', kind: 'ghost', color: 'white', price: 8 }, { type: 'thing', kind: 'moon', color: 'yellow', price: 8 }, { type: 'gear', id: 'golden', price: 26 }, { type: 'gear', id: 'fish', price: 34 }];
      g.dayPhotos = prints;
      document.body.classList.remove('film-hide');
      g.toDark(); g.lids = 0;
      const deck = [['chair', 'red'], ['chair', 'blue'], ['lamp', 'yellow'], ['door', 'white']]; for (let i = 0; i < 24; i++) w.add(...deck[i % 4]);
      g.screens.darkroom();
      D.text(D.words.dark, { y: D.tall ? 0.84 : 0.8, size: 0.9 });
      await D.beats(1.6);
      document.querySelectorAll('.offer')[0].click();
    },
  },
  ...Object.fromEntries([['upside', 'wed', 0.3, 1], ['rain', 'tue', 0.4, 0], ['meteor', 'fri', 1.02, 1], ['eclipse', 'sun', 0.3, 0]].map(([weather, theme, light, cloud], i) => [weather, {
    beats: 2,
    async run(D) {
      const g = D.g, sets = ['b:whale y:cat r:door w:elephant y:lamp', 'r:streetlamp y:flamingo b:tub w:cat r:phone', 'w:owl r:chair y:moon b:door w:candle', 'y:elephant r:snowman w:door b:cat r:lamp'];
      D.lake({ weather, theme, light, cloud, seed: 31 + i, azimuth: 0.1, view: sets[i], next: 'r:cake b:octopus y:ufo w:ghost b:lamp r:tub' });
      const L = g.lake; L.nextBlink = 0.28; for (const t of L.slots) if (t && t.kind === 'whale') t.phase = -L.time + 4.9;
      S(g).play('swish', { gain: 0.35 });
      D.turn(D.gap() * 0.9 * (i % 2 ? -1 : 1), BEAT * 2.4, (x) => x);
      D.text(D.words.days[weather], { y: weather === 'upside' && !D.tall ? 0.74 : 0.15 });
    },
  }])),
  /* 6 beats: somebody else */
  someone: {
    beats: 6,
    async run(D) {
      const g = D.g, L = D.lake({ theme: 'sat', light: 0.86, cloud: 1, azimuth: -0.35, only: [-9], view: '', zoom: D.tall ? 0.85 : 0.6 });
      S(g).setMood('sun');
      const k = 6, t = L.guest = L.make({ kind: 'photographer', color: 'yellow' }, k, true); t.visible = false; t.born = 0;
      L.slots[k] = t; L.keeps = () => true;
      D.text(D.words.someone);
      await D.turn(D.gap() * k, BEAT * 2.6);
      t.born = L.time - 1.9 - 0; // the flash goes once a while after they are found
      await D.beats(1.35);
      t.born = L.time - 1.9;
      g.stage.handle({ type: 'snap', t }, L); S(g).play('shutter', { gain: 0.5, wet: 0.7 });
      await D.wait(0.10); D.white(); S(g).play('shimmer', { gain: 0.25, wet: 0.6 });
    },
  },
  /* 10 beats: the name */
  title: {
    beats: 10,
    async set(D) {
      const g = D.g; D.clear(); g.go();
      g.state = 'title'; g.lake = null; g.week = null; g.stage.clear(); g.hud.clearScreen(); document.body.classList.add('film-hide');
      g.skyName = 'sat'; g.skyBase = 0.79; g.fx = {}; g.azimuth = -0.30; g.cloudSet = 0; g.roll = 0;
      g.titleLake = new TitleLake(); g.body(false);
      const TL = g.titleLake; TL.build(g.aspect, g.baseFov); g.stage.views.clear();
      TL.slots = TL.slots.filter((t) => !t.toy || Math.abs(t.at.a) > g.baseFov * 0.72);
      const tilt = D.tall ? -0.045 : -0.075;
      g.aimTitle = () => tilt; g.titlePitch = tilt; g.pitch0 = tilt; g.look.pitch = 0; g.titleIdle = 0;
    },
    async run(D) {
      await this.set(D);
      const g = D.g, TL = g.titleLake;
      // toys stand where the letters belong; look away, look back, and there is the title
      const toys = cards('r:chair y:cat b:whale w:elephant y:lamp b:chair r:octopus w:owl b:cactus y:phone r:cat'), own = TL.slots.filter((t) => t.letter);
      own.forEach((t, i) => { const toy = toys[i % toys.length]; t.kind = toy.kind; t.color = lang.id === 'zh' ? toy.color : t.letter.color; });
      const change = TL.change.bind(TL);
      TL.change = (t) => { if (t.letter) { t.kind = t.letter.name; t.color = t.letter.color; t.uid += 5000; } else change(t); };
      g.lids = 0; g.lidsTo = 0; S(g).setMood('mon');
      const a = g.baseFov * 1.18;
      TL.yaw = 0;
      await D.beats(0.7);
      await D.turn(a, BEAT * 0.9, sharp); await D.turn(-a, BEAT * 0.9, sharp);
      S(g).total(1); S(g).enough();
      await D.beats(0.6);
      D.text(D.words.play, { y: D.tall ? 0.765 : 0.765, size: D.tall ? 0.78 : 0.62 });
      await D.beats(0.45);
      D.text('michaelypp.github.io/lake-believe', { y: D.tall ? 0.832 : 0.865, size: D.tall ? 0.52 : 0.5, color: '#ffcb2b' });
      await D.beats(5.4);
      g.lidsTo = 1; g.lidSpeed = 1 / 0.5;
    },
  },
  /* not in the trailer: the picture a shared link shows, and the icon for a phone's home screen */
  cover: {
    beats: 4,
    async run(D) {
      await SCENES.title.set(D);
      const g = D.g, TL = g.titleLake; for (const t of TL.slots) if (t.letter) { t.kind = t.letter.name; t.color = t.letter.color; }
      TL.person.at.turn = 0.12; g.aimTitle = () => -0.045; g.titlePitch = g.pitch0 = -0.045;
      D.text(EN_TITLE, { y: 0.785, size: 0.74 });
    },
  },
  icon: {
    beats: 2,
    async run(D) {
      const g = D.g, L = D.lake({ theme: 'sat', light: 0.62, cloud: 1, azimuth: -0.9, only: [0], next: 'r:chair', zoom: 0.215 });
      L.forget(L.slots[0]); const t = L.guest = L.make({ kind: 'photographer', color: 'yellow' }, 0, true); L.slots[0] = t; L.keeps = () => true; t.born = L.time;
      g.stage.view(t).jx = 0; g.stage.gapK = 0.62; g.look.pitch = -0.135;
    },
  },
};
/** the seven days; the film about the twelve places is in onfoot.js */
export const TRAILER = ['hook', 'around', 'photo', 'dark', 'upside', 'rain', 'meteor', 'eclipse', 'someone', 'title'];

/** a quiet pulse under the middle of the trailer; t counts from the start of the scene */
export function pulse(sound, name, beat) {
  const on = { behind: [0, 12.6], boat: [0, 5.4], stand: [0, 2], hold: [0, 2], roof: [0, 2], leap: [0, 2.5], rabbits: [0, 4], over: [0, 2], same: [0, 5], around: [0, 8], photo: [0, 3.5], dark: [0, 3], upside: [0, 2], rain: [0, 2], meteor: [0, 2], eclipse: [0, 2] }[name];
  if (!on || beat < on[0] || beat >= on[1]) return;
  const q = Math.round(beat * 4) % 4;
  if (q === 0) sound.play('thump', { gain: 0.30, rate: 1.5 });
  if (q === 2) sound.play('wood', { gain: 0.10, rate: 1.7 });
}
