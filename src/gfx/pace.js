// How sharp the picture is, so that it stays smooth. All there is to go by is how long a frame takes, and a long one can
// mean a slow graphics chip, but also a phone saving power, a 30 Hz screen, or a browser that was busy elsewhere for a
// moment. So it asks: half the pixels for half a second. If that doesn't help, it isn't the pixels, and they come back.
// If it does, there are as many as this machine can manage, and every few seconds a try with more.
const LEAST = 0.36, SMOOTH = 0.0225, AIM = 0.0175;

export class Pace {
  constructor(q = 1) { this.q = q; this.floor = 0; this.fast = 0; this.wait = 6; this.rest = 0; this.ask = this.up = null; this.fresh(); }
  fresh() { this.avg = undefined; this.n = this.t = this.slow = 0; }
  set(q) { this.q = Math.max(LEAST, Math.min(1, q)); this.fresh(); return this.q; }
  /** nothing was drawn, or nobody is looking */
  idle() { this.slow = 0; }

  /** a frame took so many seconds. The new sharpness if it changes, 0 if it stays */
  step(dt) {
    if (dt > 0.9) { this.slow = 0; return 0; }      // one picture a second is a window behind another one, and says nothing about the machine
    this.n++; this.t += dt; this.rest -= dt; this.slow = dt > 0.05 ? this.slow + 1 : 0; if (this.n > 3 || this.avg === undefined) this.avg = this.n < 5 ? dt : this.avg * 0.94 + dt * 0.06;      // the first ones after a change are the change itself
    this.fast = this.floor && this.avg < this.floor * 0.6 ? this.fast + dt : 0; if (this.fast > 10) this.floor = this.fast = 0;      // whatever set the pace is gone
    const limit = Math.max(SMOOTH, this.floor), bad = this.slow >= 5 && dt > limit, a = this.ask, u = this.up;
    if (a) {
      if (this.n < 16 || (this.t < 0.45 && this.n < 60)) return 0; this.ask = null;
      if (this.avg > a.avg * 0.88) { this.floor = Math.max(a.avg, this.avg) * 1.3; return this.set(a.q); }
      const b = (a.avg - this.avg) / (a.q * a.q - this.q * this.q), rest = this.avg - b * this.q * this.q; return this.set(Math.min(a.q * 0.9, Math.max(this.q, Math.sqrt(Math.max(0, (AIM - rest) / b)))));
    }
    if (u) {
      if (this.slow < 5 && (this.n < 45 || this.t < 0.7)) return 0; this.up = null;
      if (this.slow >= 5 || this.avg > limit) { this.wait = Math.min(300, this.wait * 3); this.rest = this.wait; return this.set(u.q); }
      this.wait = Math.max(6, this.wait / 2);
    }
    if (this.q > LEAST && (bad || (this.n > 45 && this.t > 0.7 && this.avg > limit))) { this.ask = { q: this.q, avg: this.avg }; return this.set(this.q * 0.5); }
    if (this.q < 1 && this.rest <= 0 && this.n > 60 && this.t > 2 && this.avg < limit * 0.82) { this.up = { q: this.q }; return this.set(this.q / (this.wait > 6 ? 0.86 : 0.72)); }
    return 0;
  }
}
