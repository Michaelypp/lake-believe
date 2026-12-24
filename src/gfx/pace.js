// How sharp the picture is, so that it stays smooth. All there is to go by is how long a frame takes, and a long one can
// mean a slow graphics chip, but also a phone saving power, a 30 Hz screen, or a browser that was busy elsewhere for a
// moment. So every step is on trial: down, and it has to help; up again, and it has to stay smooth.
const LEAST = 0.36, SMOOTH = 0.0225;

export class Pace {
  constructor(q = 1) { this.q = q; this.floor = 0; this.wait = 6; this.rest = 0; this.down = this.up = null; this.fresh(); }
  fresh() { this.avg = undefined; this.n = this.t = this.slow = 0; }
  set(q) { this.q = Math.max(LEAST, Math.min(1, q)); this.fresh(); return this.q; }
  /** nothing was drawn, or nobody is looking */
  idle() { this.slow = 0; }

  /** a frame took so many seconds. The new sharpness if it changes, 0 if it stays */
  step(dt) {
    if (dt > 0.9) { this.slow = 0; return 0; }      // one picture a second is a window behind another one, and says nothing about the machine
    this.avg = this.avg === undefined ? dt : this.avg * 0.94 + dt * 0.06; this.n++; this.t += dt; this.rest -= dt; this.slow = dt > 0.05 ? this.slow + 1 : 0;
    if (this.floor && this.n > 60 && this.avg < this.floor * 0.6) this.floor = 0;      // whatever set the pace is gone
    const limit = Math.max(SMOOTH, this.floor), bad = this.slow >= 5 && dt > limit, d = this.down, u = this.up;
    if (d) {
      if (this.n < 40 && this.slow < 8) return 0;
      if (this.avg < d.avg * 0.88) this.down = null;
      else if (this.q > Math.max(LEAST, d.q * 0.45)) return this.set(this.q * 0.72);
      else { this.floor = d.avg * 1.3; this.down = null; return this.set(d.q); }      // even far fewer pixels don't help: give the picture back
    }
    if (u) {
      if (this.slow < 5 && (this.n < 45 || this.t < 0.7)) return 0;
      this.up = null; if (this.slow >= 5 || this.avg > limit) { this.wait = Math.min(300, this.wait * 3); this.rest = this.wait; return this.set(u.q); }
      this.wait = Math.max(6, this.wait / 2);
    }
    if (this.q > LEAST && (bad || (this.n > 45 && this.t > 0.7 && this.avg > limit))) { this.down = { q: this.q, avg: this.avg }; return this.set(this.q * (bad ? 0.62 : 0.84)); }
    if (this.q < 1 && this.rest <= 0 && this.n > 60 && this.t > 2 && this.avg < limit * 0.82) { this.up = { q: this.q }; return this.set(this.q / (this.wait > 6 ? 0.86 : 0.72)); }
    return 0;
  }
}
