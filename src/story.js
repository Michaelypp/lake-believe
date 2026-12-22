// The album: nine pages on foot, asked for in somebody's own words. She has something to say about every picture.
import { Walker } from './walker.js';
import { STORY, PHOTOS, pageFor } from './core/story.js';
import { MESH_INFO } from './gfx/meshes.js';
import { skyAt } from './gfx/sky.js';
import { clamp, damp, lerp, smooth } from './gfx/math.js';
import { LIN } from './stage.js';
import { T, lang } from './ui/i18n.js';
import { tale, words } from './ui/tale.js';
import { save, keep } from './save.js';

const FIRST = STORY.map((_, i) => STORY.slice(0, i).reduce((n, l) => n + l.asks.length, 0));      // the number of a page's first photograph
const SLOW = 24, CLEAR = 62;                 // seconds until a photograph begins to come up by itself, and until it has

export class Story extends Walker {
  constructor(g, hud) { super(g, hud); this.tale = true; }

  /** where the title leads: the beginning, or the page you had got to */
  open() { return save.story.told ? this.page(save.story.at) : this.g.screens.before(() => { save.story.told = true; keep(); this.page(0); }); }

  async page(i) {
    const g = this.g, k = g.go();
    g.look.on = false; g.look.unlock();
    await g.shut();
    if (k !== g.token) return;
    this.i = i; this.world = { level: i }; this.level = pageFor(i, { kept: save.story.kept });
    this.build();
    g.state = 'card';
    g.screens.page(this, () => { if (g.state === 'card' && k === g.token) this.begin(); });
  }

  build() {
    super.build();
    const g = this.g, L = this.level;
    if (L.rain) { Object.assign(g.fx, { rain: 1, wash: 0.22, gray: 0.55 }); g.sound.setMood('rain'); g.sound.bed('rain', 0.12); }
    if (L.war) { g.sound.setMood('sun'); g.sound.bed('gale', 0.07); }
    if (L.id === 'names') g.sound.setMood('thu');
    this.lines = L.asks.map((_, k) => tale().pages[L.id].asks[k][0]); this.since = 0; this.voice = ''; this.lastWord = ''; this.gone = false; this.dusk = 0; this.flare = 0; this.sung = 0; this.wait = 0; this.warm = false; this.rumble = 6; this.next = null;
  }
  begin() {
    super.begin();
    const S = this.sim;
    this.hud.riddle(this.lines[0], S.asks[0]);
    this.hush(this.i ? 1.2 : 0.4);
  }
  /** nothing counts for a moment: she is still talking */
  hush(secs) { this.sim.hush = this.sim.time + secs; }
  leave() { super.leave(); this.g.sound.quiet?.(1); }

  /* every frame ------------------------------------------------------------------------ */
  tick(dt, inputDt) {
    super.tick(dt, inputDt);
    const S = this.sim, g = this.g, L = this.level;
    if (!S) return;
    this.since += dt;
    if (this.next && S.time > this.next.at) { const n = this.next; this.next = null; n.go(); }
    this.hud.develop(clamp((this.since - SLOW) / (CLEAR - SLOW)));
    if (L.id === 'shore' && S.asks[0].done && !S.asks[1].done && !this.gone && !this.talk) this.sing(dt);
    if (this.talk && g.clock > this.talk) { this.talk = 0; this.hud.speak(''); }
    if (L.war && (this.rumble -= dt) < 0) { this.rumble = 5 + Math.random() * 9; const a = Math.random() * 1.4 - 0.7; g.sound.play('thunder', { gain: 0.10 + Math.random() * 0.10, rate: 0.7 + Math.random() * 0.4, pan: a, wet: 0.8 }); this.flare = 1; }
    this.flare = damp(this.flare || 0, 0, 3.2, dt);
    if (L.id === 'shore' && S.asks[0].done) { this.dusk = Math.min(1, (this.dusk || 0) + dt / 40); g.skyT = lerp(g.skyT, 1.13, smooth(0, 1, this.dusk)); }      // it does get dark
    if (S.homeward?.t && !S.door) this.doorNear(dt);
  }
  /** if you stay with her for a while */
  sing(dt) {
    const s = this.g.sound, n = this.sung || 0;
    this.wait = (this.wait || 0) + dt;
    if (n > 1 || this.wait < 5) return;
    this.sung = n + 1; this.wait = 2;
    this.speak(tale().song[n], 5.6);
    s.phrase(n * 2, { box: false, gain: 0.2 }); s.phrase(n * 2 + 1, { at: (s.ctx?.currentTime || 0) + 3.4, box: false, gain: 0.2 });
  }
  /** behind you there is a way home. It is as unreliable as everything else */
  doorNear() {
    const S = this.sim, t = S.homeward.t, o = t.o, a = Math.atan2(t.x - S.x, S.z - t.z) - S.yaw, w = Math.atan2(Math.sin(a), Math.cos(a));
    const seen = o && o.front && Math.abs(o.X) < 0.86;
    this.hud.way(seen || this.since < 7 ? null : w);
    if (t.kind === 'door' && Math.hypot(t.x - S.x, t.z - S.z) < 1.3 && !(this.g.sayUntil > this.g.clock)) this.say(tale().pages.shore.asks[1][2], 4);
  }

  helpOut(dt) {
    this.idle = (this.idle || 0) + dt;
    if (this.idle < CLEAR + 8 || this.g.sayUntil > this.g.clock || this.talk) return;
    const S = this.sim, a = S.asks.find((q) => !q.done), P = tale().pages[this.level.id];
    if (!a) return;
    this.say(P.asks[a.i][2], 6.5);
    this.helped = (this.helped || 0) + 1; this.idle = CLEAR - 14;
  }

  event(e) {
    const g = this.g, st = g.stage, t = e.t, f = e.from;
    if (e.type === 'lose') {
      if (e.why === 'left') { g.sound.play('swish', { gain: 0.16, wet: 0.8 }); if (f.pinned && !this.told.held) { this.told.held = true; this.say(tale().held, 3.6); } }
      if (f.kind === 'sitter') { this.gone = true; g.sound.quiet?.(0); g.sound.play('drip', { gain: 0.14, wet: 0.9 }); }
      return;
    }
    if (e.type === 'grow') { g.sound.play('swish', { gain: 0.12, rate: 1.5, wet: 0.6 }); return; }
    if (e.type === 'again') { this.speak(tale().think, 3); return; }
    if (e.type === 'open') { g.sound.play('shimmer', { gain: 0.2, wet: 0.7 }); return; }
    super.event(e);
    if (e.type === 'enter' && t?.kind === 'door') st.ripple(t.x, t.z, 1);
  }

  /* what she says ------------------------------------------------------------------------- */
  speak(text, secs = 4) { this.voice = text; this.hud.speak(text); this.talk = text ? this.g.clock + secs : 0; if (text) this.g.sound.murmur?.(text, this.i); }
  name(kind) { const t = tale(); return t.names[kind] || T().kinds[kind]?.[0] || kind; }
  names(w) { return w && w !== true ? Object.fromEntries(Object.entries(w).map(([k, v]) => [k, this.name(v)])) : null; }

  /** her word on a picture that isn't it */
  remark(v, a) {
    const S = this.sim, L = this.level, t = tale(), P = t.pages[L.id], turn = (l) => l[(this.turns = (this.turns || 0) + 1) % l.length];
    const big = v.filter((o) => o.in > 0.35 && (o.clear ?? o.open) > 0.35).sort((p, q) => q.in * q.w * q.h - p.in * p.w * p.h);
    let line = '';
    if (a) for (const [key, when] of L.says?.[a.i] || []) { const r = when(v, S); if (r) { line = words(P.says[key], this.names(r)); if (/^(almost|apart|roof|face|near|sky|half|back|tall|small)$/.test(key)) this.warm = true; break; } }
    if (L.id === 'shore' && a?.i === 1) return '';                                                // she has said what she had to say
    if (!line && !big.length) line = turn(t.nothing);
    if (!line && L.page >= 7) line = turn(t.what);
    if (!line) for (const o of big) if (t.any[o.kind]) { line = t.any[o.kind]; break; }
    if (line && line === this.lastWord) { const o = big.find((q) => t.any[q.kind] && t.any[q.kind] !== line); line = o && L.page < 7 && this.turns % 2 ? t.any[o.kind] : turn(t.seen); this.turns = (this.turns || 0) + 1; }
    return (this.lastWord = line);
  }

  /* photographs ------------------------------------------------------------------------------ */
  press() {
    const g = this.g, S = this.sim, L = this.level;
    if (g.lids > 0.4 || this.busy > g.clock) return;
    this.busy = g.clock + 0.38;
    g.sound.play('shutter', { gain: 0.8, wet: 0.15 }); g.lens.dim = 0;
    if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.(S.ready().length ? [14, 60, 22] : 14);
    const v = S.frame(), a = S.asks.find((q) => !q.done), ready = S.ready(v), line = ready.length ? '' : S.hush > S.time ? null : this.remark(v, a);
    const canvas = this.capture(), shot = S.shoot(), photo = { ...this.develop(canvas, ready.flatMap((r) => r.who)), words: '' };
    this.last = photo;
    setTimeout(() => { g.lens.flash = 0.55; g.sound.play('wind', { gain: 0.35 }); }, 90);
    for (const o of shot.list) if (!o.prop) g.stage.view(o.t).bounce = Math.max(g.stage.view(o.t).bounce, 0.7);
    this.hud.last(photo, shot.list.some((o) => !o.prop));
    if (shot.hit.length) this.got(shot.hit[0], photo); else if (line !== null) this.speak(line, 3.6);
  }

  /** this is the one she meant */
  got(a, photo) {
    const g = this.g, S = this.sim, L = this.level, P = tale().pages[L.id], who = S.asks[a.i].who || [];
    let after = P.asks[a.i][1], w = null;
    if (L.id === 'water' && a.i === 0) { w = { a: S.kept[0][0], b: S.kept[1][0], c: S.kept[2][0] }; save.story.kept = S.kept; if (S.kept.some((k) => k[0] === 'cat')) this.lines[1] = P.cat; }
    if (L.id === 'names' && a.i === 0) w = { a: who[0].kind, b: who[1].kind };
    if (L.id === 'names' && a.i === 2) { save.story.answer = who.answer; after = P.answers[who.answer]; }
    if (L.id === 'shore' && a.i === 1) { save.story.both = !!S.both; after = S.both ? P.says.both : ''; }
    photo.words = this.lines[a.i]; photo.after = words(after, this.names(w));
    this.photos[a.i] = photo;
    this.hud.done(a.i, photo);
    if (!(L.id === 'shore' && a.i === 1)) g.sound.phrase?.(FIRST[this.i] + a.i);
    this.speak(photo.after, 3.2 + photo.after.length * (lang.id === 'zh' ? 0.13 : 0.055));
    this.moveOn(2.6);
  }
  /** the next sentence, once this one has sunk in */
  moveOn(secs) {
    const S = this.sim, L = this.level;
    this.since = 0; this.idle = 0; this.lastWord = ''; this.warm = false; this.hush(secs);
    this.next = { at: S.time + secs, go: () => {
      const a = S.asks.find((q) => !q.done);
      if (a) { this.hud.riddle(this.lines[a.i], a); this.since = 0; this.idle = 0; this.g.sound.play('swish', { gain: 0.14, wet: 0.4 }); } else if (!S.door) { S.openDoor(); this.g.sound.enough(); if (!this.told.way) { this.told.way = true; this.say(T().ui.doorBehind, 3.4); } }
    } };
    if (L.id === 'shore' && !S.asks[1].done) this.next.at += 0.6;
  }
  /** another language, in the middle of a page */
  translate() { const S = this.sim, P = tale().pages[this.level.id]; this.lines = this.lines.map((_, i) => (this.level.id === 'water' && i === 1 && S.kept?.some((k) => k[0] === 'cat') ? P.cat : P.asks[i][0])); const a = S.asks.find((q) => !q.done); if (a && !this.next) this.hud.riddle(this.lines[a.i], a); this.hud.speak(''); }
  /** she can't remember this one */
  pass() { const S = this.sim, a = S?.skip(); if (!a) return; this.photos[a.i] = null; this.hud.done(a.i, null); this.speak(tale().skipped, 3); this.moveOn(1.6); }

  /* the page is full ----------------------------------------------------------------------------- */
  async finish() {
    const g = this.g, k = g.go(), S = this.sim, L = this.level, last = this.i === STORY.length - 1;
    g.state = 'left'; g.look.on = false; g.look.stop();
    g.sound.play('whoosh', { gain: last ? 0.2 : 0.4 }); if (!last) g.sound.play('shimmer', { gain: 0.22, wet: 0.7 });
    g.lens.flash = 0.9;
    save.story.done[L.id] = { pics: this.photos.map((p) => p && this.small(p)), lines: this.lines.slice(), after: this.photos.map((p) => p?.after || '') };
    save.story.at = Math.max(save.story.at, Math.min(STORY.length - 1, this.i + 1));
    if (last) save.story.through = true;
    keep();
    await g.shut(last ? 1400 : 480);
    if (k !== g.token) return;
    g.look.unlock(); this.hud.hide(); g.look.feet(false); g.look.flip = 1;
    const r = { i: this.i, level: L, photos: this.photos, lines: this.lines.slice(), both: S.both };
    this.sim = null; g.walker = null; g.state = 'end'; g.stage.clear(); g.body(false);
    g.sound.bed('rain', 0); g.sound.bed('gale', 0);
    if (last) g.screens.ending(r); else { g.screens.pageEnd(r); g.sound.enough(); }
  }
  /** as it goes into the album: smaller, or a visit would fill the browser's memory */
  small(p) { return p.keep || p.thumb; }
  develop(cv, who = []) {
    const p = super.develop(cv, who), [x, y, w, h] = p.crop, c = document.createElement('canvas');
    c.width = 496; c.height = 400;
    c.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, c.width, c.height);
    p.keep = c.toDataURL('image/jpeg', 0.8);
    return p;
  }

  /* what is drawn ---------------------------------------------------------------------------------- */
  things() {
    const g = this.g, S = this.sim, out = super.things();
    for (const p of S.props) if (p.twin) {                       // the water remembers her differently
      const m = out.find((q) => q.of === p);
      if (!m) continue;
      m.only = 'world';
      out.push({ ...m, mesh: g.R.meshes[p.twin], scale: S.size(p.twin), color: LIN.red, only: 'mirror', base: 0 });
    }
    return out;
  }
  prop(p) { const m = super.prop(p); m.of = p; if (p.sunk) m.y -= p.sunk; if (p.kind === 'angler') { const t = this.g.stage.time; m.y += Math.sin(t * 0.9 + p.phase) * 0.018; m.tilt = Math.sin(t * 0.7 + p.phase) * 0.012; m.base = 0; } return m; }

  /** the family, a long time ago: the picture that everything begins with */
  portrait(w, h) {
    const g = this.g, R = g.R, at = (kind, x, z, turn, color, size, y = 0) => ({ mesh: R.meshes[kind], x, y, z, yaw: turn * Math.PI / 180, scale: size / MESH_INFO[kind].hi[1], color: LIN[color], base: 0.5, phase: 2 });
    const things = [at('chair', 0, -4, 28, 'red', 1.55), at('sitter', 0, -4, 28, 'blue', 1.66), at('kid', 1.15, -3.7, -10, 'yellow', 1.12), at('cat', -1.2, -3.6, 14, 'yellow', 1.0)];
    things[0].base = 0.7; things[1].base = 0;
    return R.capture({ time: 2.2, sky: skyAt('fri', 0.42, { azimuth: 0.7 }), things, ripples: [], dots: [], free: true, cloudSet: 1, lens: { edge: 0, bloom: 0.4 } }, { eye: [0, 1.25, 0], yaw: 0, pitch: -0.07, roll: 0, hfov: 0.92 }, w, h);
  }
}
export { PHOTOS };
