// Who else is here today. A drowned village that comes out of its lake for one winter is something to look at; some of
// them have come for more than that. Each stands about, says something when you come close, and wishes for something.
import { LANE, SOIL } from './houses.js';
import { words } from './words.js';
import { lang } from '../ui/i18n.js';
import { save, keep } from '../save.js';
import { clamp, smooth, wrap, lin } from '../gfx/math.js';

const DEG = Math.PI / 180;
/** mesh, colour, where, which way (degrees, 0 = south); ask: what they wish for (see day1.js). turns: looks round at you */
export const FOLK = [
  { id: 'streamer', mesh: 'streamer', color: '#f2b632', x: 1.75, z: 45.2, look: -25, ask: 'stream', hops: true },
  { id: 'gauger', mesh: 'gauger', color: '#f27a1f', x: 3.8, z: 7.0, look: -150, turns: true },
  { id: 'hooker', mesh: 'hooker', color: '#7f9a6a', x: 9.7, z: 5.35, look: 180, ask: 'bite', h: 1.5 },
  { id: 'snapper', mesh: 'snapper', color: '#d9482f', x: 0.15, z: -7.9, look: 180, ask: 'wed', hops: true },
  { id: 'bride', mesh: 'bride', color: '#fdfaf4', x: 0.72, z: -11.2, look: -8, with: 'snapper' },
  { id: 'groom', mesh: 'groom', color: '#2f3950', x: -0.42, z: -11.25, look: 6, with: 'snapper' },
  { id: 'oldlady', mesh: 'oldlady', color: '#a58ac0', x: 8.9, z: -17.9, look: -40, ask: 'wait', h: 1.5 },
  { id: 'kid', mesh: 'kid', color: '#ffcb2b', x: 0.7, z: -27.3, look: 180, ask: 'show', h: 1.35, k: 0.78, hops: true },
  { id: 'oldman', mesh: 'oldman', color: '#e9e2d2', x: -10.9, z: -34.2, look: -100, ask: 'door', y: SOIL, then: [-12.1, -41.9, -95], turns: true },
].map((f) => ({ h: 1.85, k: 1, y: LANE, ...f }));
const NEAR = 6.6;

export class Folk {
  constructor(v) {
    this.v = v;
    this.list = FOLK.map((f) => ({ ...f, col: lin(f.color), yaw: f.look * DEG, i: 0, line: '', until: 0, rest: 0, queue: [], happyAt: -99, done: !!f.ask && !!save.village.done[f.ask] }));
    for (const f of this.list) if (f.done && f.then) [f.x, f.z, f.look] = f.then, f.yaw = f.look * DEG;
  }
  get(id) { return this.list.find((f) => f.id === id); }
  where(id) { const f = this.get(id); return this.v.spotOn(f.x, f.y + f.h * 0.7, f.z); }
  say(f, text) { f.line = text; f.until = this.v.t + 1.7 + text.length * (lang.id === 'zh' ? 0.15 : 0.058); this.v.g.sound.murmur?.(text, { low: f.id !== 'kid' }); }
  /** their wish came true */
  happy(id) { const f = this.get(id), w = words().folk[id], v = this.v; f.done = true; f.happyAt = v.t; f.line = ''; f.queue = [w.done, w.done2].filter(Boolean); f.rest = v.t + 0.9; f.i = 0; if (f.then) v.later(2.4, () => { f.walk = { t: 0, from: [f.x, f.z], secs: 6.5 }; }); if (id === 'snapper') for (const t of [2.2, 3.4, 4.3]) v.later(t, () => { v.g.lens.flash = Math.max(v.g.lens.flash, 0.35); v.g.sound.play('shutter', { gain: 0.25, rate: 1.2 }); }); if (w.she) v.later(9.5, () => { if (!v.voiceEnd) v.speak(w.she, 4.6); }); }

  tick(dt) {
    const v = this.v, S = v.S, W = words().folk, t = v.t, out = [], away = v.fin.stage >= 2;
    for (const f of this.list) {
      if (away && f.id !== 'gauger') { f.gone = true; continue; } if (v.fin.stage >= 4) { f.gone = true; continue; }
      const dx = S.x - f.x, dz = S.z - f.z, d = Math.hypot(dx, dz), w = W[f.id];
      if (f.walk) { const k = f.walk; k.t = Math.min(1, k.t + dt / k.secs); f.x = k.from[0] + (f.then[0] - k.from[0]) * k.t; f.z = k.from[1] + (f.then[1] - k.from[1]) * k.t; f.yaw = k.t < 1 ? Math.atan2(f.then[0] - k.from[0], f.then[1] - k.from[1]) : f.then[2] * DEG; f.step = k.t < 1; if (k.t >= 1) { f.walk = null; f.look = f.then[2]; f.bow = true; } } else {
        const to = f.turns && d < 4.2 && !f.done ? Math.atan2(dx, dz) : f.look * DEG; f.yaw += wrap(to - f.yaw) * (1 - Math.exp(-dt * 3));
      }
      if (f.line && t > f.until) { f.line = ''; f.rest = t + 0.5; if (!f.queue.length && f.said) { f.i++; if (f.i >= f.said) { f.i = 0; f.rest = t + (f.done || !f.ask ? 26 : 14); if (!f.done) this.met(f); } } }
      if (!w || f.line || t < f.rest || v.fin.stage >= 1) { if (f.line && d < 16) out.push(f); continue; }
      if (f.queue.length) { this.say(f, f.queue.shift()); f.said = 0; if (!f.queue.length) { f.until += 0.8; } out.push(f); if (!f.queue.length) f.i = 0; continue; }
      if (d < NEAR && !S.up && !v.voiceEnd) { const l = f.done ? w.after : f.ask || !save.village.met[f.id] ? w.near : w.after; f.said = l.length; this.say(f, l[Math.min(f.i, l.length - 1)]); if (!f.done && f.ask && f.i === l.length - 1 && !save.village.met[f.id]) v.later(1.4, () => this.met(f)); out.push(f); }
    }
    if (S.up || v.g.state !== 'village') { v.hud.bubbles([]); return; }
    v.hud.bubbles(out.map((f) => { const p = v.spotOn(f.x, f.y + f.h * f.k + 0.22, f.z); return p && { id: f.id, text: f.line, x: p.x, y: p.y, k: clamp(1.15 - p.d * 0.05, 0.62, 1) }; }).filter(Boolean));
  }
  /** now you know what they want */
  met(f) {
    const v = this.v, d = save.village; if (d.met[f.id]) return; d.met[f.id] = 1; keep(); if (!f.ask) return;
    v.gate(); const S = v.S, a = S.asks.find((q) => q.id === f.ask); if (a.done) return;
    v.show(a.i); v.g.sound.play('swish', { gain: 0.16, rate: 1.2, wet: 0.5 }); if (!d.tips.list) { d.tips.list = 1; v.later(1.5, () => { if (!v.tipped) v.tip('list', 6); }); }
    // it may be standing there already
    const q = a.parts[0], h = q.of && S.held.find((o) => o.id === q.of && (!q.when || q.when(o, S))); if (h) v.later(0.8, () => { if (a.done || !S.held.includes(h) || !v.pic) return; a.done = true; const ids = a.gives, l = S.held.filter((o) => ids.includes(o.id)); S.give(l); v.got(a, v.pic); v.give(a, l, v.pic); });
  }
  draw(things, lift) {
    const v = this.v, M = v.g.R.meshes, t = v.t;
    for (const f of this.list) {
      if (f.gone) continue; const mesh = M[f.mesh]; if (!mesh) continue;
      const u = t - f.happyAt, hop = f.hops && u > 0.6 && u < 5 ? Math.abs(Math.sin((u - 0.6) * 8)) * 0.16 * smooth(5, 3.5, u) : 0, lead = f.with && this.get(f.with), up = lead?.done, talk = f.line ? Math.sin(t * 11) * 0.014 : 0;
      things.push({ mesh, x: f.x, y: f.y - lift + hop + (f.step ? 0.05 * Math.abs(Math.sin(t * 6)) : 0), z: f.z, yaw: f.yaw, scale: f.k, color: f.col, squash: 1 + Math.sin(t * 1.6 + f.x) * 0.010 + talk, tilt: f.step ? 0.05 * Math.sin(t * 6) : 0, nod: up ? -0.26 : f.bow ? 0.20 : 0, base: 0.5, wide: 1.2, phase: f.x, fade: v.close(f) });
    }
  }
}

/** egrets. They were here first, and they will still be here tomorrow */
const PERCH = [[-7.6, 9.4], [12.6, 10.0], [-13.4, -10.2], [24.0, 9.4], [-25, 8.9], [30, -9.6], [6.0, -29.2], [-12.6, -20.4], [14.6, -29.6], [-29, 9.6], [35.6, -12.4], [-9.4, 33.6], [10.6, 36.4], [-14.0, 47.5], [12.4, 50.6], [-3.6, -38.2], [2.6, -33.4], [28.6, -37], [-24.6, -30.6], [19.6, 20.6]];
export class Birds {
  constructor(v) { this.v = v; const S = v.S; this.at = PERCH.map(([x, z]) => { const y = S.now.floor(x, z, 3.2); return { x, z, y: y > -5 ? y : 0.6, free: true }; }); this.list = [0, 2, 4, 6, 11, 14, 17].map((i, k) => { const p = this.at[i]; p.free = false; return { p, x: p.x, y: p.y, z: p.z, yaw: k * 2.1, ph: k * 1.3, wait: 12 + k * 9 }; }); }
  tick(dt) {
    const v = this.v, S = v.S;
    for (const b of this.list) {
      if (b.f) {
        const f = b.f; f.t = Math.min(1, f.t + dt / f.secs); const u = f.t, k = u * u * (3 - 2 * u); b.x = f.a[0] + (b.p.x - f.a[0]) * k; b.z = f.a[2] + (b.p.z - f.a[2]) * k; b.y = f.a[1] + (b.p.y - f.a[1]) * k + Math.sin(Math.PI * Math.min(1, u * 1.04)) * f.up; b.yaw = Math.atan2(b.p.x - f.a[0], b.p.z - f.a[2]) + Math.sin(u * 3) * 0.3; b.beat = u < 0.72; if (u >= 1) { b.f = null; b.wait = 16 + Math.random() * 30; v.ripples.push({ x: b.x, z: b.z, age: 0, k: 0.5 }); } continue;
      }
      b.wait -= dt; const d = Math.hypot(S.x - b.x, S.z - b.z); if (d > 5.2 && b.wait > 0) continue; if (d > 46 && d > 5.2) { b.wait = 9; continue; }
      const free = this.at.filter((p) => p.free && Math.hypot(p.x - S.x, p.z - S.z) > 12); if (!free.length) { b.wait = 4; continue; }
      const p = free[Math.floor(Math.random() * free.length)], l = Math.hypot(p.x - b.x, p.z - b.z); b.p.free = true; p.free = false; b.f = { t: 0, a: [b.x, b.y, b.z], secs: 1.6 + l / 7.5, up: Math.min(9, 3 + l * 0.18) }; b.p = p; v.noise('swish', b.x, b.z, 0.35, 0.8, 0.4); v.ripples.push({ x: b.x, z: b.z, age: 0, k: 0.6 });
    }
  }
  draw(things, lift) { const v = this.v, M = v.g.R.meshes, white = [0.98, 0.98, 0.97]; for (const b of this.list) { const s = b.f ? (b.beat && Math.floor(v.t * 7 + b.ph) % 2 ? 'egretdown' : 'egretup') : 'egret', mesh = M[s]; if (mesh) things.push({ mesh, x: b.x, y: b.y - lift + (b.f ? 0.55 : 0), z: b.z, yaw: b.yaw + (b.f ? 0 : Math.sin(v.t * 0.23 + b.ph) * 0.5), scale: 0.95, color: white, squash: 1, base: b.f ? 0 : 0.16, phase: b.ph }); } }
}
