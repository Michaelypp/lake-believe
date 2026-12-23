// Hide and seek, with sixty years between the two of you. She hides at nightfall and you look for her, through the
// camera, in the town as it was then. Whoever has been found laughs and runs off to the next place. The last time she
// doesn't hide at all.
import { LANE } from './houses.js';
import { words } from './words.js';
import { at } from './paths.js';
import { EYE } from './sim.js';
import { save, keep } from '../save.js';
import { clamp, lerp, smooth, wrap } from '../gfx/math.js';

const FROM = 17.82, TO = 18.86, HIGH = LANE + 10.9, far = (a, b, c, d) => Math.hypot(a - c, b - d);
/** where she waits for you, and then where she hides. way: which way she runs once you have seen her. see, size: how much of her
    has to be in the picture. stand: from where, for when somebody is stuck */
export const PLACES = [
  { x: -4.4, y: LANE, z: -18.4, look: 20, way: [[-7.9, -19.4], [-9.4, -23.4]], see: 0.4, size: 0.05, stand: [-1.2, -13.2] },
  { x: 8.5, y: LANE - 0.35, z: -20.0, look: -70, way: [[9.6, -22.6], [9.8, -26.5]], see: 0.38, size: 0.06, stand: [9.2, -22.6] },      // her pigtails stick out
  { x: 2.2, y: LANE, z: -34.8, look: 100, way: [[0.4, -36.4], [-3, -36.6]], see: 0.3, size: 0.06, stand: [6.6, -34.6] },
  { x: 23.4, y: HIGH, z: -43.8, look: -72, duck: true, see: 0.3, size: 0.028, stand: [7.6, -33] },
  { ride: 'elephant', duck: true, see: 0.3, size: 0.045, stand: [-3.4, -10.4] },
  { behind: true, see: 0.3, size: 0.14 },
];

export class Seek {
  constructor(v) { this.v = v; this.ask = v.S.asks.find((a) => a.id === 'seek'); this.held = 0; this.found = null; this.back = null; this.giggle = 3; }
  /** 0: she is waiting by the tree. 1 to 5: how many times she has hidden. After that it is over */
  get n() { return this.v.S.know.seek || 0; }
  get front() { return this.v.ask === this.ask.i; }
  /** is the game on? She always waits by the tree; but she only goes on hiding while her sentence about it is in front of you */
  get on() { const a = this.ask; return !a.done && !a.shut && !this.v.fin.on && (!this.n || this.front); }
  dusk() { const t = this.v.S.tau; return t >= at(FROM) && t <= at(TO); }

  /** what is on the note */
  text() { const w = words(); return this.n ? w.seek.rounds[this.n - 1] : w.asks.seek[0]; }
  hints() { const w = words(); return this.n ? [w.seek.hints[this.n - 1]] : w.asks.seek.slice(2); }
  marker() { const p = PLACES[this.n]; return p.stand && { x: p.stand[0], z: p.stand[1], hours: [FROM, TO - 0.3], id: 'seek' }; }

  /** the camera goes up: while you are looking for her it is always just before supper */
  raise() { const S = this.v.S; if (!this.on || !this.n) return; if (!this.dusk()) { S.tau = at(FROM + 0.12); S.still = false; } this.back = null; if (PLACES[this.n].behind) this.back = this.behind(); }
  /** right behind you, wherever there is room */
  behind() {
    const S = this.v.S; for (const r of [1.9, 1.6, 1.35]) for (const off of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95]) {
      const a = S.yaw + Math.PI + off, x = S.x + Math.sin(a) * r, z = S.z - Math.cos(a) * r, y = S.past.floor(x, z, S.y + 0.5); if (Math.abs(y - S.y) > 0.9 || !S.past.room(x, z, y) || S.past.blocked([S.x, S.y + EYE, S.z], [x, y + 0.9, z])) continue; return { x, y, z };
    }
    const a = S.yaw + Math.PI; return { x: S.x + Math.sin(a) * 1.3, y: S.y, z: S.z - Math.cos(a) * 1.3 };
  }

  /** where she is at the moment, or nothing if that day is going its usual way */
  pose() {
    const v = this.v, S = v.S; if (!this.on || !this.dusk()) return null; const f = this.found, n = f ? f.n : this.n, P = PLACES[n], face = (x, z) => Math.atan2(S.x - x, S.z - z); if (!P) return null;
    let q; if (P.ride) { const e = S.day.cast.find((m) => m.id === P.ride).at(S.tau), s = Math.sin(e.yaw), c = Math.cos(e.yaw); q = { x: e.x - s * 0.18, z: e.z - c * 0.18, y: e.y + 1.62 + (e.walk ? 0.04 * Math.abs(Math.sin(v.t * 7)) : 0), yaw: e.yaw }; } else if (P.behind) { if (!this.back) return { x: S.x, y: S.y, z: S.z, hide: true }; q = { ...this.back, yaw: face(this.back.x, this.back.z), mesh: 'girlwave', do: 'laugh' }; } else q = { x: P.x, y: P.y, z: P.z, yaw: (P.look || 0) * Math.PI / 180 };
    if (!f) return n === 0 ? { ...q, do: 'up' } : q;
    // found: she jumps, and then she is off
    const u = v.t - f.at; if (u < 1.0 || P.behind) return { ...q, y: P.y < LANE ? lerp(P.y, LANE, clamp(u * 4)) : q.y, yaw: face(q.x, q.z), mesh: 'girlwave', do: 'laugh' };
    const gone = clamp(1 - (u - 2.3) / 0.5); if (gone <= 0) return { ...q, hide: true }; if (P.duck) return { ...q, y: q.y - 1.2 * smooth(1.0, 1.7, u), fade: clamp(1 - (u - 1.5) / 0.4) };
    let l = (u - 1.0) * 4.6, [x, z] = [q.x, q.z], yaw = q.yaw; for (const [bx, bz] of P.way) { const d = far(bx, bz, x, z); yaw = Math.atan2(bx - x, bz - z); if (l < d) { x += (bx - x) * l / d; z += (bz - z) * l / d; break; } l -= d; x = bx; z = bz; }
    return { x, z, y: P.y < LANE ? LANE : P.y, yaw, walk: 2, fade: gone };
  }

  tick(dt) {
    const v = this.v, S = v.S, f = this.found; if (f && v.t - f.at > 2.9) { this.found = null; if (this.on) v.show(this.ask.i); }
    if (this.on && this.n && S.up && !S.still && S.tau > at(TO) - 0.1) S.tau = at(FROM + 0.02);       // it doesn't get dark before she has been found
    const q = this.pose(); S.swap = q ? { girl: q } : null; if (!q || !S.up || S.raise < 0.9 || this.found) { this.held = 0; return; }
    const m = S.day.cast.find((c) => c.id === 'girl'), P = PLACES[this.n], o = !q.hide && S.view(S.camera(), m, q), ok = o && o.seen >= P.see && o.size >= P.size && Math.abs(o.X) < 0.85 && Math.abs(o.Y) < 0.85;
    this.held = ok ? this.held + dt : 0; if (this.held > 0.45 && !P.behind) { this.spotted(q); return; } if (ok && P.behind && !this.met) { this.met = true; this.say(words().seek.found[5], q); }
    // you can hear her
    if (!ok && this.n && (this.giggle -= dt) < 0) { const d = far(q.x, q.z, S.x, S.z); this.giggle = 4.5 + Math.random() * 3; if (d < 34) this.sound(words().seek.giggle, q, 0.5 / (1 + d * 0.09)); }
  }
  /** there she is */
  spotted(q) {
    const v = this.v, S = v.S, n = this.n; this.held = 0; this.found = { n, at: v.t }; S.know.seek = n + 1; this.giggle = 5; keep(); this.say(words().seek.found[n], q); v.marker = null; if (!this.front) v.show(this.ask.i);
    [0, 4, 7].forEach((k, i) => v.g.sound.note?.('felt', 64 + n * 2 + k, { gain: 0.2, at: (v.g.sound.ctx?.currentTime || 0) + i * 0.11, wet: 0.8 }));
    if (save.village?.hints) save.village.hints.seek = 0;
  }
  say(text, q) { const v = this.v; v.quote = { text, till: v.t + 2.8 }; this.sound(text, q, 0.7); }
  sound(text, q, gain) { const S = this.v.S; this.v.g.sound.murmur?.(text, { who: 'child', id: 'seek', pan: clamp(Math.sin(wrap(Math.atan2(q.x - S.x, S.z - q.z) - S.yaw)), -0.85, 0.85), gain }); }
}
