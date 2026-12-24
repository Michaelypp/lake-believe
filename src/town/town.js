// The village as a place to be in: feet, camera, her voice, and the two pictures of it, one inside the other.
import { TownView } from './draw.js';
import { build, pieces, WATER, LAMPS, GATE, TABLE, POST, PEAR, SHE } from './map.js';
import { LANE, SOIL } from './houses.js';
import { EDGE } from './country.js';
import { Town, Solids, EYE } from './sim.js';
import { castFor, ASKS, setSpan, MOON, MINE, shopAt } from './day1.js';
import { DAY, HOUR, at, clock } from './paths.js';
import { stockMeshes, spanSolids, portrait } from './stock.js';
import { TownHud } from './hud.js';
import { Folk, Birds } from './folk.js';
import { Dog } from './dog.js';
import { Lost } from './lost.js';
import { Pose } from './pose.js';
import { notebook } from './book.js';
import { Finale } from './finale.js';
import { Alive, STATE } from './alive.js';
import { DOORS, LAMPLIT, inside } from './indoors.js';
import { Chat } from './chat.js';
import { Seek } from './seek.js';
import { Guide, TELLS } from './guide.js';
import { says } from './sayings.js';
import { words } from './words.js';
import { voices } from './noise.js';
import { Voice } from './voice.js';
import { skyAt } from '../gfx/sky.js';
import { build as unpackMeshes } from '../gfx/meshes.js';
import { clamp, damp, lerp, smooth, lin, norm3, easeOut, wrap } from '../gfx/math.js';
import { fovFor } from '../core/walk.js';
import { lang } from '../ui/i18n.js';
import { el, $ } from '../ui/dom.js';
import { save, keep } from '../save.js';
import { LIN } from '../stage.js';

const YELLOW = lin('#ffcb2b');
/** does it stand in the way from a to b, both [x, z]? */
/** corners round each of them, or, if there are more than two, round all of them together */
const around = (l) => (l.length < 3 ? l : [l.reduce((a, o) => ({ x0: Math.min(a.x0, o.x0), x1: Math.max(a.x1, o.x1), y0: Math.min(a.y0, o.y0), y1: Math.max(a.y1, o.y1) }), { x0: 1, x1: -1, y0: 1, y1: -1 })]);
const between = (q, [ax, az, bx, bz], r) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, k = ((q.x - ax) * dx + (q.z - az) * dz) / l; return k > -0.3 && k < l - 0.25 && Math.abs((q.x - ax) * dz - (q.z - az) * dx) / l < r; };

const DEG = Math.PI / 180;
export const START = [0.5, 78.4, 4.2, -0.05], BOUNDS = [EDGE.w, EDGE.e, -128, 80];
const EYES = [0, 1.55, 0];
const colour = {}; export const paint = (c) => (colour[c] ||= c[0] === '#' ? lin(c) : LIN[c]);
/** the sky over the past, by the hour: [hour, how far into the evening the light is] */
const LIGHT = [[6, 0.90], [7, 0.70], [8.5, 0.42], [12, 0.12], [15.5, 0.40], [17.4, 0.70], [18.6, 0.87], [19.3, 1.0], [20.6, 1.24], [22, 1.3]];
const PADS = [[-9, 1.6, 1], [-14, -1.8, 1.2], [-21, 0.9, 0.9], [8, -1.9, 1.1], [15, 1.4, 1], [23, -0.6, 1.3], [31, 1.9, 0.9], [-31, -1.2, 1.1], [6, 11.2, 0.6], [-12, 26, 0.8], [12, 28, 0.8], [27, -13, 0.8], [-8, -36, 0.8], [10, -38, 1]];
const table = (t, x) => { let i = 0; while (i < t.length - 2 && t[i + 1][0] < x) i++; const [a, b] = [t[i], t[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
/** what is still to be taken before she gets up from her chair: these, and this many altogether */
const BEFORE = ['bridge', 'two', 'under', 'tin', 'five', 'pear', 'post', 'round'], ENOUGH = 11;
/** two pictures on one piece of film: half of the light from each */
const double = (a, b) => { const n = b.width, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = n; x.drawImage(a, 0, 0, n, n); x.globalAlpha = 0.5; x.drawImage(b, 0, 0, n, n); x.globalAlpha = 0.34; x.globalCompositeOperation = 'overlay'; x.drawImage(c, 0, 0); return c; };

/** her goose, twice, from the same place: what two pictures on one piece of film look like */
const TWO_GEESE = { cam: [-25.555, 0.58, -10.119, 3.036, -0.119, 0.56], at: [61.5, 73.5] };

export class Village {
  constructor(g) { this.g = g; this.hud = new TownHud(g.hud, g); this.S = null; }

  /* coming and going ------------------------------------------------------------------------------ */
  async open(fresh = false) {
    const g = this.g, k = g.go();
    g.look.lock(); g.look.on = false;
    await g.shut();
    if (k !== g.token) return;
    const wait = setTimeout(() => g.hud.screen(el('div.screen.dawn', el('p.hand', { text: words().loading }))), 260);
    await this.load();
    clearTimeout(wait);
    if (k !== g.token) return;
    if (fresh) save.village = this.blank();
    save.village = { ...this.blank(), ...save.village };
    if (!save.village.told) { this.before(k); return; }
    this.begin();
  }
  blank() { return { told: false, done: {}, pos: null, tau: null, tips: {}, heard: {}, crossed: false, met: {}, gifts: {}, gate: false, people: {}, hints: {}, fin: null, ends: 0, know: {}, lost: {}, poses: [], spans: 0 }; }

  /** builds both villages once */
  load() { return (this.loading ||= this.build_().catch((e) => { this.loading = null; this.V = null; throw e; })); }
  async build_() {
    const g = this.g, pack = import('../../assets/village.js');
    const breathe = () => new Promise((r) => setTimeout(r));
    this.V = new TownView(g.R, g.look.touch ? { shadow: 1024, bed: 1024 } : {});
    await breathe();
    const now = build(true); await breathe();
    const then = build(false); await breathe();
    this.solid = { now: now.solids, then: then.solids };
    this.V.layer('now', now.chunks, now.far, now.signs); await breathe();
    this.V.layer('then', then.chunks, then.far, then.signs); await breathe();
    const s = stockMeshes(); this.stock = {}; for (const n in s) this.stock[n] = this.V.upload(s[n]);
    this.pieces = pieces().map((q) => ({ ...q, yaw: q.turn * DEG, mesh: this.V.upload(q.mesh) })); await breathe();
    setSpan(spanSolids());
    this.past = new Solids(then.solids);
    this.cast = castFor((x, z, y) => this.past.floor(x, z, y));
    const { HEAD, DATA } = await pack; await unpackMeshes(g.R.gl, g.R.meshes, DATA, HEAD);
    voices(g.sound); this.here = true;
  }

  /* the title ---------------------------------------------------------------------------------- */
  /** once the title has been up for a moment, the village is fetched. Then it lies in the water behind the letters */
  async behind() {
    const g = this.g; if (this.shown || g.look.touch || save.set.calm) return;
    try { await this.load(); } catch { return; }
    if (g.state !== 'title' || g.lidsTo || this.shown) return; g.lids = Math.max(g.lids, 0.01); g.lidsTo = 1; g.lidSpeed = 7; await g.sleep(190); this.lit(); if (g.state === 'title') g.open(420);
  }
  /** lamps on: from now on the title is an evening */
  lit() { const g = this.g; this.shown = true; g.skyBase = 0.94; $('.screen.title')?.classList.add('evening'); }
  /** the letters stand on an empty lake. In the mirror behind them there is a whole village, with its lamps lit */
  titlePaint(scene, cam) {
    const g = this.g; if (!this.here || !this.shown) return false; const X = -1.0, Z = 75, lift = LANE + 0.02, tau = at(19.0), eye = cam.eye || EYES, letters = new Set(Object.keys(g.R.meshes).filter((k) => /^(zh\d|en[A-Z])$/.test(k)).map((k) => g.R.meshes[k])), K = g.aspect < 1.1 ? 1.75 : 2.7, kit = [],
      // the letters are further away than they look, and the lake doesn't show them
      things = scene.things.map((q) => (letters.has(q.mesh) ? { ...q, x: q.x * K + X, y: (q.y || 0) * K, z: q.z * K + Z, scale: (q.scale ?? 1) * K, base: 0, only: 'world' } : { ...q, x: q.x + X, z: q.z + Z }));
    for (const m of this.cast.list) { if (!m.mesh && !m.kit) continue; const q = m.at(tau); if (q.hide || m.id === 'arch' || m.id === 'bridge') continue; const f = this.figure(m, q, lift, { lamps: 0.9, solid: true, time: g.clock }); if (f) (f.kit ? kit : things).push({ ...f.item, only: 'mirror' }); }
    const deep = []; for (const z of [48, 44, 38, 34, 27, 21, 14, 9]) for (const s of [-1.6, 0, 1.6]) deep.push({ x: s, y: 3.6 - lift, z, size: 0.62, color: [1, 0.42 + 0.2 * Math.abs(s), 0.20], alpha: 0.26 });
    this.V.dreaming({ ...cam, eye: [eye[0] + X, eye[1] + (cam.bob || 0) + lift, eye[2] + Z] }, { ...scene, things, kit, deep, dots: (scene.dots || []).map((q) => ({ ...q, x: q.x + X, z: q.z + Z })), ripples: (scene.ripples || []).map((r) => ({ ...r, x: r.x + X, z: r.z + Z })), lift, age: 0, lamps: 1, glass: 0.55, still: 0.5, night: 0.45, mist: [60, 260] }, scene.lens); return true;
  }

  /** four sentences */
  before(k) {
    const g = this.g, w = words(); let n = 0, timer = 0;
    const lines = w.before.map((x) => el('p.hand', { text: x })), box = el('div.lines', lines);
    const next = () => { clearTimeout(timer); if (k !== g.token) return; if (n >= lines.length) { save.village.told = true; keep(); this.begin(); return; } lines[n].classList.add('on'); g.sound.note?.('felt', 57 + [0, 3, -4, 5][n], { gain: 0.26, wet: 0.7 }); n++; timer = setTimeout(next, n < lines.length ? 3300 : 5200); };
    g.state = 'card'; g.lidsTo = 1;
    g.hud.screen(el('div.screen.dawn.before.vbefore', { onclick: next }, box)); timer = setTimeout(next, 500);
  }

  begin() {
    const g = this.g, d = save.village, p = d.pos;
    g.titleLake = null; g.lake = null; g.view = null; g.week = null; g.tut = null; g.stage.clear(); g.walker = null; g.fx = {}; g.roll = 0;
    const S = this.S = new Town({ solids: new Solids(this.solid.now), past: this.past, day: { length: DAY, from: d.tau ?? at(6.24), cast: this.cast.list, asks: ASKS }, start: p ? [p[0], p[2], p[1] + 0.05, p[3]] : START, water: WATER.now, bounds: BOUNDS });
    if (!p && g.aspect < 1) S.yaw = -0.22;                 // on a narrow screen she would be out of the picture
    for (const a of S.asks) a.done = !!d.done[a.id];
    for (const id in d.gifts) S.regive(d.gifts[id]);
    if (d.gate) this.unbar(true); this.trunk = false;
    S.know = d.know ||= {}; MINE.at = d.mine ?? null; shopAt(S.asks.find((a) => a.id === 'shop')); if (d.face) this.hang(d.face);
    S.flow = d.tips.raise ? 1 : 0;                      // the first look goes to the elephant
    this.voice = g.voice ||= new Voice(g.sound); this.saying = false; this.toRead = null; this.t = 0; this.ripples = []; this.ask = -1; this.voiceEnd = 0; this.zone = {}; this.e = 0; this.queue = []; this.lastTau = S.tau; this.late = null; this.dusk = 0; this.marker = null; this.busy = 0; this.fade = {};
    this.glow = Object.fromEntries(S.asks.filter((a) => a.done).map((a) => [a.id, 1]));
    this.alive = new Alive(this); this.chat = new Chat(this); this.seek = new Seek(this); this.guide = new Guide(this); this.quote = null; this.folk = new Folk(this); this.birds = new Birds(this); this.fin = new Finale(this); this.lost = new Lost(this); this.dog = new Dog(this); this.pose = new Pose(this);
    this.gate();
    g.town = this; g.state = 'village';
    g.body('walk'); g.hud.root.classList.add('village');
    g.hud.clearScreen();
    g.look.stop(); g.look.feet(true); g.look.on = true; g.look.pitch = p ? 0 : -0.10; g.look.flip = 1; g.look.wantLock = true; g.look.lock();
    this.hands(true);
    this.hud.onPause = () => this.pauseNow(); this.hud.onTurn = () => this.flip(1); this.hud.onAsk = () => this.askHer(); this.hud.onDown = () => this.lower(); this.hud.onPose = () => this.pose.start(); this.hud.onLayer = () => this.twice(); this.hud.onGroup = () => this.pauseNow('chat'); this.hud.onFilm = (s) => this.crank(-s);
    this.hud.show(this); this.hud.badge(d.fresh || 0); this.hud.carry(S.know.have, S.know.have && words().carry[S.know.have]);
    g.look.onStick = (q) => this.hud.stick(q);
    this.layout();
    g.sound.setMood('thu'); g.sound.bed('rain', 0); g.sound.bed('gale', 0); g.sound.bed('water', 0.045);
    g.open(900);
    if (!Object.keys(d.done).length) this.later(1.2, () => { this.speak(words().hello, 5); this.tip('raise'); }); else this.later(0.8, () => this.flip(0));
    this.later(14, () => { if (this.S.walked < 1) this.tip('walk'); });
  }
  /** which sentences can be read already */
  gate() { const S = this.S, d = (id) => S.asks.find((a) => a.id === id).done; for (const a of S.asks) a.shut = a.after && !d(a.after) ? true : a.by ? !save.village.met[a.by] : a.id === 'arch' ? false : a.id === 'bridge' ? !d('arch') : !d('bridge'); if (S.asks.some((a) => a.twice && !a.shut)) S.know.twice = 1; }
  /** enough of them for her to get up */
  enough() { const l = this.S.asks.filter((a) => !a.by && a.done); return l.length >= ENOUGH && BEFORE.every((id) => l.some((a) => a.id === id)); }

  hands(on) {
    const g = this.g; this.ears ||= {
      pointerdown: (e) => { if (e.button === 2 && g.state === 'village') { this.alt = true; this.raise(); } },
      pointerup: (e) => { if (e.button === 2 && this.alt) { this.alt = false; this.lower(); } },
      wheel: (e) => { if (g.state !== 'village') return; e.preventDefault(); e.stopImmediatePropagation(); const d = e.deltaY * (e.deltaMode ? 18 : 1); this.crank(clamp(d, -160, 160) * 0.017); },
      keydown: (e) => { if (g.state === 'village' && 'qe[]'.includes(e.key.toLowerCase()) && e.key.length === 1) this.winds = 'e]'.includes(e.key.toLowerCase()) ? 1 : -1; },
      keyup: (e) => { if ('qe[]'.includes(e.key.toLowerCase()) && e.key.length === 1) this.winds = 0; },
    };
    for (const k in this.ears) (on ? addEventListener : removeEventListener)(k, this.ears[k], { capture: true, passive: false });
  }
  /** turning the film by hand. It only means something with the camera up */
  crank(secs) { const S = this.S; if (!S || !S.up || !secs) return; this.turned = (this.turned || 0) + secs; if (!save.village.tips.wheel2) { save.village.tips.wheel2 = 1; } }

  leave() {
    const g = this.g; if (!this.S) return;
    this.voice.hush(); g.sound.mum(); this.remember(); this.hands(false); this.hud.hide(); g.hud.root.classList.remove('village'); g.look.feet(false); g.look.onStick = null; g.town = null; this.S = null; this.winds = 0;
    for (const b of ['crowd', 'birds', 'crickets', 'gale', 'beat']) g.sound.bed(b, 0);
  }
  remember() { const S = this.S; if (!S) return; const held = S.held.length && S.stands?.held && !S.stands.kept; if (!this.fin.on) { const [x, y, z] = held ? S.safe : [S.x, S.y, S.z]; save.village.pos = [x, y, z, S.yaw]; } save.village.tau = S.tau; keep(); }
  layout() { const g = this.g; this.hud.size = null; if (!this.S) return; this.S.setView(g.aspect, fovFor(g.aspect)); }

  /* time -------------------------------------------------------------------------------------------- */
  later(secs, fn) { this.queue.push({ at: this.t + secs, fn }); }
  tick(dt, inputDt) {
    const g = this.g; this.t += dt;
    if (g.state !== 'village') { this.ripple(dt); this.fin.tick(dt); return; }
    if (!this.feet(dt, inputDt)) return;
    const S = this.S;
    if (this.voiceEnd && this.t > this.voiceEnd) { this.voiceEnd = 0; this.saying = false; this.hud.say(''); }
    this.read(); this.hud.shy(this.voiceEnd > 0 && TELLS.has(this.tipped) && !this.fin.on);
    for (const a of S.asks) if (a.done && (this.glow[a.id] ?? 0) < 1) this.glow[a.id] = Math.min(1, (this.glow[a.id] || 0) + dt / 3.5);
    this.seek.tick(dt); this.see(dt);
    { const n = this.notice || 0; this.notice = damp(n, this.eyed && S.up ? 1 : 0, this.eyed ? 3.4 : 5, dt); if (n < 0.55 && this.notice >= 0.55 && this.t > (this.waveAt || 0)) { this.waveAt = this.t + 20; [4, 7, 11].forEach((q, i) => g.sound.note?.('felt', 69 + q, { gain: 0.15, at: (g.sound.ctx?.currentTime || 0) + i * 0.13, wet: 0.8 })); } }
    this.alive.tick(dt); this.chat.tick(dt); this.folk.tick(dt); this.birds.tick(dt); this.fin.tick(dt); if (this.S && g.state === 'village') { this.dog.tick(dt); this.pose.tick(dt); }
    if (!this.S || g.state !== 'village') return;
    if (S.know.twice && !save.village.heard.twice && !this.voiceEnd && !S.up && !this.fin.on && S.asks[this.ask]?.twice && this.t - (this.askedAt || 0) > 1.8) { save.village.heard.twice = 1; this.speak(words().twice, 6.5); this.later(0.9, () => this.example()); }
    this.orchard(); this.nudge(dt); this.guide.tick(dt); this.guide.point(); this.mouse(dt);
    this.listen(dt);
    if ((this.saveAt = (this.saveAt || 0) + dt) > 12) { this.saveAt = 0; this.remember(); }
  }
  /** what is due, a step, and the camera on its way up or down. false if that has led somewhere else */
  feet(dt, inputDt) {
    const g = this.g, S = this.S, look = g.look;
    const due = this.queue.filter((q) => q.at <= this.t); if (due.length) { this.queue = this.queue.filter((q) => q.at > this.t); for (const q of due) q.fn(); if (!this.S || g.state !== 'village') return false; }
    let dy = look.step(inputDt), go = this.fin.frozen || this.reading ? {} : look.go(); if (this.reading) { dy = 0; look.pitch = this.reading.pitch; }
    if (this.gaze) { const q = this.gaze; if (this.t > q.until) this.gaze = null; else { const k = 1 - Math.exp(-dt * 6); dy = wrap(q.yaw - S.yaw) * k; look.pitch += (q.pitch - look.pitch) * k; go = {}; } }
    if (this.winds && S.up) this.crank(this.winds * dt * 9);
    const wheel = this.turned || 0; this.turned = 0;
    S.step(dt, { yaw: S.yaw + dy, pitch: look.pitch, right: go.right, ahead: go.ahead, speed: go.speed > 3.5 ? 5.4 : 3.4, wheel });
    if (S.y !== S.y) return false;
    if (wheel && this.wheelAt !== this.t) { this.wheelAt = this.t; const n = Math.floor(S.tau / 3); if (n !== this.notch) { this.notch = n; g.sound.play('tick', { gain: 0.10, rate: 0.8 + (S.tau / DAY) * 0.6 }); } }
    for (const e of S.drain()) this.event(e);
    this.ripple(dt);
    this.e = damp(this.e, S.up ? 1 : 0, S.up ? 13 : 16, dt); if (Math.abs(this.e - (S.up ? 1 : 0)) < 0.004) this.e = S.up ? 1 : 0;
    this.bob = damp(this.bob || 0, clamp(S.pace / 3.4) * (S.vy ? 0 : 1), 8, dt);
    g.lens.blur = damp(g.lens.blur, save.set.calm ? 0 : clamp(-dy / Math.max(dt, 0.001) * 0.006, -0.04, 0.04), 18, dt);
    return true;
  }
  ripple(dt) { for (const r of this.ripples) r.age += dt; this.ripples = this.ripples.filter((r) => r.age < 4); }

  /** what the camera sees, ten times a second */
  see(dt) {
    const S = this.S, H = this.hud, g = this.g;
    H.raise(this.e, this.rect()); H.hour(S.tau, S.still);
    if (this.fin.on && S.first) { S.first = null; H.ghost(null); }
    H.layer(S.know.twice && !this.fin.on && g.state === 'village' ? (S.first ? 2 : S.up && (this.want || S.asks[this.ask]?.twice) ? 1 : 0) : 0, S.up && !!this.want);
    if (!S.up || S.raise < 0.9) { if (this.saw) { this.saw = null; H.frame([]); H.remark(''); H.who(''); const a = S.asks[this.ask]; if (a && !a.done) { a.lit = a.lit.map(() => false); a.part = a.lit.map(() => 0); H.lights(a.part, false); } } this.empty = 0; this.ready = false; this.eyed = this.want = false; return; }
    if ((this.look_ = (this.look_ || 0) - dt) > 0) return;
    this.look_ = 0.09;
    const v = this.saw = S.look(), keeps = S.keeps(v), hit = S.judge(v), had = this.ready; this.ready = hit.length > 0 || this.fin.ready(v);
    if (this.ready && !had) g.sound.play('tick', { gain: 0.3, rate: 1.4 });
    if (!S.know.hide && !S.asks.find((a) => a.id === 'tin').shut && v.some((o) => o.id === 'brother' && o.p.do === 'hide' && o.seen > 0.35 && o.size > 0.10)) { S.know.hide = 1; keep(); if (!this.voiceEnd) this.speak(words().saw, 4); this.show(S.asks.findIndex((a) => a.id === 'tin')); }
    // once it has been said that somebody in yellow was there, she knows when you look at her
    { const o = S.know.you && !this.fin.on && v.find((q) => q.id === 'girl' && q.seen > 0.4 && q.size > 0.085 && q.d < 15 && Math.abs(q.X) < 0.75), h = S.tau / HOUR + 6; this.eyed = !!o && !o.p.walk && o.p.do !== 'nap' && !(h > 17.15 && h < 17.75); }
    // a sentence that has just come true comes to the front by itself. One that is half true only does if nobody is busy with the one on the note
    const open = S.asks.filter((a) => !a.done && !a.shut), score = (a) => (a.id === 'seek' ? [] : a.part || []).reduce((n, q) => n + (q >= 1 ? 1 : q >= 0.4 ? q * 0.5 : 0), 0) / a.lit.length + (a.ready ? 1 : 0) + (a.i === this.ask ? 0.01 : 0), best = open.reduce((p, a) => (!p || score(a) > score(p) ? a : p), null), cur = S.asks[this.ask];
    if (!this.fin.on && !(this.seek.on && this.seek.front && this.seek.dusk()) && best && best !== cur && (best.ready || !(cur && !cur.done && (this.guide.close === cur.id || this.guide.level(cur)))) && score(best) > (cur && !cur.done ? score(cur) : 0) + 0.2) { this.lean = (this.lean || 0) + 0.09; if (this.lean > 0.3) { this.lean = 0; this.show(best.i); } } else this.lean = 0;
    const now = S.asks[this.ask]; if (this.fin.on) this.fin.lights(v); else if (now && !now.done) H.lights(now.part || now.lit, now.ready);
    // corners: round whoever counts for the sentence, and, if there is nobody, round the one thing in the middle that would come along. Not round half a street
    const wanted = new Set(open.filter((a) => a.ready).flatMap((a) => a.parts.flatMap((p) => p.of || []))), who = now && !now.done && !this.fin.on ? S.whom(now, v) : { yes: [], not: [] }, half = v.filter((o) => o.m.useful && !keeps.includes(o) && o.seen > 0.12 && o.clear > 0.5 && o.size > 0.3);
    const mid = (l, n) => l.sort((a, b) => Math.hypot(a.X, a.Y) - Math.hypot(b.X, b.Y)).slice(0, n), part = v.filter((o) => wanted.has(o.id) && keeps.includes(o) || who.yes.includes(o)), whole = mid(keeps.filter((o) => o.m.useful && !part.includes(o)), 1), told = this.guide.level(now) > 2 ? mid(who.not.filter((o) => o.seen > 0.05 && o.size > 0.015), 4) : [];
    H.frame([...around(part).map((o) => ({ ...o, wanted: true })), ...told.map((o) => ({ ...o, need: true })), ...(part.length || told.length ? [] : whole), ...(whole.length || part.length ? [] : mid(half.slice(), 1).map((o) => ({ ...o, half: true })))]);
    const why = now && !now.done && !now.ready && !this.fin.on && !keeps.some((o) => o.m.useful && !wanted.has(o.id) && !now.parts.some((q) => [].concat(q.of || []).includes(o.id))) ? S.why(now, v) : null; this.whyFor = why && why === this.whyWas ? (this.whyFor || 0) + 0.09 : 0; this.whyWas = why;
    this.want = this.whyFor > 0.35 && why === 'layer'; if (S.know.twice && save.village.heard.twice && !save.village.tips.twice && !S.first && !this.tipped && now?.twice) this.tip('twice');
    if (this.ready && this.tipped !== 'shoot' && S.asks.filter((q) => q.done).length < 5) H.remark(words().now_[g.look.touch ? 1 : 0], true); else H.remark(this.whyFor > 0.35 ? words().why[why] : half.length && !keeps.some((o) => o.m.useful) && !(now && !now.done && (now.part || []).some((q) => q >= 0.5)) ? words().partial : '');
    this.naming(v);
    if (!v.length) { this.empty = (this.empty || 0) + 0.09; if (this.empty > 4 && !save.village.tips.wheel2) this.tip('wheel'); }
    if (S.shots >= 1 && !save.village.tips.wheel2 && !this.told_) { this.told_ = true; this.later(2.4, () => { if (S.up && !save.village.tips.wheel2) this.tip('wheel'); }); }
  }
  /** whoever stands in the middle has a name */
  naming(v) {
    const N = this.names(), mid = v.filter((o) => (N[o.id] || o.id === 'flyer') && o.seen > 0.3 && o.size > 0.07 && Math.hypot(Math.max(0, Math.abs(o.X) - (o.x1 - o.x0) * 0.5), Math.max(0, Math.abs(o.Y) - (o.y1 - o.y0) * 0.5)) < 0.10).sort((a, b) => a.d - b.d)[0], id = mid && (mid.id === 'flyer' ? 'brother' : STATE.has(mid.p.mesh) && words().alias[mid.p.mesh] ? mid.p.mesh : mid.id), M = id && STATE.has(id) ? words().alias : N, door = id ? null : this.knock(); const at_ = id || door; this.stare = at_ === this.stared ? (this.stare || 0) + 0.09 : 0; this.stared = at_; this.hud.who(this.quote && this.t < this.quote.till ? words().quote(this.quote.text) : id && this.stare > 0.25 ? M[id] : id && this.hud.named === M[id] ? M[id] : door && this.stare > 0.4 ? words().door[door] : door && this.hud.named === words().door[door] ? words().door[door] : '');
  }
  /** a closed door in the middle of the picture: is anybody at home? */
  knock() {
    const S = this.S, c = S.camera(); let best = null, b = 9.5;
    for (const D of DOORS) { const dx = D.x - c.x, dz = D.z - c.z, d = Math.hypot(dx, dz); if (d > b || d < 1.2 || dx * D.nx + dz * D.nz > -0.5) continue; const f = dx * c.f[0] + (D.y - c.y) * c.f[1] + dz * c.f[2]; if (f < 0.5) continue; const X = (dx * c.r[0] + dz * c.r[2]) / f / (S.tx * S.fx), Y = (dx * c.u[0] + (D.y - c.y) * c.u[1] + dz * c.u[2]) / f / (S.tx * S.fx); if (Math.abs(X) > 0.75 / f / (S.tx * S.fx) || Math.abs(Y) > 1.3 / f / (S.tx * S.fx) || S.past.blocked([c.x, c.y, c.z], [D.x + D.nx * 0.5, D.y, D.z + D.nz * 0.5])) continue; b = d; best = D; }
    return best && inside(best, S.tau, this.cast.list);
  }
  /** where the finder is on the screen */
  rect() { const S = this.S, e = this.e, k = 0.55 + 0.45 * easeOut(e), w = S.fx * k, h = S.fy * k, y = 0.5 - h / 2 + 0.012 - (1 - easeOut(e)) * 0.42; return [0.5 - w / 2, y, w, h]; }

  /* the camera in your hands ------------------------------------------------------------------------- */
  raise() { const S = this.S, g = this.g, d = save.village; if (S.up || this.busy > this.t || this.fin.frozen) return; S.up = true; this.hud.unpose(); this.hud.sum(null); if (this.tipped === 'raise' || this.tipped === 'pick') this.tip(null); this.seek.raise(); if (this.voiceEnd && !d.tips.shoot) this.voiceEnd = Math.min(this.voiceEnd, this.t + 0.8); g.sound.play('swish', { gain: 0.22, rate: 1.25, wet: 0.5 }); if (!d.tips.raise) { d.tips.raise = 1; S.flow = 1; } if (!d.tips.shoot) this.later(1.6, () => { if (S.up) this.tip('shoot'); }); else if (this.tipped === 'raise') this.tip(null); this.hud.bubbles([]); }
  lower() { const S = this.S; if (!S?.up) return; S.up = false; this.g.sound.play('swish', { gain: 0.14, rate: 0.9, wet: 0.4 }); if (this.tipped === 'shoot' || this.tipped === 'wheel' || this.tipped === 'twice') this.tip(null); }
  press() {
    const g = this.g, S = this.S, d = save.village;
    if (!S || g.state !== 'village' || this.busy > this.t || g.lids > 0.5) return;
    if (this.reading) { this.hud.mailTap(); return; }
    if (this.fin.press()) return;
    if (!S.up && this.atPost()) { this.twist(); return; }
    if (!S.up) { const l = this.lost.near(); if (l) { this.lost.take(l); return; } }
    if (!S.up) { this.raise(); return; }
    if (S.raise < 0.75) return;
    this.busy = this.t + 0.55;
    g.sound.play('shutter', { gain: 0.8, wet: 0.15 });
    if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.(this.ready ? [14, 60, 22] : 14);
    const src = this.print(), at_ = [S.x, S.y, S.z, S.yaw, S.pitch], r = S.shoot(), waved = (this.notice || 0) > 0.55 && S.held.some((h) => h.id === 'girl'); if (waved) this.greet(S.held, S.x, S.z); src.you = waved; for (const h of S.held) if (h.id === 'goose' && this.sour(h.p)) h.p = this.sour(h.p);
    if (r.hit.length) { const c = this.V.picture({ eye: [S.x, S.y + EYE, S.z], yaw: at_[3], pitch: at_[4], roll: 0, hfov: 2 * Math.atan(S.tx * S.fx), bob: 0 }, this.now(), null, null, 380, 380); src.now = c.toDataURL('image/jpeg', 0.76); src.cam = [...at_, 2 * Math.atan(S.tx * S.fx)]; src.held = [...S.held, ...r.given.flatMap(([, l]) => l)].map((h) => (h.moved ? [h.id, h.tau, h.moved] : [h.id, h.tau])); if (S.swap) src.swap = S.swap; }
    if (r.first) { src.first = { cam: r.first.cam, tau: r.first.tau }; this.later(0.55, () => { if (this.S && !this.S.first) this.hud.ghost(null); }); if (this.tipped === 'second') this.tip(null); }
    this.saw = null; this.pic = src;
    g.lens.flash = 0.9; this.bornAt = this.t;
    if (!r.first) this.meet(r.v, src);
    const lines = this.alive.wake([...S.held, ...r.given.flatMap(([, l]) => l)], r.hit.length > 0 || waved && !d.heard.waved && !S.know.have, r.hit.find((a) => a.twice || a.id === 'seek')?.id), cur = S.asks[this.ask], why = !r.hit.length && !this.fin.on && cur && !cur.done && !cur.shut ? S.why(cur, r.v, true) : null;      // she writes on the print what is wrong with it
    this.hud.photo(src.small, r.keep.some((o) => o.m.useful), why && words().why[why]);
    d.tips.shoot = 1; this.tip(null);
    this.later(0.34, () => { this.lower(); if (r.keep.length) g.sound.play('shimmer', { gain: 0.16, wet: 0.7 }); });
    if (this.fin.shot(r, src)) { keep(); return; }
    for (const a of r.hit) this.got(a, src);
    for (const [a, l] of r.given) this.give(a, l, src);
    if (r.keep.length && !d.tips.keep && S.held.length && !r.given.length) { d.tips.keep = 1; this.later(1.4, () => this.tip('keep', 6)); }
    if (waved && !d.heard.waved && !S.know.have) { d.heard.waved = d.heard.girl = 1; if (!r.hit.length) this.later(1.8, () => this.speak(words().waved, 4)); } else if (!r.hit.length) this.remarkOn(r.keep, lines);
    this.inspect(); this.folk.behold(r.keep, r.given, lines); this.chat.saw([...S.held, ...r.given.flatMap(([, l]) => l)], r.hit.find((a) => ['late', 'whole', 'seek'].includes(a.id))?.id);
    keep();
  }
  /** the first times the bridge costs you whatever else you were holding. After the third the inspector has seen enough of it, and it stays */
  inspect() {
    const S = this.S, d = save.village, h = S.held.find((q) => q.id === 'bridge'); if (!h || this.fin.on) return; d.spans = (d.spans || 0) + 1; if (d.spans < 3) return; const w = words().passed, f = this.folk.get('gauger');
    this.later(2.4, () => { if (this.S !== S || !S.held.includes(h) || this.fin.on) return; S.give([h]); d.gifts.pass = [['bridge', h.tau]]; keep(); this.g.sound.play('wood', { gain: 0.4, rate: 0.7, wet: 0.3 }); if (!f.gone && Math.hypot(f.x - S.x, f.z - S.z) < 14) { f.line = ''; f.queue = [w[0]]; f.must = true; f.rest = this.t + 0.3; f.look2 = { x: 0, z: 0, till: this.t + 5 }; } else this.speak(w[1], 5); });
  }
  /** her camera has a fault: if you don't wind it on, the next picture lands on top of this one */
  twice() {
    const g = this.g, S = this.S, d = save.village; if (!S || g.state !== 'village' || !S.know.twice || this.fin.on || this.reading || this.busy > this.t || g.lids > 0.5) return;
    if (!S.up) { this.raise(); return; } if (S.first) { this.press(); return; } if (S.raise < 0.75) return;
    this.busy = this.t + 0.45; g.sound.play('shutter', { gain: 0.7, rate: 0.78, wet: 0.2 }); if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.(14);
    const src = this.print(), f = S.layer(); f.full = src.full; f.small = src.small; f.cam = [S.x, S.y, S.z, S.yaw, S.pitch, 2 * Math.atan(S.tx * S.fx)]; f.at = this.t; g.lens.flash = 0.5; this.hud.ghost(f.full, S.tau); this.look_ = 0;
    if (!d.tips.twice2) { d.tips.twice2 = 1; this.tip('second', 9); } else if (this.tipped === 'twice') this.tip(null); d.tips.twice = 1;
  }
  /** she is waving at whoever has taken the picture */
  greet(list, x, z) { for (const h of list) if (h.id === 'girl') h.p = { ...h.p, yaw: Math.atan2(x - h.p.x, z - h.p.z), mesh: 'girlwave', do: undefined }; }
  /** it never forgets a coat */
  sour(q) { const S = this.S; if (!S.know.goose || q.hide || q.walk > 0.5) return null; const d = Math.hypot(S.x - q.x, S.z - q.z); return d > 30 ? null : { ...q, yaw: Math.atan2(S.x - q.x, S.z - q.z), do: 'dare', mesh: d < 9 ? 'goosefly2' : undefined }; }
  /** something in your hand */
  carry(id, from = null) { const S = this.S; if (from && !S.held.concat(S.kept).includes(from)) return; S.know.have = id || undefined; keep(); this.hud.carry(id, id && words().carry[id]); if (id) this.g.sound.note?.('pluck', 81, { gain: 0.24, wet: 0.4 }); }
  /** half of it is for her brother */
  handover(h) {
    const S = this.S, L = h.life, a = S.asks.find((q) => q.id === 'pear'); if (S.know.have !== 'pear' || a.done || a.shut || this.fin.on || !L) return; this.carry(null); L.fruit = this.t; const pic = this.aside(L.x, L.z); S.know.pear = 1; a.done = true; a.lit = [true]; this.got(a, { keep: pic, small: pic }); this.treeAt = this.t + 6; this.later(9, () => { this.marker = { x: PEAR[0] + 2.8, z: PEAR[1] + 0.8, hours: null, id: 'tree' }; }); keep();
  }
  /** the tree in the yard: since this afternoon it has been there for sixty years */
  orchard() {
    const S = this.S, H = save.village.heard, [x, z] = PEAR; if (!S.know.pear) return; const d = Math.hypot(S.x - x, S.z - z); if (!this.trunk && d > 1.2) { this.trunk = true; S.now.add({ x, z, yaw: 0, c: 1, s: 0, hw: 0.2, hd: 0.2, y0: -0.4, y1: 2.4, id: 'peartree' }); }
    if (H.tree || this.fin.on || d > 15 || this.voiceEnd || S.up || this.reading || !this.spotOn(x, 3.6, z) || S.now.blocked([S.x, S.y + EYE, S.z], [x, 4.2, z])) return; H.tree = 1; if (this.marker?.id === 'tree') this.marker = null; const l = says().pear, t = this.takes(l[1], 3.6);
    this.later(0.7, () => { this.speak(l[1], 3.6); [0, 4, 7, 11, 14].forEach((q, i) => this.g.sound.note?.('felt', 64 + q, { gain: 0.16, at: (this.g.sound.ctx?.currentTime || 0) + i * 0.22, wet: 1 })); }); this.later(0.7 + t + 1.4, () => { this.speak(l[2], 4.2); this.chat.spot('tree', x, S.water, z, 1.5, 4.8); }); keep();
  }
  /** a picture of you and somebody else, from the side, as somebody ought to have taken it */
  aside(x, z) {
    const S = this.S, mx = (S.x + x) / 2, mz = (S.z + z) / 2, dx = x - S.x, dz = z - S.z, l = Math.hypot(dx, dz) || 1, best = [[1, 3.1], [-1, 3.1], [1, 2.3], [-1, 2.3]].map(([s, k]) => [mx - dz / l * s * k, mz + dx / l * s * k]).find(([X, Z]) => !S.now.blocked([X, S.y + 1.5, Z], [mx, S.y + 1.2, mz]) && S.now.floor(X, Z, S.y + 1) < S.y + 1) || [mx - dz / l * 2.3, mz + dx / l * 2.3], eye = [best[0], S.y + 1.42, best[1]];
    const c = this.V.picture({ eye, yaw: Math.atan2(mx - eye[0], eye[2] - mz), pitch: -0.15, roll: 0, hfov: 1.0, bob: 0 }, this.now({ me: 'me', facing: [x, 0, z], from: { x: eye[0], y: S.y, z: eye[2] }, between: [eye[0], eye[2], mx, mz] }), null, null, 560, 560), k = document.createElement('canvas'); k.width = k.height = 380; k.getContext('2d').drawImage(c, 0, 0, 380, 380); return k.toDataURL('image/jpeg', 0.8);
  }
  /** close to the post, and looking at it */
  atPost() { const S = this.S, a = S.asks.find((q) => q.id === 'tin'); if (!S.know.hide || a.done || a.shut || this.fin.on) return false; const dx = POST.x - S.x, dz = POST.z - S.z, d = Math.hypot(dx, dz); return d < 2.1 && Math.abs(S.y - 1.5) < 1.0 && (d < 0.9 || Math.cos(Math.atan2(dx, -dz) - S.yaw) > 0.72); }
  /** eighty fen */
  twist() {
    const S = this.S, g = this.g, a = S.asks.find((q) => q.id === 'tin'); this.busy = this.t + 3; this.tip(null); this.offAt = this.t + 0.5; this.gaze = { yaw: Math.atan2(POST.x - S.x, S.z - POST.z), pitch: Math.atan2(POST.y - S.y - EYE, Math.hypot(POST.x - S.x, POST.z - S.z)), until: this.t + 2.6 }; g.sound.play('wood', { gain: 0.35, rate: 0.5, wet: 0.3 }); this.later(1.2, () => { for (let i = 0; i < 5; i++) g.sound.note?.('bell', 84 + [0, 4, 7, 12, 16][i], { gain: 0.10, at: (g.sound.ctx?.currentTime || 0) + i * 0.07, wet: 0.5 }); });
    this.later(1.7, () => { const c = this.V.picture({ ...this.camera(), hfov: 0.62 }, this.now(), null, null, 560, 560), k = document.createElement('canvas'); k.width = k.height = 380; k.getContext('2d').drawImage(c, 0, 0, 380, 380); const pic = k.toDataURL('image/jpeg', 0.8); S.know.tin = 1; a.done = true; a.lit = [true, true]; this.got(a, { keep: pic, small: pic }); });
  }
  /** everybody you photograph goes into the book */
  meet(v, src) {
    const d = save.village, N = words().names;
    for (const o of v) {
      const id = o.id === 'flyer' ? 'brother' : o.id; if (!N[id] || d.people[id] || o.seen < 0.45 || o.size < 0.13) continue;
      const area = (o.x1 - o.x0) * (o.y1 - o.y0) || 1, hid = v.some((q) => q !== o && q.d < o.d - 0.15 && (Math.max(0, Math.min(q.x1, o.x1) - Math.max(q.x0, o.x0)) * Math.max(0, Math.min(q.y1, o.y1) - Math.max(q.y0, o.y0))) / area > 0.28); if (hid) continue;      // somebody stands in front of them
      const n = src.full.width, w = Math.max(o.x1 - o.x0, (o.y1 - o.y0) * (o.m.person ? 0.56 : 0.9)) * 0.5 * n * 1.08, x = (o.X * 0.5 + 0.5) * n, y = (0.5 - o.y1 * 0.5) * n - w * 0.06, c = document.createElement('canvas'); c.width = c.height = 96;
      c.getContext('2d').drawImage(src.full, x - w / 2, y, w, w, 0, 0, 96, 96); d.people[id] = c.toDataURL('image/jpeg', 0.78);
    }
  }
  /** she has something to say about who you have brought along, once */
  remarkOn(keeps, lines = 0) {
    const w = words(), heard = save.village.heard, o = this.alive.letter ? null : [...keeps].sort((a, b) => b.size - a.size).map((q) => ({ id: STATE.has(q.p.mesh) && w.held[q.p.mesh] ? q.p.mesh : q.id, size: q.size })).find((q) => w.held[q.id] && !heard[q.id]);
    const two = this.dog?.mine && !heard.two && keeps.some((q) => q.id === 'dog'); if (two) { heard.two = 1; this.later(o ? this.takes(w.held[o.id], 4.4) + 1.6 : 1.4, () => { this.speak(w.dog.two, 2.6); this.dog.bark(1, 0.4); }); }
    if (!o) return; heard[o.id] = 1;
    this.later(lines ? 3.3 : 1.1, () => { this.speak(w.held[o.id], 4.4); if (o.id === 'brother') this.later(this.takes(w.held.brother, 4.4) + 0.4, () => this.speak(w.held.brother2, 3.6)); });
  }
  /** a browser only has room for so much. What can be drawn again goes first, then the oldest pictures together */
  stash() { const d = save.village; if (keep()) return true; for (const id in d.done) if (d.done[id].now && d.done[id].cam) { d.done[id].now = ''; if (keep()) return true; } for (const q of (d.chat || []).slice(0, -8)) if (q.pic) { q.pic = ''; if (keep()) return true; } while (d.poses?.length > 1) { d.poses.shift(); if (keep()) return true; } return false; }
  /** that was the one she meant */
  got(a, src) {
    const g = this.g, w = words(), S = this.S;
    save.village.done[a.id] = { pic: src.keep, now: src.now, cam: src.cam, held: src.held, tau: S.tau, ...(src.you ? { you: 1 } : {}), ...(src.first ? { first: src.first } : {}), ...(src.swap ? { swap: src.swap } : {}) }; this.stash(); this.marker = null;
    this.show(a.i); this.hud.lights(a.parts.map(() => true), true); this.later(0.25, () => this.hud.got());
    const n = S.asks.filter((q) => q.done).length; g.sound.phrase?.((n - 1) % 8);
    this.gate();
    if (a.by) { this.folk.happy(a.by, a.id); this.later(a.twice ? 14 : 7.5, () => this.onward()); return; }
    const said = w.asks[a.id][1], secs = this.takes(said, 3.4 + said.length * (lang.id === 'zh' ? 0.12 : 0.05)), more = a.id === 'five' ? this.takes(w.you, 6) + 3 : 0;
    const first = a.wait || 1.2; this.later(first, () => this.speak(said, secs)); if (more) { S.know.you = 1; this.later(secs + 2.4, () => { this.speak(w.you, 6); g.sound.note?.('felt', 57, { gain: 0.22, wet: 1 }); }); this.later(secs + 5.6, () => this.tip('pose', 9)); }
    this.later(first + secs + 0.8 + more, () => { if (a.id === 'bridge') { this.speak(w.open, 5); this.later(3.2, () => this.tip('list', 7)); } else if (a.id === 'two' && S.held.some((h) => h.id === 'girl')) this.later(0.3, () => { this.speak(w.stand, 4.6); this.later(1.8, () => this.tip('pose', 8)); }); else if (n >= 4 && !save.village.tips.book) { save.village.tips.book = 1; this.later(1.5, () => { if (!this.tipped) this.tip('book', 7); }); } this.onward(); const own = S.asks.filter((q) => !q.by && q.done), miss = own.length >= ENOUGH && S.asks.find((q) => BEFORE.includes(q.id) && !q.done && !q.shut); if (miss && !this.fin.on) this.show(miss.i); if (!this.fin.on && this.enough()) this.later(3, () => this.fin.start()); });
  }
  /** your own picture, for the photographer's window */
  async hang(src) { try { const im = new Image(), n = 96, k = document.createElement('canvas'); im.src = src; await im.decode(); k.width = k.height = n; const x = k.getContext('2d'); x.drawImage(im, 0, 0, n, n); this.stock.portrait = this.V.upload(portrait(x.getImageData(0, 0, n, n).data, n)); } catch { /* then the frame stays white */ } }
  /** sixty years in the post */
  mail(h) {
    const S = this.S, g = this.g, L = h.life, a = S.asks.find((q) => q.id === 'post'); if (S.know.mail || a.shut || a.done || this.fin.on) return; S.know.mail = 1; this.tip(null); this.voiceEnd = 0; this.saying = false; this.hud.say('');
    const pic = this.aside(L.x, L.z);
    this.reading = { pitch: g.look.pitch }; g.sound.play('swish', { gain: 0.25, rate: 0.8, wet: 0.5 }); const text = words().mail, plan = g.sound.murmur?.(text.join('\n'), { who: 'child', id: 'mail', gain: 0.55 });
    this.hud.mail(text, save.set.calm ? null : plan?.at, () => { g.sound.mum?.('mail'); this.reading = null; g.sound.play('swish', { gain: 0.16, rate: 1.1, wet: 0.4 }); a.done = true; a.lit = [true]; this.got(a, { keep: pic, small: pic }); keep(); });
  }
  /** the photograph goes to whoever asked for it, and what is in it stays there */
  give(a, list, src) {
    const d = save.village; d.gifts[a.id] = list.map((h) => [h.id, h.tau]);
    this.later(0.7, () => { const to = a.by ? this.folk.where(a.by) : this.spotOn(SHE[0], 5.2, SHE[1]); this.hud.fly(src.small, to); this.g.sound.play('swish', { gain: 0.16, rate: 1.1, wet: 0.5 }); });
    if (!d.tips.give) { d.tips.give = 1; this.later(a.by ? 5 : 6.5, () => this.tip('give', 7)); }
  }

  /** a page of the book once more, as large as you like: the past, and today with what came along */
  again(d, n = 1000) {
    this.lost.seen = null; const S = this.S, q = [S.x, S.y, S.z, S.yaw, S.pitch, S.tau, S.held, S.swap], [x, y, z, yaw, pitch, hfov] = d.cam, cam = { eye: [x, y + EYE, z], yaw, pitch, roll: 0, hfov, bob: 0 }, n0 = this.notice; this.notice = d.you ? 1 : 0; Object.assign(S, { x, y, z, yaw, pitch, tau: d.tau, swap: d.swap || null });
    let then = this.V.picture(cam, null, this.then(true), null, n, n); if (d.first) then = double(this.under(d.first, n), then); S.held = this.relive(d.held).filter((h) => !S.kept.some((k) => k.id === h.id)); if (d.you) this.greet(S.held, x, z);
    const now = this.V.picture(cam, this.now(), null, null, n, n); [S.x, S.y, S.z, S.yaw, S.pitch, S.tau, S.held, S.swap] = q; this.notice = n0; return [then, now];
  }
  /** what a picture had brought along, out of the book */
  relive(list) { const S = this.S; return (list || []).map(([id, tau, moved]) => { const m = S.day.cast.find((c) => c.id === id), p = m?.at(tau); return p && (moved || !p.hide) ? { id, m, p: { ...p, ...(m.floats ? { y: S.water } : {}), ...moved, hide: false }, tau, born: 0, solids: [] } : null; }).filter(Boolean); }
  /** one picture, and another one, and what that makes */
  example() { if (!this.S || this.S.up || this.fin.on) return; const { cam, at } = TWO_GEESE, l = at.map((tau) => this.under({ cam, tau }, 320)); const both = double(l[0], l[1]), x = both.getContext('2d'); x.globalCompositeOperation = 'lighten'; x.globalAlpha = 0.6; for (const c of l) x.drawImage(c, 0, 0, both.width, both.height); this.hud.sum([...l, both], at.map((tau) => words().time(...clock(tau)))); [0, 0.55, 1.25].forEach((t, i) => this.later(t, () => this.g.sound.play('shutter', { gain: 0.16 + 0.05 * i, rate: 1.25 - 0.12 * i, wet: 0.3 }))); }
  /** the other half of a picture that was taken twice */
  under(f, n) {
    const S = this.S, q = [S.x, S.y, S.z, S.yaw, S.pitch, S.tau], [x, y, z, yaw, pitch, hfov] = f.cam; Object.assign(S, { x, y, z, yaw, pitch, tau: f.tau }); const c = this.V.picture({ eye: [x, y + EYE, z], yaw, pitch, roll: 0, hfov, bob: 0 }, null, this.then(true), null, n, n); [S.x, S.y, S.z, S.yaw, S.pitch, S.tau] = q; return c;
  }
  /** the photograph: what is in the finder, square */
  print() {
    const S = this.S, n = this.g.look.touch ? 512 : 720, one = this.V.picture({ ...this.camera(), hfov: 2 * Math.atan(S.tx * S.fx) }, null, this.then(true), null, n, n), cv = S.first?.full ? double(S.first.full, one) : one, c = document.createElement('canvas');
    c.width = c.height = 380; c.getContext('2d').drawImage(cv, 0, 0, 380, 380);
    return { full: cv, small: c.toDataURL('image/jpeg', 0.84), keep: c.toDataURL('image/jpeg', 0.78) };
  }

  /* her --------------------------------------------------------------------------------------------------- */
  /** how long that will take: as long as she needs, or as long as one needs to read it */
  takes(text, secs) { const l = this.voice.secs(text); return l ? l + 0.6 : secs; }
  /** she says something. now: she doesn't wait until she has finished what she was saying */
  speak(text, secs = 4, now = false, waited = 0) {
    if (!text) return; const left = this.voiceEnd ? this.voiceEnd - this.t : 0;
    if (!now && this.saying && left > 0.15 && left < 14) { this.later(left + 0.3, () => this.speak(text, secs)); return; }
    const busy = now || this.fin.on || waited > 2 ? 0 : this.floor(); if (busy > 0) { this.turn = this.t + Math.min(3.2, busy) + 0.6; this.later(Math.min(3.2, busy) + 0.25, () => this.speak(text, secs, false, waited + 1)); return; }
    this.saying = this.voice.secs(text) > 0; this.toRead = null; this.voiceEnd = this.t + this.takes(text, secs); const p = this.voice.say(text, this.ear()) ? null : this.g.sound.murmur?.(text); if (p) this.voiceEnd = Math.max(this.voiceEnd, this.t + p.end + 1.2); this.hud.say(text, save.set.calm ? null : p?.at);
  }
  /** somebody out of a photograph is talking, or somebody is saying thank you: for so many seconds more. Small talk stops by itself */
  floor() { const f = this.folk.list.find((q) => q.line && q.must); return Math.max(this.t, f ? f.until : 0, ...this.alive.list.map((h) => (h.life?.line ? h.life.until : 0))) - this.t; }
  /** nobody is talking, and nothing is being explained */
  quiet() { return !this.voiceEnd && this.floor() <= 0 && !TELLS.has(this.tipped) && !this.chat.now && !this.folk.busy; }
  /** is she next to you, or on the phone? */
  ear() { const S = this.S, f = this.fin, [x, z] = f.on ? [f.her.x, f.her.z] : SHE, d = Math.hypot(x - S.x, z - S.z); return d > 11 ? {} : { near: 1 - d / 16, pan: clamp(Math.sin(Math.atan2(x - S.x, S.z - z) - S.yaw), -1, 1) }; }
  /** a new note of hers is read out once */
  read() {
    const q = this.toRead, S = this.S; if (!q || this.t < q.at || this.voiceEnd) return; this.toRead = null; const a = S.asks[q.i], text = words().asks[a.id][0]; if (this.ask !== q.i || a.done || this.fin.on || this.enough()) return;
    save.village.heard['q_' + a.id] = 1; this.saying = false; this.voiceEnd = this.t + this.takes(text, 0.1); this.voice.say(text, this.ear());
  }
  /** the mouse is taken with the first click. Until then, say so */
  mouse(dt) {
    const w = this.g.look.waiting && !this.g.filming; this.waits = w ? (this.waits || 0) + dt : 0; if (w && this.waits > 0.35 && this.tipped !== 'mouse') this.tip('mouse'); else if (!w && this.tipped === 'mouse') { this.tip(null); if (!save.village.tips.raise) this.later(0.5, () => { if (!this.tipped && !this.S.up) this.tip('raise'); }); }
  }
  tip(id, secs = 0) { if (id === 'walk' && this.g.look.noLock && !this.g.look.touch) { save.village.tips.walk = 1; id = 'drag'; } this.tipped = id; const t = id && words().tips[id]; this.hud.hint(t ? t[this.g.look.touch ? 1 : 0] : ''); if (id && secs) { const end = () => { if (this.tipped !== id) return; if (this.voiceEnd && TELLS.has(id) && !this.fin.on) { this.later(this.voiceEnd - this.t + Math.min(secs, 4), end); return; } this.tip(null); }; this.later(secs, end); } if (id === 'walk') save.village.tips.walk = 1; }
  show(i) { const S = this.S, a = S.asks[i], w = words(), own = S.asks.filter((q) => !q.by); if (this.toRead?.i !== i) { this.toRead = null; if (!a.by && !a.done && !save.village.heard['q_' + a.id] && this.voice.secs(w.asks[a.id][0])) { this.toRead = { i, at: this.t + 0.7 }; this.voice.load(w.asks[a.id].slice(0, 2)); } } this.ask = i; this.askedAt = this.t; if (!this.fin.on) this.marker = this.guide.level(a) > 1 && !a.done ? this.way(a) : null; this.hud.ask(a, a.by ? w.wish[a.id] : a.id === 'seek' ? this.seek.text() : w.asks[a.id][0], own.filter((q) => q.done).length, own.length); }
  /** the exact place, and the hours */
  way(a) { return a.id === 'seek' ? this.seek.marker() : { x: a.stand[0], z: a.stand[1], hours: a.hours, id: a.id, then: a.then }; }
  /** one is done: out of the next few, the one that isn't at the other end of the town */
  onward() {
    const S = this.S, open = S.asks.filter((a) => !a.done && !a.shut); if (this.fin.on || open.length < 2) { this.flip(1); return; }
    const k = Math.max(0, open.findIndex((a) => a.i > this.ask)), l = [...open.slice(k), ...open.slice(0, k)].slice(0, 4), d = (a) => Math.hypot(a.stand[0] - S.x, a.stand[1] - S.z) + (a.stand[1] * S.z < 0 ? 40 : 0); this.show(l.reduce((a, b) => (d(b) < d(a) - 6 ? b : a)).i); this.g.sound.play('swish', { gain: 0.12, wet: 0.4 }); if (this.tipped === 'list') this.tip(null);
  }
  /** the next sentence that is still open */
  flip(n) {
    const S = this.S; if (this.fin.on) { this.fin.slip(); return; }
    const open = S.asks.filter((a) => !a.done && !a.shut); this.marker = null; if (!open.length) { this.hud.none(); return; }
    const k = open.findIndex((a) => a.i > this.ask), j = n === 0 && !S.asks[this.ask]?.done && this.ask >= 0 ? open.findIndex((a) => a.i === this.ask) : k < 0 ? 0 : k; this.show(open[Math.max(0, j)].i); this.g.sound.play('swish', { gain: 0.12, wet: 0.4 }); if (this.tipped === 'list') this.tip(null);
  }
  /** stuck? She remembers where it was, then when, takes you by the hand, and shows you who. by herself: nobody has asked */
  askHer(herself = false) {
    const S = this.S, w = words(), d = save.village, a = S.asks[this.ask]; if (this.fin.on) { this.fin.hint(); return; } if (!a || a.done) return;
    const n = d.hints[a.id] = (d.hints[a.id] || 0) + 1, l = a.by ? w.hint[a.id] : a.id === 'seek' ? this.seek.hints() : w.asks[a.id].slice(2); if (this.tipped === 'stuck' || this.tipped === 'list') this.tip(null);
    const ring = n === 3 && a.parts.some((p) => p.of); this.voice.load(l); this.speak(ring ? w.ring : l[(n - 1) % l.length], 5.5, !herself); if (a.twice && n < 3) this.later(0.7, () => this.example());
    if (n === 2) this.later(2.4, () => { if (!this.tipped && this.marker) this.tip(save.village.dog > 1 ? 'lead2' : 'lead', 5); });
    if (herself && !d.tips.stuck) { d.tips.stuck = 1; this.later(1.2, () => { if (!this.tipped) this.tip('stuck', 6); }); }
    if (n >= 2) this.marker = this.way(a);
  }
  /** stuck in front of something for a while: she remembers what used to be there */
  nudge(dt) {
    const S = this.S, d = save.village, w = words(); if (this.fin.on) return;
    if (S.z < 28.5 && !d.crossed) { d.crossed = true; }
    const zones = [['rubble', !d.crossed && Math.abs(S.x) < 5 && S.z > 31 && S.z < 37, 5], ['gap', !d.done.bridge && Math.abs(S.x) < 2.5 && S.z > 1.8 && S.z < 7, 7], ['tower', d.done.bridge && !d.done.far && Math.hypot(S.x - 25, S.z + 44) < 6.5 && S.y < 3, 6], ['tea', d.done.bridge && !d.done.fish && Math.abs(S.x + 1.2) < 1.6 && S.z > 8.6 && S.z < 19 && S.y < 2, 30]];
    for (const [id, here, secs] of zones) { const z = (this.zone[id] ||= { t: 0, n: 0 }); z.t = here ? z.t + dt : Math.max(0, z.t - dt * 0.5); if (z.t > secs * (1 + z.n * 5) && !this.voiceEnd) { z.n++; z.t = 0; this.speak(w.nudge[id], 5); if ((id === 'rubble' || id === 'gap') && z.n > 1) this.later(4, () => this.tip(id === 'rubble' ? 'wheel' : 'raise', 6)); } }
    if (S.wall && S.wall.top - S.y > 0.5 && S.wall.top - S.y < 1.2 && !d.tips.climb && S.push > 0.02) { d.tips.climb = 1; this.tip('climb', 4); }
    const at_ = this.atPost() && !S.up; if (at_ && this.tipped !== 'knob') this.tip('knob'); else if (!at_ && this.tipped === 'knob') this.tip(null);
    const l = !S.up && !at_ && !this.lost.seen && this.lost.near(); if (l && this.tipped !== 'pick') this.tip('pick'); else if (!l && this.tipped === 'pick') this.tip(null);
    const a = S.asks[this.ask]; if (a && !a.done && !this.guide.on && this.t - (this.askedAt || 0) > 75 && !d.tips.stuck && !this.tipped) { d.tips.stuck = 1; this.tip('stuck', 7); }
  }

  /* what is heard ------------------------------------------------------------------------------------------- */
  listen(dt) {
    const g = this.g, S = this.S, h = S.tau / HOUR + 6, u = smooth(0.1, 0.9, this.e), day = smooth(5.8, 7.2, h) * smooth(20.4, 18.8, h);
    if ((this.hear_ = (this.hear_ || 0) - dt) < 0) {
      this.hear_ = 0.2;
      let near = 0; for (const m of this.cast.list) if (m.person) { const q = m.at(S.tau); if (!q.hide && Math.hypot(q.x - S.x, q.z - S.z) < 14) near++; }
      // what is over is only heard through the camera. Today there are birds, water and music, and nothing that could be a ghost
      const box = this.fin.on || this.alone ? 0 : clamp(1.15 - Math.hypot(S.x + 6.5, S.z + 10.4) / 24) ** 2 * (1 - 0.92 * u); this.boxed = box; g.sound.bed('beat', box * 0.20);
      g.sound.bed('crowd', u * clamp(near / 9) * 0.15 * (0.35 + 0.65 * day)); g.sound.bed('birds', lerp(0.050 * (1 - this.dusk), 0.10 * day, u)); g.sound.bed('crickets', lerp(0.05 * this.dusk, 0.10 * (1 - day), u)); g.sound.bed('gale', 0); g.sound.bed('water', 0.045 - 0.02 * u + this.dusk * 0.03);
    }
    // the day has its own sounds: the bell, the elephant, the drum on the stage
    const a = this.lastTau, b = S.tau; this.lastTau = b;
    if (b > a && b - a < 1.5) for (const [t0, t1, every, name, x, z, gain, rate] of CUES) { const p = at(t0), n0 = Math.floor((a - p) / every), n1 = Math.floor((b - p) / every); if (n1 > n0 && b >= p && b < at(t1) && u > 0.1) this.noise(name, x, z, gain * u, rate * (1 + (Math.random() - 0.5) * 0.03)); }
  }
  /** how much music there is: less next to the loudspeaker on the square, and none for the last chapter, which has its own */
  tune() { return this.fin.on || this.g.reel || this.g.filming ? {} : { tune: 1 - clamp(this.boxed || 0), full: this.e }; }
  /** a sound with a place. Dry: a bark with an echo is a bark in an empty house */
  noise(name, x, z, gain, rate = 1, wet = 0.4) { wet = Math.min(wet, 0.10); const S = this.S, d = Math.hypot(x - S.x, z - S.z); this.g.sound.play(name, { gain: gain / (1 + d * 0.045), rate, pan: clamp(Math.sin(Math.atan2(x - S.x, S.z - z) - S.yaw), -0.8, 0.8), wet }); }
  event(e) {
    const g = this.g, S = this.S, P = g.sound, w = words();
    if (e.type === 'step') { const wood = /rope|ladder|cart|ferry/.test(S.stands?.held || '') || /tea|stage|tower|dress/.test(S.stands?.id || '') && S.y > 2; if (e.wet) { this.ripples.push({ x: e.x, z: e.z, age: 0, k: 0.42 }); P.play('plop', { gain: 0.08 + Math.random() * 0.03, rate: 1.3 + Math.random() * 0.5, pan: S.foot ? 0.15 : -0.15 }); } else P.play(wood ? 'wood' : 'tock', { gain: wood ? 0.09 : 0.055, rate: (wood ? 0.8 : 0.62) + Math.random() * 0.12, pan: S.foot ? 0.12 : -0.12 }); }
    if (e.type === 'land') { P.play(e.wet ? 'splash' : 'thump', { gain: clamp(e.hard / 16) * 0.5, rate: 1.1 }); g.shake = clamp(e.hard / 12); if (e.wet) this.ripples.push({ x: S.x, z: S.z, age: 0, k: 1.3 }); }
    if (e.type === 'splash') { P.play('splash', { gain: 0.6 }); g.lids = 1; g.lidsTo = 0; g.lidSpeed = 2; this.speak(w.splash, 1.6, true); }
    if (e.type === 'deep' && !this.voiceEnd) { this.hud.hint(w.deep); this.later(1.4, () => { if (!this.tipped) this.hud.hint(''); }); }
    if (e.type === 'climb') P.play('swish', { gain: 0.12, rate: 0.7 });
    if (e.type === 'door') { if (e.inside) { this.unbar(); this.hud.hint(w.unbar); } else { P.play('wood', { gain: 0.35, rate: 0.6 }); this.hud.hint(w.barred); this.rattle = this.t; if (!this.voiceEnd && !this.fin.on) this.later(0.9, () => this.speak(w.nudge.home, 5)); } this.later(1.8, () => { if (!this.tipped) this.hud.hint(''); }); }
  }
  /** her gate */
  unbar(quiet = false) { const S = this.S, l = S.now.all.filter((s) => s.door === 'gate'); if (l.length) S.now.drop(l); this.openAt = quiet ? -9 : this.t; if (!quiet) { save.village.gate = true; keep(); this.g.sound.play('wood', { gain: 0.5, rate: 0.5, wet: 0.5 }); this.g.sound.play('thump', { gain: 0.3, rate: 0.8, wet: 0.5 }); } }

  /* the notebook --------------------------------------------------------------------------------------------- */
  key(k) {
    const g = this.g;
    if (g.state === 'village' && this.reading) { if (['escape', 'enter', ' ', 'f', 'e'].includes(k)) this.hud.mailTap(); return true; }
    if (g.state === 'village') { if (k === 'escape' || k === 'p') { this.pauseNow(); return true; } if (k === 'm') { this.pauseNow('map'); return true; } if (k === 'g') { this.pauseNow('chat'); return true; } if (k === 'tab') { this.flip(1); return true; } if (k === 'h') { this.askHer(); return true; } if (k === 'v') { this.pose.start(); return true; } if (k === 'x') { this.twice(); return true; } if (k === 'f' || k === 'c') { this.S.up ? this.lower() : this.raise(); return true; } if (k === 'r') { this.S.still = false; return true; } return false; }
    if (g.state === 'paused' && (k === 'escape' || k === 'p' || k === 'm' || k === 'g') && !$('.sheet')) { this.resume(); return true; }
    return false;
  }
  pauseNow(page = null) {
    const g = this.g, S = this.S; if (!S || g.state !== 'village') return;
    this.voice.hush(); g.sound.mum(); this.voiceEnd = 0; this.saying = false; this.hud.say(''); this.remember(); g.state = 'paused'; g.look.on = false; g.look.stop(); g.look.unlock(); S.up = false; this.winds = 0; this.hud.finder.style.opacity = '0'; this.hud.bubbles([]); this.hud.posing(false); this.hud.layer(0);
    notebook(this, page);
  }
  resume() { const g = this.g; if (g.state !== 'paused' || !this.S) return; g.hud.clearScreen(); g.state = 'village'; g.look.on = true; g.look.lock(); this.hud.key = null; this.hud.e = null; if (this.fin.on) this.fin.slip(); else if (this.hud.now) this.show(this.ask); }
  restart() { save.village = { ...this.blank(), told: true, ends: save.village.ends }; keep(); this.leave(); this.open(); }

  /* pictures ------------------------------------------------------------------------------------------------- */
  camera() {
    const S = this.S, g = this.g, calm = save.set.calm, w = S.stride / 0.86 * Math.PI, b = calm ? 0 : this.bob || 0, sh = calm ? 0 : g.shake || 0, c = this.t, r = S.stands?.rope && !calm ? Math.sin(c * 2.1) * 0.035 : 0;
    return { eye: [S.x, S.y + EYE + Math.sin(w) * 0.034 * b + (calm ? 0 : Math.sin(c * 0.8) * 0.006), S.z], yaw: S.yaw, pitch: S.pitch + Math.sin(c * 47) * sh * 0.006, roll: r + (S.foot ? 1 : -1) * Math.sin(w) * 0.002 * b, hfov: S.hfov, bob: 0 };
  }
  /** where a place is on the screen, in hundredths from the upper left. null if it is behind you */
  spotOn(x, y, z) { const S = this.S, c = S.camera(), a = x - c.x, b = y - c.y, d = z - c.z, f = a * c.f[0] + b * c.f[1] + d * c.f[2]; if (f < 0.2) return null; return { x: 50 + 50 * (a * c.r[0] + d * c.r[2]) / (f * S.tx), y: 50 - 50 * (a * c.u[0] + b * c.u[1] + d * c.u[2]) / (f * S.ty), d: f }; }
  /** what they are called, as far as she remembers */
  names() { const N = words().names; return this.lost?.has('rattle') ? { ...N, tot: words().tot } : N; }
  /** nobody stands right in front of your nose. airy: you are walking about among them, so they give way a little earlier, and in a crowd a good deal earlier; whoever is talking to you hardly does */
  close(p, r = 0.34) { const S = this.from || this.S, d = Math.hypot(p.x - S.x, p.z - S.z), y = Math.abs((p.y || 0) + 0.9 - S.y - 1); return y > 2.4 + r ? 1 : clamp((d - 0.26 - r * 1.05) / (0.45 + (p.line ? 0.4 : 0.75) * (p.line ? Math.min(1, this.airy || 0) : this.airy || 0))); }
  /** somebody or something as it is drawn: p is where, time decides how it stands */
  figure(m, p, lift, o = {}) {
    const R = this.g.R, t = o.time ?? this.t, q = { x: p.x, y: p.y - lift, z: p.z, yaw: p.yaw || 0, tilt: p.roll || 0, scale: (m.k || 1) * (p.k || 1), phase: m.phase ??= (m.id.length * 1.7 + m.id.charCodeAt(0)) % 6.28 };
    if (m.kit) return { kit: true, item: { ...q, y: p.y + (p.up || 0), mesh: this.stock[p.kit || m.kit], scale: 1, held: o.held || 0, flash: o.flash || 0, nod: p.lean ? -0.41 : p.flat ? Math.PI / 2 : 0, age: 0, lit: o.lamps } };
    const mesh = R.meshes[m.id === 'dog' ? (p.walk ? (Math.floor(t * 6) % 2 ? 'puprun' : 'puprun2') : p.do === 'sit' ? 'pupsit' : m.mesh) : p.mesh || m.mesh]; if (!mesh) return null;
    const calm = o.held ? o.life || 0 : 1, live = calm * Math.sin(t * 1.7 + m.phase), D = p.do;
    if (D === 'up') q.nod = -0.30; else if (D === 'wave') { q.tilt = 0.055 * Math.sin(t * 7.5) * calm; q.y += 0.02 * Math.abs(Math.sin(t * 7.5)) * calm; } else if (D === 'push') { q.nod = 0.30; q.x += Math.sin(q.yaw) * 0.04 * Math.sin(t * 9 + m.phase) * calm; } else if (D === 'hide') { q.nod = 0.20; q.yaw += Math.max(0, Math.sin(t * 2.1)) * 0.9 * Math.sign(Math.sin(t * 0.9)) * calm; } else if (D === 'read') q.nod = 0.14; else if (D === 'dare') { q.nod = 0.10 + 0.10 * Math.sin(t * 5) * calm; } else if (D === 'peer' || D === 'count') q.nod = D === 'peer' ? 0.42 : 0.16; else if (D === 'jump' || D === 'laugh') q.y += Math.abs(Math.sin(t * 7 + m.phase)) * 0.14 * calm; else if (D === 'ouch') q.nod = 0.35; else if (D === 'ring') q.nod = 0.16 * Math.sin(t * 2.6) * calm; else if (D === 'sing' || D === 'play') { q.tilt = 0.07 * Math.sin(t * 2.2 + m.phase) * calm; q.yaw += 0.18 * Math.sin(t * 1.1) * calm; } else if (D === 'busy' || D === 'lamp') q.yaw += 0.16 * Math.sin(t * 3) * calm; else if (D === 'call') { q.nod = -0.08 + 0.07 * Math.sin(t * 3.2) * calm; } else if (D === 'peck') q.nod = 0.55 * (0.5 + 0.5 * Math.sin(t * 13)); else if (D === 'graze') q.nod = 0.16; else if (D === 'drink') q.nod = 0.08 + 0.05 * Math.sin(t * 1.6) * calm; else if (D === 'plant') q.nod = 0.12; else if (D === 'nap') q.tilt = 0.03 * Math.sin(t * 1.1) * calm; else if (D === 'bow') q.nod = 0.24;
    if (p.tip) q.nod = (q.nod || 0) + p.tip; if (p.up) q.y += p.up;
    return { item: { ...q, mesh, color: paint(m.color), squash: 1 + (p.still ? live * 0.012 : 0), base: D === 'nap' || D === 'swim' ? 0 : Math.min(0.9, (m.w || 0.34) * 1.35), wide: 1.2, hot: o.held ? 0.16 * o.held : 0, flash: o.flash || 0, excite: 0, fade: o.solid || m.big && this.S.stands?.held === m.id ? 1 : this.close(p, m.id === 'elephant' ? 1.05 : undefined) } };
  }
  /** what was here at this hour */
  then(paper = false) {
    const S = this.S, g = this.g, h = S.tau / HOUR + 6, lift = WATER.then, things = [], kit = [], dots = [], ripples = [], time = this.t;
    const p = clamp((h - 5.6) / 13.7), elv = Math.sin(Math.PI * p) * 1.02 - (h > 19.3 ? (h - 19.3) * 0.2 : 0), az = (92 + 176 * p) * DEG, sky = skyAt('sat', table(LIGHT, h), { azimuth: 0.9 });
    sky.uSunDir = norm3([Math.sin(az) * Math.cos(elv), Math.max(-0.15, Math.sin(elv)), -Math.cos(az) * Math.cos(elv)]);
    const lamps = smooth(18.4, 20.0, h) + smooth(6.6, 6.0, h) * 0.4;
    for (const m of this.cast.list) {
      if (!m.mesh && !m.kit) continue; let q = S.swap?.[m.id] || m.at(S.tau); if (q.hide || m.id === 'arch' || m.id === 'bridge') continue;
      if (paper && m.id === 'brother' && h > 17.1 && h < 17.8) q = { ...q, mesh: 'blink' };      // he always did
      if (m.id === 'girl' && this.notice > 0.02 && !q.walk) { const k = smooth(0, 1, this.notice); q = { ...q, yaw: (q.yaw || 0) + wrap(Math.atan2(S.x - q.x, S.z - q.z) - (q.yaw || 0)) * k, mesh: k > 0.6 ? 'girlwave' : q.mesh, do: k > 0.6 ? 'wave' : q.do }; }
      if (m.id === 'goose') q = this.sour(q) || q;
      const f = this.figure(m, q, lift, { lamps }); if (!f) continue; if (q.fade !== undefined) f.item.fade *= q.fade; if (f.item.fade <= 0) continue; (f.kit ? kit : things).push(f.item);
      if (q.do === 'swim') { const a = (S.tau % 0.9); ripples.push({ x: q.x, z: q.z, age: a, k: 1.0 }, { x: q.x, z: q.z, age: a + 0.9, k: 0.8 }); }
    }
    if (h > 19.6) { const a = MOON.turn * DEG, d = MOON.far; things.push({ mesh: g.R.meshes.moon, x: S.x + Math.sin(a) * d, y: MOON.up - lift, z: S.z - Math.cos(a) * d, yaw: Math.atan2(-Math.sin(a), Math.cos(a)), scale: 9, color: LIN.yellow, squash: 1, base: 0, hot: 0.2, phase: 1 }); }
    const supper = smooth(18.5, 18.9, h) * smooth(20.7, 20.4, h); if (supper > 0.02) dots.push({ x: TABLE[0], y: 2.75 - lift, z: TABLE[1], size: 5.2, color: [1, 0.70, 0.36], alpha: 0.42 * supper }, { x: TABLE[0], y: 2.95 - lift, z: TABLE[1], size: 0.55, color: [1, 0.86, 0.55], alpha: 0.9 * supper });
    for (const [x, z, a, b] of LAMPLIT) { const k = smooth(a, a + 0.3, h) * smooth(b, b - 0.2, h); if (k < 0.02 || Math.hypot(x - S.x, z - S.z) > 11) continue; dots.push({ x, y: 3.0 - lift, z, size: 4.4, color: [1, 0.72, 0.38], alpha: 0.36 * k }, { x, y: 3.05 - lift, z, size: 0.5, color: [1, 0.88, 0.58], alpha: 0.9 * k }); }
    const cook = Math.max(smooth(16.6, 17.6, h) * smooth(20.2, 19.2, h), smooth(6.0, 6.2, h) * smooth(8.0, 7.2, h) * 0.7, smooth(10.8, 11.3, h) * smooth(12.8, 12.2, h) * 0.6); if (cook > 0.03) { const night = clamp(lamps), c = [lerp(0.80, 0.16, night), lerp(0.74, 0.15, night), lerp(0.74, 0.26, night)]; for (const [x, y, z, o] of FIRES) for (let i = 0; i < 7; i++) { const k = (time * 0.055 + i / 7 + o) % 1; dots.push({ x: x + k * 2.2 + 0.25 * Math.sin(k * 9 + o * 7), y: y + k * 5.6 - lift, z: z - k * 1.1, size: 0.7 + k * 3.2, color: c, alpha: 0.42 * cook * Math.min(1, k * 7) * (1 - k) ** 1.1, smoke: true }); } }
    if (lamps > 0.05) { for (const [x, z, turn] of LAMPS) dots.push({ x: x + Math.sin(turn * DEG) * 0.55, y: LANE + 2.6 - lift, z: z + Math.cos(turn * DEG) * 0.55, size: 1.1, color: [1, 0.72, 0.34], alpha: 0.30 * lamps }); for (let i = 0; i < 26; i++) dots.push({ x: Math.sin(i * 2.4) * (6 + i) + Math.sin(time * 0.4 + i), y: 1.2 + Math.sin(time * 0.7 + i * 1.3) * 0.6 + (i % 5) * 0.4, z: -12 + Math.cos(i * 2.4) * (6 + i), size: 0.05, color: [1, 0.9, 0.45], alpha: (0.5 + 0.5 * Math.sin(time * 2 + i)) * lamps }); }
    return { time, sky, things, kit, dots, ripples, cloudSet: 1, cloudDrift: (S.tau / DAY) * 0.12, lift, age: 0, lamps: clamp(lamps), flow: 0.5, lens: {} };
  }
  /** what is here today, what the last photograph has brought along, and what others are holding on to */
  now(o = {}) {
    const S = this.S, g = this.g, M = g.R.meshes, lift = S.water, L = this.alive, own = S.asks.filter((a) => !a.by), n = own.filter((a) => a.done).length / own.length; this.late = damp(this.late ?? n, n, 0.4, 0.016);
    const l = lerp(lerp(0.32, 0.72, this.late), 1.04, this.dusk), sky = skyAt('thu', l, { azimuth: lerp(52, -64, Math.max(this.late, this.dusk)) * DEG, haze: lerp(0.40, 0.24, this.late) }), things = [], kit = [], dots = [], fresh = clamp(1 - (this.t - (this.bornAt ?? -9)) / 0.9);
    this.from = o.from || null; this.airy = o.live ? 1 + clamp((this.S.held.filter((h) => h.m.person && Math.hypot(h.p.x - this.S.x, h.p.z - this.S.z) < 4.5).length - 2) / 3) * 1.6 : 0; this.but = o.but || null; this.skip = o.between ? (q, r = 0.75) => between(q, o.between, r) : null;      // nobody walks into a portrait
    const put = (h, held, flash) => { if (h === this.but || h === L.away || this.skip?.(h.life || h.p)) return; const q = L.pose(h), stays = h.kept && !this.fin.on, f = this.figure(h.m, { ...(q || h.p), still: true }, lift, { held, flash, time: q || (stays && !h.p.walk) ? this.t : h.tau, life: q ? h.life.k : stays ? 1 : 0, lamps: h.kept ? 0.4 : 0 }); if (!f) return; if (h.m.floats) f.item.y = lift; if (h.show !== undefined) { if (h.show < 0.02) return; f.item.fade = (f.item.fade ?? 1) * h.show; f.item.scale = (f.item.scale ?? 1) * h.grow; } (f.kit ? kit : things).push(f.item); if (!f.kit && h.air === undefined) { const y = S.now.floor(h.p.x, h.p.z, h.p.y + 0.1); h.air = y < -5 ? 0 : h.p.y - y; } if (!f.kit && (held > 0.6 || h.air > 0.12)) things.push({ mesh: M.print, x: h.p.x, y: h.p.y - lift + 0.012, z: h.p.z, yaw: h.p.yaw || 0, scale: 0.42 + (h.m.w || 0.3) * 0.5, color: LIN.white, squash: 1, base: 0 }); };
    for (const h of S.held) put(h, 1, h.born > S.time - 0.01 || fresh > 0 ? fresh * 0.9 : 0);
    for (const h of S.kept) put(h, 0.35, h.born && this.t - (this.bornAt ?? -9) < 0.9 && h.born >= (S.lastBorn ?? 1e9) ? fresh * 0.9 : 0);
    L.draw(things, kit, dots, lift); if (!o.me) this.chat.draw(dots, lift); if (o.live) this.guide.draw(kit, lift);
    if (o.me) things.push({ mesh: M[o.me], x: S.x, y: S.y - lift, z: S.z, yaw: o.facing ? Math.atan2(o.facing[0] - S.x, o.facing[2] - S.z) : Math.PI - S.yaw, scale: 1.02, color: YELLOW, squash: 1, base: 0.46, wide: 1.2, phase: 0.4 });
    // her gate: two halves, sixty years old
    const op = this.openAt === undefined ? 0 : easeOut(clamp((this.t - this.openAt) / 1.1)), k = this.rattle && this.t - this.rattle < 0.4 ? Math.sin((this.t - this.rattle) * 60) * 0.012 : 0;
    kit.push({ mesh: this.stock.leaf, x: GATE.x - GATE.w, y: GATE.y, z: GATE.z, yaw: -op * 1.75 + k }, { mesh: this.stock.leaf, x: GATE.x + GATE.w, y: GATE.y, z: GATE.z, yaw: Math.PI + op * 1.75 + k }, { mesh: this.stock.gauge, x: 3.0, y: 0.75, z: 4.1, yaw: 0.2, age: 0 });
    { const off = this.offAt === undefined ? (S.know.tin ? 1 : 0) : easeOut(clamp((this.t - this.offAt) / 0.7)); kit.push({ mesh: this.stock.knob, x: POST.x + off * 0.02, y: POST.y - off * 0.16, z: POST.z + off * 0.34, yaw: off * 2.4, nod: off * 1.2 }); if (S.know.hide) { if (off > 0.3 && this.t - (this.offAt ?? -99) < 2.6) kit.push({ mesh: this.stock.coins, x: POST.x, y: POST.y + 0.01, z: POST.z, yaw: 0.4, scale: 1.5, held: 0.4 }); if (!S.know.tin) dots.push({ x: POST.x - 0.06, y: POST.y + 0.27 - lift, z: POST.z + 0.05, size: 0.018 + 0.006 * Math.sin(this.t * 4), color: [1, 0.86, 0.45], alpha: 0.6 + 0.35 * Math.sin(this.t * 4) }); } }
    this.folk.draw(things, lift); this.dog.draw(things, lift, kit); this.pose.draw(things, lift); this.birds.draw(things, lift); this.fin.draw(things, kit, dots, lift); this.lost.draw(kit, dots, lift);
    // the pear tree, in flower, and what it lets go
    if (S.know.pear) {
      const [x, z] = PEAR, y0 = Math.max(lift, S.now.floor(x + 0.6, z, 1.4)), E = this.from || S, d = Math.hypot(E.x - x, E.z - z), t = this.t; kit.push({ mesh: this.stock.peartree, x, y: y0 - 0.05, z, yaw: 0.6, scale: 1, age: 0, lit: 0.35 * this.dusk, fade: d < 2.4 ? 0.35 + 0.65 * clamp((d - 1.0) / 1.4) : 1 }, { mesh: this.stock.petals, x, y: y0 + 0.012, z, yaw: 0.2, age: 0 });
      if (d < 40) for (let i = 0; i < 48; i++) { const u = (t * (0.055 + 0.02 * ((i * 0.37) % 1)) + i * 0.618) % 1, a = i * 2.4, r = 0.4 + 1.9 * ((i * 0.37) % 1), w = t * 0.9 + i * 1.7; dots.push({ x: x + Math.sin(a) * r + 0.35 * Math.sin(w) + u * 1.3, y: y0 + 3.9 * (1 - u) + 0.06 * Math.sin(w * 2.3) - lift, z: z + Math.cos(a) * r + 0.3 * Math.cos(w * 0.8) - u * 0.5, size: 0.030, color: [1, 0.98, 0.99], alpha: 0.9 * smooth(0, 0.06, u) * smooth(1, 0.94, u), smoke: true }); }
    }
    // lotus on the water, and more of it wherever a photograph has been taken
    for (const [x, z, s] of PADS) kit.push({ mesh: this.stock.pads, x, y: lift, z, yaw: x, scale: s, age: 0.35 });
    for (const a of S.asks) { const k = this.glow[a.id]; if (!k) continue; for (let i = 0; i < 7; i++) { const u = clamp(k * 2.2 - i * 0.17); if (u <= 0) continue; const an = i * 2.4 + a.i, r = a.spot[2] * (0.30 + 0.62 * ((i * 0.618 + a.i * 0.37) % 1)), x = a.spot[0] + Math.sin(an) * r, z = a.spot[1] + Math.cos(an) * r; const y = S.now.floor(x, z, lift + 0.02); if (y > lift - 0.01 || y < -50) continue; kit.push({ mesh: this.stock.bloom, x, y: lift + Math.sin(this.t * 0.9 + i * 2 + a.i) * 0.006, z, yaw: an + Math.sin(this.t * 0.2 + i) * 0.2, scale: easeOut(u) * (0.85 + 0.5 * ((i * 0.37) % 1)), age: 0 }); } }
    // and the life in the streets, stall by stall
    for (const q of this.pieces) { let u = 0; for (const a of S.asks) { const k = this.glow[a.id]; if (!k) continue; const d = Math.hypot(q.x - a.spot[0], q.z - a.spot[1]) / (a.spot[2] * 1.15); if (d < 1) u = Math.max(u, clamp(k * 2.1 - d * 1.1)); } if (u > 0) { const fade = q.floats ? 1 : this.close({ x: q.x, y: q.y, z: q.z }, 0.5); if (fade > 0) kit.push({ mesh: q.mesh, x: q.x, y: q.floats ? lift - 0.02 : q.y, z: q.z, yaw: q.yaw, scale: u < 1 ? 1 + 1.9 * (u - 1) ** 3 + 0.9 * (u - 1) ** 2 : 1, age: 0, fade, lit: 0.25 + 0.75 * this.dusk }); } }
    const spots = S.asks.filter((a) => this.glow[a.id]).map((a) => [a.spot[0], a.spot[1], a.spot[2], easeOut(this.glow[a.id])]);
    this.from = this.but = this.skip = null; this.airy = 0;
    return { time: this.t, sky, things: things.filter((q) => !(q.fade <= 0)), kit, dots, ripples: this.ripples, cloudSet: 0, cloudDrift: (this.t * 0.0004) % 1, lift, age: 1, mist: [34, 170], lamps: this.dusk * 0.5, glass: 0.10, spots, lens: {} };
  }
  draw() {
    const g = this.g, S = this.S; if (!S) return;
    if (this.fin.paint()) return;
    const up = this.e > 0.02 && g.state === 'village';
    this.V.render(this.camera(), this.now({ live: true }), up ? this.then() : null, this.rect(), { gray: 0, fish: 0, edge: 0, blur: g.lens.blur, flash: g.lens.flash * (up ? 0.75 : 0.35), dim: g.lens.dim, blink: g.lids, warm: 0, vignette: 0.16 + 0.18 * this.e });
  }
}
/** sounds that belong to an hour: from, to, every so many seconds, which, where, how loud, how high */
const CUES = [[6, 6.35, 2.1, 'toll', 25, -44, 1.0, 1], [12, 12.6, 2.1, 'toll', 25, -44, 1.0, 1], [6.6, 7.4, 4.1, 'trumpet', 0, 48, 0.4, 1], [9.2, 9.75, 1.5, 'trumpet', 0, 4, 0.5, 1], [13.9, 14.3, 2.6, 'trumpet', -30, -6, 0.4, 1.1], [15.0, 15.85, 0.9, 'drum', 9, -30, 0.35, 1.3], [20.24, 20.3, 0.5, 'splash', 3, 0, 0.9, 0.9], [20.3, 22, 1.05, 'drum', 0, -34, 0.4, 1], [20.35, 22, 4.2, 'erhu', -5, -29, 0.45, 1], [6.1, 14, 5.6, 'erhu', -1.9, 9.3, 0.30, 0.9], [7.2, 19, 7.3, 'honk', 0, 0, 0.12, 1], [6.5, 18.6, 9.7, 'quack', -14, 0, 0.16, 1], [6.1, 17.9, 8.3, 'cluck', -14.5, -22.5, 0.20, 1], [6.3, 17.6, 11.9, 'cluck', 14.2, 21.4, 0.20, 1.08], [7, 18, 23, 'moo', -57, -33, 0.7, 1]];
/** chimneys, and when somebody is cooking under them */
const FIRES = [[-31.2, 7.6, -22.6, 0], [-19.6, 5.6, -28.6, 0.7], [17.2, 5.7, -14.6, 0.3], [-19.0, 8.2, 14.6, 0.5], [33.6, 5.7, 14.4, 0.9], [17.4, 5.6, 31.6, 0.2], [-34.6, 5.6, 45.2, 0.6], [-88, 5.2, -46, 0.4], [92, 5.2, -52, 0.8], [104, 5.2, 34, 0.1]];
