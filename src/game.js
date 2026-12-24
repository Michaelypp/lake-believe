// The conductor: moves between the title, the days, the counting, the darkroom and the endings.
import { Renderer, EYE } from './gfx/renderer.js';
import { skyAt, THEME_NAMES } from './gfx/sky.js';
import { clamp, damp, lerp, wrap, smooth } from './gfx/math.js';
import { Stage, LIN } from './stage.js';
import { TitleLake, PhotoLake } from './title.js';
import { Look } from './input.js';
import { Sound } from './audio/audio.js';
import { STYLES } from './audio/babble.js';
import { Hud } from './ui/hud.js';
import { Screens } from './ui/screens.js';
import { T, lang, pick, num, multText, kindName, kindRule, thingName, letter } from './ui/i18n.js';
import { $ } from './ui/dom.js';
import { Week, DAYS } from './core/week.js';
import { KINDS, SPECIALS, COLORS, GEAR, BASICS } from './core/kinds.js';
import { basePoints } from './core/score.js';
import { meets } from './core/requests.js';
import { dailyLake } from './core/daily.js';
import { Rng } from './core/rng.js';
import { save, keep, see, today, keepWeek, loadWeek, dropWeek } from './save.js';
import { makePhoto, decode } from './album.js';
import { Film } from './film.js';
import { Walker } from './walker.js';
import { Story } from './story.js';
import { decorate } from './atmosphere.js';
import { Saying } from './saying.js';
import { unpackSaying, sayingsIn } from './core/sayings.js';
import { STORY, ROLL } from './core/story.js';
import { LEVELS } from './core/levels.js';
import { Village } from './town/town.js';
import { Where } from './town/where.js';
import { Stay } from './town/stay.js';
import { unpack as unpackSpot } from './town/spot.js';
import { fovFor } from './core/walk.js';
import { decode as decodeSame, dailyPicture } from './core/same.js';
import { MESH_INFO } from './gfx/meshes.js';

const HOME = 'https://michaelypp.github.io/lake-believe/';
const DEG = Math.PI / 180;

export class Game {
  constructor(root) {
    lang.id = save.set.lang || pick();
    document.documentElement.lang = lang.id === 'zh' ? 'zh-CN' : 'en';
    this.hud = new Hud(root);
    this.sound = new Sound();
    this.look = new Look(this.hud.canvas, save.set);
    this.screens = new Screens(this);
    this.R = new Renderer(this.hud.canvas);
    this.stage = new Stage(this.R);
    this.walk = new Walker(this);        // the feet; this.walker is set while they are in use
    this.story = new Story(this, this.walk.hud);
    this.saying = new Saying(this, this.walk.hud);
    this.village = new Village(this);
    this.where = new Where(this);         // the same town, with a photograph in your hand
    this.stay = new Stay(this);           // and once more, with a camera that doesn't let go of anybody
    this.town = null;                    // set while you are in it
    this.walker = null;
    this.state = 'boot';
    this.lids = 1;                       // 1 = eyes shut
    this.lidsTo = 1;
    this.icons = {};
    this.skyT = 0.7;
    this.lens = { blur: 0, flash: 0, dim: 1 };
    this.photos = [];
    this.dayPhotos = [];
    this.token = 0;
    this.speed = 1;
    this.look.shoot = () => this.press();
    this.look.tap = () => { if (this.state === 'dawn' || this.state === 'card') $('.dawn')?.click(); };        // a captured mouse can't reach the card by itself
    this.look.onKey = (k) => this.key(k);
    this.look.advance = () => {
      if (!$('.sheet')) $('.title .btn.main, .book:not(.whole) .btn.main, .dawn.ready')?.click();
    };
    // the mouse was let go (Esc). Wait a moment first: if it was let go because of another tab, leave() deals with it
    this.look.onLock = (on) => { if (!on) setTimeout(() => { if (!document.hidden && !this.look.locked && (this.state === 'day' || this.state === 'walk' || this.state === 'village') && !this.look.noLock && this.look.wantLock) { if (this.town) this.town.pauseNow(); else this.pause(); } }, 80); };
    this.hud.shutter.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(); });
    addEventListener('resize', () => { this.dirty = true; });
    addEventListener('hashchange', async () => { await this.whole(); this.follow(); });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.leave() : this.comeBack()));
    const wake = (e) => { this.sound.unlock(); if (e.type !== 'pointerdown' && save.set.gyro && !this.look.gyro && !this.gyroAsked) { this.gyroAsked = true; this.setGyro(true); } };
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, true);     // a finger only counts as a press once it is lifted
    this.hud.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gone = true; });
    this.hud.canvas.addEventListener('webglcontextrestored', () => location.reload());
  }

  async boot(onReady) {
    this.applySettings();
    const link = !!decode(location.hash), face = document.fonts?.load('900 20px Round', T().ui.start);
    await this.R.load();
    await Promise.race([face, new Promise((r) => setTimeout(r, 300))]).catch(() => {});       // the right letters from the start, if they are quick
    this.rest = this.R.more();
    this.rest.catch(() => { this.onWait?.(true); window.lost?.(); });
    if (link) await this.rest;
    this.sound.prepare();
    onReady?.();
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
    if (!this.follow()) this.toTitle();
  }
  /** a link can lead to a photograph, to a place, to a photograph to take again, or to the one of today */
  follow() {
    const h = location.hash, place = /^#l-(\d+)$/.exec(h), same = decodeSame(h);
    if (decode(h)) { this.openPhoto(); return true; }
    const go = (f) => { this.clearHash(); if (this.state === 'boot') this.state = 'title'; f(); return true; };
    if (place && LEVELS[place[1] - 1]) return go(() => this.walk.enter(place[1] - 1));
    const page = /^#page-(\d+)$/.exec(h);
    if (page && STORY[page[1] - 1]) return go(() => this.story.page(page[1] - 1));
    const roll = /^#roll-([1-9]\d*)$/.exec(h);
    if (roll && ROLL[roll[1] - 1]) return go(() => this.story.page(STORY.length + Number(roll[1]) - 1));
    if (same) return go(() => this.walk.same(same, { code: h.slice(1) }));
    const riddle = unpackSaying(h), say = /^#say(?:-([a-z]+))?$/.exec(h);
    if (riddle) return go(() => this.saying.guess(riddle));
    if (say) return go(() => (sayingsIn(lang.id).includes(say[1]) ? this.saying.play(say[1]) : this.saying.open()));
    const spot = /^#w-([0-9a-zA-Z_-]{11})(?:\.(\d{1,3}))?$/.exec(h), day = /^#where(?:-(\d{1,5})(?:\.(\d{1,3}))?)?$/.exec(h), fives = /^#five(?:-([a-z0-9]{4})(?:\.(\d{1,3}))?)?$/.exec(h);      // after the dot: what the friend made of it
    if (spot && unpackSpot(spot[1])) return go(() => this.where.sent(spot[1], Number(spot[2]) || 0));
    if (day) return go(() => this.where.daily(day[1] ? Math.min(Number(day[1]), today()) : today(), Number(day[2]) || 0));
    if (fives) return go(() => this.where.roll(fives[1], Number(fives[2]) || 0));
    const crowd = /^#stay(?:-(\d{1,2}))?$/.exec(h); if (crowd) return go(() => this.stay.open(Number(crowd[1]) || 0));      // and how many the friend brought back
    if (h === '#today') return go(() => this.startToday());
    if (h === '#village') return go(() => this.village.open());
    if (h === '#album') return go(() => (save.story.through ? this.openBook() : this.story.open()));
    return false;
  }
  /** the photograph everybody gets today */
  startToday() { const n = today(); this.pictures ||= {}; return this.walk.same(() => (this.pictures[n] ||= dailyPicture(n, MESH_INFO)), { day: n }); }

  applySettings() {
    this.hud.root.classList.toggle('guides', !!save.set.grid);
    document.documentElement.lang = lang.id === 'zh' ? 'zh-CN' : 'en';
    document.title = T().title;
    this.sound.musicOn = save.set.music; this.sound.sfxOn = save.set.sfx; this.sound.talkOn = save.set.chatter !== false; this.sound.style = save.set.chatter in STYLES ? save.set.chatter : 'zi'; this.sound.applyMix();
    this.hud.shutter.setAttribute('aria-label', T().ui.shutter);
  }
  /** turn yourself, and the lake turns with you */
  async setGyro(on) {
    if (!on) this.look.stopGyro();
    const ok = !!on && (await this.look.startGyro());
    if (on && !ok) this.hud.toast(T().ui.standNo);
    save.set.gyro = ok; keep();
    $('.stand')?.setAttribute('aria-pressed', String(ok));
    return ok;
  }

  /* the rule doesn't stop at the edge of the window: look at another tab and everything here changes too */
  leave() {
    this.leftAt = performance.now();
    if (this.town) { this.town.pauseNow(); return; }
    if ((this.state === 'day' && !this.tut) || this.state === 'walk') this.hold();
    const names = T().ui.absentTabs, icon = $('link[rel=icon]'), kinds = Object.keys(KINDS).filter((k) => KINDS[k].tier >= 0 && k in this.R.meshes);
    let i = 0;
    this.tabIcon ||= icon?.href;
    clearInterval(this.tabTimer);
    this.tabTimer = setInterval(() => {
      document.title = names[i++ % names.length];
      try { if (icon) icon.href = this.icon(kinds[Math.floor(Math.random() * kinds.length)], COLORS[i % 4]); } catch { /* no picture then */ }
    }, 2400);
  }
  comeBack() {
    clearInterval(this.tabTimer);
    const secs = this.leftAt ? (performance.now() - this.leftAt) / 1000 : 0, icon = $('link[rel=icon]'), u = T().ui;
    this.leftAt = 0;
    if (icon && this.tabIcon) icon.href = this.tabIcon;
    if (document.title !== T().title) { document.title = u.absentBack; setTimeout(() => { if (!document.hidden) document.title = T().title; }, 1800); }
    if (secs > 0.7) {
      if (this.state === 'title' && this.titleLake) { this.titleLake.absent(); this.sound.play('swish', { gain: 0.3 }); const line = $('.title .line'); if (line) line.textContent = u.absentTitle; }
      if (this.state === 'stroll') this.walker?.sim?.blink();
      if (this.held === 'walk') this.walker.sim.blink(); else if (this.held) this.lake.absent();
    }
    if (this.held) this.ask(secs > 0.7 ? (this.held === 'walk' ? u.absentWalk : u.absentDay)(Math.max(1, Math.round(secs))) : '');
  }

  icon(kind, color) { const k = kind + color; return (this.icons[k] ||= this.R.icon(kind, LIN[color], { rainbow: kind === 'chameleon', dark: color === 'black', ghost: kind === 'ghost' }).toDataURL()); }
  /** where a friend can open this game: here, unless here is somewhere only you can see */
  address(hash = '', full = false) {
    const own = /^https?:$/.test(location.protocol) && !window.host && !/localhost|^127\.|^\[/.test(location.host), base = own ? location.origin + location.pathname.replace(/index\.html$/, '') : HOME;
    return full ? base + (hash ? '#' + hash : '') : base.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }
  clearHash() { try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandboxed */ } }

  /* layout ---------------------------------------------------------------------- */
  layout() {
    this.hud.scale();
    const r = this.hud.finder.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const px = Math.min(devicePixelRatio || 1, this.look.touch ? 2.2 : 2), cap = this.look.touch ? 1.5e6 : 2.6e6, s = px * Math.min(1, Math.sqrt(cap / (r.width * r.height * px * px))) * this.R.quality;
    this.R.resize(r.width * s, r.height * s);
    this.aspect = r.width / r.height;
    this.look.width = r.width;
    const base = fovFor(this.aspect);
    if (this.lake && (this.state === 'day' || this.state === 'count') && Math.abs(base - this.baseFov) > 0.03) { this.lake.reshape(base); this.stage.views.clear(); }
    this.baseFov = base; this.look.most = base < 0.95 ? 2 : 2.6;
    this.walker?.sim?.setView(this.aspect, base);
    this.town?.layout();
    if (this.titleLake) {
      // Measure using the current arrangement even on the first frame after rotation.
      if (this.titleLake.tall !== TitleLake.upright(this.aspect)) this.titleLake.build(this.aspect, base);
      const T = this.titleLake, foot = this.titleFoot(r, base), tallest = Math.max(1.2, (foot - (T.tall ? 132 : Math.min(46, r.height * 0.06))) / (r.width / 2 / Math.tan(base / 2)) * T.foot);
      if (Math.abs((T.aspect || 0) - this.aspect) > 0.02 || Math.abs(T.tallest / tallest - 1) > 0.03) { T.build(this.aspect, base, tallest); this.stage.views.clear(); }
      this.titlePitch = this.aimTitle(r, base);
    }
    this.stage.layout(this.aspect, this.lake);
    this.dirty = false;
  }
  /** where on the screen the letters of the title should stand: just above the words */
  titleFoot(r, hfov) {
    const line = $('.title .line'), top = line ? line.getBoundingClientRect().top * this.hud.k - r.top : r.height * 0.7, f = r.width / 2 / Math.tan(hfov / 2), TL = this.titleLake;
    const below = TL.tall ? f * EYE[1] * (1 / TL.person.at.d - 1 / TL.foot) + 6 : 0;     // upright, the photographer stands in front of the letters
    return Math.min(top - 16 - below, r.height * 0.80);
  }
  /** and how far to tilt so that they do */
  aimTitle(r, hfov) {
    const f = r.width / 2 / Math.tan(hfov / 2);
    return clamp(Math.atan((this.titleFoot(r, hfov) - r.height / 2) / f) - Math.atan(EYE[1] / this.titleLake.foot), this.titleLake.tall ? -0.58 : -0.32, 0.05);
  }
  body(play) { this.hud.mode(play, this.look.touch); this.layout(); }

  /* moving between scenes --------------------------------------------------------- */
  go() { this.speed = 1; this.hud.clearSum(); this.hud.say(''); this.hud.label(''); for (const n of this.hud.over.querySelectorAll('.pay,.fly,.pop')) n.remove(); return ++this.token; }
  async shut(ms = 260) { this.lidsTo = 1; this.lidSpeed = 1000 / ms; await this.sleep(ms + 30); await this.whole(); this.walker?.leave(); this.town?.leave(); }
  /** on a slow connection the eyes stay shut until everything has arrived */
  async whole() {
    if (this.R.whole) return;
    const slow = setTimeout(() => this.onWait?.(true), 250);
    try { await this.rest; } catch { clearTimeout(slow); await new Promise(() => {}); }       // nothing more to come: the screen says so
    clearTimeout(slow); this.onWait?.(false);
  }
  open(ms = 520) { this.lidsTo = 0; this.lidSpeed = 1000 / ms; }
  sleep(ms) { return new Promise((done) => { const t0 = this.clock || 0; const go = () => (((this.clock || 0) - t0) * 1000 >= ms / this.speed ? done() : requestAnimationFrame(go)); go(); }); }

  async toTitle() {
    const k = this.go();
    if (this.state !== 'boot') await this.shut();
    if (k !== this.token) return;
    this.state = 'title'; this.look.unlock(); this.look.stop(); this.look.feet(false); this.look.flip = 1;
    this.lake = null; this.week = null; this.tut = null; this.view = null;
    this.stage.clear();
    this.skyName = THEME_NAMES[new Date().getDay() === 0 ? 5 : new Date().getDay() - 1]; this.skyBase = 0.79; this.fx = {}; this.azimuth = -0.30;
    this.titleLake = new TitleLake((k) => k in this.R.meshes, save.story.through); this.titleIdle = true;
    this.sound.setMood(this.skyName); this.sound.bed('rain', 0); this.sound.bed('gale', 0);
    this.body(false);
    this.look.on = true; this.look.pitch = 0;
    this.hud.canvas.style.cursor = 'grab';
    this.screens.title(); this.layout(); this.pitch0 = this.titlePitch;
    if (this.village.here && !save.set.calm) this.village.lit();
    this.open(800);
    clearTimeout(this.fetch); this.fetch = setTimeout(() => { if (this.state === 'title') this.whole().then(() => this.village.behind()); }, 1800);
  }
  /** the album, once it is full */
  async openBook() {
    const k = this.go();
    await this.shut();
    if (k !== this.token) return;
    this.state = 'end'; this.titleLake = null; this.look.on = false; this.look.unlock(); this.stage.clear(); this.body(false);
    this.screens.book();
  }
  refreshTitle() { if (this.state === 'title') { this.titleLake.aspect = 0; this.screens.title(); this.dirty = true; } }

  openPhoto() {
    const p = decode(location.hash);
    this.go();
    this.state = 'view'; this.titleLake = null; this.lake = null; this.look.unlock(); this.stage.clear();
    this.view = new PhotoLake(p); this.skyName = p.theme; this.skyBase = p.light; this.azimuth = 0.3; this.fx = this.weatherFx(p.weather);
    this.sound.setMood(this.fx.rain ? 'rain' : p.theme);
    for (const t of p.list) { save.seenKinds[t.kind] ||= 0; }
    this.body(false); this.look.on = false;
    this.screens.viewer(p);
    this.open(900);
  }

  /* a week ---------------------------------------------------------------------------- */
  startWeek(seed) {
    save.runs++; keep(); dropWeek();
    this.week = new Week({ seed: seed ?? (Math.random() * 1e9) | 0, camera: save.unlocked[save.camera] ? save.camera : 'simple' });
    this.photos = [];
    this.mode = 'week';
    for (const c of this.week.deck) c.fresh = !save.seenKinds[c.kind];
    this.nextDay();
  }
  keepGoing() { this.nextDay(); }
  keepWeek() { if (this.mode === 'week' && this.state === 'dark') keepWeek({ week: this.week.toJSON(), photos: this.photos.map(({ small, ...p }) => ({ ...p, url: small || p.url })), today: this.dayPhotos.length }); }
  /** back into the darkroom of a week that was left there */
  async resumeWeek() {
    const d = loadWeek(), W = d && Week.fromJSON(d.week);
    if (!W) { this.startWeek(); return; }
    const k = this.go();
    this.week = W; this.mode = 'week'; this.photos = d.photos; this.dayPhotos = d.today ? d.photos.slice(-d.today) : [];
    await this.shut();
    if (k !== this.token) return;
    this.look.on = false; this.toDark();
  }
  toDark() {
    this.state = 'dark'; this.titleLake = null; this.lake = null; this.stage.clear(); this.body(false);
    this.sound.bed('rain', 0); this.sound.bed('gale', 0);
    this.keepWeek();
    this.screens.darkroom();
  }

  weatherFx(w) {
    return { rain: w === 'rain' ? 1 : 0, wash: w === 'rain' ? 0.88 : 0, gray: w === 'rain' ? 0.72 : 0, haze: w === 'fog' ? 0.8 : 0, wind: w === 'wind' ? 1 : 0, eclipse: w === 'eclipse' ? 1 : 0, roll: w === 'upside' ? Math.PI : 0, night: w === 'meteor' ? 1 : 0, winter: w === 'solstice' ? 1 : 0 };
  }

  async nextDay() {
    const k = this.go(), first = this.week.day === 0;
    if (first && !save.tutored && this.mode === 'week') this.look.lock();      // straight into the first day; other days take the mouse when the card is clicked
    await this.shut(first ? 380 : 240);
    if (k !== this.token) return;
    this.state = 'dawn'; this.titleLake = null; this.look.on = false; this.look.stop();
    this.stage.clear();
    this.dayPhotos = [];
    this.body(true);
    const day = this.week.day + 1, tut = first && !save.tutored && this.mode === 'week';
    this.lake = this.week.startDay({ baseFov: this.baseFov, script: tut ? [{ kind: 'chair', color: 'red' }, { kind: 'whale', color: 'blue' }] : null, only: tut ? new Set([0]) : null });
    this.stage.layout(this.aspect, this.lake);
    const w = this.lake.weather;
    this.skyName = w === 'eclipse' ? 'sun' : THEME_NAMES[(day - 1) % 7] === 'sun' ? 'sat' : THEME_NAMES[(day - 1) % 7];
    this.fx = this.weatherFx(w);
    this.cloudSet = day % 2;
    this.azimuth = (new Rng(this.week.seed + day * 31).next() - 0.5) * 1.5;
    this.skyBase = 0; this.sunset = 0;
    this.sound.setMood(w === 'rain' ? 'rain' : this.skyName); this.sound.bed('rain', w === 'rain' ? 0.14 : 0); this.sound.bed('gale', w === 'wind' ? 0.30 : 0);
    this.paintDay();
    if (tut) { this.hud.clearScreen(); this.beginDay(); this.tutorial(); return; }
    this.screens.dawn(this.week, () => { if (this.state === 'dawn' && k === this.token) { this.look.lock(); this.hud.clearScreen(); this.beginDay(); } }, this.mail());
  }

  /** today's letter with its pictures drawn */
  mail() { const q = this.week.request; if (!q) return null; const l = letter(q); return { ...l, draw: l.draw.map(([k, c]) => this.icon(k, c)) }; }

  paintDay() {
    const t = T(), d = this.week.day, L = this.lake, q = this.week.request;
    this.hud.note(q && !q.done ? this.mail() : null, q?.pay);
    this.hud.last = {};
    this.hud.day(this.mode === 'daily' ? t.ui.daily : d <= DAYS ? t.days[d] : t.dayN(d), L.weather, () => this.pause());
    this.hud.gear([...this.week.gear]);
    this.hud.film(L.films, []);
    this.hud.target(0, this.week.target);
    this.hud.sun(L.left, L.secs);
    this.hud.read(0, 1, 0, 1);
  }

  beginDay() {
    this.state = 'day'; this.look.on = true; this.look.stop(); this.look.pitch = 0; this.look.flip = this.fx.roll ? -1 : 1;
    this.hud.canvas.style.cursor = '';
    this.shots = [];
    this.ticked = 11;
    this.open(620);
    const u = T().ui;
    if (this.week.day <= 1 && !this.tut && !save.lookTold) { this.hud.say(this.look.touch ? u.lookTouch : this.look.noLock ? u.dragHint : u.lookHint); this.sayUntil = this.clock + 3.5; save.lookTold = true; }
  }

  /** the first minute of a first game: the rule is shown, not told */
  async tutorial() {
    const k = this.token, L = this.lake, t = T().tut, u = T().ui;
    this.tut = { frozen: true, noShoot: true };
    const say = (a, b) => { if (k === this.token) this.hud.say(a, b); };
    const until = (f) => new Promise((done) => { const go = () => { if (k !== this.token) return; f() ? done() : requestAnimationFrame(go); }; go(); });
    await this.sleep(700); say(t.look); await this.sleep(1700);
    say(t.away, this.look.touch ? u.lookTouch.split(/[，,]/)[0] : this.look.noLock ? u.dragHint.split(/[，,]/)[0] : '');
    await until(() => !L.slots[0]);
    this.sound.play('drip', { gain: 0.3 });
    await until(() => Math.abs(wrap(L.yaw)) > L.fov * 0.8);
    say(t.back);
    await until(() => L.slots[0] && L.slots[0].visible && Math.abs(L.angle(0)) < L.fov * 0.33);
    say(t.wow); this.sound.play('whale', { gain: 0.16, wet: 0.8 });
    await this.sleep(1500); say(t.rule); await this.sleep(2900);
    if (k !== this.token) return;
    L.only = null; this.sound.enough();
    await this.sleep(1100); say(t.link, '+1 ×'); await this.sleep(2700);
    this.tut.noShoot = false; say(t.link2);
    await until(() => L.shot > 0);
    say(''); save.tutored = true; keep();
    await until(() => this.state === 'day' || this.state !== 'count');
    this.tut = null; say(t.keep); await this.sleep(3200); say(t.go); await this.sleep(2600); say('');
  }

  hold() { this.voice?.hush(); this.sound.mum?.(); this.held = this.state; this.state = 'paused'; this.look.on = false; this.look.unlock(); }
  ask(news) {
    const was = this.held;
    this.held = null;
    this.screens.settings(() => { this.state = was; this.look.on = true; this.look.stop(); if (was === 'day') { this.look.lock(); this.paintAgain(); } if (was === 'walk') this.look.lock(); }, news);
  }
  pause() { if (this.state !== 'day' && this.state !== 'stroll' && this.state !== 'walk') return; this.hold(); this.ask(); }
  paintAgain() { const L = this.lake, d = this.week.day, t = T(), q = this.week.request; this.hud.last = {}; this.hud.note(q && !q.done ? this.mail() : null, q?.pay); this.hud.day(this.mode === 'daily' ? t.ui.daily : d <= DAYS ? t.days[d] : t.dayN(d), L.weather, () => this.pause()); this.hud.gear([...this.week.gear]); this.hud.film(L.films, this.shots); }

  key(k) {
    if (this.town) return this.town.key(k);
    if (k === 'h' && this.state === 'walk' && this.walker?.tale) { this.walker.hint(); return true; }
    if (this.state === 'paused' && k === 'p') { $('.sheet .panel.small .btn.main')?.click(); return true; }
    if (k === 'f' && this.state === 'walk' && this.walker?.level.id === 'shore') { this.walker.sit(); return true; }
    if (this.state === 'count' && (k === ' ' || k === 'enter')) { this.speed = 6; return true; }
    if ((this.state === 'dawn' || this.state === 'card') && (k === ' ' || k === 'enter')) { $('.dawn')?.click(); return true; }
    if ((k === 'escape' || k === 'p') && ['day', 'walk', 'stroll'].includes(this.state)) { this.pause(); return true; }
    return false;
  }

  press() {
    if (this.town) { this.town.press(); return; }
    if (this.state === 'count') { this.speed = 6; return; }
    if (this.state === 'stroll') { this.snapStroll(); return; }
    if (this.state === 'walk') { this.walker.press(); return; }
    if (this.state !== 'day' || (this.tut && this.tut.noShoot) || this.lids > 0.5) return;
    const L = this.lake;
    if (L.shot >= L.films) return;
    if (!L.inView().length) { this.sound.play('no', { gain: 0.4 }); return; }
    this.count();
  }

  /** develop the picture: points, links, bonuses, total */
  async count() {
    const k = this.token, L = this.lake, W = this.week, S = this.sound, H = this.hud;
    this.state = 'count'; this.speed = 1;
    this.sayKeep = true; H.say(''); H.label('');
    S.play('shutter', { gain: 0.8, wet: 0.15 });
    this.lens.dim = 0;
    if (this.sound.sfxOn && this.look.touch) navigator.vibrate?.(14);
    const asked = meets(W.request, L.inView(), L.preview(), L);
    if (asked) { W.answer(); save.letters = (save.letters || 0) + 1; if (save.letters >= 10) this.unlock('roll'); }
    const spin = L.spin, pic = this.capture(spin * (this.lastDy < 0 ? 1 : -1));
    const shot = L.photograph(), res = shot.result, list = shot.things, before = L.total - res.total;
    const photo = makePhoto(pic, shot, { day: W.day, weather: L.weather, theme: this.skyName, light: clamp(this.skyT), fov: L.fov });
    this.photos.push(photo); this.dayPhotos.push(photo);
    this.live = { list, links: res.links, upto: 0 };
    this.stage.linkFx = [];
    await this.sleep(110);
    const at = (t) => { const h = this.stage.heart(t), p = h ? this.R.project(...h) : [0, 0]; return [p[0] * 0.5 + 0.5, 0.5 - p[1] * 0.5]; };
    let pts = 0, mult = 1;
    const mark = Number.isFinite(W.target) ? (W.target - before) / (W.roll ? W.share : Math.max(1, L.films - L.shot + 1)) : 400, show = () => H.read(pts, mult, pts * mult, mark);
    show();
    for (const a of res.nodes) {
      if (a.eaten) continue;
      const t = list[a.i], v = this.stage.view(t), [x, y] = at(t);
      v.bounce = 1; v.excite = 1;
      for (const b of res.nodes) if (b.by === a.i) { const w = this.stage.view(list[b.i]); w.bounce = 0.6; w.flash = 0.8; }
      pts += Math.round(a.pts);
      H.pop(x, y - 0.06, `+${num(a.pts)}`);
      if (a.notes.includes('macro')) H.hitGear('macro'); if (a.notes.includes('loner')) H.hitGear('loner');
      S.count(a.i, x * 1.6 - 0.8);
      show();
      await this.sleep(125);
      if (k !== this.token) return;
    }
    await this.sleep(90);
    const n = res.links.length, gap = clamp(900 / Math.max(1, n), 34, 95);
    for (let i = 0; i < n; i++) {
      const l = res.links[i];
      this.stage.linkFx[i] = { age: 0 }; this.live.upto = i + 1;
      mult = Math.round((mult + l.n) * 100) / 100;
      this.stage.view(list[l.a]).excite = 0.5; this.stage.view(list[l.b]).excite = 0.5;
      S.link(i, (at(list[l.b])[0] - 0.5) * 1.4);
      if (l.type === 'color' && W.gear.has(l.color + 'f')) H.hitGear(l.color + 'f'); if (l.type === 'kind' && W.gear.has('twins')) H.hitGear('twins');
      show();
      await this.sleep(gap);
      if (k !== this.token) return;
    }
    const why = T().why;
    for (const [i, a] of res.adds.entries()) {
      mult = Math.round((mult + a.n) * 100) / 100;
      const [x, y] = a.i !== undefined ? at(list[a.i]) : [0.5, 0.30];
      if (a.i !== undefined) this.stage.view(list[a.i]).bounce = 1;
      H.hitGear(a.src); H.pop(x, y, `${why[a.src]} +${multText(a.n)}`, 'note'); S.bonus(i); show();
      await this.sleep(300);
      if (k !== this.token) return;
    }
    for (const [i, m] of res.muls.entries()) {
      mult *= m.x;
      H.hitGear(m.src); H.pop(0.5, 0.34, `${why[m.src]} ×${m.x}`, 'x'); S.times(i); this.shake = 0.5; show();
      await this.sleep(390);
      if (k !== this.token) return;
    }
    pts = res.pts; mult = res.mult; H.read(pts, mult, res.total, mark);
    await this.sleep(120);
    const size = Number.isFinite(W.target) ? clamp(res.total / W.target / 0.9) : clamp(res.total / 4000);
    H.sum(res.total, size > 0.5); S.total(size); this.shake = 0.4 + size;
    H.target(L.total, W.target);
    if (res.total > (save.bestPhoto || 0)) { save.bestPhoto = res.total; keep(); }
    if (res.total >= 10000) this.unlock('pinhole');
    W.stats.best = Math.max(W.stats.best, res.total);
    if (asked) { H.noteDone(W.request.pay); [0, 1, 2].forEach((i) => setTimeout(() => S.bonus(i), 120 + i * 90)); }
    await this.sleep(asked ? 900 : 560);
    H.clearSum();
    const send = H.print(photo, this.shots.length);
    await this.sleep(620);
    if (k !== this.token) return;
    this.speed = 1;
    send(); S.play('wind', { gain: 0.45 });
    const slot = this.shots.length;
    this.shots.push({ thumb: photo.thumb, total: res.total });
    setTimeout(() => { if (this.shots.length > slot) H.film(L.films, this.shots); }, 380);
    for (const g of shot.gains.taken) this.fade(g, 'ufo');
    if (shot.gains.light) { W.bonusLight = (W.bonusLight || 0) + shot.gains.light; H.toast(`+${shot.gains.light} ${T().ui.light}`); }
    if (shot.gains.films) H.toast(`+1 ${T().ui.films}`);
    if (shot.gains.secs) H.toast(`+${Math.round(shot.gains.secs)} ${T().ui.left}`);
    if (shot.gains.copied.length) H.toast(`+1 ${thingName(shot.gains.copied[0].kind, shot.gains.copied[0].color)}`);
    if (shot.gains.taken.length) H.toast(`${T().ui.forget}: ${thingName(shot.gains.taken[0].kind, shot.gains.taken[0].color)}`);
    this.live = null; this.stage.linkFx = [];
    this.lens.flash = 0.9; S.play('plop', { gain: 0.35 });
    L.flash();
    if (W.done) { this.dayDone(); return; }
    if (L.over) { this.lose(); return; }
    this.state = 'day'; this.look.stop();
  }
  fade(t) { const v = this.stage.views.get(t.uid); if (v) this.stage.spray(v.x, 1.5, v.z, 20, { color: [0.6, 1, 0.8], up: 6 }); }

  capture(spin = 0) {
    const a = clamp(this.aspect, 0.8, 1.9), w = a > 1 ? 1120 : 900, h = Math.round(w / a), sc = this.scene(true);
    const L = this.lake;
    sc.lens = { ...sc.lens, blur: L && this.week.gear.has('shaky') && Math.abs(spin) > GEAR.shaky.speed ? clamp(spin / 5200, -0.05, 0.05) : 0 };
    return this.R.capture(sc, this.camera(), w, h);
  }

  /** the lake with nobody on it, to put behind a film */
  plate(theme, light, w = 1440, h = 1280) {
    const sc = { time: 3, sky: skyAt(theme, light, { azimuth: 0.1 }), things: [], ripples: [], dots: [], cloudSet: 1, cloudDrift: 0.16, rain: 0, wash: 0, wind: 0, lens: { gray: 0, fish: 0, edge: 0, blur: 0, flash: 0, dim: 1, blink: 0, warm: 0 } };
    return this.R.capture(sc, { yaw: 0, pitch: 0.05, roll: 0, hfov: fovFor(w / h), bob: 0 }, w, h);
  }
  async makeFilm(photos, album) {
    const best = photos.reduce((a, p) => (p.total > a.total ? p : a)), theme = best.theme;
    const film = new Film({ photos, album, sound: this.sound, foot: this.address(), plates: [this.plate(theme, 0.12), this.plate(theme, 0.62), this.plate(theme, 0.92)] });
    this.sound.setMood(theme);
    await film.prepare();
    return film;
  }

  async dayDone() {
    const k = this.go(), W = this.week, L = this.lake;
    this.state = 'enough'; this.look.on = false; this.look.stop();
    this.hud.target(L.total, W.target);
    this.sound.enough();
    W.stats.score += L.total;
    if (this.mode === 'daily') { this.finishDaily(); return; }
    save.bestDay = Math.max(save.bestDay, W.day);
    if (W.day >= 3) this.unlock('instant');
    keep();
    const won = W.day === DAYS;
    const pay = W.endDay();
    this.sunset = 0.0001;
    if (won) dropWeek();
    await this.sleep(450);
    if (k !== this.token) return;
    const off = this.screens.pay(pay, (n) => { for (let i = 0; i < n; i++) setTimeout(() => this.sound.bonus(i), 250 + i * 160); });
    await this.sleep(2300);
    if (k !== this.token) return;
    await this.shut(420);
    off();
    if (k !== this.token) return;
    this.look.unlock();
    if (won) { save.wins++; this.unlock('slr'); keep(); this.finish(true); return; }
    this.toDark();
  }

  async lose() {
    const k = this.go(), W = this.week, L = this.lake;
    this.state = 'lost'; this.look.on = false; this.look.stop();
    W.stats.score += L.total; W.stats.turned += L.turned; W.stats.forgotten += L.forgotten;
    this.sound.dusk(); this.sunset = 0.0001;
    if (this.mode === 'daily') { this.finishDaily(); return; }
    this.hud.say(L.left <= 0 ? T().ui.sunset : T().ui.need(num(W.target - L.total)));
    await this.sleep(1900);
    if (k !== this.token) return;
    await this.shut(500);
    if (k !== this.token) return;
    this.look.unlock(); this.finish(false, W.target - L.total);
  }

  /** a camera for the shelf; the end of the week tells about it */
  unlock(id) { if (save.unlocked[id]) return; save.unlocked[id] = true; keep(); (this.gifts ||= []).push(id); }

  finish(win, short = 0) {
    const W = this.week, record = W.stats.score > save.best;
    dropWeek();
    if (record) save.best = W.stats.score;
    keep();
    this.state = 'end'; this.lake = null; this.stage.clear(); this.body(false);
    this.sound.bed('rain', 0); this.sound.bed('gale', 0);
    this.screens.end({ win, week: W, photos: this.photos, record: record && save.runs > 1, short, gifts: this.gifts || [] });
    this.gifts = [];
  }

  /* the daily lake: the same for everyone ------------------------------------------------- */
  dailyConfig(n) { return dailyLake(n); }
  async startDaily(practice) {
    const k = this.go(), n = today(), cfg = this.dailyConfig(n);
    this.look.lock();
    this.mode = 'daily'; this.dailyN = n; this.practice = practice;
    this.week = new Week({ seed: practice ? (Math.random() * 1e9) | 0 : 'daily-' + n });
    this.week.deck.length = 0;
    for (const b of BASICS) for (const c of COLORS) this.week.add(b, c);
    for (const [kind, c] of cfg.kinds) { this.week.add(kind, c); this.week.add(kind, c); save.seenKinds[kind] = 1; }
    for (const g of cfg.gear) { this.week.gear.add(g); save.seenGear[g] = 1; }
    this.week.targetFor = () => Infinity; this.week.baseFilms = 5; this.week.noPost = true; this.week.plan[1] = cfg.weather;
    this.photos = [];
    await this.shut();
    if (k !== this.token) return;
    this.titleLake = null; this.stage.clear(); this.dayPhotos = []; this.body(true);
    this.lake = this.week.startDay({ baseFov: this.baseFov });
    this.stage.layout(this.aspect, this.lake);
    this.skyName = cfg.weather === 'eclipse' ? 'sun' : cfg.theme; this.fx = this.weatherFx(cfg.weather); this.cloudSet = n % 2; this.azimuth = 0.4; this.skyBase = 0; this.sunset = 0;
    this.sound.setMood(cfg.weather === 'rain' ? 'rain' : this.skyName); this.sound.bed('rain', cfg.weather === 'rain' ? 0.14 : 0); this.sound.bed('gale', cfg.weather === 'wind' ? 0.3 : 0);
    this.paintDay(); this.hud.clearScreen(); this.beginDay();
  }
  async finishDaily() {
    const k = this.token;
    await this.sleep(1500); await this.shut(450);
    if (k !== this.token) return;
    this.look.unlock();
    this.state = 'end'; const score = this.week.stats.score; this.lake = null; this.stage.clear(); this.body(false);
    this.sound.bed('rain', 0); this.sound.bed('gale', 0);
    this.screens.dailyEnd({ n: this.dailyN, score, photos: this.photos, practice: this.practice });
  }

  /* wandering: no clock, no score ------------------------------------------------------------ */
  startStroll() { return this.walk.wander(); }
  snapStroll() {
    if (this.state !== 'stroll') return;
    this.sound.play('shutter', { gain: 0.8 }); this.lens.dim = 0;
    const { canvas, shot, code } = this.walker.keepsake(), p = makePhoto(canvas, shot, { day: 0, weather: 'clear', theme: this.skyName, light: clamp(this.skyT), fov: this.walker.sim.hfov });
    p.code = code;
    setTimeout(() => { this.sound.play('wind', { gain: 0.4 }); this.screens.keepsake(p); }, 260);
  }

  /* every frame ---------------------------------------------------------------------------------- */
  camera() {
    if (this.walker) return this.walker.camera();
    const L = this.lake || this.titleLake || this.view, sh = this.shake || 0, c = this.clock || 0;
    const hfov = this.lake ? L.fov : fovFor(this.aspect);
    L.fov = hfov;
    return { yaw: (L.yaw || 0) - (this.lake ? this.stage.blown : 0), pitch: this.look.pitch + (this.pitch0 || 0) + (save.set.calm ? 0 : Math.sin(c * 47) * sh * 0.006), roll: (this.roll || 0) + (save.set.calm ? 0 : Math.sin(c * 39) * sh * 0.008), hfov, bob: save.set.calm ? 0 : Math.sin(c * 0.8) * 0.012 };
  }

  scene(still) {
    const f = this.fx || {}, L = this.lake || this.titleLake || this.view || this.walker, w = this.R.w, h = this.R.h;
    const sky = skyAt(this.skyName, this.skyT, { azimuth: this.azimuth, haze: f.haze || 0, eclipse: f.eclipse || 0, gray: f.gray || 0 });
    const F = this.walker?.flare || 0;                              // guns behind the clouds
    if (F > 0.01) for (const [k, c] of [['uCloudLit', [0.55, 0.34, 0.20]], ['uCloudDark', [0.26, 0.13, 0.06]], ['uHor', [0.20, 0.11, 0.05]]]) sky[k] = sky[k].map((x, i) => x + c[i] * F);
    let things;
    if (this.walker) things = this.walker.things(); else if (this.lake) things = this.stage.things(this.lake); else things = L.slots.filter((t) => t.visible).map((t) => this.poseFree(t, L));
    const G = this.week && this.lake ? this.week.gear : null;
    const sc = {
      time: this.stage.time, sky, things, ripples: this.stage.ripples, dots: this.stage.allDots(), cloudSet: this.cloudSet || 0, cloudDrift: ((this.clock || 0) * 0.00035) % 1, rain: f.rain || 0, wash: f.wash || 0, wind: f.wind || 0,
      lens: { gray: G && G.has('mono') ? 1 : 0, fish: G && G.has('fish') ? 1 : 0, edge: this.lake || this.walker ? 1 : 0.55, blur: this.lens.blur, flash: this.lens.flash, dim: this.lens.dim, blink: this.lids, warm: 0 },
    };
    if (f.haze === 1) sc.mist = this.walker?.sim?.mist || [2.6, 8.2];
    if (this.walker?.level.clear) sc.front = true;
    sc.glass = this.walker?.level.glass || 0;
    if (this.walker?.tale && this.walker.sim) decorate(sc, this.walker.sim, save.set.calm, this.R.meshes);
    if (!still && this.live && this.lake) sc.links = this.stage.arcs(this.live.list, this.live.links, w, h, { upto: this.live.upto ?? this.live.links.length, alpha: this.state === 'count' ? 0.85 : 0.62 });
    return sc;
  }

  /** title letters and shared photographs stand where they are told to */
  poseFree(t, L) {
    const v = this.stage.view(t), at = t.at, own = t.kind === 'photographer' || t.own || t.letter?.name === t.kind;
    this.stage.near = { d: at.d, s: own ? at.s : at.toy ?? at.s }; this.stage.far = this.stage.near;      // a toy in a letter's place is as tall as the letter
    const keepK = this.stage.gapK, slot = t.slot;
    this.stage.gapK = own || t.letter || t.toy ? 1 : keepK; t.slot = 0; v.jx = 0; v.jd = 0;
    if (own) v.turn = t.at.turn || 0;
    const out = { }, lake = { gap: L.gap, slots: [], angle: () => 0, fov: 1, sunk: 0 };
    let m;
    if (own) {
      const c = this.stage.clock, pop = clamp((c - v.born) / 0.5), k = pop < 1 ? 0.6 + 0.4 * (1 - (1 - pop) ** 3) : 1, r = this.R.meshes[t.kind];
      m = Object.assign(out, { mesh: r, color: LIN[t.color], scale: at.s * k, squash: 1 + Math.sin(this.stage.time * 1.3 + t.phase) * 0.012, jelly: (1 - pop) * 0.1, phase: t.phase, base: at.y > 0.5 ? 0 : (r.hi[0] - r.lo[0]) * at.s * 0.42, wide: (r.hi[0] - r.lo[0]) * at.s / at.d });
    } else m = this.stage.model(lake, t, v, out);
    t.slot = slot; this.stage.gapK = keepK;
    m.x = Math.sin(at.a) * at.d; m.z = -Math.cos(at.a) * at.d; m.y = (m.y || 0) + at.y; m.yaw = -at.a + (at.turn || 0);
    v.x = m.x; v.z = m.z; v.a = at.a;
    if (at.y > 0.5) m.base = 0;
    return m;
  }

  frame(now) {
    this.look?.pollPad(this.state);
    requestAnimationFrame((t) => this.frame(t));
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 1 || dt <= 0) dt = 0.016;                       // the tab was asleep
    if (!this.reel) this.tune(dt);
    // The lake may need several simulation steps to catch up. Read the
    // controls once per displayed frame, even after a long GPU stall.
    let inputDt = dt;
    for (let left = Math.min(dt, 0.2); left > 0; left -= 0.05) {
      this.tick(Math.min(left, 0.05), inputDt);
      inputDt = 0;
    }
    this.draw();
  }

  tick(dt, inputDt = dt) {
    this.clock = (this.clock || 0) + dt;
    if (this.dirty && !this.reel) this.layout();
    // eyelids, flash, shake
    const d = this.lidsTo - this.lids;
    this.lids += clamp(d, -dt * (this.lidSpeed || 3), dt * (this.lidSpeed || 3));
    this.lens.flash = damp(this.lens.flash, 0, 7, dt);
    this.lens.dim = this.lens.dim < 1 ? Math.min(1, this.lens.dim + dt * (this.lens.dim < 0.02 ? 0.4 : 14)) : 1;
    this.shake = damp(this.shake || 0, 0, 6, dt);
    this.roll = damp(this.roll || 0, this.lake || this.walker ? this.fx?.roll || 0 : 0, 3.2, dt);
    this.pitch0 = damp(this.pitch0 || 0, this.titleLake ? this.titlePitch || 0 : 0.012, 3, dt);
    if (this.sayUntil && this.clock > this.sayUntil) { this.sayUntil = 0; this.hud.say(''); }

    if (this.town) { this.town.tick(dt, inputDt); this.hud.tick(dt); this.sound.update({ light: 0.7, ...this.town.tune() }); return; }
    const L = this.lake;
    if (this.state === 'title' && this.titleLake) this.tickTitle(dt, inputDt);
    else if (this.walker?.sim) { if (this.state === 'walk' || this.state === 'stroll') this.walker.tick(dt, inputDt); else this.stage.update(dt * (this.state === 'paused' ? 0.1 : 1), null); }
    else if (this.state === 'view' && this.view) { this.view.layout(fovFor(this.aspect), this.nearRow(0), this.nearRow(1)); this.view.yaw = Math.sin(this.clock * 0.25) * 0.05; this.skyT = this.skyBase; this.stage.update(dt, null); } else if (L && this.state === 'day') this.tickDay(dt, inputDt);
    else if (L) {
      if (this.sunset) { this.sunset += dt; this.skyT = lerp(this.sunFrom ??= this.skyT, 1.2, smooth(0, 1.9, this.sunset)); }
      if (this.state === 'dawn') { this.skyT = this.skyAtStart(); L.step(0, L.yaw); this.drainQuiet(); }
      this.stage.update(dt, L, { frozen: this.state === 'count' || this.state === 'paused' });
      this.lens.blur = damp(this.lens.blur, 0, 14, dt);
    }
    if (!this.sunset) this.sunFrom = undefined;
    this.hud.tick(dt);
    this.sound.update({ light: clamp(1 - this.skyT), indoors: (this.state === 'dark' || this.state === 'end') && !this.filming, tune: this.state === 'title' && !this.filming ? 0.8 : 0, full: 0.6 });
  }
  nearRow(i) { const p = smooth(1.5, 0.62, this.aspect); return i ? { d: lerp(10.6, 11.2, p), s: lerp(1.32, 1.12, p) } : { d: lerp(7, 5.5, p), s: lerp(1, 0.70, p) }; }
  skyAtStart() { return this.fx?.night ? 1.0 : this.fx?.winter ? 0.42 : 0; }
  drainQuiet() { for (const e of this.lake.drain()) this.stage.handle(e, this.lake); }

  tickTitle(dt, inputDt = dt) {
    const TL = this.titleLake;
    let dy = this.look.step(inputDt);
    if (this.look.drag || Math.abs(dy) > 0.0004) this.titleIdle = false;
    const home = Math.sin(this.clock * 0.21) * (TL.tall ? 0.021 : 0.038);
    if (this.titleIdle && !save.set.calm) dy += wrap(home - TL.yaw) * (1 - Math.exp(-dt * 1.1));
    for (const e of TL.step(dt, dy)) { this.stage.handleFree?.(e); const v = this.stage.view(e.t); v.born = this.stage.clock; const x = Math.sin(e.t.at.a) * e.t.at.d, z = -Math.cos(e.t.at.a) * e.t.at.d; this.stage.ripple(x, z, 0.8); this.sound.enter(e.t.letter ? 'chair' : e.t.kind, e.t.color, clamp(TL.angle(e.t.at.a) / TL.fov * 2, -1, 1), Math.abs(dy / dt) * 57); }
    this.skyT = this.skyBase + Math.sin(this.clock * 0.05) * 0.045;
    this.stage.update(dt, null);
    this.lens.blur = damp(this.lens.blur, save.set.calm ? 0 : clamp(-dy / dt * 0.010, -0.05, 0.05), 18, dt);
  }

  tickDay(dt, inputDt = dt) {
    const L = this.lake, H = this.hud, W = this.week, S = this.sound;
    const dy = this.look.step(inputDt);
    this.lastDy = dy || this.lastDy;
    const left = L.left;
    L.step(dt, L.yaw + dy);
    if (this.tut?.frozen) { L.left = left; if (this.tut) L.waited = 0; } else if (this.look.waiting && this.state === 'day') {
      L.left = left;                                          // no sun is lost while the mouse is on its way back
      this.waits = (this.waits || 0) + dt;
      if (this.waits > 0.5 && !this.askedClick) { this.askedClick = true; H.say(T().ui.clickToLook); }
    } else { this.waits = 0; if (this.askedClick) { this.askedClick = false; H.say(''); } }
    for (const e of L.drain()) this.event(e);
    this.stage.update(dt, L);
    this.lens.blur = damp(this.lens.blur, save.set.calm ? 0 : clamp(-dy / Math.max(dt, 0.001) * 0.010, -0.05, 0.05), 18, dt);
    const u = 1 - L.left / L.secs;
    L.sunk = u;
    const f = this.fx;
    this.skyT = f.night ? 1.0 + u * 0.3 : f.winter ? 0.42 + u * 0.58 : u;
    const list = L.inView(), res = L.preview();
    this.live = { list, links: res.links };
    this.hear(list, L, dy / Math.max(dt, 0.001));
    const mark = Number.isFinite(W.target) ? Math.max(1, (W.target - L.total) / W.share) : 420;
    H.read(res.pts, res.mult, res.total, mark);
    H.sun(L.left, L.secs, L.sunSpeed);
    H.target(L.total, W.target);
    if (W.request && !W.request.done) H.noteNow(meets(W.request, list, res, L));
    const mid = list.reduce((a, t) => (Math.abs(t.centre) < Math.abs(a?.centre ?? 0.24) ? t : a), null);
    if (mid && !this.hud.say_.classList.contains('on')) { const special = KINDS[mid.kind].tier !== 0; this.midT = this.midWas === mid.uid ? (this.midT || 0) + dt : 0; this.midWas = mid.uid; if (this.midT > 0.16 && Math.abs(dy / dt) < 1.4) H.label(thingName(mid.kind, mid.color), num(basePoints(mid, L.context())), special ? kindRule(mid.kind) : ''); else if (this.midT > 0.5 || Math.abs(dy / dt) > 1.4) H.label(''); } else H.label('');
    // last seconds
    const s = Math.ceil(L.left);
    if (s <= 10 && s < this.ticked && s > 0) { this.ticked = s; S.play(s % 2 ? 'tick' : 'tock', { gain: 0.25 + (10 - s) * 0.045 }); }
    if (s > 10) this.ticked = 11;
    if (L.left <= 0 && !this.tut) this.lose();
  }

  /** each thing plays its note the first time it is properly in view */
  hear(list, L, v) {
    for (const t of list) if (!t.heard) { t.heard = true; this.sound.enter(t.kind, t.color, clamp(t.centre, -1, 1), Math.abs(v) * 57); if (see(t.kind)) { keep(); if (KINDS[t.kind].tier > 0 && !this.hud.say_.classList.contains('on')) this.hud.toast(`${T().ui.newKind}: ${kindName(t.kind)}`); } if (t.kind === 'phone' && Math.random() < 0.10) this.sound.play('ring', { gain: 0.10, pan: t.centre, wet: 0.8 }); }
    for (const t of L.slots) if (t && !t.visible) t.heard = false;
  }

  event(e) {
    this.stage.handle(e, this.lake);
    const S = this.sound, t = e.t, pan = t ? clamp(t.centre || 0, -1, 1) : 0;
    if (e.type === 'jump') { S.play('splash', { gain: 0.32, pan, rate: 0.85, wet: 0.4 }); if (Math.random() < 0.35) S.play('whale', { gain: 0.10, pan, wet: 0.9 }); }
    if (e.type === 'splash') S.play('splash', { gain: 0.42, pan, rate: 0.72, wet: 0.4 });
    if (e.type === 'hatch') { S.play('crack', { gain: 0.6, pan, wet: 0.3 }); this.shake = 0.5; see('dino'); }
    if (e.type === 'become') S.play('drip', { gain: 0.55, pan, wet: 0.5 });
    if (e.type === 'light' && t.light === 'green') S.play('wood', { gain: 0.22, pan });
    if (e.type === 'point') S.play('swish', { gain: 0.14, pan, rate: 1.6 });
    if (e.type === 'forget' && e.why === 'shy') S.play('swish', { gain: 0.34, pan, rate: 1.3, wet: 0.7 });
    if (e.type === 'breed') S.play('plop', { gain: 0.22, pan });
    if (e.type === 'meteor') { S.play('whoosh', { gain: 0.4, pan, rate: 1.4 }); setTimeout(() => S.play('splash', { gain: 0.4, pan, rate: 1.2 }), 160); }
    if (e.type === 'snap') { S.play('shutter', { gain: 0.20, pan, rate: 1.12, wet: 0.7 }); this.lens.flash = Math.max(this.lens.flash, 0.10); }
    if (e.type === 'blink') { this.lids = 1; this.lidsTo = 0; this.lidSpeed = 6; S.play('swish', { gain: 0.2, rate: 1.8 }); }
  }

  draw() {
    const L = this.lake || this.titleLake || this.view || this.walker?.sim;
    this.drew = false;
    if (this.reel) return;                                   // somebody else has the canvas
    if (this.town) { if (this.R.w > 1 && !this.R.gl.isContextLost() && !(this.lids >= 1 && this.lidsTo >= 1)) { this.town.draw(); this.drew = true; } return; }
    if (!L || this.R.w < 2 || this.R.gl.isContextLost()) return;
    if (this.lids >= 1 && this.lidsTo >= 1 && this.state !== 'dawn') return;
    if (this.state === 'dawn' || this.state === 'dark' || this.state === 'end' || this.state === 'card') return;
    if (!(this.state === 'title' && this.village.titlePaint(this.scene(), this.camera()))) this.R.render(this.scene(), this.camera());
    this.drew = true;
  }

  /** keep it smooth: lower the resolution when frames run long, at once if they are very long */
  tune(dt) {
    if (document.hidden || this.fixedQuality || !this.drew) { this.slow = 0; return; }
    this.avg = this.avg === undefined ? dt : this.avg * 0.94 + dt * 0.06;
    this.slow = dt > 0.05 ? (this.slow || 0) + 1 : 0;
    this.avgN = (this.avgN || 0) + 1;
    const R = this.R, set = (q) => { R.quality = Math.max(0.36, q); this.avgN = 0; this.slow = 0; this.avg = undefined; this.dirty = true; }, was = this.before;
    if (was) {
      // a step down is on trial: keep it if it helped. If even far fewer pixels don't help, something else sets the
      // pace (a phone saving power, a 30 Hz screen), so give the picture back
      if (this.avgN < 40 && this.slow < 8) return;
      if (this.avg < was.avg * 0.88) this.before = null; else if (R.quality > Math.max(0.36, was.q * 0.45)) { set(R.quality * 0.72); return; } else { this.pace = was.avg * 1.3; this.before = null; set(was.q); return; }
    }
    if (R.quality <= 0.36) return;
    const limit = Math.max(0.0225, this.pace || 0), bad = this.slow >= 5 && dt > limit;
    if (bad || (this.avgN > 45 && this.avg > limit)) { this.before = { q: R.quality, avg: this.avg }; set(R.quality * (bad ? 0.62 : 0.84)); }
  }
}
