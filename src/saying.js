// Sayings: a few words that everybody knows, and one photograph in which they come true. The words light up one by
// one. Whoever gets the photograph has to guess what it says.
import { Walker } from './walker.js';
import { sayingsIn, sayingIndex, sayingFor, parts, packSaying, restage } from './core/sayings.js';
import { wordsNow, phrase } from './ui/words.js';
import { lang } from './ui/i18n.js';
import { save, keep } from './save.js';

const STUCK = 48;                            // seconds until somebody says how

export class Saying extends Walker {
  /** what has been photographed, by saying; each language has its own */
  get done() { return (save.say[lang.id] ||= {}); }
  /** the next one that hasn't, starting after this one */
  next(id = this.id) { const all = sayingsIn(lang.id), at = Math.max(-1, all.indexOf(id)); for (let i = 1; i <= all.length; i++) { const k = all[(at + i) % all.length]; if (!this.done[k]) return k; } return null; }

  /** all of them */
  async open() {
    const g = this.g, k = g.go();
    await g.shut();
    if (k !== g.token) return;
    g.state = 'end'; g.titleLake = null; g.look.on = false; g.look.unlock(); g.stage.clear(); g.body(false);
    g.sound.bed('rain', 0); g.sound.bed('gale', 0);
    g.screens.sayings();
  }

  async play(id) {
    const g = this.g, k = g.go();
    g.look.on = false; g.look.lock();                              // the click that chose it is the one that takes the mouse
    await g.shut();
    if (k !== g.token) return;
    this.build(id);
    this.begin();
    // a moment with the words, eyes still shut
    g.lidsTo = 1; g.look.on = false; this.hud.intro(true);
    await g.sleep(1250);
    if (k !== g.token) return;
    this.hud.intro(false); g.look.on = true; g.open(620);
  }

  build(id) {
    const g = this.g;
    this.id = id; this.i = 100 + sayingIndex(id); this.world = { seed: sayingIndex(id) }; this.level = sayingFor(id, lang.id); this.how = null;
    super.build();
    if (this.level.night) g.sound.setMood('thu');
    this.near = 0; this.warm = false; this.lit = {}; this.over = false; this.photo = null;
  }

  begin() { super.begin(); this.hud.words(wordsNow()[this.id][0]); }

  /* every frame -------------------------------------------------------------------------- */
  tick(dt, inputDt) {
    super.tick(dt, inputDt);
    const S = this.sim;
    if (!S || this.over) return;
    const on = parts(this.level, S.list, S), bits = wordsNow()[this.id][0];
    // each piece has its own note
    bits.forEach(([, key], i) => { if (on[key] && !this.lit[i]) { this.lit[i] = this.g.clock; this.g.sound.note?.('felt', 64 + [0, 3, 5, 7, 10, 12][i % 6], { gain: 0.16, wet: 0.6 }); } else if (!on[key]) this.lit[i] = 0; });
    this.hud.lit(bits.map(([, key]) => !!on[key]), on.done);
    // everything is there, only not in the right place: after a while a thread shows what belongs together
    const all = bits.every(([, key]) => on[key] || key === 'done');
    this.near = all && !on.done ? this.near + dt : Math.max(0, this.near - dt * 0.5);
    if (this.near > 3.5 || this.secs > STUCK) this.warm = true;
    if (!save.sayTold && this.secs > 6.5 && !(this.g.sayUntil > this.g.clock)) { save.sayTold = true; keep(); this.say(wordsNow().rule, 4.5); }
  }
  helpOut(dt) {
    this.idle = (this.idle || 0) + dt;
    if (this.idle < STUCK || this.g.sayUntil > this.g.clock) return;
    this.say(wordsNow()[this.id][2], 7); this.idle = STUCK - 26;
  }

  event(e) {
    const g = this.g, t = e.t;
    if (e.type === 'hatch') { g.sound.play('crack', { gain: 0.6, wet: 0.3 }); g.shake = 0.5; const v = g.stage.view(t); v.flash = 1; v.born = g.stage.clock; g.stage.ripple(t.x, t.z, 1.4); g.stage.spray(t.x, 1, t.z, 34, { color: [1, 0.95, 0.85], up: 4, out: 2.6, size: 0.13 }); return; }
    if (e.type === 'run') { g.sound.play('swish', { gain: 0.3, rate: 1.3 }); return; }
    if (e.type === 'bump') { g.sound.play('wood', { gain: 0.9, rate: 0.7, wet: 0.3 }); g.shake = 0.7; const v = g.stage.view(t); v.bounce = 1; v.flash = 0.8; g.stage.ripple(t.x, t.z, 1.6); g.stage.spray(t.x, 0.2, t.z, 22, { up: 3.4, out: 2, size: 0.1 }); return; }
    if (e.type === 'lose') return;
    super.event(e);
  }

  /* the photograph ------------------------------------------------------------------------------ */
  press() {
    const g = this.g, S = this.sim;
    if (g.lids > 0.4 || this.busy > g.clock || this.over) return;
    this.busy = g.clock + 0.38;
    g.sound.play('shutter', { gain: 0.8, wet: 0.15 }); g.lens.dim = 0;
    const ready = S.ready(S.frame());
    if (g.sound.sfxOn && g.look.touch) navigator.vibrate?.(ready.length ? [14, 60, 22] : 14);
    const code = packSaying(S, lang.id, g.skyT), canvas = this.capture(), shot = S.shoot(), photo = { ...this.develop(canvas, ready.flatMap((r) => r.who)), words: phrase(this.id), said: code };
    this.last = photo;
    setTimeout(() => { g.lens.flash = 0.55; g.sound.play('wind', { gain: 0.35 }); }, 90);
    for (const o of shot.list) if (!o.prop) g.stage.view(o.t).bounce = Math.max(g.stage.view(o.t).bounce, 0.7);
    this.hud.last(photo, shot.list.some((o) => !o.prop));
    if (shot.hit.length) this.got(photo); else if (this.near > 0.4 && !(g.sayUntil > g.clock)) this.say(wordsNow().close, 1.3);
  }

  async got(photo) {
    const g = this.g, k = g.token, S = this.sim;
    this.over = true; this.photo = photo;
    this.hud.lit(wordsNow()[this.id][0].map(() => true), true); this.hud.stamp();
    g.hud.say(''); g.sayUntil = 0;
    [0, 1, 2, 4].forEach((n, i) => setTimeout(() => g.sound.bonus(n), 140 + i * 95));
    const old = this.done[this.id], first = !old;
    this.done[this.id] = { pic: this.small(photo), code: photo.said, shots: Math.min(S.shots, old?.shots || 99), secs: Math.min(Math.round(this.secs), old?.secs || 9999) };
    keep();
    await g.sleep(1500);
    if (k !== g.token) return;
    this.finish(first);
  }
  small(p) { return p.keep || p.thumb; }
  develop(cv, who = []) {
    const p = super.develop(cv, who), [x, y, w, h] = p.crop, cut = (W, q) => { const c = document.createElement('canvas'); c.width = W; c.height = Math.round(W / 1.24); c.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
    p.keep = cut(434, 0.78); p.show = cut(Math.round(Math.min(1000, Math.max(560, w))), 0.88);      // one for the album in the browser, one to look at
    return p;
  }

  async finish(first) {
    const g = this.g, k = g.go(), S = this.sim, r = { id: this.id, photo: this.photo, shots: S.shots, secs: Math.round(this.secs), first };
    g.state = 'left'; g.look.on = false; g.look.stop();
    await g.shut(320);
    if (k !== g.token) return;
    this.close();
    g.screens.said(r);
    if (!this.next()) g.sound.enough();
  }
  close() { const g = this.g; g.look.unlock(); this.hud.hide(); g.look.feet(false); g.look.flip = 1; this.sim = null; g.walker = null; g.state = 'end'; g.stage.clear(); g.body(false); }

  /* somebody else's photograph ----------------------------------------------------------------------- */
  async guess(d) {
    const g = this.g, k = g.go();
    g.look.on = false; g.look.unlock();
    await g.shut();
    if (k !== g.token) return;
    if (lang.id !== d.lang) { lang.id = d.lang; g.applySettings(); }      // a saying can't be guessed in another language
    this.build(d.id); restage(this.sim, d);
    g.skyT = d.t; this.sim.sun = this.sunNow();
    const st = g.stage;
    for (const s of this.sim.spots) if (s.t) { const v = st.view(s.t); v.born = -9; v.age = 9; v.pin = s.t.pinned ? 1 : 0; s.t.phase = 3.2 - st.time; s.t.o = this.sim.outline(this.sim.camera(), s.t); }
    this.sim.list = this.sim.frame();
    const photo = this.develop(this.capture(), this.sim.ready().flatMap((r) => r.who));
    this.close();
    g.screens.guess(d, photo);
  }
}
