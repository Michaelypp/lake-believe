// Ten pictures as an upright film of sixteen seconds. They fall onto the water one after the other, and with every one of
// them the rows behind fill up. Then you, the shutter, and it gets dark. The game draws it live while it is recorded.
import { words } from './words.js';
import { heads } from './back.js';
import { lang } from '../ui/i18n.js';
import { clamp, lerp, easeOut, backOut } from '../gfx/math.js';

const W = 720, H = 1280, HAND = 'Hand, "Kaiti SC", KaiTi, serif', FACE = 'Round, "PingFang SC", "Microsoft YaHei", sans-serif';
const UP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
/** where they land: left, right, and never quite on top of each other */
const PILE = [[-150, 20, -0.09], [140, -15, 0.07], [-20, 45, 0.03], [205, 50, -0.06], [-215, 62, 0.10], [60, 10, -0.12], [-95, -25, 0.05], [165, 64, 0.11], [-165, 30, -0.04], [15, 56, 0.02]];

export class StayReel {
  /** q: how many times larger than 720 × 1280 */
  constructor(v, q = 1) {
    const took = v.took.filter((q) => q.who?.length), n = took.length, step = clamp(4.4 / Math.max(1, n), 0.10, 0.60), last = 1.45 + n * step, s = v.g.sound; this.v = v; this.q = q; this.took = took; this.step = step; this.at = took.map((_, i) => 1.45 + i * step);
    const T = this.T = { me: last + 0.30, shot: last + 1.15, dusk: last + 1.65, tell: last + 7.3, stop: last + 10.2 }; this.length = T.stop;
    this.canvas = document.createElement('canvas'); this.canvas.width = W * q; this.canvas.height = H * q; this.x = this.canvas.getContext('2d', { alpha: false });
    // when each of them turns up, and how many there are by then
    this.when = new Map(); took.forEach((q, i) => q.who.forEach((id, k) => { if (!this.when.has(id)) this.when.set(id, this.at[i] + 0.16 + Math.min(k * 0.028, step * 0.8)); }));
    this.list = v.S.kept.filter((h) => h.clock !== undefined && heads(h.m)); this.total = this.list.reduce((k, h) => k + heads(h.m), 0);
    this.cues = []; const cue = (at, f) => this.cues.push({ at, f });
    cue(0.15, () => s.play('swish', { gain: 0.2, rate: 0.9 })); cue(0.3, () => s.note('felt', 48, { gain: 0.2, wet: 0.7 }));
    this.at.forEach((t, i) => { if (step > 0.2 || i % 2 === 0) cue(t, () => s.play('shutter', { gain: 0.42, rate: 0.96 + 0.02 * i, wet: 0.15 })); const k = Math.min(5, took[i].who.length); for (let j = 0; j < k; j++) cue(t + 0.12 + j * 0.05, () => s.note('pluck', 57 + UP[Math.min(10, (i >> 1) + j)], { gain: 0.15, wet: 0.45 })); });
    cue(T.me, () => s.play('swish', { gain: 0.26, rate: 1.2 })); cue(T.shot, () => { s.play('shutter', { gain: 0.9, wet: 0.2 }); [0, 4, 7, 12, 16].forEach((d, i) => s.note('felt', 60 + d, { gain: 0.2, at: (s.ctx?.currentTime || 0) + 0.25 + i * 0.12, wet: 0.7 })); });
    // her song: as many lines as fit before the shutter, and two more in the evening. A line takes 3.24 seconds
    const lines = Math.max(1, Math.floor((T.shot - 0.3) / 3.24)); for (let i = 0; i < lines; i++) cue(Math.max(0.3, T.shot - 0.15 - (lines - i) * 3.24), () => s.phrase(i, { gain: 0.17 })); for (const i of [0, 1]) cue(T.dusk + 0.9 + i * 3.24, () => s.phrase(lines + i, { gain: 0.24 }));
    cue(T.tell + 1.7, () => s.enough()); this.cues.sort((a, b) => a.at - b.at);
  }
  async prepare() {
    const w = words(), W_ = w.stay; try { await Promise.all([document.fonts.load(`400 60px ${HAND}`, W_.name + W_.dare + W_.shots(10)), document.fonts.load(`900 60px ${FACE}`, '0123456789+' + W_.count)]); } catch { /* other letters will do */ }
    await Promise.all(this.took.map(async (q) => { const i = new Image(); i.src = q.small; await i.decode().catch(() => {}); this.pics ||= new Map(); this.pics.set(q, i); }));
  }

  /** the village as it is now is put aside, and comes back when the film is over */
  begin() {
    const v = this.v, A = v.alive; this.was = { v: { warm: v.warm, patches: v.patches, eve: v.eve, dusk: v.dusk, lamped: v.lamped, pic: v.pic, reading: v.reading }, hide: v.dog.hide, lamps: A.lamps.slice(), lampAt: { ...A.lampAt }, list: this.list.map((h) => [h, h.show, h.grow, h.lamp, h.lit]) };
    A.lamps.length = 0; for (const h of this.list) { h.lamp = h.lit = null; } Object.assign(v, { eve: 0, dusk: 0, lamped: 0, reading: v.reading || { pitch: 0 }, patches: [{ x: v.mid.x, z: v.mid.z - 2, r: 5, k: 0 }], warm: 0 }); this.base = v.t; this.last = 0;
  }
  end() {
    const v = this.v, w = this.was; if (!w) return; this.was = null; Object.assign(v, w.v); v.dog.hide = w.hide; v.alive.lamps.splice(0, 99, ...w.lamps); v.alive.lampAt = w.lampAt; for (const [h, show, grow, lamp, lit] of w.list) Object.assign(h, { show, grow, lamp, lit });
  }
  /** what is left on the page when it is over: all of them, in the evening */
  still() { if (this.kept) this.x.drawImage(this.kept, 0, 0, W, H); this.end(); }

  scene(t) {
    if (!this.was) this.begin(); const v = this.v, T = this.T, R = v.g.R, gone = clamp(t - this.last, 0, 2), t0 = v.t; const w = W * this.q, h = H * this.q; if (R.w !== w || R.h !== h) R.resize(w, h); v.t = this.base + t; let n = 0;
    for (const h of this.list) { const a = t - (this.when.get(h.id) ?? this.at[0]); h.show = a > 0 ? 1 : 0; h.grow = a > 0 ? 0.35 + 0.65 * backOut(clamp(a / 0.30)) : 1; if (a > 0) n += heads(h.m); }
    const k = clamp(n / 48); v.warm += (k - v.warm) * (1 - Math.exp(-gone * 4)); v.patches[0].k = ease((t - this.at[0]) / 1.4); v.patches[0].r = 5 + 7 * k; v.pic = t > T.me ? this.was.v.pic || {} : null; v.dog.hide = t < T.me;
    // the evening in small steps, however few pictures a second there are. There is a lot of sky in an upright one, so the lanterns climb faster
    for (let left = gone; left > 0.001; left -= 0.1) { const dt = Math.min(left, 0.1), s = t - left + dt; if (s < T.dusk) continue; v.t = this.base + s; v.eve ||= 0.001; if (!v.lamped && v.eve > 0.08) v.lamped = v.t; v.evening(dt); for (const h of this.list) if (h.lamp) { h.lamp.y += 0.40 * dt; h.lamp.z += 0.16 * dt; } }
    this.last = t; v.t = this.base + t;
    const S = v.shotFrom, near = 1 - 0.10 * ease((t - 1.2) / (T.shot - 1.2)) - 0.06 * ease((t - T.dusk) / 6), up = 0.075 * ease((t - T.dusk) / 5), e = S.eye, cam = { eye: [e[0] + 0.25 * Math.sin(t * 0.3), e[1] + 0.02 * Math.sin(t * 0.8), e[2]], yaw: -0.018 * Math.sin(t * 0.3), pitch: S.pitch + 0.045 + up, roll: 0, hfov: 2 * Math.atan(Math.tan(S.hfov / 2) * near * 1.03), bob: 0 };
    const flash = (at, a, f) => (t > at ? a * Math.exp(-(t - at) * f) : 0), light = Math.max(flash(T.shot, 0.95, 5), ...this.at.map((q) => flash(q, 0.16, 12)));
    v.V.render(cam, v.now({ from: { x: e[0], y: S.eye[1] - 1.6, z: e[2] } }), null, null, { gray: 0, fish: 0, edge: 0, blur: 0, flash: light, dim: 1, blink: 1 - ease((t - 0.02) / 0.5), warm: 0, vignette: 0.24 });
    this.x.setTransform(this.q, 0, 0, this.q, 0, 0); this.x.globalAlpha = 1; this.x.drawImage(R.canvas, 0, 0, W, H); v.t = t0; return n;
  }

  /** the ten of them, thrown down on the water */
  pile(t) {
    const x = this.x, away = 760 * ease((t - this.T.me) / 0.55); if (away > 750) return; const S = 236, B = 11;
    this.took.forEach((q, i) => {
      const a = t - this.at[i]; if (a < 0) return; const u = easeOut(clamp(a / 0.26)), [px, py, r] = PILE[i % 10], k = lerp(2.3, 1, u); x.save(); x.globalAlpha = clamp(a / 0.06); x.translate(W / 2 + px * u, lerp(640, 1015 + py, u) + away); x.rotate(r * u); x.scale(k, k);
      x.shadowColor = 'rgba(20,10,35,.42)'; x.shadowBlur = 26; x.shadowOffsetY = 9; x.fillStyle = '#fbfaf6'; x.fillRect(-S / 2 - B, -S / 2 - B, S + 2 * B, S + 2 * B + 38); x.shadowColor = 'transparent'; const p = this.pics?.get(q); if (p?.width) x.drawImage(p, -S / 2, -S / 2, S, S); else { x.fillStyle = '#c9c2d4'; x.fillRect(-S / 2, -S / 2, S, S); }
      x.font = `900 34px ${FACE}`; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillStyle = '#d2432d'; x.fillText(`+${q.n}`, S / 2 - 2, S / 2 + 26); x.restore();
    });
  }
  /** as large as it fits */
  line(text, y, size, room = 612) { const x = this.x; x.font = `400 ${size}px ${HAND}`; const w = x.measureText(text).width; if (w > room) x.font = `400 ${Math.floor(size * room / w)}px ${HAND}`; x.fillText(text, W / 2, y); }
  /** what it is called, and then how many there are */
  count(t, n) {
    const x = this.x, w = words().stay, zh = lang.id === 'zh', a = ease((t - 0.2) / 0.4) * (1 - ease((t - this.at[0] + 0.12) / 0.2)); x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = 'rgba(16,8,36,.62)'; x.shadowBlur = 26;
    if (a > 0) { x.globalAlpha = a; this.line(w.name, 216, 138); this.line(w.shots(this.took.length), zh ? 326 : 308, 46); }
    if (n > 0) { if (n !== this.n) { this.n = n; this.hit = t; } const k = 1 + 0.16 * Math.exp(-(t - this.hit) * 11); x.globalAlpha = 1; x.save(); x.translate(W / 2, 176); x.scale(k, k); x.font = `900 178px ${FACE}`; x.fillStyle = '#ffcb2b'; x.fillText(String(n), 0, 0); x.restore(); x.font = `800 38px ${FACE}`; x.fillStyle = '#fff'; x.fillText(w.count, W / 2, 296); }
    x.restore();
  }
  /** and you? */
  tell(t) {
    const a = ease((t - this.T.tell) / 0.6), b = ease((t - this.T.tell - 0.5) / 0.5); if (a <= 0) return; const x = this.x, w = words(), g = x.createLinearGradient(0, 860, 0, H); g.addColorStop(0, 'rgba(23,16,40,0)'); g.addColorStop(0.45, `rgba(23,16,40,${0.62 * a})`); g.addColorStop(1, `rgba(23,16,40,${0.82 * a})`); x.fillStyle = g; x.fillRect(0, 860, W, H - 860);
    x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(10,6,30,.7)'; x.shadowBlur = 24; x.fillStyle = '#fff'; x.globalAlpha = a; this.line(w.stay.dare, 1030 + (1 - a) * 22, 78); x.globalAlpha = b; x.font = `900 31px ${FACE}`; x.fillStyle = '#ffcb2b'; x.fillText('michaelypp.github.io/lake-believe', W / 2, 1126); x.fillStyle = 'rgba(255,255,255,.92)'; x.font = `800 26px ${FACE}`; x.fillText(w.fin.by, W / 2, 1176); x.restore();
  }
  draw(t) {
    t = Math.min(t, this.length - 0.001); const n = this.scene(t), x = this.x, T = this.T; this.pile(t); this.count(t, n);
    if (t > T.tell - 0.3 && !this.kept) { const c = this.kept = document.createElement('canvas'); c.width = W * this.q; c.height = H * this.q; c.getContext('2d').drawImage(this.canvas, 0, 0); }
    this.tell(t); const out = ease((t - T.stop + 0.35) / 0.35); if (out > 0) { x.globalAlpha = out; x.fillStyle = '#17131f'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
  }
}
