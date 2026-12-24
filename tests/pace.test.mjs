import test from 'node:test';
import assert from 'node:assert/strict';
import { Pace } from '../src/gfx/pace.js';

/** a machine: hz of its screen, seconds a frame costs at full sharpness, of which so much has nothing to do with pixels */
const machine = (hz, full, fixed = 0.002) => (q) => { const cost = fixed + (full - fixed) * q * q, tick = 1 / hz; return Math.max(1, Math.ceil(cost / tick - 1e-6)) * tick; };
/** lets it run; returns how sharp it was at the end, how often it changed, and the share of frames that were smooth */
function run(p, frame, secs, { hiccup = null } = {}) {
  let t = 0, changes = 0, smooth = 0, n = 0, sharp = 0;
  while (t < secs) { const dt = hiccup?.(t) || frame(p.q); if (p.step(dt)) changes++; t += dt; n++; if (dt <= 0.0225) smooth++; sharp += p.q * dt; }
  return { q: p.q, changes, smooth: smooth / n, sharp: sharp / t };
}

test('a good machine stays at full sharpness, on any screen', () => { for (const hz of [60, 120, 144, 240]) assert.deepEqual([run(new Pace(), machine(hz, 0.004), 60).q, run(new Pace(), machine(hz, 0.004), 60).changes], [1, 0]); });

test('a hiccup blurs the picture only for a few seconds', () => {
  for (const hz of [60, 144]) for (const len of [0.3, 0.6, 0.95]) {
    const p = new Pace(), f = machine(hz, 0.005); run(p, f, 8, { hiccup: (t) => (t > 1 && t < 7 ? len : 0) }); const r = run(p, f, 14); assert.equal(r.q, 1, `${hz} Hz, ${len} s: ${r.q}`);
    // and three of them one after the other leave nothing behind either
    for (let k = 0; k < 3; k++) run(p, f, 5, { hiccup: (t) => (t < 4 ? 0.45 : 0) }); assert.equal(run(p, f, 45).q, 1);
  }
});

test('a phone saving power, or a 30 Hz screen, keeps the sharp picture', () => {
  const p = new Pace(), r = run(p, machine(30, 0.006), 20); assert.equal(r.q, 1); assert.ok(run(p, machine(30, 0.006), 120).changes === 0);
  // and when the 30 frames are over it is held to sixty again
  run(p, machine(60, 0.006), 12); assert.equal(p.floor, 0); const q = run(p, machine(60, 0.030), 60); assert.ok(q.q < 0.85 && q.q > 0.4, String(q.q));
});

test('a slow machine gets fewer pixels, and is left alone after that', () => {
  for (const full of [0.026, 0.033, 0.05]) { const p = new Pace(), a = run(p, machine(60, full), 30), b = run(p, machine(60, full), 600); assert.ok(a.q < 0.92, `${full}: ${a.q}`); assert.ok(b.smooth > 0.97, `${full}: smooth ${b.smooth}`); assert.ok(b.changes <= 14, `${full}: ${b.changes} changes in ten minutes`); }
});

test('a window behind another one gets one picture a second, and is still sharp when it comes back', () => { const p = new Pace(), f = machine(60, 0.005); run(p, f, 100, { hiccup: (t) => (t < 60 ? 1 : 0) }); assert.equal(p.q, 1); let n = 0; for (let i = 0; i < 300; i++) if (p.step(1.0)) n++; assert.equal(n, 0); });

test('a browser that wavers between 30 and 240 pictures a second doesn’t make the picture waver', () => {
  const p = new Pace(); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, f = (t) => (Math.floor(t / 5) % 2 ? 1 / 240 : 0.0333 + (rnd() < 0.08 ? 0.017 : 0)); let t = 0;
  while (t < 15) t += (p.step(f(t)), f(t)); let sharp = 0, n = 0, changes = 0; while (t < 180) { const dt = f(t); if (p.step(dt)) changes++; t += dt; n += dt; sharp += p.q * dt; } assert.ok(sharp / n > 0.97, `${sharp / n}`); assert.ok(changes < 6, String(changes));
});

test('from full to something it can show in seconds, however slow it is', () => { const p = new Pace(), r = run(p, machine(60, 0.4), 12); assert.ok(r.q <= 0.4, String(r.q)); });
