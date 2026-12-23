// One photograph as an upright film of twelve seconds: the lake with nobody in it, the camera comes up, a whole day runs
// past inside, the shutter, and there they stand. Then, once, all of it. Drawn live by the game itself while it is recorded.
import { words } from './words.js';
import { save } from '../save.js';
import { lang } from '../ui/i18n.js';
import { DAY, HOUR, clock } from './paths.js';
import { EYE } from './sim.js';
import { clamp, lerp, smooth, easeOut, backOut } from '../gfx/math.js';

const W = 720, H = 1280, K = 0.84;                       // how much of the width the finder takes
const HAND = 'Hand, "Kaiti SC", KaiTi, serif', FACE = 'Round, "PingFang SC", "Microsoft YaHei", sans-serif';
const T = { up: 1.5, spin: 1.95, still: 3.75, shot: 4.35, say: 5.2, bloom: 7.3, open: 7.9, close: 9.0, end: 9.6, stop: 12.0 };
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const card = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };

export class Reel {
  constructor(v, a) {
    const d = save.village.done[a.id], w = words(), S = v.S; this.v = v; this.a = a; this.d = d; this.length = T.stop;
    this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H; this.x = this.canvas.getContext('2d', { alpha: false });
    this.said = a.by ? w.wish[a.id] : w.asks[a.id][0]; this.after = a.by ? '' : w.asks[a.id][1];
    this.from = d.tau > DAY * 0.45 ? d.tau - 78 : d.tau + 78; this.gifts = new Set((save.village.gifts[a.id] || []).map(([id]) => id));
    this.held = (d.held || []).map(([id, tau]) => { const m = S.day.cast.find((c) => c.id === id), p = m?.at(tau); return p && !p.hide && { id, m, p: m.floats ? { ...p, y: S.water } : p, tau, born: 0, solids: [] }; }).filter(Boolean); if (d.you) v.greet(this.held, d.cam[0], d.cam[2]);
    const s = v.g.sound, cue = (at, f) => this.cues.push({ at, f }); this.cues = [];
    // she tells it herself, if there is time for all of it; the second line is the one that matters
    const V = v.voice, one = V.secs(this.said), two = V.secs(this.after), both = one > 0 && 0.45 + one + 0.3 + two < T.stop - 0.4, from = both ? Math.max(T.say, 0.75 + one) : T.say, tell = (text) => V.say(text, { near: 0.85 }) || s.murmur(text);
    cue(0.35, () => { s.play('swish', { gain: 0.16, rate: 1.1 }); if (both) tell(this.said); else s.murmur(this.said); }); cue(0.5, () => s.phrase(a.i % 8, { gain: 0.24 }));
    cue(T.up, () => s.play('swish', { gain: 0.3, rate: 1.2 })); for (let i = 0; i < 15; i++) cue(T.spin + 0.05 + (T.still - T.spin) * (0.5 - 0.5 * Math.cos(Math.PI * i / 15)), () => s.play('tick', { gain: 0.13, rate: 0.8 + i * 0.03 }));
    cue(T.spin, () => s.bed('crowd', 0.22)); cue(T.still, () => s.play('tick', { gain: 0.35, rate: 1.4 })); cue(T.shot, () => { s.play('shutter', { gain: 0.8, wet: 0.2 }); s.bed('crowd', 0); }); cue(T.shot + 0.28, () => { s.play('shimmer', { gain: 0.2, wet: 0.7 }); s.phrase((a.i + 1) % 8, { gain: 0.26 }); });
    if (this.after) cue(from, () => tell(this.after)); cue(T.bloom - 0.05, () => { s.play('whoosh', { gain: 0.34 }); s.bed('crowd', 0.4); s.bed('birds', 0.10); }); cue(T.bloom + 0.2, () => s.phrase((a.i + 2) % 8, { gain: 0.28 })); cue(T.close, () => { s.bed('crowd', 0); s.bed('birds', 0); s.play('swish', { gain: 0.24, rate: 0.8 }); }); cue(T.end + 0.25, () => s.enough());
    this.cues.sort((p, q) => p.at - q.at);
  }
  async prepare() { this.v.voice.load(this.said, this.after); try { await Promise.all([document.fonts.load(`400 60px ${HAND}`, this.said + this.after + words().fin.by), document.fonts.load(`900 30px ${FACE}`, '0123456789')]); } catch { /* other letters will do */ } this.granny = new Image(); this.granny.src = this.v.g.icon('granny', 'blue'); await this.granny.decode().catch(() => {}); if (this.d.first) this.under = this.v.under(this.d.first, 720); }

  /** the game draws it: today, and as much of that day as the camera shows */
  scene(t) {
    const v = this.v, S = v.S, R = v.g.R, d = this.d; v.lost.seen = null; const [x, y, z, yaw, pitch, hfov] = d.cam; if (R.w !== W || R.h !== H) R.resize(W, H);
    const was = [S.x, S.y, S.z, S.yaw, S.pitch, S.tau, S.held, S.kept, v.glow, v.bornAt, v.dog.hide, v.folk.apart], born = t - T.shot, taken = born >= 0;
    const tau = t < T.spin ? this.from : t < T.still ? lerp(this.from, d.tau, ease((t - T.spin) / (T.still - T.spin))) : t < T.bloom ? d.tau : Math.min(DAY - 0.5, d.tau + (t - T.bloom) * 0.9);
    Object.assign(S, { x, y, z, yaw, pitch, tau, held: taken ? this.held : [], kept: S.kept.filter((k) => !this.gifts.has(k.id)) }); v.bornAt = taken ? v.t - born : -9; v.glow = { ...v.glow, [this.a.id]: clamp((born - 0.3) / 2.6) }; v.dog.hide = true; v.folk.apart = 3.2; const n0 = v.notice; v.notice = d.you ? ease((t - T.still + 0.6) / 0.4) : 0;       // nobody in front of the lens
    const e = easeOut(clamp((t - T.up) / 0.36)) * (1 - ease((t - T.shot - 0.16) / 0.3)), k = 0.55 + 0.45 * e, big = ease((t - T.bloom) / (T.open - T.bloom)) * (1 - ease((t - T.close) / 0.5)), fh = K * W / H, push = 1 - 0.07 * ease((born - 0.4) / 2.6) * (1 - big);
    const rect = big > 0 ? [lerp(0.5, 0, big), lerp(0.5, 0, big), big, big] : [0.5 - K * k / 2, 0.5 - fh * k / 2 - (1 - e) * 0.42, K * k, fh * k], q = Math.sin(t * 0.8) * 0.004;
    const cam = { eye: [x, y + EYE + Math.sin(t * 0.9) * 0.006, z], yaw: yaw + q + (big > 0 ? 0.03 * Math.sin((t - T.bloom) * 0.9) : 0), pitch: pitch + Math.cos(t * 0.6) * 0.003, roll: 0, hfov: 2 * Math.atan(Math.tan(hfov / 2) / K * push), bob: 0 };
    const flash = taken ? Math.exp(-born * 7) : 0, end = ease((t - T.end) / 0.6), inside = e > 0.02 || big > 0.004;
    v.V.render(cam, v.now(), inside ? v.then(t > T.still && t < T.bloom) : null, rect, { gray: 0, fish: 0, edge: 0, blur: 0, flash: flash * 0.8, dim: 1 - 0.5 * end, blink: 1 - ease((t - 0.02) / 0.5), warm: 0, vignette: 0.24 });
    this.x.globalAlpha = 1; this.x.drawImage(R.canvas, 0, 0, W, H);
    [S.x, S.y, S.z, S.yaw, S.pitch, S.tau, S.held, S.kept, v.glow, v.bornAt, v.dog.hide, v.folk.apart] = was; v.notice = n0;
    return { e, rect, tau, big, end };
  }

  /** a line as it would be written by hand: broken at the commas, centred or not */
  rows(text, size, room) { const x = this.x, zh = lang.id === 'zh', parts = zh ? text.match(/…*[^，。？！：；、…]+[，。？！：；、]*(?:…+$)?/g) || [text] : text.split(/(?<= )/), out = ['']; x.font = `400 ${size}px ${HAND}`; for (const p of parts) { if (out[out.length - 1] && x.measureText(out[out.length - 1] + p.trimEnd()).width > room) out.push(''); if (zh && x.measureText(p).width > room) { for (const c of p) { if (x.measureText(out[out.length - 1] + c).width > room) out.push(''); out[out.length - 1] += c; } } else out[out.length - 1] += p; } return out.map((q) => q.trim()); }
  /** a slip of paper with her sentence on it */
  slip(t) {
    const x = this.x, a = backOut(clamp((t - 0.35) / 0.45), 1.3), b = ease((t - T.shot - 0.2) / 0.35); if (t < 0.35 || b >= 1) return; const size = this.said.length > (lang.id === 'zh' ? 34 : 110) ? 40 : 46, L = this.rows(this.said, size, 520), h = L.length * size * 1.4 + 56, w = Math.min(600, Math.max(...L.map((l) => x.measureText(l).width)) + 76);
    x.save(); x.translate(W / 2, 62 + h / 2 - (1 - a) * 260 - b * 420); x.rotate(-0.018); x.shadowColor = 'rgba(20,10,35,.42)'; x.shadowBlur = 34; x.shadowOffsetY = 12; x.fillStyle = this.a.by ? '#dcebf3' : '#f8f7f4'; card(x, -w / 2, -h / 2, w, h, 8); x.fill(); x.shadowColor = 'transparent';
    x.fillStyle = '#17131f'; x.font = `400 ${size}px ${HAND}`; x.textAlign = 'left'; x.textBaseline = 'middle'; const n = Math.floor((t - 0.7) * (lang.id === 'zh' ? 17 : 52)); let c = 0; L.forEach((l, i) => { x.fillText(l.slice(0, Math.max(0, n - c)), -w / 2 + 38, -h / 2 + 28 + (i + 0.5) * size * 1.4); c += l.length; }); x.restore();
  }
  /** the camera in front of your eyes */
  finder(q, t) {
    if (q.e < 0.02 || q.big > 0) return; const x = this.x, [a, b, w, h] = q.rect, X = a * W, Y = (1 - b - h) * H, w1 = w * W, h1 = h * H, r = 20, strip = 78, still = t > T.still;
    if (this.under) { x.save(); x.globalAlpha = 0.5 * Math.min(1, q.e * 1.6); x.drawImage(this.under, X, Y, w1, h1); x.restore(); }      // it was on the film already
    x.save(); x.globalAlpha = Math.min(1, q.e * 1.6); x.fillStyle = '#1b1722'; x.beginPath(); x.roundRect?.(X - r, Y - r, w1 + 2 * r, h1 + 2 * r + strip, 26); x.roundRect?.(X, Y, w1, h1, 6); x.fill('evenodd');
    if (still) { x.lineWidth = 7; x.strokeStyle = '#ffcb2b'; card(x, X + 3, Y + 3, w1 - 6, h1 - 6, 6); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,.55)'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 19px ${FACE}`; for (let i = 0; i <= 16; i++) { const px = X + 26 + (w1 - 52) * i / 16, big = i % 3 === 0; x.fillRect(px - 1, Y + h1 + 14, 2, big ? 20 : 12); if (big) x.fillText(String(i + 6), px, Y + h1 + 62); }
    const px = X + 26 + (w1 - 52) * q.tau / DAY; x.fillStyle = '#ee4b34'; x.fillRect(px - 2.5, Y + h1 + 8, 5, 34); x.fillStyle = q.tau > 13 * HOUR ? '#fdf3d0' : '#ffcb2b'; x.beginPath(); x.arc(px, Y + h1 + 10, 11, 0, 7); x.fill();
    const text = words().time(...clock(q.tau)); x.font = `900 27px ${FACE}`; const tw = x.measureText(text).width + 34; x.fillStyle = still ? '#ffcb2b' : 'rgba(23,19,31,.7)'; card(x, X + 16, Y + 16, tw, 46, 23); x.fill(); x.fillStyle = still ? '#17131f' : '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(text, X + 33, Y + 40); x.restore();
  }
  /** what she says when she sees it */
  says(t) {
    const a = ease((t - T.say) / 0.3) * (1 - ease((t - T.bloom + 0.3) / 0.3)); if (!this.after || a <= 0) return; const x = this.x, size = 42, L = this.rows(this.after, size, 470), h = L.length * size * 1.38 + 44, w = Math.max(...L.map((l) => x.measureText(l).width)) + 64, X = Math.max(118, W / 2 - w / 2 + 44), Y = 1130 - h;
    x.save(); x.globalAlpha = a; x.translate(0, (1 - a) * 24); x.shadowColor = 'rgba(20,10,35,.4)'; x.shadowBlur = 26; x.shadowOffsetY = 10; x.fillStyle = '#f8f7f4'; card(x, X, Y, w, h, 8); x.fill(); x.shadowColor = 'transparent';
    x.fillStyle = '#d8ecf6'; x.beginPath(); x.arc(X - 30, Y + h / 2, 52, 0, 7); x.fill(); if (this.granny.width) { x.save(); x.beginPath(); x.arc(X - 30, Y + h / 2, 50, 0, 7); x.clip(); x.drawImage(this.granny, X - 84, Y + h / 2 - 50, 108, 108); x.restore(); } x.lineWidth = 6; x.strokeStyle = '#fff'; x.beginPath(); x.arc(X - 30, Y + h / 2, 52, 0, 7); x.stroke();
    x.fillStyle = '#17131f'; x.font = `400 ${size}px ${HAND}`; x.textAlign = 'left'; x.textBaseline = 'middle'; L.forEach((l, i) => x.fillText(l, X + 36, Y + 22 + (i + 0.5) * size * 1.38)); x.restore();
  }
  title(q, t) {
    if (q.end <= 0) return; const x = this.x, w = words(), a = ease((t - T.end - 0.2) / 0.5), b = ease((t - T.end - 0.75) / 0.5), zh = lang.id === 'zh'; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(10,6,30,.7)'; x.shadowBlur = 40; x.fillStyle = '#fff'; x.globalAlpha = a;
    if (zh) { x.font = `400 154px ${HAND}`; x.fillText(w.fin.by, W / 2, 560 + (1 - a) * 26); } else { const L = this.rows(w.fin.by, 104, 600); x.font = `400 104px ${HAND}`; L.forEach((l, i) => x.fillText(l, W / 2, 560 + (i - (L.length - 1) / 2) * 118 + (1 - a) * 26)); }
    x.globalAlpha = b; x.font = `400 ${zh ? 40 : 38}px ${HAND}`; this.rows(w.reel, zh ? 40 : 38, 600).forEach((l, i) => x.fillText(l, W / 2, (zh ? 706 : 760) + i * 56)); x.font = `900 27px ${FACE}`; x.fillStyle = '#ffcb2b'; x.fillText('michaelypp.github.io/lake-believe', W / 2, 1150); x.fillStyle = 'rgba(255,255,255,.9)'; x.font = `800 24px ${FACE}`; x.fillText(w.fin.maker, W / 2, 1196); x.restore();
  }
  draw(t) { t = Math.min(t, T.stop - 0.001); const q = this.scene(t); this.finder(q, t); this.slip(t); this.says(t); this.title(q, t); const x = this.x, out = ease((t - T.stop + 0.35) / 0.35); if (out > 0) { x.globalAlpha = out; x.fillStyle = '#17131f'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; } }
}
