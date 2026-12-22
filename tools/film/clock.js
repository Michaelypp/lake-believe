// Put in the page before anything else: a clock that only moves when it is told to. Timers, animation frames and
// CSS animations all follow it, so a film can take as long as it likes per frame and still come out smooth.
(() => {
  const real = { now: performance.now.bind(performance), raf: requestAnimationFrame.bind(window), set: setTimeout.bind(window), clear: clearTimeout.bind(window) };
  const C = window.__clock = { on: false, now: 0, timers: new Map(), raf: [], id: 1e6, anims: new Map(), real };
  performance.now = () => (C.on ? C.now : real.now());
  window.requestAnimationFrame = (f) => (C.on ? (C.raf.push(f), ++C.id) : real.raf(f));
  window.setTimeout = (f, ms = 0, ...a) => { if (!C.on) return real.set(f, ms, ...a); C.timers.set(++C.id, { at: C.now + ms, f, a }); return C.id; };
  window.clearTimeout = (id) => { if (!C.timers.delete(id)) real.clear(id); };
  C.seed = (n) => { let s = n >>> 0; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  C.start = () => { C.now = real.now(); C.on = true; };
  C.step = async (ms) => {
    C.now += ms;
    for (;;) {
      let due = null, id = 0;
      for (const [k, t] of C.timers) if (t.at <= C.now && (!due || t.at < due.at)) { due = t; id = k; }
      if (!due) break;
      C.timers.delete(id); due.f(...due.a);
      await null;
    }
    const q = C.raf; C.raf = [];
    for (const f of q) f(C.now);
    await new Promise((r) => real.set(r, 0));
    for (const a of document.getAnimations()) {
      let from = C.anims.get(a);
      if (from === undefined) { a.pause(); C.anims.set(a, from = C.now); }
      const end = a.effect.getComputedTiming().endTime, t = C.now - from;
      if (t >= end) { if (a.playState !== 'finished') a.finish(); } else a.currentTime = t;
    }
  };
})();
