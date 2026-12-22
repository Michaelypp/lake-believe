// Turning your head: mouse (pointer lock), dragging, keys, or turning the phone itself.
import { clamp, damp, wrap } from './gfx/math.js';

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
    on(window, 'blur', () => { this.keys.clear(); this.drag = null; });
    on(el, 'contextmenu', (e) => e.preventDefault());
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

  scale() { return (this.fov / this.width) * this.set.sens; }

  down(e) {
    if (!this.on) { if (this.locked) this.tap?.(); return; }
    if (e.pointerType === 'touch') this.touch = true;
    if (this.locked) { if (e.button === 0) this.shoot(); return; }
    if (e.pointerType === 'mouse' && this.wantLock && !this.noLock) { this.lock(); return; }
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), sx: e.clientX, sy: e.clientY, st: performance.now() };
    this.vel = 0;
    this.moved = 0;
    try { this.el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
  }

  move(e) {
    if (!this.on) return;
    if (this.locked) { this.turn(e.movementX * this.scale() * 1.15, -e.movementY * this.scale() * 0.7); return; }
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y, now = performance.now(), dt = Math.max(1, now - d.t) / 1000;
    this.moved += Math.abs(dx) + Math.abs(dy);
    const k = this.scale() * (e.pointerType === 'touch' ? 1.35 : 1.2);
    this.turn(-dx * k, dy * k * 0.6);
    this.vel = this.vel * 0.55 + (-dx * k / dt) * 0.45;
    d.x = e.clientX; d.y = e.clientY; d.t = now;
  }

  up(e) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    if (performance.now() - d.t > 70) this.vel = 0;
    this.vel = clamp(this.vel, -9, 9);
    // a click without dragging also takes the picture (mouse without pointer lock)
    if (e.type === 'pointerup' && e.pointerType === 'mouse' && this.moved < 5 && performance.now() - d.st < 350) this.shoot();
  }

  key(e, down) {
    const k = e.key.toLowerCase();
    if (down && !e.repeat && this.onKey?.(k, e)) { e.preventDefault(); return; }
    if (!this.on) return;
    if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) { down ? this.keys.add(k) : this.keys.delete(k); e.preventDefault(); }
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
    let dir = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a')) dir -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d')) dir += 1;
    this.kv = damp(this.kv || 0, dir * 2.5 * this.set.sens * (this.flip || 1), dir ? 9 : 14, dt);
    if (Math.abs(this.kv) > 0.002) this.pend += this.kv * dt;
    if (!this.drag && Math.abs(this.vel) > 0.01) { this.pend += this.vel * dt * (this.flip || 1); this.vel *= Math.exp(-2.9 * dt); } else if (!this.drag) this.vel = 0;
    // follow closely, with just enough lag to feel like a head and not a cursor
    const k = 1 - Math.exp(-(this.locked ? 34 : 26) * dt), d = this.pend * k;
    this.pend -= d;
    const p = this.pitchPend * k;
    this.pitchPend -= p;
    this.pitch = clamp(this.pitch + p, -0.13, 0.24);
    return d;
  }
  stop() { this.vel = 0; this.pend = 0; this.pitchPend = 0; this.kv = 0; this.keys.clear(); this.drag = null; }
}
