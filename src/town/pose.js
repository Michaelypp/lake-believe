// Standing next to somebody who was here sixty years before you. The camera stays where it is, you run round to the
// front of it, and the dog comes too. Three, two, one.
import { words } from './words.js';
import { save } from '../save.js';
import { lin, clamp, easeOut, wrap } from '../gfx/math.js';

const YELLOW = lin('#ffcb2b'), PETS = ['elephant', 'goose', 'cat', 'dog', 'donkey', 'scarecrow', 'drawing'], MANY = 10;
/** a place in front of the blackboard: along it, and out from it */
const board = (p, a, b) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + a * c + b * s, p.z - a * s + b * c]; };
const far = (a, b, c, d) => Math.hypot(a - c, b - d);

export class Pose {
  constructor(v) { this.v = v; this.on = null; this.look = 0; this.who = null; }
  /** somebody out of a photograph stands in front of you, with room for one more */
  find() {
    const v = this.v, S = v.S; if (S.up || v.fin.on || v.lost.seen || S.climb || S.vy || S.water - S.y > 0.62) return null; let best = null, bs = 9;
    for (const h of [...S.held, ...S.kept]) {
      if (!h.m.person && !PETS.includes(h.id) || h.life && far(h.life.x, h.life.z, h.p.x, h.p.z) > 0.35) continue; const dx = h.p.x - S.x, dz = h.p.z - S.z, d = Math.hypot(dx, dz), a = Math.abs(wrap(Math.atan2(dx, -dz) - S.yaw)), big = h.id === 'elephant' ? 1.7 : 0; if (d < 1.7 + big || d > 8.5 + big * 2 || a > 0.62 || Math.abs(h.p.y - S.y) > 1.7) continue;
      const turned = 0.5 + 0.5 * Math.cos((h.p.yaw || 0) - Math.atan2(-dx, -dz)), s = a + d * 0.05 + (h.kept ? 0.12 : 0) - (['girl', 'brother'].includes(h.id) ? 0.35 : big ? 0.45 : h.m.person ? 0.28 * turned : 0.25); if (s < bs) { bs = s; best = h; }
    }
    if (!best) return null; const at = this.place(best); return at && { h: best, at };
  }
  /** beside them if there is room, else a little in front */
  place(h) {
    if (h.id === 'drawing') { const [x, z] = board(h.p, 1.72, 0.72), y = this.v.dog.free(x, z, this.v.S.y); return y === null || far(x, z, this.v.S.x, this.v.S.z) < 1.1 ? null : { x, z, y, s: 1 }; }      // next to the one in yellow
    const v = this.v, S = v.S, dx = S.x - h.p.x, dz = S.z - h.p.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, rx = -fz, rz = fx, w = h.id === 'elephant' ? 1.85 : h.id === 'goose' ? 0.72 : h.m.w >= 0.6 ? h.m.w + 0.3 : 0.64, busy = (x, z) => [...S.held, ...S.kept].some((q) => q !== h && (q.m.person || PETS.includes(q.id)) && far(q.p.x, q.p.z, x, z) < 0.5) || v.folk.list.some((f) => !f.gone && far(f.x, f.z, x, z) < 0.6);
    const mid = Math.sign(wrap(Math.atan2(h.p.x - S.x, S.z - h.p.z) - S.yaw)) || 1;       // the side with more room in the picture
    for (const [s, f] of [[1, 0.12], [-1, 0.12], [1, 0.45], [-1, 0.45], [1.35, 0.25], [-1.35, 0.25], [0.8, 0.85], [-0.8, 0.85]]) { const k = s * mid * w, x = h.p.x + rx * k + fx * f * (h.id === 'elephant' ? 2.2 : 1), z = h.p.z + rz * k + fz * f * (h.id === 'elephant' ? 2.2 : 1), y = v.dog.free(x, z, S.y); if (y === null || Math.abs(y - h.p.y) > 1.3 || busy(x, z) || far(x, z, S.x, S.z) < 1.1) continue; return { x, z, y, s: Math.sign(s * mid) }; }
    return null;
  }
  tick(dt) {
    const v = this.v, S = v.S, p = this.on;
    if (!p) { if ((this.look -= dt) < 0) { this.look = 0.2; const q = v.g.state === 'village' && v.t > v.busy ? this.find() : null; this.who = q; this.rest = S.pace > 0.5 ? 0 : (this.rest || 0) + 1; v.hud.posing(!!q && this.rest > 3 && (v.tipped === 'pose' || v.quiet())); if (q && !save.village.tips.pose && !v.tipped && v.quiet()) { save.village.tips.pose = 1; v.tip('pose', 6); } } return; }
    p.t += dt; const g = v.g, s = g.sound, run = clamp(p.t / p.run); p.x = p.from[0] + (p.at.x - p.from[0]) * run; p.z = p.from[1] + (p.at.z - p.from[1]) * run; const y = S.now.floor(p.x, p.z, p.y + 0.7); if (y > -20) p.y += (y - p.y) * Math.min(1, dt * 14);
    if (run < 1) { p.yaw = Math.atan2(p.at.x - p.from[0], p.at.z - p.from[1]); if ((p.step += dt) > 0.21) { p.step = 0; if (S.water > p.y) v.ripples.push({ x: p.x, z: p.z, age: 0, k: 0.4 }); v.noise('plop', p.x, p.z, 0.10, 1.4 + Math.random() * 0.4, 0.2); } } else p.yaw += wrap(Math.atan2(S.x - p.x, S.z - p.z) - p.yaw) * (1 - Math.exp(-dt * 14));
    const n = Math.floor((p.t - p.run - 0.25) / 0.62); if (n >= 0 && n < 3 && n !== p.n) { p.n = n; s.play('tick', { gain: 0.36, rate: 1.1 + n * 0.12 }); v.hud.count(3 - n); }
    if (!p.shot && p.t > p.run + 0.25 + 3 * 0.62) { p.shot = true; v.hud.count(0); this.shoot(p); }
    if (p.t > p.run + 0.25 + 3 * 0.62 + 0.9) { this.on = null; this.look = 0.6; v.dog.posed = null; }
  }
  start() {
    const v = this.v, S = v.S, q = this.who && this.find(); if (!q || this.on) return false; for (const o of v.alive.list) if (o.life && far(o.life.x, o.life.z, o.p.x, o.p.z) < 0.35) o.life.idle = true; const { h, at } = q, big = h.id === 'elephant', c = Math.cos(S.yaw), s = Math.sin(S.yaw), from = [S.x + c * at.s * 0.75 - s * 0.2, S.z + s * at.s * 0.75 + c * 0.2];
    if (v.dog.mine) { const e = [S.x - h.p.x, S.z - h.p.z], l = Math.hypot(...e) || 1, a = [-e[1] / l * -at.s, e[0] / l * -at.s], k = big ? 1.9 : 0.55; v.dog.posed = { x: h.p.x + a[0] * k + e[0] / l * (big ? 2 : 0.62), z: h.p.z + a[1] * k + e[1] / l * (big ? 2 : 0.62), run: true, sit: true, look: 'you' }; if (h.id === 'drawing') [v.dog.posed.x, v.dog.posed.z] = board(h.p, 0.98, 0.95); }
    // everybody has to fit: you, them, whoever stands with them, and the dog in front
    const all_ = [[at.x, at.z, at.y, 1.75, 0.46], ...[...S.held, ...S.kept].filter((o) => (o === h && h.id !== 'drawing') || (o.m.person && far(o.p.x, o.p.z, h.p.x, h.p.z) < 1.5 && Math.abs(o.p.y - h.p.y) < 0.8)).map((o) => [o.p.x, o.p.z, o.p.y, (o.m.h || 1.7) * (o.m.k && o.m.k < 1 ? o.m.k : 1) * 1.03, o.id === 'elephant' ? 1.7 : o.m.w >= 0.6 ? o.m.w : 0.42])]; if (h.id === 'drawing') for (const a of [0.21, 0.97]) all_.push([...board(h.p, a, 0), h.p.y, 1.0, 0.3]); if (v.dog.posed) all_.push([v.dog.posed.x, v.dog.posed.z, h.p.y, 0.7, 0.26]);
    let a0 = 9, a1 = -9, b0 = 9, b1 = -9; const yaw0 = Math.atan2(h.p.x - S.x, S.z - h.p.z); for (const [x, z, y, high, w] of all_) { const d = Math.max(0.8, far(x, z, S.x, S.z)), a = wrap(Math.atan2(x - S.x, S.z - z) - yaw0), k = Math.atan(w / d); a0 = Math.min(a0, a - k); a1 = Math.max(a1, a + k); b0 = Math.min(b0, Math.atan2(y - S.y - 1.52, d)); b1 = Math.max(b1, Math.atan2(y + high - S.y - 1.52, d)); }
    const wide = Math.max(a1 - a0, (b1 - b0) * 1.04) * 1.05;
    this.on = { t: 0, n: -1, h, at, from, x: from[0], z: from[1], y: at.y, yaw: 0, step: 0, run: clamp(far(...from, at.x, at.z) / 4.6, 0.45, 1.7), cam: { yaw: yaw0 + (a0 + a1) / 2, pitch: (b0 + b1) / 2, hfov: clamp(wide, 0.28, 1.4) } };
    const all = this.on.run + 0.25 + 3 * 0.62; v.busy = v.t + all + 0.9; v.gaze = { yaw: this.on.cam.yaw, pitch: this.on.cam.pitch, until: v.t + all + 0.3 }; v.tip(null); v.hud.posing(false); v.g.sound.play('swish', { gain: 0.2, rate: 1.1, wet: 0.4 }); save.village.tips.pose = 1;
    return true;
  }
  shoot(p) {
    const v = this.v, g = v.g, S = v.S, n = 720; g.sound.play('shutter', { gain: 0.8, wet: 0.15 }); const c = v.V.picture({ ...v.camera(), ...p.cam, roll: 0, bob: 0 }, v.now(), null, null, n, n); g.lens.flash = 0.9;
    const k = document.createElement('canvas'); k.width = k.height = 640; k.getContext('2d').drawImage(c, 0, 0, 640, 640); const pic = k.toDataURL('image/jpeg', 0.82), line = this.line(p), l = (save.village.poses ||= []);
    l.push({ pic, line, id: p.h.id }); while (l.length > MANY) l.shift(); v.stash(); v.later(0.35, () => { v.hud.posed(pic, line); g.sound.phrase?.(l.length % 8, { gain: 0.22 }); }); if (!save.village.tips.posed) { save.village.tips.posed = 1; v.later(5.6, () => { if (!v.tipped) v.tip('posed', 6); }); }
  }
  /** what will be written underneath */
  line(p) {
    const w = words(), v = this.v, near = [...v.S.held, ...v.S.kept].filter((q) => far(q.p.x, q.p.z, p.h.p.x, p.h.p.z) < 1.6).map((q) => q.id); if (near.includes('girl') && near.includes('brother')) return w.with.both;
    const id = p.h.id; if (id === 'tot' && v.lost.has('rattle')) return w.withName(w.tot); return w.with[p.h.p.mesh] || w.with[id] || w.withName(v.names()[id] || '');
  }
  draw(things, lift) {
    const p = this.on; if (!p) return; const v = this.v, M = v.g.R.meshes, run = p.t < p.run, hop = !run && p.t > p.run + 0.1 ? 0.10 * Math.abs(Math.sin((p.t - p.run) * 5.07)) * (p.shot ? 0.3 : 1) : 0;
    things.push({ mesh: M[run ? 'merun' : 'me'], x: p.x, y: p.y - lift + (run ? 0.09 * Math.abs(Math.sin(p.t * 15)) : p.shot ? 0 : hop), z: p.z, yaw: p.yaw, scale: 1.02, color: YELLOW, squash: 1, tilt: run ? 0.07 * Math.sin(p.t * 15) : 0, base: 0.46, wide: 1.2, phase: 0.4 });
  }
}
