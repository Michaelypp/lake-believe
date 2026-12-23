// The album, asked for in somebody's own words. She has something to say about every picture.
import { Walker } from './walker.js';
import { STORY, PAGES, PHOTOS, pageFor, endingFor, MEMORIES, rollView } from './core/story.js';
import { wrap } from './core/walk.js';
import { MESH_INFO } from './gfx/meshes.js';
import { skyAt } from './gfx/sky.js';
import { clamp, damp, lerp, smooth } from './gfx/math.js';
import { LIN } from './stage.js';
import { T, lang } from './ui/i18n.js';
import { tale, pageText, words } from './ui/tale.js';
import { Voice } from './town/voice.js';
import { save, keep } from './save.js';
import { fillBlanks } from './core/keepsakes.js';

const FIRST = PAGES.map((_, i) => PAGES.slice(0, i).reduce((n, l) => n + l.asks.length, 0));
const SLOW = 15, CLEAR = 40;

export class Story extends Walker {
  constructor(g, hud) { super(g, hud); this.tale = true; }

  /** where the title leads: the beginning, or the page you had got to */
  open() { return save.story.told ? this.page(save.story.at) : this.g.screens.before(() => { save.story.told = true; keep(); this.page(0); }); }

  async page(i) {
    const g = this.g, k = g.go();
    g.look.on = false; g.look.unlock();
    await g.shut();
    if (k !== g.token) return;
    this.i = i; this.world = { level: i }; this.level = pageFor(i, save.story);
    this.build();
    g.state = 'card';
    g.screens.page(this, () => { if (g.state === 'card' && k === g.token) this.begin(); });
  }

  build() {
    super.build();
    const g = this.g, L = this.level;
    this.sitting = false; this.sat = 0; this.misses = 0; this.talk = 0; this.count = 0;
    this.revealed = false; this.hintUntil = 0;
    if (L.rain) { Object.assign(g.fx, { rain: 1, wash: 0.22, gray: 0.55 }); g.sound.setMood('rain'); g.sound.bed('rain', 0.12); }
    if (L.war) { g.sound.setMood('sun'); g.sound.bed('gale', 0.07); }
    if (L.id === 'names') g.sound.setMood('thu');
    this.lines = pageText(L).asks.map(([line]) => line); this.since = 0; this.voice = ''; this.lastWord = ''; this.gone = false; this.dusk = 0; this.flare = 0; this.sung = 0; this.wait = 0; this.warm = false; this.rumble = 6; this.next = null;
  }
  begin() {
    super.begin();
    const S = this.sim;
    this.hud.riddle(this.lines[0], S.asks[0]); this.read(this.lines[0]);
    this.hush(this.i ? 1.2 : 0.4);
  }
  /** nothing counts for a moment: she is still talking */
  hush(secs) { this.sim.hush = this.sim.time + secs; }
  leave() { this.toRead = null; this.mouth.hush(); this.g.sound.mum?.(); super.leave(); this.g.sound.quiet?.(1); }

  /* every frame ------------------------------------------------------------------------ */
  tick(dt, inputDt) {
    super.tick(dt, inputDt);
    const S = this.sim, g = this.g, L = this.level;
    if (!S) return;
    this.since += dt;
    if (this.next && S.time > this.next.at) { const n = this.next; this.next = null; n.go(); }
    this.hud.develop(this.revealed ? 1 : clamp((this.since + this.misses * 6 - SLOW) / (CLEAR - SLOW)));
    if (g.state !== 'walk') return;
    this.guide(dt);
    if (g.state !== 'walk') return;
    if (L.id === 'shore' && S.asks[0].done && !S.asks[1].done && !this.gone && !this.talk) this.sing(dt);
    if (this.talk && g.clock > this.talk) { this.talk = 0; this.hud.speak(''); }
    if (this.toRead && !this.talk && g.clock > this.toRead.at) { const q = this.toRead; this.toRead = null; if (this.mouth.say(q.text, { near: 0.8 })) this.talk = g.clock + this.mouth.secs(q.text) + 0.2; }
    if (L.war && (this.rumble -= dt) < 0) { this.rumble = 5 + Math.random() * 9; const a = Math.random() * 1.4 - 0.7; g.sound.play('thunder', { gain: 0.10 + Math.random() * 0.10, rate: 0.7 + Math.random() * 0.4, pan: a, wet: 0.8 }); this.flare = 1; }
    this.flare = damp(this.flare || 0, 0, 3.2, dt);
    if (L.id === 'shore' && S.asks[0].done) { this.dusk = Math.min(1, (this.dusk || 0) + dt / 40); g.skyT = lerp(g.skyT, 1.13, smooth(0, 1, this.dusk)); }      // it does get dark
    if (S.homeward?.t && !S.door && !this.sitting) this.doorNear(dt);
  }
  guide(dt) {
    const S = this.sim, id = this.level.id, t = tale(), a = S.asks.find((q) => !q.done);
    let label = '', seat = false;
    if (id === 'chair' && !this.next) {
      if (S.door) label = t.walkDoor;
      else if (this.ids) label = this.g.look.touch ? t.tapIt : this.g.look.pad ? t.padIt : t.takeIt;
      else if (a && this.revealed) label = !a.i ? t.findChair : t.pages.chair.asks[a.i][2];
      else if (a?.i === 1 && this.since > 3 && !S.list.some((o) => o.kind === 'cat')) label = t.findCat;
      else if (a?.i === 2 && this.since > 6) label = t.alignCat;
    }
    if (id === 'birthday' && a?.i === 1) label = t.candles(S.candles);
    if (this.level.rollPage && this.revealed && a && !this.next) {
      if (this.ids && this.hintUntil > this.g.clock && this.hintUntil === this.g.sayUntil) this.say('', 0);
      label = this.ids ? (this.g.look.touch ? t.tapIt : this.g.look.pad ? t.padIt : t.takeIt) : this.directions(a, t);
    }
    if (id === 'moving') {
      const bag = S.packed || [], n = bag.filter(([k]) => MEMORIES.includes(k)).length;
      label = t.packed(bag.length) + (n ? '   ·   ' + t.secrets(n) : '');
    }
    if (id === 'shore' && a?.i === 1) {
      seat = this.canSit();
      if (this.sitting) {
        if (!seat || Math.hypot(S.vx, S.vz) > 0.18) this.standUp();
        else {
          this.sat += dt;
          this.hud.way(null);
          if (this.sat >= 13 && this.sung === 2 && !this.talk) {
            S.stayed = true;
            a.done = true;
            this.lines[1] = t.stayed;
            this.photos[1] = { ...this.develop(this.capture()), words: t.stayed, after: t.sits };
            this.standUp();
            this.finish();
            return;
          }
        }
      }
    }
    if (id === 'herturn' && a?.i === 1 && !this.next) {
      const [x, z] = this.level.mark, dx = x - S.x, dz = z - S.z;
      const near = Math.hypot(dx, dz) < 1.05;
      const target = near ? S.props.find((p) => p.kind === 'granny') : { x, z };
      const angle = Math.atan2(target.x - S.x, S.z - target.z) - S.yaw;
      const arrow = '↑↗→↘↓↙←↖'[(Math.round(angle * 4 / Math.PI) + 16) % 8];
      label = arrow + '  ' + (near ? t.face : t.stand);
      if (S.pose > 0) {
        const n = Math.ceil(3 - S.pose);
        if (n !== this.count && n > 0) this.g.sound.play('tick', { gain: 0.35 });
        this.count = n;
        label = n > 0 ? String(n) : t.cheese;
        if (n <= 0) this.herShot();
      }
    }
    this.hud.guide(label, seat && !this.sitting, this.sitting);
  }

  canSit() {
    const S = this.sim, her = S?.spots[0]?.t;
    return this.level.id === 'shore' && !this.next && S.asks[0].done && !S.asks[1].done &&
      her?.kind === 'sitter' && her.o?.in > 0.55 && Math.hypot(S.x - her.x, S.z - her.z) < 4.6;
  }
  sit() {
    if (this.sitting) { this.standUp(); return; }
    if (!this.canSit()) return;
    this.sitting = true; this.sat = 0;
    if (!this.talk || !this.sung) { this.sung = 0; this.wait = 3; }
    this.say(tale().resting, 3.6);
    this.g.sound.quiet(0);
  }
  standUp() { this.sitting = false; this.sat = 0; this.g.sound.quiet(1); }

  /** Her camera looks back at the actual place you stopped. The player's view never turns. */
  herShot() {
    const g = this.g, S = this.sim, granny = S.props.find((p) => p.kind === 'granny');
    const scene = g.scene(true);
    scene.things = scene.things.filter((p) => p.of !== granny);
    scene.things.push({ mesh: g.R.meshes.kid, x: S.x, y: 0, z: S.z, yaw: Math.atan2(granny.x - S.x, granny.z - S.z),
      scale: S.size('kid', 0.88), color: LIN.yellow, base: 0.42, phase: 1 });
    const cam = { eye: [granny.x, 1.27, granny.z], yaw: Math.atan2(S.x * 0.6 - granny.x, granny.z - S.z), pitch: -0.14, roll: 0, hfov: 1.02 };
    const cv = g.R.capture({ ...scene, free: true, dots: [] }, cam, 1240, 1000);
    S.shoot();
    g.sound.play('shutter', { gain: 0.9 }); g.lens.flash = 1;
    const a = S.asks[1], photo = this.develop(cv);
    this.got(a, photo);
    this.hud.reveal(photo);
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

  directions(a, t) {
    const S = this.sim, id = this.level.id, help = t.bearings;
    if (S.zoom > 1.05) return help.wide;
    if (id === 'broadcast' && a.i === 2 && !S.guest) return help.away;
    const [x, z, yaw, pitch] = rollView(id, a.i, S.aspect);
    const distance = Math.hypot(x - S.x, z - S.z);
    if (distance > 0.32) {
      const turn = wrap(Math.atan2(x - S.x, S.z - z) - S.yaw);
      const arrow = '↑↗→↘↓↙←↖'[(Math.round(turn * 4 / Math.PI) + 8) % 8];
      return arrow + ' ' + help.walk + ' ' + (Math.ceil(distance * 2) / 2) + ' m';
    }
    const turn = wrap(yaw - S.yaw);
    if (Math.abs(turn) > 0.06) return turn < 0 ? help.left : help.right;
    if (Math.abs(pitch - S.pitch) > 0.04) return pitch < S.pitch ? help.down : help.up;
    return help.adjust;
  }

  hint() {
    const S = this.sim;
    if (!S || this.sitting || this.g.state !== 'walk') return;
    const a = S.asks.find((q) => !q.done), t = tale();
    if (S.door) { this.say(t.walkDoor, 4); return; }
    if (this.next || !a) { this.say(t.waitPrint, 1.2); return; }
    this.revealed = this.warm = true;
    this.idle = 0;
    this.hud.develop(1);
    if (this.level.id === 'chair' || (this.level.rollPage && this.ids)) this.say('', 0);
    else {
      this.say(pageText(this.level).asks[a.i][2], 6.5);
      this.hintUntil = this.g.sayUntil;
    }
  }

  helpOut(dt) {
    if (this.sitting || this.next) return;
    this.idle = (this.idle || 0) + dt;
    if (this.idle < CLEAR + 6 - Math.min(20, this.misses * 5) || this.g.sayUntil > this.g.clock || this.talk) return;
    const S = this.sim, a = S.asks.find((q) => !q.done), P = pageText(this.level);
    if (!a) return;
    this.say(P.asks[a.i][2], 6.5);
    this.helped = (this.helped || 0) + 1; this.idle = 0;
  }

  event(e) {
    const g = this.g, st = g.stage, t = e.t, f = e.from;
    if (e.type === 'lose') {
      if (e.why === 'left') { g.sound.play('swish', { gain: 0.16, wet: 0.8 }); if (f.pinned && !this.told.held) { this.told.held = true; this.say(tale().held, 3.6); } }
      if (f.kind === 'sitter') { this.gone = true; g.sound.quiet?.(0); g.sound.play('drip', { gain: 0.14, wet: 0.9 }); }
      return;
    }
    if (e.type === 'join') {
      st.ripple(t.x, t.z, 1);
      if (t.kind === 'cat') g.sound.play('meow', { gain: 0.19, wet: 0.25 });
      else g.sound.play('plop', { gain: 0.25, wet: 0.8 });
      return;
    }
    if (e.type === 'wish') { g.sound.play('swish', { gain: 0.25, wet: 0.7 }); return; }
    if (e.type === 'grow') { g.sound.play('swish', { gain: 0.12, rate: 1.5, wet: 0.6 }); return; }
    if (e.type === 'again') { this.speak(tale().think, 3); return; }
    if (e.type === 'open') { g.sound.play('shimmer', { gain: 0.2, wet: 0.7 }); return; }
    super.event(e);
    if (e.type === 'enter' && t?.kind === 'door') st.ripple(t.x, t.z, 1);
  }

  /* what she says ------------------------------------------------------------------------- */
  speak(text, secs = 4) { this.voice = text; this.toRead = null; if (!text) { this.mouth.hush(); this.talk = 0; this.hud.speak(''); return; }
    const p = this.mouth.say(text, { near: 0.8 }) ? null : this.g.sound.murmur?.(text); this.talk = this.g.clock + Math.max(secs, this.mouth.secs(text) + 0.6, (p?.end || 0) + 1.2); this.hud.speak(text, save.set.calm ? null : p?.at);
  }
  /** her own voice, where it has been recorded */
  get mouth() { return (this.g.voice ||= new Voice(this.g.sound)); }
  /** what she asks for is read out once, when she has finished what she was saying */
  read(text) { this.toRead = { text, at: this.g.clock + 0.9 }; this.mouth.load(text); }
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
    if (this.sitting) { this.standUp(); return; }
    if (this.next) return;
    if (L.id === 'herturn' && S.asks[0].done) return;
    if (g.lids > 0.4 || this.busy > g.clock) return;
    this.busy = g.clock + 0.38;
    g.sound.play('shutter', { gain: 0.8, wet: 0.15 }); g.lens.dim = 0;
    if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.(S.ready().length ? [14, 60, 22] : 14);
    const v = S.frame(), a = S.asks.find((q) => !q.done), ready = S.ready(v), line = ready.length ? '' : S.hush > S.time ? null : this.remark(v, a);
    const canvas = this.capture(), shot = S.shoot(), subjects = ready.flatMap((r) => r.who);
    if (L.id === 'shore' && S.both) subjects.push(...v.filter((o) => o.kind === 'sitter'));
    const photo = { ...this.develop(canvas, subjects, ready[0]?.ask), words: '' };
    this.last = photo;
    setTimeout(() => { g.lens.flash = 0.55; g.sound.play('wind', { gain: 0.35 }); }, 90);
    for (const o of shot.list) if (!o.prop) g.stage.view(o.t).bounce = Math.max(g.stage.view(o.t).bounce, 0.7);
    this.hud.last(photo, shot.list.some((o) => !o.prop));
    if (shot.hit.length) this.got(shot.hit[0], photo);
    else if (line !== null) { this.misses++; this.speak(line, 3.6); }
  }

  /** this is the one she meant */
  got(a, photo) {
    const g = this.g, S = this.sim, L = this.level, P = pageText(L), who = S.asks[a.i].who || [];
    let after = P.asks[a.i][1], w = null;
    if (L.id === 'water' && a.i === 0) { w = { a: S.kept[0][0], b: S.kept[1][0], c: S.kept[2][0] }; if (S.kept.some((k) => k[0] === 'cat')) this.lines[1] = P.cat; }
    if (L.id === 'names' && a.i === 0) w = { a: who[0].kind, b: who[1].kind };
    if (L.id === 'names' && a.i === 2) after = P.answers[who.answer];
    if (L.id === 'moving') {
      w = { a: who[0].kind };
      after = P.memories[who[0].kind] || after;
    }
    if (L.id === 'shore' && a.i === 1) { after = S.both ? P.says.both : tale().alone; }
    photo.words = this.lines[a.i]; photo.after = words(after, this.names(w));
    this.photos[a.i] = photo;
    this.hud.done(a.i, photo);
    if (L.id === 'ferry' && a.i === 2) g.sound.play('ferry', { gain: 0.22, wet: 0.65 });
    else if (!(L.id === 'shore' && a.i === 1)) g.sound.phrase?.(FIRST[this.i] + a.i);
    this.speak(photo.after, 3.2 + photo.after.length * (lang.id === 'zh' ? 0.13 : 0.055));
    this.moveOn(L.id === 'herturn' && a.i === 1 ? 5 : 2.6);
  }
  /** the next sentence, once this one has sunk in */
  moveOn(secs) {
    const S = this.sim, L = this.level;
    this.say('', 0);
    this.revealed = false;
    this.since = 0; this.idle = 0; this.misses = 0; this.lastWord = ''; this.warm = false; this.hush(secs);
    this.next = { at: S.time + secs, go: () => {
      const a = S.asks.find((q) => !q.done);
      if (L.id === 'herturn') {
        if (!a) { this.finish(); return; }
        this.hud.handoff();
        this.say(tale().turns, 2.2);
      }
      if (a) { this.hud.riddle(this.lines[a.i], a); this.read(this.lines[a.i]); this.since = 0; this.idle = 0; this.g.sound.play('swish', { gain: 0.14, wet: 0.4 }); } else if (!S.door) { S.openDoor(); this.g.sound.enough(); if (!this.told.way) { this.told.way = true; this.say(T().ui.doorBehind, 3.4); } }
    } };
    if (L.id === 'shore' && !S.asks[1].done) this.next.at += 0.6;
  }
  /** another language, in the middle of a page */
  translate() { const S = this.sim, P = pageText(this.level); this.lines = this.lines.map((_, i) => (this.level.id === 'water' && i === 1 && S.kept?.some((k) => k[0] === 'cat') ? P.cat : P.asks[i][0])); const a = S.asks.find((q) => !q.done); if (a && !this.next) this.hud.riddle(this.lines[a.i], a); this.hud.speak(''); }
  /** she can't remember this one */
  pass() { const S = this.sim, a = S?.skip(); if (!a) return; if (this.sitting) this.standUp(); this.photos[a.i] = null; this.hud.done(a.i, null); this.speak(tale().skipped, 3); this.moveOn(1.6); }

  /* the page is full ----------------------------------------------------------------------------- */
  async finish() {
    const g = this.g, k = g.go(), S = this.sim, L = this.level, last = this.i === STORY.length - 1;
    g.state = 'left'; g.look.on = false; g.look.stop();
    g.sound.play('whoosh', { gain: last ? 0.2 : 0.4 }); if (!last) g.sound.play('shimmer', { gain: 0.22, wet: 0.7 });
    g.lens.flash = 0.9;
    // Commit choices alongside their pictures. Leaving a retake early or
    // skipping a picture must leave the previous page's story intact.
    if (L.id === 'water' && S.kept) save.story.kept = S.kept;
    if (L.id === 'names' && S.asks[2].who?.answer) save.story.answer = S.asks[2].who.answer;
    if (L.id === 'moving' && S.packed?.length) save.story.packed = S.packed;
    if (L.id === 'shore' && !S.asks[1].skipped) {
      save.story.both = !!S.both;
      save.story.ending = endingFor({ stayed: S.stayed, both: S.both, packed: save.story.packed });
      save.story.endings[save.story.ending] = true;
    }
    if (!L.rollPage) {
      save.story.told = true;
      save.story.at = Math.max(save.story.at, Math.min(STORY.length - 1, this.i + 1));
    }
    const page = { pics: this.photos.map((p) => p && this.small(p)), lines: this.lines.slice(), after: this.photos.map((p) => p?.after || '') };
    save.story.done[L.id] = fillBlanks(page, save.story.done[L.id]);
    if (last) save.story.through = true;
    const saved = keep();
    await g.shut(last ? 1400 : 480);
    if (k !== g.token) return;
    g.look.unlock(); this.hud.hide(); g.look.feet(false); g.look.flip = 1;
    const r = { i: this.i, level: L, photos: this.photos, lines: this.lines.slice(), both: S.both };
    this.sim = null; g.walker = null; g.state = 'end'; g.stage.clear(); g.body(false);
    g.sound.bed('rain', 0); g.sound.bed('gale', 0);
    if (last) g.screens.ending(r); else { g.screens.pageEnd(r); g.sound.enough(); }
    if (!saved) g.hud.toast(tale().noSpace);
  }
  /** as it goes into the album: smaller, or a visit would fill the browser's memory */
  small(p) { return p.keep || p.thumb; }
  develop(cv, who, ask) {
    const p = super.develop(cv, who, ask);
    p.keep = this.print(cv, p.crop, 496, 400, 0.8);
    return p;
  }

  /* what is drawn ---------------------------------------------------------------------------------- */
  things() {
    const g = this.g, S = this.sim, out = super.things();
    for (const p of S.props) if (p.twin) {                       // the water remembers her differently
      const m = out.find((q) => q.of === p);
      if (!m) continue;
      m.only = 'world';
      out.push({ ...m, mesh: g.R.meshes[p.twin], scale: S.size(p.twin), color: p.twin === 'kid' ? LIN.yellow : LIN.red, only: 'mirror', base: 0 });
    }
    return out;
  }
  prop(p) {
    const m = super.prop(p); m.of = p;
    if (p.sunk) m.y -= p.sunk;
    if (p.kind === 'cake') m.candles = this.sim.candles ?? 3;
    if (p.kind === 'angler') { const t = this.g.stage.time; m.y += Math.sin(t * 0.9 + p.phase) * 0.018; m.tilt = Math.sin(t * 0.7 + p.phase) * 0.012; m.base = 0; }
    return m;
  }

  /** the family, a long time ago: the picture that everything begins with */
  portrait(w, h) {
    const g = this.g, R = g.R, at = (kind, x, z, turn, color, size, y = 0) => ({ mesh: R.meshes[kind], x, y, z, yaw: turn * Math.PI / 180, scale: size / MESH_INFO[kind].hi[1], color: LIN[color], base: 0.5, phase: 2 });
    const things = [at('chair', 0, -4, 28, 'red', 1.55), at('sitter', 0, -4, 28, 'blue', 1.66), at('kid', 1.15, -3.7, -10, 'yellow', 1.12), at('cat', -1.2, -3.6, 14, 'yellow', 1.0)];
    things[0].base = 0.7; things[1].base = 0;
    return R.capture({ time: 2.2, sky: skyAt('fri', 0.42, { azimuth: 0.7 }), things, ripples: [], dots: [], free: true, cloudSet: 1, lens: { edge: 0, bloom: 0.4 } }, { eye: [0, 1.25, 0], yaw: 0, pitch: -0.07, roll: 0, hfov: 0.92 }, w, h);
  }
}
export { PHOTOS };
