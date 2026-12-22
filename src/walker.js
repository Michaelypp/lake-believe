// On foot: one place on the lake, its slip of wanted photographs, and the door that leads on.
import { Walk, EYE, wrap } from './core/walk.js';
import { LEVELS, levelFor } from './core/levels.js';
import { KINDS } from './core/kinds.js';
import { wild, sameLevel, recreate, forget, study, likeness, note, encode, ENOUGH } from './core/same.js';
import { Rng } from './core/rng.js';
import { MESH_INFO } from './gfx/meshes.js';
import { skyAt } from './gfx/sky.js';
import { clamp, damp, lerp, smooth } from './gfx/math.js';
import { LIN } from './stage.js';
import { WalkHud } from './ui/slip.js';
import { T, lang, caption, thingName, kindName } from './ui/i18n.js';
import { save, keep, see } from './save.js';

const DEG = Math.PI / 180;
const LIMIT = 180;                          // seconds, for the third star

export class Walker {
  constructor(g, hud) { this.g = g; this.hud = hud || new WalkHud(g.hud, g); this.sim = null; this.i = 0; this.fake = { placed: true, sunk: 0, slots: [], angle: () => 0, fov: 1, W: null }; }

  /* coming and going --------------------------------------------------------------------- */
  /** the card before a place: its name, what is wanted, eyes still shut */
  async enter(i) {
    const g = this.g, k = g.go();
    g.look.on = false; g.look.unlock();
    await g.shut();
    if (k !== g.token) return;
    this.i = i; this.world = { level: i }; this.level = levelFor(i, lang.id);
    this.build();
    g.state = 'card';
    g.screens.place(this, () => { if (g.state === 'card' && k === g.token) this.begin(); });
  }

  /** wandering: nothing is wanted and nothing sets, but everything still changes */
  async wander() {
    const g = this.g, k = g.go(), known = Object.keys(KINDS).filter((x) => KINDS[x].tier >= 0 && (KINDS[x].tier === 0 || save.seenKinds[x]));
    await g.shut();
    if (k !== g.token) return;
    this.i = -1; this.world = { seed: Math.floor(Math.random() * 1e6) };
    const fresh = new Rng(this.world.seed).shuffle(Object.keys(KINDS).filter((x) => KINDS[x].tier > 0 && !known.includes(x))).slice(0, 3);      // and a few that nobody has seen yet
    this.level = { ...wild(this.world.seed), free: true, pool: [...new Set([...known, 'cat', 'whale', 'elephant', 'rabbit', 'flamingo', 'moon'])].map((x) => [x, 1]).concat(fresh.map((x) => [x, 1.4])) };
    this.build();
    g.mode = 'stroll'; g.state = 'stroll'; g.strollState = { t: 0.62 };
    g.look.stop(); g.look.feet(true); g.look.on = true; g.look.pitch = 0; g.look.flip = 1; g.look.wantLock = false; g.hud.canvas.style.cursor = 'grab';
    this.hud.show(this, () => g.pause());
    g.screens.stroll(g.strollState);
    this.say(g.look.touch ? T().ui.walkTouch : T().ui.strollHint, 4);
    g.open(700);
  }

  /** a photograph of nothing in particular; what is on it stays, as always */
  keepsake() {
    const g = this.g, S = this.sim, code = this.code(), canvas = this.capture(), v = S.shoot().list.filter((o) => !o.prop && KINDS[o.kind]);
    return { code, canvas, shot: { list: v.map((o) => ({ kind: o.kind, color: o.color, angle: clamp(o.X / 2, -0.5, 0.5), air: o.t.air, points: o.t.points })), result: { total: 0, lines: 0, pts: 0, mult: 1 } } };
  }

  /** somebody's photograph, to be taken again. how: { day } for the one everybody gets today, { code } for one from a link */
  async same(d, how = {}) {
    const g = this.g, k = g.go();
    g.look.on = false; g.look.unlock();
    await g.shut();
    if (k !== g.token) return;
    if (typeof d === 'function') d = d();                       // today's takes a moment to find, better with the eyes shut
    this.i = -1; this.how = how; this.from = d; this.world = d.world; this.level = sameLevel(d);
    this.build();
    recreate(this.sim, d);
    for (const s of this.sim.spots) if (s.t) { const v = g.stage.view(s.t); v.born = -9; v.age = 9; s.t.phase = 3.2 - g.stage.time; }      // everybody holds still for a moment
    const view = study(this.sim);
    this.wanted = { ...this.develop(this.capture()), view };
    forget(this.sim, view, [g.aspect, g.baseFov]);
    g.state = 'card';
    g.screens.same(this, () => { if (g.state === 'card' && k === g.token) this.begin(); });
  }

  build() {
    const g = this.g, L = this.level, [theme, t0, , az] = L.sky;
    g.titleLake = null; g.lake = null; g.view = null; g.week = null; g.tut = null; g.live = null; g.mode = 'walk'; g.stage.clear();
    g.skyName = theme === 'fog' ? 'mon' : theme; g.azimuth = az * DEG; g.skyBase = 0; g.sunset = 0; g.cloudSet = (this.world.level ?? this.world.seed) % 2;
    g.fx = { ...g.weatherFx(L.fog ? 'fog' : 'clear'), haze: L.fog ? 1 : 0, roll: L.upside ? Math.PI : 0 };
    g.roll = g.fx.roll; g.skyT = t0; g.pitch0 = 0;
    g.sound.setMood(L.night ? 'sun' : g.skyName); g.sound.bed('rain', 0); g.sound.bed('gale', L.fog ? 0.05 : 0);
    this.photos = L.asks.map(() => null); this.last = null; this.best = null; this.like = null; this.tries = []; this.secs = 0; this.told = {}; this.idle = 0; this.helped = 0;
    g.walker = this;
    this.sim = new Walk(L, { rng: new Rng((Math.random() * 1e9) | 0), info: MESH_INFO, aspect: g.aspect || 1.7, hfov: g.baseFov || 76 * DEG, sun: this.sunNow() });
    g.body('walk');
  }

  sunNow() { const g = this.g, s = skyAt(g.skyName, g.skyT, { azimuth: g.azimuth }), d = s.uSunDir; return { az: Math.atan2(d[0], -d[2]), el: Math.asin(d[1]), size: s.uSunSize }; }

  begin() {
    const g = this.g, L = this.level, u = T().ui;
    g.look.lock(); g.hud.clearScreen();
    g.state = 'walk'; g.look.stop(); g.look.feet(true); g.look.on = true; g.look.pitch = 0; g.look.flip = L.upside ? -1 : 1;
    g.hud.canvas.style.cursor = '';
    this.hud.show(this, () => g.pause());
    g.open(700);
    if (this.i === 2 && !save.zoomTold) { const S = this.sim; setTimeout(() => { if (this.sim === S && !save.zoomTold && g.state === 'walk') { this.say(g.look.touch ? u.zoomTouch : u.zoomHint, 5); save.zoomTold = true; keep(); } }, 7000); }
    if (!save.walkTold) { save.walkTold = true; keep(); this.say(g.look.touch ? u.walkTouch : u.walkHint, 4.4); }
  }

  /** the lens moved: once, say what that means */
  zoomed() { if (save.zoomTold || !this.sim) return; save.zoomTold = true; keep(); this.say(T().ui.zoomRule, 4); }

  say(text, secs = 3) { this.g.hud.say(text); this.g.sayUntil = this.g.clock + secs; }

  leave() { this.hud.hide(); this.g.look.feet(false); this.sim = null; this.g.walker = null; }

  /* every frame ------------------------------------------------------------------------------ */
  tick(dt, inputDt = dt) {
    const g = this.g, S = this.sim, L = this.level, look = g.look;
    const dy = look.step(inputDt);
    if (look.waiting && g.state === 'walk') { this.waits = (this.waits || 0) + dt; if (this.waits > 0.5 && !this.asked) { this.asked = true; g.hud.say(T().ui.clickToLook); } } else { this.waits = 0; if (this.asked) { this.asked = false; g.hud.say(''); } }
    const z = damp(S.zoom || 1, look.zoom, 16, dt);
    S.zoomTo(Math.abs(z - look.zoom) < 0.002 ? look.zoom : z);
    S.step(dt, { yaw: S.yaw + dy, pitch: look.pitch, ...look.go() });
    this.secs += dt;
    const u = smooth(0, 1, clamp(S.time / 260));
    g.skyT = L.free ? damp(g.skyT, g.strollState.t, 5, dt) : lerp(L.sky[1], L.sky[2], u);
    S.sun = this.sunNow();
    for (const e of S.drain()) this.event(e);
    g.stage.update(dt, this.fakeLake());
    for (const s of S.spots) if (s.t) { const v = g.stage.view(s.t); v.pin = damp(v.pin || 0, s.t.pinned ? 1 : 0, 11, dt); }
    g.lens.blur = damp(g.lens.blur, save.set.calm ? 0 : clamp(-dy / Math.max(dt, 0.001) * 0.008, -0.05, 0.05), 18, dt);
    this.bob = damp(this.bob || 0, clamp((S.pace || 0) / 2.9) * (Math.hypot(S.vx, S.vz) > 0.2 ? 1 : 0), 7, dt);
    // what would count if you pressed now
    const ready = S.ready(), ids = ready.map((r) => r.ask.i).join();
    if (ids !== this.ids) { if (ready.length > (this.ids ? this.ids.split(',').length : 0)) g.sound.play('tick', { gain: 0.22, rate: 1.5 }); this.ids = ids; }
    this.hud.now(ready);
    this.hud.thread(ready.length || (L.story && !this.warm && this.since < 40) || (L.saying && !this.warm) ? null : S.almost());      // in the album it takes a while, or a picture that is nearly right
    if (L.same) this.hud.alike((this.like = likeness(S.asks[0].view, S.list, S)));
    if (S.door) this.pointAtDoor();
    else if (!L.free) this.helpOut(dt);
  }
  /** nothing has worked for a while: say how it's done */
  helpOut(dt) {
    this.idle = (this.idle || 0) + dt;
    if (this.idle < 32 || this.g.sayUntil > this.g.clock) return;
    if (this.level.same) {
      const r = this.like, h = T().ui.sameHelp;
      this.say(!r || !r.right.size ? h[(this.helped || 0) % 2] : r.missing.length ? h[1] : h[2], 6);
      this.helped = (this.helped || 0) + 1; this.idle = 8;
      return;
    }
    const open = this.sim.asks.filter((a) => !a.done && this.sim.live(a)), hints = T().places[this.level.id][3];
    if (!open.length || !hints) return;
    this.say(hints[open[(this.helped || 0) % open.length].i], 6);
    this.helped = (this.helped || 0) + 1; this.idle = 8;
  }
  fakeLake() { this.fake.slots = this.sim.spots.map((s) => s.t).filter(Boolean); return this.fake; }

  camera() {
    const g = this.g, S = this.sim, c = g.clock || 0, sh = save.set.calm ? 0 : g.shake || 0, w = S.stride / 0.82 * Math.PI, b = save.set.calm ? 0 : this.bob || 0;
    return { eye: [S.x, EYE + Math.sin(w) * 0.035 * b + (save.set.calm ? 0 : Math.sin(c * 0.8) * 0.008), S.z], yaw: S.yaw, pitch: S.pitch + Math.sin(c * 47) * sh * 0.006, roll: (g.roll || 0) + Math.sin(c * 39) * sh * 0.008 + (S.foot ? 1 : -1) * Math.sin(w) * 0.0022 * b, hfov: S.hfov, bob: 0 };
  }

  things() {
    const g = this.g, S = this.sim, out = [], st = g.stage, fake = this.fakeLake(), white = LIN.white;
    const near = (m, r) => { const d = Math.hypot(m.x - S.x, m.z - S.z); m.wide = Math.atan2(r, Math.max(d, 0.3)) + 0.05; m.near = m.wide; m.dist = d; return m; };
    for (const p of S.props) out.push(near(this.prop(p), S.width(p.kind) * p.k * 0.6));
    if (S.door) out.push(near(this.prop(S.door), 1.6));
    for (const a of S.actors) out.push(near(this.actor(a), 0.8));
    for (const s of S.spots) {
      const t = s.t;
      if (!t || (!t.sees && !t.visible)) continue;
      const v = st.view(t), m = near(st.model(fake, t, v, {}), S.width(t.kind) * t.k * 0.7);
      m.hot = Math.max(m.hot || 0, (v.want || 0) * 0.5);
      out.push(m);
      if (v.pin > 0.02) { const k = Math.max(0.42, Math.min(0.95, S.width(t.kind) * t.k * 0.60)) * (0.6 + 0.4 * v.pin); out.push(near({ mesh: g.R.meshes.print, x: t.x, y: -0.03 + 0.03 * v.pin, z: t.z, yaw: t.yaw, scale: k, color: white, squash: 1, base: 0, fade: Math.min(1, v.pin * 1.4) }, 1)); }
    }
    return out.sort((a, b) => a.dist - b.dist);
  }

  /** scenery: it stays where it is, though boats rock */
  prop(p) {
    const g = this.g, t = g.stage.time, m = { mesh: g.R.meshes[p.kind], x: p.x, y: p.y, z: p.z, yaw: p.yaw, scale: p.k, color: LIN[p.color], squash: 1, phase: p.phase, base: Math.max(0.3, (p.solid || 0.5) * 1.1), rainbow: false };
    if (p.kind === 'boat') { m.y += Math.sin(t * 0.9 + p.phase) * 0.02; m.tilt = Math.sin(t * 0.7 + p.phase) * 0.018; m.base = 0; }
    if (p.kind === 'frame') m.base = 0;
    if (p.exit) { const a = clamp((this.sim.time - p.born) / 0.5), k = a < 1 ? 1 - (1 - a) ** 3 : 1; m.scale *= 0.7 + 0.3 * k; m.hot = 0.25 + 0.12 * Math.sin(t * 2.4); m.flash = 1 - k; m.base = 0.6; m.excite = 0.4; }
    return m;
  }
  actor(a) { const g = this.g, m = this.prop({ ...a, solid: 0.35 }); m.squash = 1 + Math.sin(g.stage.time * (a.walks ? 9 : 1.6)) * (a.walks ? 0.02 : 0.008); m.y += a.walks ? Math.abs(Math.sin(g.stage.time * 4.5)) * 0.05 : 0; m.flash = a.flash || 0; return m; }

  event(e) {
    const g = this.g, S = g.sound, t = e.t, o = t?.o, pan = o ? clamp(o.X, -1, 1) : 0, far = o ? 1 / (1 + o.d * 0.10) : 1, st = g.stage;
    if (e.type === 'enter' || e.type === 'back') { const v = st.view(t); v.born = st.clock; v.age = 0; st.ripple(t.x, t.z, 0.7); S.enter(t.kind, t.color, pan, 40); if (KINDS[t.kind] && see(t.kind)) { keep(); if (this.level.free && KINDS[t.kind].tier > 0) this.say(`${T().ui.newKind}${lang.id === 'zh' ? '：' : ': '}${kindName(t.kind)}`, 2.6); } return; }
    if (e.type === 'change') {                                   // behind your back, you can just about hear it
      if (e.why === 'away' && g.clock > (this.drip || 0)) { this.drip = g.clock + 0.4 + Math.random() * 0.5; const a = wrap(Math.atan2(t.x - this.sim.x, this.sim.z - t.z) - this.sim.yaw), d = Math.hypot(t.x - this.sim.x, t.z - this.sim.z); S.play('drip', { gain: 0.10 / (1 + d * 0.2), pan: clamp(Math.sin(a), -1, 1), rate: 0.75 + Math.random() * 0.5, wet: 0.7 }); }
      return;
    }
    if (e.type === 'step') { st.ripple(e.x, e.z, 0.34); S.play('plop', { gain: 0.075 + Math.random() * 0.03, rate: 1.35 + Math.random() * 0.5, pan: this.sim.foot ? 0.15 : -0.15 }); return; }
    if (e.type === 'jump' || e.type === 'splash') { if (o && o.front) { const v = st.view(t); v.x = t.x; v.z = t.z; st.ripple(t.x, t.z, 1.5); st.spray(t.x, 0, t.z, e.type === 'jump' ? 26 : 34, { up: 5, out: 2.6, size: 0.12 }); } S.play('splash', { gain: 0.5 * far, pan, rate: e.type === 'jump' ? 0.85 : 0.72, wet: 0.4 }); if (e.type === 'jump' && Math.random() < 0.3) S.play('whale', { gain: 0.10, pan, wet: 0.9 }); return; }
    if (e.type === 'shy') { S.play('swish', { gain: 0.34, pan, rate: 1.3, wet: 0.7 }); st.spray(t.x, 0.9, t.z, 16, { color: [0.9, 0.95, 1], up: 2.4 }); return; }
    if (e.type === 'breed') { S.play('plop', { gain: 0.22, pan }); return; }
    if (e.type === 'edge') { this.say(T().ui.edgeSay, 2.4); return; }
    if (e.type === 'snap') { S.play('shutter', { gain: 0.24, pan, rate: 1.12, wet: 0.7 }); g.lens.flash = Math.max(g.lens.flash, 0.14); return; }
    if (e.type === 'leave') this.finish();
  }

  /* photographs --------------------------------------------------------------------------------- */
  press() {
    const g = this.g, S = this.sim, L = this.level, t = T(), u = t.ui, P = t.places[L.id];
    if (g.lids > 0.4 || this.busy > g.clock) return;
    this.busy = g.clock + 0.38;
    g.sound.play('shutter', { gain: 0.8, wet: 0.15 }); g.lens.dim = 0;
    if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.(S.ready().length ? [14, 60, 22] : 14);
    const like = L.same ? likeness(S.asks[0].view, S.frame(), S) : null, code = this.code();
    const ready = S.ready(), canvas = this.capture(), shot = S.shoot();
    const words = shot.hit.length && P ? P[2][shot.hit[0].i] : caption(shot.list.filter((o) => !o.prop && KINDS[o.kind]).map((o) => ({ kind: o.kind, color: o.color, air: o.t.air })), { total: S.shots, lines: 0 });
    const photo = { ...this.develop(canvas, L.same ? [] : ready.flatMap((r) => r.who)), words, code };
    this.last = photo;
    setTimeout(() => { g.lens.flash = 0.55; g.sound.play('wind', { gain: 0.35 }); }, 90);
    for (const o of shot.list) if (!o.prop) g.stage.view(o.t).bounce = Math.max(g.stage.view(o.t).bounce, 0.7);
    this.hud.last(photo, shot.list.some((o) => !o.prop));
    if (L.same) { this.compare(like, photo, shot); return; }
    if (shot.hit.length) this.idle = 0;
    for (const a of shot.hit) {
      this.photos[a.i] = photo;
      this.hud.done(a.i, photo);
      [0, 1, 2].forEach((i) => setTimeout(() => g.sound.bonus(i + a.i), 160 + i * 90));
      this.say(u.got(P[2][a.i]), 2.2);
    }
    if (!shot.hit.length && this.i === 1 && !this.told.last && shot.list.some((o) => !o.prop)) { this.told.last = true; this.say(u.lastPhoto, 3.4); } else if (!shot.hit.length && this.i > 0 && !save.framed) {      // the lesson that takes longest: it all stays, so mind the frame
      const w = S.wants(), toy = shot.list.filter((o) => !o.prop && !o.t.actor), good = toy.filter((o) => w.some((q) => (!q.kind || q.kind === o.kind) && (!q.color || q.color === o.color)));
      if (good.length && good.length < toy.length) { save.framed = true; keep(); this.say(u.allStay, 4.4); }
    }
    // the second place is where you learn to hold on, and to let go
    if (shot.hit.length && !shot.all && this.i === 1 && !this.told.go) { this.told.go = true; setTimeout(() => { if (this.sim === S) this.say(u.letGo, 4.5); }, 2600); }
    if (shot.hit.length && L.later && !this.told.later) { this.told.later = true; for (const [x, z] of L.later) S.addSpot({ x, z, wait: true }); setTimeout(() => { if (this.sim === S) this.say(u.lookAwayFirst, 4.5); }, 2300); }
    const next = S.asks.find((q) => !q.done);
    if (shot.hit.length && next?.is === 'close' && S.walked < 1.5) setTimeout(() => { if (this.sim === S) this.say(g.look.touch ? u.walkTouch : u.walkHint, 5); }, 2600);
    if (shot.all && !S.door) setTimeout(() => { if (this.sim !== S || S.door) return; S.openDoor(); g.sound.enough(); this.say(u.doorBehind, 4); }, 1500);
  }

  /** the photograph as a few letters, so that a friend can take it again */
  code() { const d = note(this.sim, this.world, this.g.skyT); return d && encode(d); }

  /** next to the one that is wanted: how alike? */
  compare(r, photo, shot) {
    const g = this.g, S = this.sim, u = T().ui, p = Math.round(r.like * 100);
    if (!r.missing.length) this.idle = 0;
    if (r.missing.length) { this.say(r.who.length || shot.list.some((o) => !o.prop) ? u.stillNeed(r.missing.map((a) => thingName(a.kind, a.color))) : '', 2.6); return; }
    this.tries.push(p);
    if (!this.best || p > this.best.p) this.best = { p, photo };
    const n = p >= 90 ? 4 : p >= 80 ? 3 : p >= 65 ? 2 : 1;
    for (let i = 0; i < n; i++) setTimeout(() => g.sound.bonus(i + 1), 160 + i * 100);
    this.hud.label.textContent = u.alike(p);
    g.hud.say(u.alike(p), p >= ENOUGH * 100 ? '' : u.closer); g.sayUntil = g.clock + 3;
    if (shot.all) { this.hud.done(0, photo); const k = g.token; setTimeout(() => { if (this.sim === S && k === g.token) this.endSame(); }, 1700); }
  }

  async endSame() {
    const g = this.g, k = g.go(), S = this.sim, how = this.how, secs = Math.round(this.secs), { p, photo } = this.best;
    g.state = 'left'; g.look.on = false; g.look.stop();
    const old = how.day && save.same[how.day];
    if (how.day && !(old?.p >= p)) { save.same[how.day] = { p, shots: S.shots, secs }; keep(); }
    await g.shut(420);
    if (k !== g.token) return;
    g.look.unlock(); this.hud.hide(); g.look.feet(false); g.look.flip = 1;
    const r = { p, photo, wanted: this.wanted, shots: S.shots, secs, how, tries: this.tries, again: () => this.same(this.from, how) };
    this.sim = null; g.walker = null; g.state = 'end'; g.stage.clear(); g.body(false);
    g.screens.sameEnd(r);
    g.sound.enough();
  }

  capture() {
    const g = this.g, L = this.sim.lens, a = L ? L.tx / L.ty : this.sim.aspect, w = a > 1 ? 1120 : Math.round(Math.max(620, 1120 * Math.min(1, a + 0.12)));
    return g.R.capture(g.scene(true), { ...this.camera(), ...(L ? { hfov: 2 * Math.atan(L.tx) } : {}) }, w, Math.round(w / a));
  }

  /** a print: the whole picture, and a small one cut around what matters */
  develop(cv, who = [], ask) {
    const W = cv.width, H = cv.height, ar = 1.24, px = (o) => [(o.x0 * 0.5 + 0.5) * W, (0.5 - (o.e ?? 1) * 0.5) * H, (o.x1 * 0.5 + 0.5) * W, (0.5 - (o.b ?? -1) * 0.5) * H];
    let b = [W * 0.08, H * 0.08, W * 0.92, H * 0.92];
    if (who.length) {
      b = [W, H, 0, 0];
      const both = ask ? ['both', 'portrait', 'hook'].includes(ask.is) : this.level.asks.some((a) => a.is === 'mirror' || a.is === 'both');
      for (const o of who) {
        const wet = ask?.is === 'mirror' || (ask?.is === 'hook' && o.kind === ask.a);
        const q = px(wet ? { ...o, b: o.m0, e: o.m1 } : both && o.m0 !== undefined ? { ...o, b: Math.min(o.b, o.m0), e: Math.max(o.e, o.m1) } : o);
        b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])];
      }
    }
    b = [clamp(b[0], 0, W), clamp(b[1], 0, H), clamp(b[2], 0, W), clamp(b[3], 0, H)];
    let w = Math.max((b[2] - b[0]) * 1.32, W * 0.3), h = Math.max((b[3] - b[1]) * 1.3, w / ar);
    w = Math.min(W, Math.max(w, h * ar)); h = Math.min(H, w / ar); w = h * ar;
    // On an upright phone, a whole person can be taller than the paper.
    // Keep the complete subject and give the print a paper margin instead.
    if (ask) {
      h = Math.min(H, Math.max(h, (b[3] - b[1]) * 1.08));
      w = Math.min(W, Math.max(w, (b[2] - b[0]) * 1.08));
    }
    const x = clamp((b[0] + b[2]) / 2 - w / 2, 0, W - w), y = clamp((b[1] + b[3]) / 2 - h / 2, 0, H - h);
    const crop = [x, y, w, h];
    return { url: cv.toDataURL('image/jpeg', 0.88), thumb: this.print(cv, crop, 372, 300, 0.82), w: W, h: H, crop };
  }

  print(cv, crop, width, height, quality) {
    const c = document.createElement('canvas'), scale = Math.min(width / crop[2], height / crop[3]);
    const w = crop[2] * scale, h = crop[3] * scale;
    c.width = width; c.height = height;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f8f7f4'; ctx.fillRect(0, 0, width, height);
    ctx.drawImage(cv, ...crop, (width - w) / 2, (height - h) / 2, w, h);
    return c.toDataURL('image/jpeg', quality);
  }

  /* the way out ------------------------------------------------------------------------------------ */
  pointAtDoor() {
    const S = this.sim, d = S.door, o = S.outline(S.camera(), d), a = wrap(Math.atan2(d.x - S.x, S.z - d.z) - S.yaw) * (S.roll ? -1 : 1), seen = o.front && Math.abs(o.X) < 0.86;
    this.hud.way(seen ? null : a);
    if (seen && !this.told.door) { this.told.door = true; this.g.sound.play('shimmer', { gain: 0.16, wet: 0.6 }); }
    if (Math.random() < 0.10) this.g.stage.dots.push({ x: d.x + (Math.random() - 0.5) * 1.1, y: 0.2 + Math.random() * 2, z: d.z + (Math.random() - 0.5) * 0.4, vx: 0, vy: 0.5, vz: 0, g: -0.2, size: 0.05 + Math.random() * 0.05, color: [1, 0.86, 0.55], life: 1.4, age: 0, alpha: 1 });
  }

  async finish() {
    const g = this.g, k = g.go(), S = this.sim, L = this.level;
    g.state = 'left'; g.look.on = false; g.look.stop();
    g.sound.play('whoosh', { gain: 0.4 }); g.sound.play('shimmer', { gain: 0.22, wet: 0.7 });
    g.lens.flash = 0.9;
    const stars = 1 + (S.shots <= L.par ? 1 : 0) + (this.secs <= LIMIT ? 1 : 0), old = save.walk.done[L.id];
    save.walk.done[L.id] = { stars: Math.max(stars, old?.stars || 0), shots: Math.min(S.shots, old?.shots || 1e9), secs: Math.min(Math.round(this.secs), old?.secs || 1e9), pic: this.photos[L.asks.length - 1]?.thumb || old?.pic };
    save.walk.at = Math.max(save.walk.at || 0, Math.min(LEVELS.length - 1, this.i + 1));
    keep();
    await g.shut(480);
    if (k !== g.token) return;
    g.look.unlock(); this.hud.hide(); g.look.feet(false); g.look.flip = 1;
    const r = { i: this.i, level: L, photos: this.photos, shots: S.shots, secs: Math.round(this.secs), got: [true, S.shots <= L.par, this.secs <= LIMIT], limit: LIMIT / 60 };
    this.sim = null; g.walker = null; g.state = 'end'; g.stage.clear(); g.body(false);
    g.screens.placeEnd(r);
    g.sound.enough();
  }
}
