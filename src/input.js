// Turning your head: mouse (pointer lock), dragging, keys, or turning the phone itself. And walking: WASD, or a thumb.
import { clamp, damp, wrap } from './gfx/math.js';

/** Browsers on Windows sometimes report a jump of hundreds of pixels that no hand has made, in the middle of a calm movement,
    while they hold on to the mouse. A real flick builds up and fades over several events; these come alone. So a sudden
    big one waits for the next: if that goes the same way and is big too, both count, otherwise it never happened. */
export class Steady {
  constructor() { this.past = []; this.held = null; }
  /** takes one movement and returns the one to use: [x, y] */
  feed(x, y, t) {
    const far = Math.hypot(x, y), h = this.held;
    this.held = null;
    if (h && t - h.t < 90 && far > h.far * 0.3 && x * h.x + y * h.y > 0.5 * far * h.far) { this.keep(h.far); this.keep(far); return [x + h.x, y + h.y]; }
    if (t - (this.last || 0) > 400) this.past.length = 0;
    this.last = t;
    const usual = this.past.length ? this.past.reduce((a, b) => a + b, 0) / this.past.length : 0;
    if (far > 45 && far > usual * 4 + 12) { this.held = { x, y, far, t }; return [0, 0]; }
    this.keep(far);
    return [x, y];
  }
  keep(far) { this.past.push(far); if (this.past.length > 6) this.past.shift(); }
}

export class Look {
  constructor(el, settings) {
    this.el = el;
    this.set = settings;
    this.yaw = 0;          // where the eyes want to be
    this.pitch = 0;
    this.vel = 0;          // fling, radians per second
    this.pend = 0;         // turn not yet applied
    this.pitchPend = 0;
    this.keys = new Set();
    this.fov = 1.2;
    this.width = 1000;
    this.on = false;
    this.drag = null;
    this.locked = false;
    this.wantLock = false;
    this.shoot = () => {};
    this.moved = 0;
    this.touch = matchMedia('(pointer: coarse)').matches;
    this.feet(false);
    this.stick = null;     // the thumb that walks
    this.zoom = 1;         // the lens, on foot: the wheel, or two fingers
    this.steady = new Steady();
    this.gyro = null;
    const on = (t, e, f, o) => t.addEventListener(e, f, o);
    on(el, 'pointerdown', (e) => this.down(e));
    on(window, 'pointermove', (e) => this.move(e));
    on(window, 'pointerup', (e) => this.up(e));
    on(window, 'pointercancel', (e) => this.up(e));
    on(document, 'pointerlockchange', () => { this.locked = document.pointerLockElement === el; this.had ||= this.locked; this.onLock?.(this.locked); });
    on(document, 'pointerlockerror', () => { if (!this.had) { this.noLock = true; this.onRefused?.(); } });
    on(window, 'keydown', (e) => this.key(e, true));
    on(window, 'keyup', (e) => this.key(e, false));
    on(window, 'blur', () => { this.keys.clear(); this.drag = null; this.stick = null; this.onStick?.(null); });
    on(el, 'contextmenu', (e) => e.preventDefault());
    on(el, 'wheel', (e) => { if (!this.on || !this.walk) return; e.preventDefault(); this.lens(this.zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.045 : 0.0014))); }, { passive: false });
    on(el, 'touchstart', (e) => { if (this.on && e.cancelable) e.preventDefault(); }, { passive: false });
  }

  lock() {
    this.wantLock = true;
    if (this.touch || this.noLock || this.locked || !this.el.requestPointerLock) return;
    // a page that never got the mouse isn't allowed to have it: drag instead. One that had it before was only
    // asked too soon after Esc, so it asks again in a moment
    const refused = () => { if (!this.had) { this.noLock = true; this.onRefused?.(); return; } clearTimeout(this.again); this.again = setTimeout(() => { if (this.wantLock && !this.locked) this.lock(); }, 1350); };
    try { const p = this.el.requestPointerLock(); if (p && p.catch) p.catch(refused); } catch { refused(); }
  }
  /** the mouse should be ours but isn't yet */
  get waiting() { return this.wantLock && !this.locked && !this.noLock && !this.touch && !!this.el.requestPointerLock; }
  unlock() { this.wantLock = false; if (document.pointerLockElement) document.exitPointerLock(); }

  /** on foot you can also look at the ground and the sky */
  feet(on) { this.zoom = 1; this.pinch = null; this.walk = on; this.low = on ? -1.2 : -0.13; this.high = on ? 1 : 0.24; this.tilt = on ? 1.35 : 1; this.stick = null; this.onStick?.(null); }
  /** which way the feet want to go: right and ahead, -1 to 1 */
  go() {
    const k = (...a) => a.some((x) => this.keys.has(x)), s = this.stick;
    let right = (k('d') ? 1 : 0) - (k('a') ? 1 : 0), ahead = (k('w', 'arrowup') ? 1 : 0) - (k('s', 'arrowdown') ? 1 : 0);
    if (s) { const dx = s.x - s.sx, dy = s.y - s.sy, d = Math.hypot(dx, dy), f = clamp((d - 6) / 44) / (d || 1); right += dx * f; ahead -= dy * f; }
    return { right, ahead, speed: k('shift') ? 4.6 : 2.9 };
  }

  scale() { return (this.fov / this.width / (this.walk ? this.zoom : 1)) * this.set.sens; }
  lens(z) { const was = this.zoom; this.zoom = clamp(z, 1, this.most || 2.6); if (this.zoom !== was) this.onZoom?.(this.zoom); }

  down(e) {
    if (!this.on) { if (this.locked) this.tap?.(); return; }
    if (e.pointerType === 'touch') this.touch = true;
    if (this.locked) { if (e.button === 0) this.shoot(); return; }
    if (e.pointerType === 'mouse' && this.wantLock && !this.noLock) { this.lock(); return; }
    if (this.walk && !this.stick && e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.45) {
      this.stick = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY };
      this.onStick?.(this.stick);
      try { this.el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
      return;
    }
    if (this.walk && this.drag && e.pointerType === 'touch' && this.drag.id !== e.pointerId) {      // a second finger: closer, or further away
      const d = this.drag;
      this.pinch = { a: d.id, b: e.pointerId, p: { [d.id]: [d.x, d.y], [e.pointerId]: [e.clientX, e.clientY] }, zoom: this.zoom, far: Math.hypot(d.x - e.clientX, d.y - e.clientY) || 1 };
      try { this.el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
      return;
    }
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), sx: e.clientX, sy: e.clientY, st: performance.now() };
    this.vel = 0;
    this.moved = 0;
    try { this.el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
  }

  move(e) {
    if (!this.on) return;
    if (this.locked) { const k = this.scale() * (this.walk ? 0.95 : 1.15), [x, y] = this.steady.feed(e.movementX, e.movementY, e.timeStamp || performance.now()); this.turn(x * k, -y * k * 0.62 * this.tilt); return; }      // on foot you aim, so the head is a little slower
    if (this.stick?.id === e.pointerId) { this.stick.x = e.clientX; this.stick.y = e.clientY; this.onStick?.(this.stick); return; }
    const d = this.drag, q = this.pinch;
    if (q && q.p[e.pointerId]) { q.p[e.pointerId] = [e.clientX, e.clientY]; const [a, b] = [q.p[q.a], q.p[q.b]]; this.lens(q.zoom * Math.hypot(a[0] - b[0], a[1] - b[1]) / q.far); return; }
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y, now = performance.now(), dt = Math.max(1, now - d.t) / 1000;
    this.moved += Math.abs(dx) + Math.abs(dy);
    const k = this.scale() * (e.pointerType === 'touch' ? 1.35 : 1.2);
    this.turn(-dx * k, dy * k * 0.6 * this.tilt);
    this.vel = this.vel * 0.55 + (-dx * k / dt) * 0.45;
    d.x = e.clientX; d.y = e.clientY; d.t = now;
  }

  up(e) {
    if (this.stick?.id === e.pointerId) { this.stick = null; this.onStick?.(null); return; }
    if (this.pinch?.p[e.pointerId]) { this.pinch = null; this.drag = null; this.vel = 0; return; }      // lift both and put one down again to look around
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    if (performance.now() - d.t > 70 || (this.walk && e.pointerType === 'mouse')) this.vel = 0;       // on foot a mouse stops where it stops
    this.vel = clamp(this.vel, -9, 9);
    // a click without dragging also takes the picture (mouse without pointer lock)
    if (e.type === 'pointerup' && e.pointerType === 'mouse' && this.moved < 5 && performance.now() - d.st < 350) this.shoot();
  }

  key(e, down) {
    const k = /^Key[A-Z]$/.test(e.code || '') && !e.ctrlKey && !e.metaKey && !e.altKey ? e.code[3].toLowerCase() : (e.key || '').toLowerCase();      // letters by where they are, so that WASD stays together on every keyboard
    if (down && !e.repeat && this.onKey?.(k, e)) { e.preventDefault(); return; }
    if (!this.on) return;
    if (['arrowleft', 'arrowright', 'a', 'd'].includes(k) || (this.walk && ['w', 's', 'q', 'e', 'arrowup', 'arrowdown', 'shift'].includes(k))) { down ? this.keys.add(k) : this.keys.delete(k); e.preventDefault(); }
    if (down && !e.repeat && (k === ' ' || k === 'enter')) { e.preventDefault(); this.shoot(); }
  }

  turn(dyaw, dpitch) { this.pend += dyaw * (this.flip || 1); this.pitchPend += dpitch * (this.flip || 1); }

  async startGyro() {
    const D = window.DeviceOrientationEvent;
    if (!D) return false;
    try { if (D.requestPermission && (await D.requestPermission()) !== 'granted') return false; } catch { return false; }
    return new Promise((done) => {
      let last = null, high = 0, ok = false;
      this.gyro = (e) => {
        if (e.alpha === null || e.beta === null) return;
        ok = true;
        // heading of the back camera, from the device angles
        const a = e.alpha * Math.PI / 180, b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180;
        const x = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g), y = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
        const head = Math.atan2(x, y), lift = Math.asin(clamp(-Math.cos(b) * Math.cos(g), -1, 1));
        if (last !== null && this.on) { this.pend += clamp(wrap(head - last), -0.6, 0.6) * (this.flip || 1); this.pitchPend += clamp(lift - high, -0.2, 0.2) * 0.6; }
        last = head; high = lift;
      };
      window.addEventListener('deviceorientation', this.gyro);
      setTimeout(() => { if (!ok) this.stopGyro(); done(ok); }, 1000);
    });
  }
  stopGyro() { if (this.gyro) window.removeEventListener('deviceorientation', this.gyro); this.gyro = null; }

  /** returns how far to turn this frame */
  step(dt) {
    if (this.walk && (this.keys.has('e') || this.keys.has('q'))) this.lens(this.zoom * Math.exp((this.keys.has('e') ? 1.3 : -1.3) * dt));
    let dir = 0;
    if (this.keys.has('arrowleft') || (!this.walk && this.keys.has('a'))) dir -= 1;
    if (this.keys.has('arrowright') || (!this.walk && this.keys.has('d'))) dir += 1;
    this.kv = damp(this.kv || 0, dir * 2.5 * this.set.sens * (this.flip || 1), dir ? 9 : 14, dt);
    if (Math.abs(this.kv) > 0.002) this.pend += this.kv * dt;
    if (!this.drag && Math.abs(this.vel) > 0.01) { this.pend += this.vel * dt * (this.flip || 1); this.vel *= Math.exp(-2.9 * dt); } else if (!this.drag) this.vel = 0;
    // follow closely, with just enough lag to feel like a head and not a cursor
    const k = 1 - Math.exp(-(this.locked ? 34 : 26) * dt), d = this.pend * k;
    this.pend -= d;
    const p = this.pitchPend * k;
    this.pitchPend -= p;
    this.pitch = clamp(this.pitch + p, this.low, this.high);
    return d;
  }
  stop() { this.vel = 0; this.pend = 0; this.pitchPend = 0; this.kv = 0; this.keys.clear(); this.drag = null; this.stick = null; this.onStick?.(null); }
}
