// The end of the roll. She has walked home by herself, with the key she kept for sixty years, and the water is coming back.
import { TABLE, SEATS, HOUSES, SHE } from './map.js';
import { LANE } from './houses.js';
import { at } from './paths.js';
import { words } from './words.js';
import { save, keep, today } from '../save.js';
import { el } from '../ui/dom.js';
import { lang } from '../ui/i18n.js';
import { skyAt } from '../gfx/sky.js';
import { damp, wrap } from '../gfx/math.js';
import { LIN } from '../stage.js';
import { saveCanvas } from '../album.js';

const DEG = Math.PI / 180, HERS = SEATS[0], DINNER = [19.3, 19.86], STUDIO = [2.55, 24.5];
const HOME_TO_BRIDGE = [[-34, -11.2], [-34, -8.6], [-32.6, -6.7], [-15.8, -6.4]], OVER = [[-3, -6.6], [0, -6.2], [0, 0], [0, 5.6], [0.2, 9], [1.0, 20], STUDIO];

export class Finale {
  constructor(v) { this.v = v; this.stage = 0; this.t = 0; this.busy = false; this.frozen = false; this.lines = []; const f = save.village.fin; if (f === 'on') this.start(true); }
  get on() { return this.stage > 0; }

  /** her chair is empty */
  start(again = false) {
    const v = this.v; if (this.stage) return; this.stage = 1; this.t = 0; save.village.fin = 'on'; keep();
    this.her = { x: HERS[0], z: HERS[1], y: LANE + 0.02, yaw: 180 * DEG, mesh: 'grannysit', path: null, step: 0 };
    if (!save.village.gate) { v.unbar(true); save.village.gate = true; }
    v.queue = []; v.tip(null); v.marker = null; v.ask = -1; v.hud.lights([], false);
    v.later(again ? 0.6 : 0.2, () => { v.speak(words().fin.gone, 4.5); v.g.sound.play('splash', { gain: 0.08, rate: 0.6, wet: 0.9 }); });
    v.later(again ? 2 : 5, () => { this.slip(); });
    v.later(26, () => { if (this.stage === 1) v.marker = { x: -34, z: -8.8, hours: null }; });
  }
  slip() { const v = this.v, w = words().fin, t = this.stage === 1 ? w.slip : this.stage === 2 ? w.ask : this.stage < 5 ? w.slipGo : this.stage === 5 ? w.slipBridge : ''; if (!t) { v.hud.none(); return; } v.hud.ask({ by: null, parts: this.stage === 2 ? [0, 1, 2, 3] : this.stage === 5 ? [0] : [], lit: [], ready: false, fin: true }, t, 0, 0); }
  hint() { const v = this.v, w = words().fin; if (this.stage === 1) { v.marker = { x: -34, z: -8.8, hours: null }; } else if (this.stage === 2) { this.asked = (this.asked || 0) + 1; v.speak(w.hint[(this.asked - 1) % 2], 5); if (this.asked > 1) v.marker = { x: -33.9, z: -9.6, hours: DINNER }; } }

  /** who is at the table right now, and is her own seat empty? */
  table(v) { const at = (id) => { const o = v.find((q) => q.id === id); return !!o && o.p.mesh === `${id}sit` && o.seen >= 0.45 && this.v.S.keeps([o]).length > 0; }, S = this.v.S; return [at('father'), at('mother'), at('brother'), S.tau >= at_(DINNER[0]) && S.tau <= at_(DINNER[1])]; }
  lights(v) { if (this.stage === 2) { const l = this.table(v); this.v.hud.lights(l, l.every(Boolean)); } else if (this.stage === 5) { const o = v.find((q) => q.id === 'bridge'), l = [!!o && this.v.S.keeps([o]).length > 0]; this.v.hud.lights(l, l[0]); } }
  ready(v) { return this.stage === 2 ? this.table(v).every(Boolean) : false; }

  /** the button does something else for a moment */
  press() {
    const v = this.v; if (!this.on) return false;
    if (this.stage === 7 && this.paid) { this.hand(); return true; }
    if (this.busy && !v.S.up) { if (v.t > (this.nay || 0)) { this.nay = v.t + 6; if (this.stage === 4) v.speak(words().fin.notyet, 2.2); } return true; }
    return false;
  }
  /** a photograph has been taken. Is it one of ours? */
  shot(r, src) {
    const v = this.v, S = v.S; if (!this.on) return false;
    if (this.stage === 2) { const l = this.table(r.v); if (l.every(Boolean)) { const m = S.day.cast.find((c) => c.id === 'dinner'), p = m.at(S.tau); if (!p.hide && !S.held.some((h) => h.id === 'dinner')) S.held.push(S.bring(m, p, S.tau)); save.village.dinner = src.keep; this.sit(); return true; } }      // the table as well, however little of it was in the picture
    if (this.stage === 5) {
      this.lamp = 0; if (!this.dark) { this.dark = true; v.g.sound.note?.('bell', 57, { gain: 0.30, wet: 1 }); v.g.sound.note?.('felt', 45, { gain: 0.30, wet: 0.9, at: undefined }); }
      if (r.keep.some((o) => o.id === 'bridge')) { this.stage = 6; this.busy = true; this.t = 0; v.marker = null; v.hud.none(); v.later(1.2, () => { this.walk(OVER, () => { this.stage = 7; this.t = 0; }); }); v.later(4.5, () => v.speak(words().fin.over, 3)); }
      return true;
    }
    return false;
  }
  /** they are all here */
  sit() {
    const v = this.v, w = words().fin, S = v.S; this.stage = 3; this.t = 0; this.busy = true; this.lamp = 1; v.hud.none(); v.marker = null;
    let t = 2.6; const say = (text, look, pause = 1.2) => { const secs = v.takes(text, 2.0 + text.length * (lang.id === 'zh' ? 0.17 : 0.062)); v.voice.load(text); v.later(t, () => { v.speak(text, secs); this.look = look ?? Math.atan2(S.x - HERS[0], S.z - HERS[1]); }); t += secs + pause; };
    const [, W, , E] = SEATS, to = (p) => Math.atan2(p[0] - HERS[0], p[1] - HERS[1]);
    say(w.talk[0], Math.PI, 1.8); say(w.talk[1], to(E), 1.6); if (S.know.mail) say(w.bowl, null, 1.6); say(w.talk[2], to(W), 1.8); for (const q of w.talk.slice(3, 6)) say(q, to(W), 1.3); say(w.talk[6], to(W), 3.4);
    v.later(t, () => { v.speak(w.water, 2.4); this.tide = 0.96; v.g.sound.play('splash', { gain: 0.22, rate: 0.55, wet: 0.8 }); }); t += 3.6;
    v.later(t, () => { this.her.mesh = 'granny'; this.her.y = null; this.look = Math.PI; }); t += 0.8;
    say(w.keep, Math.PI, 1.0); say(w.go, 0, 0.2);
    v.later(t, () => { this.stage = 4; this.t = 0; this.wash(); this.slip(); this.walk(HOME_TO_BRIDGE, () => { this.stage = 5; this.t = 0; this.busy = true; }); this.tide = 1.16; });
  }
  /** passed or not, the water takes the bridge back */
  wash() { const S = this.v.S, l = S.kept.filter((h) => h.id === 'bridge'); if (!l.length) return; S.now.drop(l.flatMap((h) => h.solids)); S.kept = S.kept.filter((h) => !l.includes(h)); delete save.village.gifts.pass; keep(); }
  walk(path, then) { const h = this.her; h.path = [[h.x, h.z], ...path]; h.i = 0; h.then = then; h.mesh = 'granny'; h.y = null; }

  /** sixty years late, and paid in full */
  hand() {
    const v = this.v, S = v.S, d = save.village, two = d.done.two, tau = at_(17.5); this.stage = 8; this.t = 0; this.paid = false; this.frozen = true; v.tip(null);
    v.hud.photo(two?.pic || '', true); v.g.sound.play('swish', { gain: 0.2, wet: 0.6 }); v.later(0.35, () => v.hud.fly(two?.pic || '', v.spotOn(this.her.x, (this.her.y0 ?? LANE) + 1.05, this.her.z)));
    v.later(1.4, () => { S.regive([['girl', tau], ['brother', tau]]); for (const h of S.kept.slice(-2)) { h.p.mesh = h.id === 'brother' ? 'blink' : undefined; h.born = S.time; } d.gifts.two = [['girl', tau], ['brother', tau]]; keep(); v.bornAt = v.t; this.window = 1; v.g.sound.play('shimmer', { gain: 0.2, wet: 0.8 }); });
    v.later(2.4, () => { v.speak(words().fin.look, 2.4); });
    const cam = { eye: [5.5, LANE + 1.52, 24.42], yaw: Math.PI / 2, pitch: -0.10, roll: 0, hfov: 0.74, bob: 0 }, was = S.tau; S.tau = tau; const c = v.V.picture(cam, null, v.then(true), null, 900, 900); S.tau = was; this.last = c.toDataURL('image/jpeg', 0.9);
    v.later(5.4, () => { this.stage = 9; const box = this.box = el('div.vend', el('figure.vlastone', el('img', { src: this.last, alt: '' }))); v.g.hud.over.append(box); requestAnimationFrame(() => box.classList.add('on')); });
    v.later(10.2, () => { v.speak(words().fin.last, 5.2); });
    v.later(12.2, () => { [0, 2, 4, 7].forEach((q, i) => v.g.sound.note?.('felt', v.g.sound.degree?.(q, 0) ?? 57 + q, { gain: 0.22, at: undefined, wet: 0.9 })); });
    v.later(16.4, () => this.lake());
  }

  tick(dt) {
    const v = this.v, S = v.S, w = words().fin; if (!this.on) return; this.t += dt;
    if (this.stage === 10) { this.after(dt); return; }
    if (v.g.state !== 'village') return;
    v.dusk = damp(v.dusk, [0, 0.42, 0.55, 0.72, 0.84, 0.90, 0.95, 1, 1, 1][this.stage], 0.35, dt);
    if (this.tide && S.water < this.tide) { S.water = Math.min(this.tide, S.water + dt * 0.012); if ((this.lap = (this.lap || 0) - dt) < 0) { this.lap = 3.4; v.ripples.push({ x: S.x + Math.sin(v.t) * 4, z: S.z + Math.cos(v.t * 1.3) * 4, age: 0, k: 0.7 }); } }
    this.glow = damp(this.glow || 0, this.lamp ? 1 : 0, this.lamp ? 1.2 : 2.5, dt); this.shine = damp(this.shine || 0, this.window ? 1 : 0, 1.0, dt);
    const h = this.her, d = Math.hypot(S.x - h.x, S.z - h.z);
    if (h.path) {
      const goal = h.path[h.i + 1], end = h.path[h.path.length - 1], mine = Math.hypot(S.x - end[0], S.z - end[1]), hers = Math.hypot(h.x - end[0], h.z - end[1]), ok = d < 7.5 || mine < hers;
      const dx = goal[0] - h.x, dz = goal[1] - h.z, l = Math.hypot(dx, dz); h.v = damp(h.v || 0, ok ? 1.9 : 0, 4, dt); const m = Math.min(l, h.v * dt); if (l > 0.02) { h.x += dx / l * m; h.z += dz / l * m; } h.step += m; h.yaw += wrap((ok ? Math.atan2(dx, dz) : Math.atan2(S.x - h.x, S.z - h.z)) - h.yaw) * (1 - Math.exp(-dt * 5));
      const n = Math.floor(h.step / 0.55); if (n !== h.n) { h.n = n; const f = this.floor(h); if (f < S.water) { v.ripples.push({ x: h.x, z: h.z, age: 0, k: 0.4 }); v.noise('plop', h.x, h.z, 0.10, 1.2); } }
      if (l < 0.06) { h.i++; if (h.i >= h.path.length - 1) { h.path = null; h.then?.(); } }
    } else { h.v = 0; const to = this.stage >= 8 ? 90 * DEG : this.stage === 7 ? (this.paid ? 90 * DEG : Math.atan2(S.x - h.x, S.z - h.z)) : this.stage === 5 && !this.said5 ? Math.atan2(S.x - h.x, S.z - h.z) : this.look ?? (this.stage === 2 && this.t < 5 ? Math.PI : Math.PI); h.yaw += wrap(to - h.yaw) * (1 - Math.exp(-dt * 2.4)); }
    if (this.stage === 1) {
      const q = v.folk.get('gauger'), near = Math.hypot(S.x - q.x, S.z - q.z) < 7; if (near && !this.told && !v.voiceEnd && this.t > 5) { this.told = true; v.folk.say(q, w.gone2); q.until += 2; v.later(5, () => { v.marker = { x: -34, z: -8.8, hours: null }; }); }
      if (d < 7.2 && S.z < -8.4) { this.stage = 2; this.t = 0; v.marker = null; S.up = false; v.later(0.5, () => v.speak(w.yard, 3.4)); v.later(1.0 + v.takes(w.yard, 3.4), () => this.slip()); v.later(30, () => { if (this.stage === 2) this.hint(); }); }
    }
    if (this.stage === 5 && !this.said5 && d < 9) { this.look = Math.atan2(TABLE[0] - h.x, TABLE[1] - h.z); this.said5 = true; this.slip(); const s5 = v.takes(w.bridge, 5); v.later(0.4, () => v.speak(w.bridge, 5)); v.later(1.2 + s5, () => { v.speak(w.press, 4); this.busy = false; }); }
    if (this.stage === 7 && !this.said7 && d < 7) { this.said7 = true; v.later(0.3, () => v.speak(w.wait, 2)); const s7 = v.takes(w.wait, 2) + 0.8, p7 = v.takes(w.pay, 4.6); v.later(s7, () => { this.look = 90 * DEG; v.speak(w.pay, 4.6); v.g.sound.note?.('bell', 84, { gain: 0.16, wet: 0.7 }); v.g.sound.play('tick', { gain: 0.3, rate: 1.8 }); this.coin = v.t; this.paid = true; }); v.later(s7 + p7, () => { if (this.stage === 7) v.hud.hint(w.give[v.g.look.touch ? 1 : 0]); }); }
  }
  floor(h) { const f = this.v.S.now.floor(h.x, h.z, (h.y0 ?? LANE) + 0.4); return f > -5 ? f : LANE; }

  draw(things, kit, dots, lift) {
    const v = this.v, M = v.g.R.meshes;
    if (!this.on) {      // she waits on the hill, on the chair she has carried around for sixty years
      things.push({ mesh: M.chair, x: SHE[0], y: 4.2 - lift, z: SHE[1], yaw: 188 * DEG, scale: 1, color: LIN.red, squash: 1, base: 0.6 }, { mesh: M.sitter, x: SHE[0], y: 4.2 - lift, z: SHE[1], yaw: 188 * DEG, scale: 0.93, color: LIN.blue, squash: 1 + Math.sin(v.t * 1.4) * 0.008, base: 0 });
      if (save.village.gifts.arch) things.push({ mesh: M.print, x: SHE[0] + 0.12, y: 4.2 + 1.22 - lift, z: SHE[1] - 0.42, yaw: 188 * DEG, scale: 0.34, color: LIN.white, squash: 1, base: 0, nod: -0.7 });
      return;
    }
    things.push({ mesh: M.chair, x: SHE[0], y: 4.2 - lift, z: SHE[1], yaw: 188 * DEG, scale: 1, color: LIN.red, squash: 1, base: 0.6 });
    const h = this.her, f = h.y ?? this.floor(h); h.y0 = h.y ?? damp(h.y0 ?? f, f, 9, 0.016);
    things.push({ mesh: M[h.mesh], x: h.x, y: h.y0 - lift + (h.v > 0.1 ? 0.03 * Math.abs(Math.sin(h.step * 5.7)) : 0), z: h.z, yaw: h.yaw, scale: h.mesh === 'granny' ? 0.98 : 1, color: LIN.blue, squash: 1 + Math.sin(v.t * 1.4) * 0.008, tilt: h.v > 0.1 ? 0.035 * Math.sin(h.step * 5.7) : 0, nod: this.stage >= 8 ? 0.18 : 0, base: 0.5, fade: v.close(h) });
    if (this.stage >= 8) things.push({ mesh: M.print, x: h.x + 0.34, y: h.y0 + 0.92 - lift, z: h.z, yaw: -90 * DEG, scale: 0.36, color: LIN.white, squash: 1, base: 0, nod: -0.9 });
    if (this.glow > 0.01) { const k = this.glow; dots.push({ x: TABLE[0], y: 2.1 - lift + 0.7, z: TABLE[1], size: 7.5, color: [1, 0.66, 0.30], alpha: 0.34 * k }, { x: TABLE[0], y: 4.4 - lift, z: TABLE[1], size: 13, color: [1, 0.60, 0.26], alpha: 0.20 * k }); for (let i = 0; i < 14; i++) dots.push({ x: TABLE[0] + Math.sin(i * 2.4 + v.t * 0.2) * 1.7, y: 1.6 + ((i * 0.37 + v.t * 0.22) % 3.4) - lift, z: TABLE[1] + Math.cos(i * 2.4) * 1.7, size: 0.034, color: [1, 0.85, 0.5], alpha: 0.62 * k * Math.sin(((i * 0.37 + v.t * 0.22) % 3.4) / 3.4 * Math.PI) }); }
    if (this.shine > 0.01) dots.push({ x: 8.0, y: 2.0 - lift + 0.5, z: 24.4, size: 6, color: [1, 0.70, 0.36], alpha: 0.42 * this.shine });
    if (this.coin) dots.push({ x: 3.0, y: 1.12 - lift, z: 24.1, size: 0.14 + 0.05 * Math.sin(v.t * 5), color: [1, 0.86, 0.4], alpha: 0.9 });
  }

  /* the lake ------------------------------------------------------------------------------------------------- */
  /** the water has closed over it. Only the mirror still knows */
  async lake() {
    const v = this.v, g = v.g, d = save.village, w = words().fin; g.lidsTo = 1; g.lidSpeed = 0.7; await g.sleep(1500); if (g.town !== v) return;
    this.box?.remove(); d.fin = 'over'; d.ends = (d.ends || 0) + 1; v.chat.close(); keep(); v.hud.hide(); g.look.on = false; g.look.stop(); g.look.unlock(); g.state = 'card'; g.body(false); this.stage = 10; this.t = 0; this.frozen = false;
    const n = Object.keys(d.gifts).length;
    g.sound.bed('crickets', 0.10); g.sound.bed('water', 0.10); g.sound.bed('crowd', 0); g.sound.bed('gale', 0.01);
    const line = (t, cls = '') => el(`p.hand${cls}`, { text: t }), box = el('div.vlake', el('div.vlines', line(w.lights(n)), line(w.lights2)), el('div.vname', el('h1.hand', { text: w.by }), el('p', { text: w.maker })), el('div.row', el('button.btn.main', { onclick: () => this.back() }, w.back), el('button.btn.light', { onclick: () => this.share() }, w.share), el('button.btn.stay', { onclick: () => g.stay.open() }, words().stay.enter), el('button.btn.ghost', { onclick: () => (save.where.days[today()] ? g.where.roll() : g.where.daily()) }, words().where.name), el('button.btn.ghost', { onclick: () => { v.leave(); g.toTitle(); } }, words().quit)));
    g.hud.screen(el('div.screen.vdream', box)); g.lidsTo = 0; g.lidSpeed = 0.45;
    const show = (k, s) => setTimeout(() => box.classList.add(k), s * 1000); show('a', 3.6); show('b', 7.2); show('c', 11.5); show('d', 14.5);
    [0, 2, 4, 5, 4, 2, 7].forEach((q, i) => setTimeout(() => { if (g.town === v) g.sound.note?.('felt', g.sound.degree ? g.sound.degree(q, 0) : 57 + q, { gain: 0.24, wet: 1 }); }, 1600 + i * 900));
  }
  after() {}
  back() { const v = this.v; save.village.pos = null; save.village.fin = 'over'; keep(); v.leave(); v.open(); }
  scene(tall = false) {
    const v = this.v, S = v.S, g = v.g, M = g.R.meshes, lift = LANE + 0.02, tau = at_(20.9), things = [], kit = [], deep = [], d = save.village, sky = skyAt('sat', 1.27, { azimuth: 0.9 }), t = v.t;
    sky.uSunDir = [-0.50, 0.62, -0.60]; sky.uSunCol = [0.34, 0.40, 0.66];
    for (const m of v.cast.list) { if (!m.mesh && !m.kit) continue; const q = m.at(tau); if (q.hide || m.id === 'arch' || m.id === 'bridge') continue; const f = v.figure(m, q, lift, { lamps: 1, solid: true }); if (f) (f.kit ? kit : things).push({ ...f.item, only: 'mirror', fade: 1 }); }
    for (const h of S.kept) { const f = v.figure(h.m, { ...h.p, still: true }, lift, { time: h.tau, lamps: 1, solid: true }); if (f) (f.kit ? kit : things).push({ ...f.item, only: 'mirror', fade: 1, held: 0.3 }); deep.push({ x: h.p.x, y: h.p.y + 1.1 - lift, z: h.p.z, size: 4.2, color: [1, 0.72, 0.36], alpha: 0.24 }); }
    // lit windows, and the lanterns over the street
    for (const h of HOUSES) { const a = h.turn * DEG, c = Math.cos(a), n = Math.sin(a), up = h.floors > 1; for (const [p, q, y] of [[-h.w * 0.26, h.d / 2 + 0.3, 2.0], [h.w * 0.26, h.d / 2 + 0.3, 2.0], ...(up ? [[-h.w * 0.3, h.d / 2 + 0.3, 4.9], [h.w * 0.2, h.d / 2 + 0.3, 4.9]] : [])]) deep.push({ x: h.x + p * c + q * n, y: y - lift, z: h.z - p * n + q * c, size: 1.25, color: [1, 0.66, 0.30], alpha: 0.34 }); }
    for (const z of [48, 44, 38, 34, 27, 21, 14, 9]) for (const s of [-1.6, 0, 1.6]) deep.push({ x: s, y: 3.6 - lift, z, size: 0.62, color: [1, 0.42 + 0.2 * Math.abs(s), 0.20], alpha: 0.30 });
    for (let i = 0; i < 40; i++) deep.push({ x: Math.sin(i * 2.4) * (8 + i), y: 1.0 + (i % 5) * 0.7, z: 4 + Math.cos(i * 2.4) * (8 + i), size: 0.09, color: [1, 0.88, 0.5], alpha: 0.5 + 0.5 * Math.sin(t * 1.3 + i) });
    things.push({ mesh: M.moon, x: 34, y: 66, z: -120, yaw: 0.3, scale: 9, color: LIN.yellow, squash: 1, base: 0, hot: 0.25, phase: 1 });
    const r = v.ripples = v.ripples.filter((q) => q.age < 4); if (Math.random() < 0.012) r.push({ x: -10 + Math.random() * 30, z: 20 + Math.random() * 24, age: 0, k: 0.8 });
    return { time: t, sky, things, kit, dots: [], deep, ripples: r, cloudSet: 1, cloudDrift: 0.3, lift, age: 0, lamps: 1, flow: 0.1, glass: 0.62, still: 0.55, night: 0.85, lens: {}, tall };
  }
  view(tall) { const t = this.v.t; if (this.cam) return { roll: 0, bob: 0, ...this.cam }; return { eye: [-1.4 + Math.sin(t * 0.05) * 1.1, 2.35, tall ? 77 : 74.5], yaw: 0.03 + Math.sin(t * 0.037) * 0.014, pitch: tall ? -0.23 : -0.165, roll: 0, hfov: tall ? 0.66 : 1.04, bob: 0 }; }
  /** draws the screen by itself when there is nothing left to walk on */
  paint() { const v = this.v, g = v.g; if (this.stage !== 10) return false; const tall = g.aspect < 0.9; v.V.dreaming(this.view(tall), this.scene(tall), { gray: 0, fish: 0, edge: 0, blur: 0, flash: 0, dim: g.lens.dim, blink: g.lids, warm: 0, vignette: 0.26 }); return true; }

  /** a card with the lake on it */
  async share() {
    const v = this.v, w = words().fin, d = save.village, W = 1080, H = 1440, c = v.V.dreaming(this.view(true), this.scene(true), { edge: 0, flash: 0, blink: 0, dim: 1, grain: 0.04, vignette: 0.25 }, [W, H]), x = c.getContext('2d'), n = Object.keys(d.gifts).length;
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(10,8,30,.6)'; x.shadowBlur = 18; x.font = '92px Hand, serif'; x.fillText(w.by, W / 2, 190); x.font = '44px Hand, serif'; x.fillText(w.lights(n), W / 2, 262); x.font = '800 27px Round, sans-serif'; x.globalAlpha = 0.85; x.fillText('michaelypp.github.io/lake-believe', W / 2, H - 54);
    await saveCanvas(c, 'huli.jpg');
  }
}
const at_ = at;
