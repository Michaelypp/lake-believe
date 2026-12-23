// Turning your head: mouse (pointer lock), dragging, keys, or turning the phone itself. And walking: WASD, or a thumb.
import { clamp, damp, wrap } from './gfx/math.js';

/** Browsers on Windows sometimes report a jump of hundreds of pixels that no hand has made, in the middle of a calm movement,
    while they hold on to the mouse. A real flick builds up and fades over several events; these come alone. So a sudden
    big one waits for the next: if that goes the same way and is big too, both count, otherwise it never happened. */
export class Steady {
  constructor() { this.reset(); }
  reset() { this.past = []; this.held = null; this.last = 0; }
  /** takes one movement and returns the one to use: [x, y] */
  feed(x, y, t) {
    const far = Math.hypot(x, y), h = this.held;
    this.held = null;
    // A pointer warp can arrive twice, or just after a fast turn. Neither
    // repetition nor the recent average makes a screen-sized sample useful.
    if (!Number.isFinite(far) || far > 240) return [0, 0];
    if (h && t >= h.t && t - h.t < 50 && far > h.far * 0.5 && far < h.far * 2.5 && x * h.x + y * h.y > 0.5 * far * h.far) { this.keep(h.far); this.keep(far); this.last = t; return [x + h.x, y + h.y]; }
    if (t - this.last > 400) this.past.length = 0;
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
    this.pitch = 0;
    this.kv = 0;           // key turn speed, radians per second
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
    on(document, 'pointerlockchange', () => {
      this.locked = document.pointerLockElement === el;
      if (this.locked) { this.had = true; this.noLock = false; }      // whatever was refused before
      this.resetPointer();
      this.onLock?.(this.locked);
    });
    on(document, 'pointerlockerror', () => { if (!this.had) { this.noLock = true; this.refusedAt ??= performance.now(); this.onRefused?.(); } });
    on(window, 'keydown', (e) => this.key(e, true));
    on(window, 'keyup', (e) => this.key(e, false));
    // A tap on the viewfinder controls should leave Space free for the shutter.
    // Keyboard clicks have detail 0 and keep their focus for the next activation.
    on(window, 'click', (e) => {
      if (e.detail && this.on && this.walk) e.target.closest?.('.walk > button')?.blur();
    });
    on(window, 'blur', () => this.stop());
    on(el, 'contextmenu', (e) => e.preventDefault());
    on(el, 'wheel', (e) => { if (!this.on || !this.walk) return; e.preventDefault(); this.lens(this.zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.045 : 0.0014))); }, { passive: false });
    on(el, 'touchstart', (e) => { if (this.on && e.cancelable) e.preventDefault(); }, { passive: false });
  }

  get canLock() { return !this.touch && !this.noLock && typeof this.el.requestPointerLock === 'function'; }
  lock() {
    this.wantLock = true;
    if (this.locked || !this.canLock) return;
    // The mouse is only given right after a click or a key. Somebody who came by a link hasn't pressed anything yet:
    // don't ask now, because the answer would be no, but with the first thing they press
    if (!this.had && globalThis.navigator?.userActivation?.isActive === false) return;
    // a page that never got the mouse isn't allowed to have it: drag instead. One that had it before was only
    // asked too soon after Esc, so it asks again in a moment
    const refused = () => { if (!this.had) { this.noLock = true; this.refusedAt = performance.now(); this.onRefused?.(); return; } clearTimeout(this.again); this.again = setTimeout(() => { if (this.wantLock && !this.locked) this.lock(); }, 1350); };
    // The mouse as it is, without the pointer: Windows puts a captured pointer back into the middle again and again,
    // and every one of those jumps can come through as a movement. Raw movement has none of that. Not every browser has it.
    const ask = (raw) => { const p = raw ? this.el.requestPointerLock({ unadjustedMovement: true }) : this.el.requestPointerLock(); p?.catch?.((e) => { if (raw && e?.name === 'NotSupportedError') { this.adjusted = true; ask(false); } else refused(); }); };
    try { ask(!this.adjusted); } catch { refused(); }
  }
  /** the mouse should be ours but isn't yet */
  get waiting() { return !this.pad && this.wantLock && !this.locked && this.canLock; }
  unlock() { this.wantLock = false; if (document.pointerLockElement) document.exitPointerLock(); }

  /** on foot you can also look at the ground and the sky */
  feet(on) { this.zoom = 1; this.pinch = null; this.walk = on; this.low = on ? -1.2 : -0.13; this.high = on ? 1 : 0.24; this.tilt = on ? 1.35 : 1; this.stick = null; this.onStick?.(null); }
  /** which way the feet want to go: right and ahead, -1 to 1 */
  go() {
    const k = (...a) => a.some((x) => this.keys.has(x)), s = this.stick;
    let right = (k('d') ? 1 : 0) - (k('a') ? 1 : 0), ahead = (k('w', 'arrowup') ? 1 : 0) - (k('s', 'arrowdown') ? 1 : 0);
    if (s) { const dx = s.x - s.sx, dy = s.y - s.sy, d = Math.hypot(dx, dy), f = clamp((d - 6) / 44) / (d || 1); right += dx * f; ahead -= dy * f; }
    if (this.pad) { right += this.pad.x; ahead -= this.pad.y; }
    return { right, ahead, speed: k('shift') || this.pad?.run ? 4.6 : 2.9 };
  }

  pollPad(state) {
    let pad;
    try {
      if (!document.hidden && document.hasFocus()) pad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard');
    } catch { /* embedded pages may deny gamepad access */ }
    this.readPad(pad, state);
  }

  readPad(pad, state) {
    this.pad = null;
    if (!pad) { this.buttons = []; return; }
    const down = pad.buttons.map((b) => b.pressed), pressed = (i) => down[i] && !this.buttons?.[i];
    const menu = pressed(9), take = pressed(0), sit = pressed(3), hint = pressed(2);
    this.buttons = down;
    if (menu) { this.onKey?.('p'); return; }
    if (take && (state === 'title' || state === 'end')) { this.advance?.(); return; }
    if (!this.on) { if (take) this.onKey?.('enter'); return; }
    const stick = (i) => {
      const x = pad.axes[i] || 0, y = pad.axes[i + 1] || 0, d = Math.hypot(x, y);
      const f = clamp((d - 0.16) / 0.84) / (d || 1);
      return [x * f, y * f];
    };
    const [x, y] = stick(0), [yaw, pitch] = stick(2);
    this.pad = { x, y, yaw, pitch, run: down[10], zoom: (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0) };
    if (hint && state === 'walk') this.onKey?.('h');
    else if (sit && state === 'walk') this.onKey?.('f');
    else if (take) this.shoot();
  }

  scale() { return (this.fov / this.width / (this.walk ? this.zoom : 1)) * this.set.sens; }
  lens(z) { const was = this.zoom; this.zoom = clamp(z, 1, this.most || 2.6); if (this.zoom !== was) this.onZoom?.(this.zoom); }
  nextZoom() {
    if (!this.on || !this.walk) return;
    const max = this.most || 2.6;
    this.lens(this.zoom >= max - 0.05 ? 1 : this.zoom < 1.45 ? 1.5 : max);
  }

  down(e) {
    if (!this.on) { if (this.locked) this.tap?.(); return; }
    if (e.pointerType === 'touch') this.touch = true;
    if (this.locked && e.pointerType !== 'touch') { if (e.button === 0) this.shoot(); return; }
    if (e.pointerType === 'mouse' && this.wantLock && this.canLock) { this.lock(); return; }
    // refused once isn't refused for good: ask again now and then, and drag in the meantime
    if (e.pointerType === 'mouse' && this.wantLock && this.noLock && !this.touch && performance.now() - (this.refusedAt ?? 0) > 3000 && (this.asked = (this.asked || 0) + 1) < 5) { this.noLock = false; this.lock(); }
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
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, st: performance.now() };
    this.moved = 0;
    try { this.el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
  }

  move(e) {
    if (!this.on) return;
    if (this.locked && e.pointerType !== 'touch') {
      const k = this.scale() * (this.walk ? 0.95 : 1.15);
      // Check the individual samples, not their sum, even on a slow frame.
      const samples = e.getCoalescedEvents?.();
      for (const p of samples?.length ? samples : [e]) {
        const [x, y] = this.steady.feed(p.movementX, p.movementY, p.timeStamp ?? performance.now());
        this.turn(x * k, -y * k * 0.62 * this.tilt);
      }
      return;
    }
    if (this.stick?.id === e.pointerId) { this.stick.x = e.clientX; this.stick.y = e.clientY; this.onStick?.(this.stick); return; }
    const d = this.drag, q = this.pinch;
    if (q && q.p[e.pointerId]) { q.p[e.pointerId] = [e.clientX, e.clientY]; const [a, b] = [q.p[q.a], q.p[q.b]]; this.lens(q.zoom * Math.hypot(a[0] - b[0], a[1] - b[1]) / q.far); return; }
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    this.moved += Math.abs(dx) + Math.abs(dy);
    const k = this.scale() * (e.pointerType === 'touch' ? 1.35 : 1.2);
    this.turn(-dx * k, dy * k * 0.6 * this.tilt);
    d.x = e.clientX; d.y = e.clientY;
  }

  up(e) {
    if (this.stick?.id === e.pointerId) { this.stick = null; this.onStick?.(null); return; }
    if (this.pinch?.p[e.pointerId]) { this.pinch = null; this.drag = null; return; }      // lift both and put one down again to look around
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    // a click without dragging also takes the picture (mouse without pointer lock)
    if (e.type === 'pointerup' && e.pointerType === 'mouse' && e.button === 0 && this.moved < 5 && performance.now() - d.st < 350) this.shoot();
  }

  key(e, down) {
    const k = /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : (e.key || '').toLowerCase();      // letters by where they are, so that WASD stays together on every keyboard
    // Release even if focus or a modifier changed while the key was held.
    if (!down) { this.keys.delete(k); return; }
    const target = e.target, shutter = k === ' ' || k === 'enter';
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || target?.isContentEditable) return;
    if (target?.matches?.('input, textarea, select') && !(target.type === 'range' && k === 'p')) return;
    if (this.on && this.waiting && !e.repeat && k !== 'escape') this.lock();
    if (shutter && target?.closest?.('button:not(#shutter), a[href], summary')) return;
    if (!e.repeat && this.onKey?.(k, e)) { e.preventDefault(); return; }
    if (!this.on) return;
    if (['arrowleft', 'arrowright', 'a', 'd'].includes(k) || (this.walk && ['w', 's', 'i', 'k', 'q', 'e', 'arrowup', 'arrowdown', 'shift'].includes(k))) { this.keys.add(k); e.preventDefault(); }
    if (shutter) { e.preventDefault(); if (!e.repeat) this.shoot(); }
  }

  turn(dyaw, dpitch) {
    const x = this.pend + dyaw * (this.flip || 1), y = this.pitchPend + dpitch * (this.flip || 1);
    // Bound the backlog too, so a stalled frame can't keep steering after release.
    const scale = 0.28 / Math.max(0.28, Math.hypot(x, y));
    this.pend = x * scale;
    this.pitchPend = y * scale;
  }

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
        if (last !== null && this.on) this.turn(clamp(wrap(head - last), -0.6, 0.6), clamp(lift - high, -0.2, 0.2) * 0.6);
        last = head; high = lift;
      };
      window.addEventListener('deviceorientation', this.gyro);
      setTimeout(() => { if (!ok) this.stopGyro(); done(ok); }, 1000);
    });
  }
  stopGyro() { if (this.gyro) window.removeEventListener('deviceorientation', this.gyro); this.gyro = null; }

  /** returns how far to turn this frame */
  step(dt) {
    dt = Math.min(dt, 1 / 24);
    if (dt <= 0) return 0;
    if (this.walk && (this.keys.has('e') || this.keys.has('q'))) this.lens(this.zoom * Math.exp((this.keys.has('e') ? 1.3 : -1.3) * dt));
    if (this.walk && this.pad?.zoom) this.lens(this.zoom * Math.exp(this.pad.zoom * 1.3 * dt));
    let dir = this.pad?.yaw || 0;
    if (this.keys.has('arrowleft') || (!this.walk && this.keys.has('a'))) dir -= 1;
    if (this.keys.has('arrowright') || (!this.walk && this.keys.has('d'))) dir += 1;
    // Ramp up for fine aiming. Keys never feed the mouse smoothing queue:
    // release stops here, and reversing never carries momentum the wrong way.
    const rate = (this.flip || 1) * this.set.sens / (this.walk ? this.zoom : 1);
    const speed = clamp(dir, -1, 1) * 2.1 * rate;
    if (speed * this.kv <= 0) this.kv = 0;
    this.kv = damp(this.kv, speed, 10, dt);
    const key = this.kv * dt;
    const tilt = clamp(+this.keys.has('i') - this.keys.has('k') - (this.pad?.pitch || 0), -1, 1) * rate * 1.35 * dt;
    const inertia = this.set.inertia ?? 0.3;
    const k = Math.min(inertia ? 1 - Math.exp(-14.4 * dt / inertia) : 1, Math.max(0, 0.20 - Math.abs(key)) / Math.max(1e-6, Math.hypot(this.pend, this.pitchPend)));
    const d = this.pend * k, p = this.pitchPend * k;
    this.pend -= d;
    this.pitchPend -= p;
    this.pitch = clamp(this.pitch + p + tilt, this.low, this.high);
    return key + d;
  }
  resetPointer() { this.steady.reset(); this.pend = 0; this.pitchPend = 0; this.drag = null; this.pinch = null; }
  stop() { this.resetPointer(); this.pad = null; this.kv = 0; this.keys.clear(); this.stick = null; this.onStick?.(null); }
}
