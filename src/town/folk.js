// Who else is here today. A drowned village that comes out of its lake for one winter is something to look at; some of
// them have come for more than that. Each stands about, says something when you come close, and wishes for something.
import { LANE, SOIL } from './houses.js';
import { hill, SHE } from './map.js';
import { words } from './words.js';
import { STATE } from './alive.js';
import { TELLS } from './guide.js';
import { lang } from '../ui/i18n.js';
import { save, keep } from '../save.js';
import { clamp, smooth, wrap, lin } from '../gfx/math.js';

const DEG = Math.PI / 180;
/** mesh, colour, where, which way (degrees, 0 = south); ask: what they wish for (see day1.js). turns: looks round at you */
/** how they sound, see audio/babble.js */
const TALK = { streamer: 'lad', snapper: 'lad', tourist: 'lad', gauger: 'man', hooker: 'man', vendor: 'man', painter: 'man', oldman: 'grandpa', oldlady: 'old', kid: 'child', netkid: 'child' };
export const FOLK = [
  { id: 'streamer', mesh: 'streamer', color: '#f2b632', x: 1.75, z: 45.2, look: -25, ask: 'stream', hops: true },
  { id: 'gauger', mesh: 'gauger', color: '#f27a1f', x: 3.8, z: 7.0, look: -150, ask: 'born', turns: true },
  { id: 'hooker', mesh: 'hooker', color: '#7f9a6a', x: 9.7, z: 5.35, look: 180, ask: 'bite', h: 1.5 },
  { id: 'snapper', mesh: 'snapper', color: '#d9482f', x: 0.15, z: -7.9, look: 180, ask: 'wed', hops: true },
  { id: 'bride', mesh: 'bride', color: '#fdfaf4', x: 0.72, z: -11.2, look: -8, with: 'snapper' },
  { id: 'groom', mesh: 'groom', color: '#2f3950', x: -0.42, z: -11.25, look: 6, with: 'snapper' },
  { id: 'oldlady', mesh: 'oldlady', color: '#a58ac0', x: 8.9, z: -17.9, look: -40, ask: 'wait', next: 'late', h: 1.5, then: [9.85, -15.3, -145], slow: 6 },
  { id: 'kid', mesh: 'kid', color: '#4fa9e0', x: 0.7, z: -27.3, look: 180, ask: 'show', h: 1.35, k: 0.78, hops: true },
  // on the road in, where the sausages are
  { id: 'vendor', mesh: 'vendor', color: '#e8a13a', x: -6.15, z: 59.3, look: 84, ask: 'shout', y: hill(-6.15, 59.3) - 0.02, turns: true },
  { id: 'tourist', mesh: 'tourist', color: '#7fb4d8', x: 2.55, z: 56.6, look: -160, y: hill(2.55, 56.6) - 0.02 },
  { id: 'sitter', mesh: 'oldlady', color: '#d98a6a', x: -7.5, z: 62.2, look: 60, y: hill(-7.5, 62.2) - 0.03, with: 'vendor' },
  // at the canal
  { id: 'scarfa', mesh: 'scarfa', color: '#2fa7a0', x: -6.6, z: 6.3, look: 62 },
  { id: 'friend', mesh: 'tourist', color: '#c96a86', x: -4.3, z: 7.5, look: -120, with: 'scarfa' },
  { id: 'netkid', mesh: 'netkid', color: '#f2b632', x: 13, z: 5.2, look: 90, k: 0.95, h: 1.4, path: { at: [[12.6, 5.3], [21.5, 5.2], [21.5, 6.4], [12.6, 6.3]], v: 1.9, stops: 0.28 } },
  { id: 'painter', mesh: 'painter', color: '#6f7fb0', x: -14.4, z: -6.0, look: 78, h: 1.5 },
  // follow the flag
  { id: 'guide', mesh: 'guide', color: '#3f8f5a', x: 20, z: 6.2, look: 90, h: 2.3, ask: 'lively', path: { at: [[30, 6.4], [30, 7.3], [-2, 7.3], [-14, 6.9], [-14, 5.9], [-2, 5.9]], v: 0.95 } },
  ...[['#e07a4a', 0.35], ['#7a9fd0', -0.4], ['#d9b64a', 0.3], ['#9a7fc0', -0.3]].map(([color, off], i) => ({ id: `flock${i}`, mesh: 'tourist', color, x: 20, z: 6.2, look: 90, k: [1, 0.94, 0.80, 1.03][i], with: 'guide', behind: 1.5 + i * 1.25, off })),
  // music, on the square
  { id: 'dancer', mesh: 'dancea', color: '#e0457b', x: -6.5, z: -12.3, look: 0, ask: 'dance', dance: 0 },
  ...[[-8.1, -12.6, '#f28a3c'], [-7.3, -14.0, '#3f9fc0'], [-5.6, -13.9, '#8a62b8'], [-4.6, -12.7, '#4fa86a']].map(([x, z, color], i) => ({ id: `dance${i}`, mesh: 'dancea', color, x, z, look: 0, with: 'dancer', dance: i + 1 })),
  { id: 'oldman', mesh: 'oldman', color: '#e9e2d2', x: -10.9, z: -34.2, look: -100, ask: 'door', y: SOIL, then: [-12.1, -41.9, -95], turns: true },
].map((f) => ({ h: 1.85, k: 1, y: LANE, ...f }));
const NEAR = 6.6;
/** where somebody is on a round: s metres along a closed line of points */
function round(at, s) { const n = at.length, L = at.map((p, i) => Math.hypot(p[0] - at[(i + 1) % n][0], p[1] - at[(i + 1) % n][1])), all = L.reduce((a, b) => a + b, 0); let k = ((s % all) + all) % all, i = 0; while (k > L[i]) { k -= L[i]; i = (i + 1) % n; } const a = at[i], b = at[(i + 1) % n], u = k / L[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[0] - a[0], b[1] - a[1])]; }

export class Folk {
  constructor(v) {
    this.v = v;
    this.list = FOLK.map((f) => ({ ...f, col: lin(f.color), yaw: f.look * DEG, i: 0, line: '', until: 0, rest: 0, queue: [], happyAt: -99, done: !!f.ask && !!save.village.done[f.ask] }));
    for (const f of this.list) if (f.done && f.then) [f.x, f.z, f.look] = f.then, f.yaw = f.look * DEG;
  }
  get(id) { return this.list.find((f) => f.id === id); }
  where(id) { const f = this.get(id); return this.v.spotOn(f.x, f.y + f.h * 0.7, f.z); }
  say(f, text) {
    const v = this.v, S = v.S, d = Math.hypot(f.x - S.x, f.z - S.z), p = v.g.sound.murmur?.(text, { who: TALK[f.id] || 'woman', id: f.id, pan: clamp(Math.sin(Math.atan2(f.x - S.x, S.z - f.z) - S.yaw), -0.8, 0.8), gain: 0.85 / (1 + d * 0.10) });
    f.line = text; f.at = save.set.calm ? null : p?.at; f.until = v.t + Math.max((p?.end || 0) + 1.1, 1.7 + text.length * (lang.id === 'zh' ? 0.15 : 0.058));
  }
  /** somebody is talking, is only taking a breath, or is about to ask you something */
  get busy() { const t = this.v.t, m = save.village.met; return this.list.some((f) => f.line || !f.gone && (f.i > 0 && f.d < NEAR && t < f.rest + 2.5 || f.ask && !f.done && !m[f.id] && f.front > 0.8 && f.d < 5.6)); }
  /** something slips out of them, unless somebody is talking already */
  blurt(f, text) { const v = this.v; if (f.gone || v.S.up || v.voiceEnd || v.alive.talking().length || this.list.some((q) => q.line)) return; v.chat.hush(); this.say(f, text); }
  /** their wish came true */
  happy(id, ask) { const f = this.get(id), again = ask && ask === f.next, W = words().folk[id], w = again ? W.again : W, v = this.v; f.done = true; f.happyAt = v.t; f.line = ''; f.queue = [w.done, w.done2].filter(Boolean); f.must = true; f.rest = v.t + (again ? 7.2 : 0.9); f.i = 0; if (f.then && !again) v.later(f.slow || 2.4, () => { f.walk = { t: 0, from: [f.x, f.z], secs: 6.5 }; }); if (id === 'snapper') for (const t of [2.2, 3.4, 4.3]) v.later(t, () => { v.g.lens.flash = Math.max(v.g.lens.flash, 0.35); v.g.sound.play('shutter', { gain: 0.25, rate: 1.2 }); }); if (w.she) v.later(again ? 14.5 : 9.5, () => { if (!v.voiceEnd) v.speak(w.she, 4.6); }); }

  /** somebody out of a photograph is suddenly standing among them */
  behold(keeps, given, lines = 0) {
    const v = this.v, W = words(), t = v.t, S = v.S; this.told ||= {}; let n = 0; if (v.fin.on) return; const gone = new Set(given.map(([a]) => a.by));
    for (const o of [...keeps].sort((a, b) => b.size - a.size).slice(0, 4)) {
      const x = o.p.x, z = o.p.z, near = this.list.filter((f) => !f.gone && !f.walk && !gone.has(f.id) && !gone.has(f.with) && Math.hypot(f.x - x, f.z - z) < 9.5 && Math.hypot(f.x - S.x, f.z - S.z) < 15 && Math.abs((o.p.y || 0) - f.y) < 4).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      for (const f of near) { if (f.look2 && t < f.look2.till - 5) continue; f.look2 = { x, z, till: t + 7.5 }; if (o.size > 0.2 || /elephant|goose|clown/.test(o.id)) f.startAt = t + 0.35 + Math.random() * 0.25; }
      const own = near.filter((f) => W.folk[f.id] && !this.told[f.id + o.id]), any = STATE.has(o.p.mesh) && W.meet.any[o.p.mesh] || W.meet.any[o.id]; let said = 0;
      for (const f of own) {
        if (n > 1) break; const m = W.meet[f.id], line = m?.[o.id] || (said || !any ? m?.any : null) || (any && any[Math.min(said, any.length - 1)]) || m?.any; if (!line) continue;
        this.told[f.id + o.id] = 1; f.line = ''; f.queue = [line]; f.rest = t + 0.75 + n * 0.8 + (lines ? 1.1 + lines * 1.2 : 0); f.stale = f.rest + 9; n++; said++;
      }
    }
  }
  /** those who are going somewhere */
  stroll(f, dt, d) {
    const p = f.path, S = this.v.S; f.go = (f.go ?? 1) + ((d < 3.0 || f.line || f.look2 && this.v.t < f.look2.till || (p.stops && Math.sin(this.v.t * 0.7) < -1 + p.stops * 2) ? 0 : 1) - (f.go ?? 1)) * Math.min(1, dt * 5); f.s = (f.s ?? 7) + p.v * f.go * dt; f.step = f.go > 0.3;
    const [x, z, yaw] = round(p.at, f.s); f.x = x; f.z = z; if (f.step) f.yaw += wrap(yaw - f.yaw) * (1 - Math.exp(-dt * 5)); else if (d < 5 || f.look2 && this.v.t < f.look2.till) f.yaw += wrap((f.look2 && this.v.t < f.look2.till ? Math.atan2(f.look2.x - x, f.look2.z - z) : Math.atan2(S.x - x, S.z - z)) - f.yaw) * (1 - Math.exp(-dt * 4)); const y = S.now.floor(x, z, LANE + 0.5); f.y = y > -5 ? y : LANE;
  }
  trailing(f, dt) { const g = this.get(f.with), [x, z, yaw] = round(g.path.at, (g.s ?? 7) - f.behind), c = Math.cos(yaw), s = Math.sin(yaw); f.x = x + c * f.off; f.z = z - s * f.off; f.step = g.step; f.yaw += wrap((g.step ? yaw : yaw + 0.5 * f.off) - f.yaw) * (1 - Math.exp(-dt * 4)); const y = this.v.S.now.floor(f.x, f.z, LANE + 0.5); f.y = y > -5 ? y : LANE; }

  tick(dt) {
    const v = this.v, S = v.S, t = v.t, away = v.fin.stage >= 2;
    for (const f of this.list) {
      if (away && f.id !== 'gauger') { f.gone = true; continue; } if (v.fin.stage >= 4) { f.gone = true; continue; }
      const dx = S.x - f.x, dz = S.z - f.z, d = Math.hypot(dx, dz);
      if (f.path) this.stroll(f, dt, d); else if (f.behind) this.trailing(f, dt); else if (f.walk) { const k = f.walk; k.t = Math.min(1, k.t + dt / k.secs); f.x = k.from[0] + (f.then[0] - k.from[0]) * k.t; f.z = k.from[1] + (f.then[1] - k.from[1]) * k.t; f.yaw = k.t < 1 ? Math.atan2(f.then[0] - k.from[0], f.then[1] - k.from[1]) : f.then[2] * DEG; f.step = k.t < 1; if (k.t >= 1) { f.walk = null; f.look = f.then[2]; f.bow = f.id === 'oldman'; } } else {
        const to = f.look2 && t < f.look2.till && f.dance === undefined ? Math.atan2(f.look2.x - f.x, f.look2.z - f.z) : f.turns && d < 4.2 && !f.done ? Math.atan2(dx, dz) : f.dance !== undefined && this.get('dancer').done ? 1.85 : f.look * DEG; f.yaw += wrap(to - f.yaw) * (1 - Math.exp(-dt * 3));
      }
      f.d = d; f.front = d < 0.5 ? 1 : -(dx * Math.sin(S.yaw) - dz * Math.cos(S.yaw)) / d;
      if (f.line && t > f.until) { f.line = ''; f.rest = t + 0.5; if (!f.queue.length) { f.must = false; if (f.said) { f.i++; if (f.i >= f.said) { f.i = 0; f.rest = t + (f.done || !f.ask ? 26 : 14); this.calm = t + 3.5; if (!f.done) this.met(f); } } } }
      if (f.queue.length && !f.must && t > f.stale) f.queue = [];
      if (f.i && !f.line && d > NEAR + 1.5) { f.i = 0; if (f.ask && !f.done && !save.village.met[f.id]) this.met(f); }       // you have heard half of it and walked on: the note has the rest
    }
    // one at a time. Nobody talks into her sentence, or into what somebody out of a photograph has to say: small talk breaks off, thanks are finished
    const her = v.voiceEnd > 0 || v.alive.talking().length > 0; let on = this.list.find((f) => f.line);
    if (on && !on.must && v.fin.stage < 1 && (her || on.d > 14)) { v.g.sound.mum?.(on.id); on.line = ''; on.rest = t + 1.2; on = null; }
    if (her) this.after = t + 0.9;       // she may only be taking a breath
    if (!on && !her && t > (this.after || 0) && !S.up && v.fin.stage < 1 && v.g.state === 'village') on = this.next(t);
    if (S.up || v.g.state !== 'village') { v.hud.bubbles([]); v.hud.flags([]); return; }
    v.hud.bubbles([...v.alive.talking().slice(-2), ...(on ? [on] : [])].map((f) => { const p = v.spotOn(f.put?.x ?? f.x, (f.put?.y ?? f.y) + f.h * f.k + 0.22, f.put?.z ?? f.z); return p && { id: f.id, text: f.line, at: f.at, then: f.then === true, x: p.x, y: p.y, k: clamp(1.15 - p.d * 0.05, 0.62, 1) }; }).filter(Boolean));
    this.wishes(on, dt);
  }
  /** whose turn it is. Whoever says thank you goes first, then whoever has just seen something, and then the one you are looking at */
  next(t) {
    const v = this.v, S = v.S, W = words().folk, d = save.village; let best = null, b = 1e9;
    for (const f of this.list) {
      if (f.gone || t < f.rest) continue; let s; if (f.queue.length) { if (f.d > 15 || !f.must && (f.front < 0.3 || v.chat.now)) continue; s = (f.must ? -200 : -100) + f.d; } else { const asks = f.ask && !f.done && !d.met[f.id] && f.front > 0.8 && f.d < 5.6; if (!W[f.id] || f.d > NEAR || f.front < 0.4 || !asks && (v.chat.now || TELLS.has(v.tipped)) || !asks && t < (this.calm || 0) && !(f.front > 0.94 && f.d < 4.4)) continue; s = f.d + 5 * (1 - f.front) - (f.i ? 20 : 0) - (f.ask && !f.done && !d.met[f.id] ? 3 : 0); }
      if (s < b) { b = s; best = f; }
    }
    const f = best, w = f && W[f.id]; if (!f) return null; if (f.queue.length) { if (f.must) v.chat.hush(); this.say(f, f.queue.shift()); f.said = 0; f.i = 0; if (!f.queue.length) f.until += 0.8; return f; }
    v.chat.hush(); if (TELLS.has(v.tipped)) v.tip(null); const m = !f.i && v.chat.mention(f.id); if (m) { this.say(f, m); f.said = 0; f.rest = t; return f; }
    const l = v.lines?.(f) || (f.done ? (f.next && d.done[f.next] ? w.again.after : f.next && S.asks.some((a) => a.id === f.next && !a.shut) ? w.more : w.after) : f.ask || !d.met[f.id] ? w.near : w.after); f.said = l.length; this.say(f, l[Math.min(f.i, l.length - 1)]); if (!f.done && f.ask && f.i === l.length - 1 && !d.met[f.id]) v.later(1.4, () => this.met(f)); return f;
  }
  /** somebody else stands in front of them, and would seem to be the one with the question mark */
  hidden(f) { const S = this.v.S, x = f.x - S.x, z = f.z - S.z, l = f.d || 1; return [{ x: SHE[0], z: SHE[1] }, ...S.held.map((h) => h.life || h.p), ...S.kept.map((h) => h.p), ...this.list.filter((q) => q !== f && !q.gone)].some((q) => { const a = q.x - S.x, b = q.z - S.z, k = (a * x + b * z) / l; return k > 0.4 && k < l - 0.6 && Math.abs(a * z - b * x) / l < 0.42 * Math.max(1, k / 6); }); }
  /** a question mark over those who want something and haven't been asked yet: the two nearest, if you can see them */
  wishes(on, dt) {
    const v = this.v, S = v.S, d = save.village; if (v.fin.on || v.quest || v.reading || !d.done.arch) { v.hud.flags([]); return; }
    if ((this.look = (this.look || 0) - dt) < 0) { this.look = 0.3; this.want = this.list.filter((f) => f.ask && !f.done && !f.gone && !d.met[f.id] && f.d < 26 && f.front > 0.4 && !S.now.blocked([S.x, S.y + 1.5, S.z], [f.x, f.y + f.h * f.k, f.z]) && !this.hidden(f)).sort((a, b) => a.d - b.d).slice(0, 2); }
    v.hud.flags((this.want || []).filter((f) => f !== on && !d.met[f.id]).map((f) => { const p = v.spotOn(f.x, f.y + f.h * f.k + 0.10, f.z); return p && p.x > 4 && p.x < 96 ? { x: p.x, y: p.y, k: clamp(1.25 - p.d * 0.03, 0.6, 1.1) } : null; }).filter(Boolean));
  }
  /** now you know what they want */
  met(f) {
    const v = this.v, d = save.village; if (d.met[f.id]) return; d.met[f.id] = 1; keep(); if (!f.ask) return;
    v.gate(); const S = v.S, a = S.asks.find((q) => q.id === f.ask); if (a.done) return;
    if (!(v.seek.on && v.seek.n)) v.show(a.i);      // not while she is hiding
    v.g.sound.play('swish', { gain: 0.16, rate: 1.2, wet: 0.5 }); if (!d.tips.list) { d.tips.list = 1; v.later(1.5, () => { if (!v.tipped) v.tip('list', 6); }); }
    // it may be standing there already
    const q = a.parts[0], h = q.of && S.held.find((o) => o.id === q.of && (!q.when || q.when(o, S))); if (h) v.later(0.8, () => { if (a.done || !S.held.includes(h) || !v.pic) return; a.done = true; const ids = a.gives, l = S.held.filter((o) => ids.includes(o.id)); S.give(l); v.got(a, v.pic); v.give(a, l, v.pic); });
  }
  draw(things, lift) {
    const v = this.v, M = v.g.R.meshes, t = v.t;
    for (const f of this.list) {
      if (f.gone || this.apart && Math.hypot(f.x - v.S.x, f.z - v.S.z) < this.apart || v.skip?.(f.put?.x !== undefined ? f.put : f)) continue; const D = f.dance !== undefined, quick = D && (f.id === 'dancer' ? f : this.get('dancer')).done, B = D ? t * (quick ? 4.2 : 2.1) + (quick ? 0 : (f.dance * 0.37) % 1) : 0, mesh = M[D ? (Math.floor(B) % 2 ? 'danceb' : 'dancea') : f.mesh]; if (!mesh) continue;
      const u = t - f.happyAt, hop = f.hops && u > 0.6 && u < 5 ? Math.abs(Math.sin((u - 0.6) * 8)) * 0.16 * smooth(5, 3.5, u) : t - f.startAt > 0 && t - f.startAt < 0.8 ? Math.abs(Math.sin((t - f.startAt) * 7.85)) * 0.13 : 0, lead = f.with && this.get(f.with), up = lead?.done, talk = f.line ? Math.sin(t * 11) * 0.014 : 0;
      const P = f.put, still = P && P.x !== undefined;      // busy with something out of a photograph
      things.push({ mesh, x: P?.x ?? f.x, y: (P?.y ?? f.y) - lift + hop + (P?.hop || 0) + (f.step ? 0.05 * Math.abs(Math.sin(t * 6 + f.x)) : 0) + (D && !still ? 0.10 * Math.abs(Math.sin(Math.PI * B)) : 0), z: P?.z ?? f.z, yaw: (P?.yaw ?? f.yaw) + (P?.turn || 0) + (D && !still ? 0.22 * Math.sin(Math.PI * B) : 0), scale: f.k, color: f.col, squash: 1 + Math.sin(t * 1.6 + f.x) * 0.010 + talk, tilt: (P?.tilt || 0) + (f.step ? 0.05 * Math.sin(t * 6 + f.x) : D && !still ? 0.06 * Math.sin(Math.PI * B) : 0), nod: P?.nod || (up ? -0.26 : f.bow ? 0.20 : 0), base: 0.5, wide: 1.2, phase: f.x, fade: v.close(still ? P : f) });
    }
  }
}

/** egrets. They were here first, and they will still be here tomorrow */
const PERCH = [[-7.6, 9.4], [12.6, 10.0], [-13.4, -10.2], [24.0, 9.4], [-25, 8.9], [30, -9.6], [6.0, -29.2], [-12.6, -20.4], [14.6, -29.6], [-29, 9.6], [35.6, -12.4], [-9.4, 33.6], [10.6, 36.4], [-14.0, 47.5], [12.4, 50.6], [-3.6, -38.2], [2.6, -33.4], [28.6, -37], [-24.6, -30.6], [19.6, 20.6]];
export class Birds {
  constructor(v) { this.v = v; const S = v.S; this.at = PERCH.map(([x, z]) => { const y = S.now.floor(x, z, 3.2); return { x, z, y: y > -5 ? y : 0.6, free: true }; }); this.list = [0, 2, 4, 6, 11, 14, 17].map((i, k) => { const p = this.at[i]; p.free = false; return { p, x: p.x, y: p.y, z: p.z, yaw: k * 2.1, ph: k * 1.3, wait: 12 + k * 9 }; }); }
  /** there is somebody over there who wouldn't hurt a bird */
  call(x, y, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw); [[-0.62, 1.42], [0.62, 1.42], [0, 1.98]].forEach(([a, h], i) => {
      const b = this.list.filter((q) => !q.f && !q.sat).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0]; if (!b) return; const p = { x: x + a * c, y: y + h, z: z - a * s, free: false, once: true }, l = Math.hypot(p.x - b.x, p.z - b.z); b.p.free = !b.p.once; b.p = p; b.sat = true; b.f = { t: -i * 0.06, a: [b.x, b.y, b.z], secs: 1.6 + l / 9, up: Math.min(9, 2 + l * 0.16) }; this.v.noise('swish', b.x, b.z, 0.35, 0.8, 0.4);
    });
  }
  tick(dt) {
    const v = this.v, S = v.S;
    for (const b of this.list) {
      if (b.f) {
        const f = b.f; f.t = Math.min(1, f.t + dt / f.secs); const u = f.t, k = u * u * (3 - 2 * u); b.x = f.a[0] + (b.p.x - f.a[0]) * k; b.z = f.a[2] + (b.p.z - f.a[2]) * k; b.y = f.a[1] + (b.p.y - f.a[1]) * k + Math.sin(Math.PI * Math.min(1, u * 1.04)) * f.up; b.yaw = Math.atan2(b.p.x - f.a[0], b.p.z - f.a[2]) + Math.sin(u * 3) * 0.3; b.beat = u < 0.72; if (u >= 1) { b.f = null; b.wait = b.sat ? 11 + Math.random() * 6 : 16 + Math.random() * 30; if (!b.sat) v.ripples.push({ x: b.x, z: b.z, age: 0, k: 0.5 }); } continue;
      }
      b.wait -= dt; const d = Math.hypot(S.x - b.x, S.z - b.z); if (d > (b.sat ? 2.4 : 5.2) && b.wait > 0) continue; if (d > 46 && !b.sat) { b.wait = 9; continue; }
      const free = this.at.filter((p) => p.free && Math.hypot(p.x - S.x, p.z - S.z) > 12); if (!free.length) { b.wait = 4; continue; }
      const p = free[Math.floor(Math.random() * free.length)], l = Math.hypot(p.x - b.x, p.z - b.z); b.p.free = !b.p.once; b.sat = false; p.free = false; b.f = { t: 0, a: [b.x, b.y, b.z], secs: 1.6 + l / 7.5, up: Math.min(9, 3 + l * 0.18) }; b.p = p; v.noise('swish', b.x, b.z, 0.35, 0.8, 0.4); v.ripples.push({ x: b.x, z: b.z, age: 0, k: 0.6 });
    }
  }
  draw(things, lift) { const v = this.v, M = v.g.R.meshes, white = [0.98, 0.98, 0.97]; for (const b of this.list) { const s = b.f ? (b.beat && Math.floor(v.t * 7 + b.ph) % 2 ? 'egretdown' : 'egretup') : 'egret', mesh = M[s]; if (mesh) things.push({ mesh, x: b.x, y: b.y - lift + (b.f ? 0.55 : 0), z: b.z, yaw: b.yaw + (b.f ? 0 : Math.sin(v.t * 0.23 + b.ph) * 0.5), scale: 0.95, color: white, squash: 1, base: b.f ? 0 : 0.16, phase: b.ph }); } }
}
