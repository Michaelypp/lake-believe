// The village as arithmetic: a small bell, a drum, a few plucked strings, and everything that has a mouth. Animals and
// people speak the same language in here: zzt. It has to be funny, and never sound like something alive in an empty house.
import { zzt, bleep } from '../audio/babble.js';
import { pluck } from '../audio/sounds.js';

const TAU = Math.PI * 2, SR = 44100;
const make = (s) => new Float32Array(Math.ceil(SR * s));
const rand = (seed) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
function level(a, peak, fade = 0.03) { const n = Math.floor(fade * SR); for (let i = 0; i < n && i < a.length; i++) a[a.length - 1 - i] *= i / n; let m = 1e-6; for (const x of a) m = Math.max(m, Math.abs(x)); for (let i = 0; i < a.length; i++) a[i] *= peak / m; return a; }
/** pieces one after the other: [seconds from the start, what, how loud] */
const lay = (secs, ...l) => { const a = make(secs); for (const [t, y, g = 1] of l) { const i0 = Math.floor(t * SR); for (let i = 0; i < y.length && i0 + i < a.length; i++) a[i0 + i] += y[i] * g; } return a; };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const band = (f, q) => { const w = TAU * f / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = (al * x - al * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };

function toll() { const a = make(1.9), P = [[1, 1, 0.75], [2, 0.42, 0.42], [3, 0.20, 0.24], [4.2, 0.08, 0.10]]; for (let i = 0; i < a.length; i++) { const t = i / SR; let y = 0; for (const [r, g, d] of P) y += g * Math.sin(TAU * 659.26 * r * t) * Math.exp(-t / d); a[i] = y * Math.min(1, t / 0.002); } return level(a, 0.6, 0.3); }
function drum() { const a = make(0.9), n = rand(7); for (let i = 0; i < a.length; i++) { const t = i / SR, f = 82 + 60 * Math.exp(-t / 0.03); a[i] = Math.sin(TAU * f * t) * Math.exp(-t / 0.20) + (n() - 0.5) * 0.9 * Math.exp(-t / 0.012); } return level(a, 0.9); }
/** his two strings, plucked: it has to be a tune, not a wail */
function erhu() { const notes = [[69, 0.40], [71, 0.20], [73, 0.60], [71, 0.20], [69, 0.20], [66, 0.60], [69, 0.8]]; let t = 0; const l = []; for (const [m, d] of notes) { l.push([t, pluck(SR, hz(m), 1.1), 0.9], [t, pluck(SR, hz(m + 12), 0.6), 0.22]); t += d; } return level(lay(t + 0.9, ...l), 0.6, 0.2); }
function trumpet() { return level(lay(0.62, [0, zzt(310, 640, 0.40, { gate: 68, duty: 0.30, vib: 0.03, hiss: 0.10 })], [0.36, zzt(690, 860, 0.20, { gate: 84, duty: 0.24, hiss: 0.10 }), 0.9]), 0.55); }
function honk() { return level(lay(0.40, [0, zzt(560, 430, 0.12, { gate: 60, duty: 0.22 })], [0.16, zzt(520, 360, 0.18, { gate: 54, duty: 0.22 })]), 0.5); }

/** ten small reeds: a boy at the top of a pagoda, and somebody down there who is listening */
function harp() {
  const REED = new Float32Array(1024); for (let k = 1; k < 9; k++) for (let i = 0; i < 1024; i++) REED[i] += Math.sin(TAU * k * i / 1024) / k ** 0.75;
  const N = [[67, 0.34], [71, 0.34], [74, 0.68], [76, 0.34], [74, 0.34], [71, 0.68], [69, 0.34], [71, 0.34], [67, 1.5]], len = N.reduce((s, q) => s + q[1], 0) + 0.5, a = make(len), b1 = band(1300, 1.1), b2 = band(2700, 1.8); let t0 = 0;
  for (const [m, l] of N) { const n0 = Math.floor(t0 * SR), n1 = Math.min(a.length, Math.floor((t0 + l + 0.10) * SR)); for (const [d, g] of [[0, 1], [-3, 0.45], [12, 0.18]]) { const f = 440 * 2 ** ((m + d - 69) / 12); for (let i = n0; i < n1; i++) { const t = (i - n0) / SR, e = Math.min(1, t / 0.05) * Math.min(1, Math.max(0, (l + 0.10 - t) / 0.12)), v = 1 - 0.22 * (0.5 + 0.5 * Math.sin(TAU * 5.6 * (i / SR))) * Math.min(1, t / 0.3); const u = f * t, w = u * 1.0022; a[i] += (REED[(u - Math.floor(u)) * 1024 | 0] + REED[(w - Math.floor(w)) * 1024 | 0]) * e * v * g * 0.12; } } t0 += l; }
  for (let i = 0; i < a.length; i++) a[i] = a[i] * 0.45 + b1(a[i]) * 1.4 + b2(a[i]) * 0.7; return level(a, 0.8, 0.2);
}
/** a street full of small radios, turned down */
function crowd() {
  const secs = 11, a = make(secs), r = rand(41), lo = band(900, 0.6), S = [57, 59, 61, 64, 66, 69, 71, 73, 76, 78], T = ['z0', 'z1', 'z2'].flatMap((k) => [440, 660].map((f) => [f, bleep(k, f)]));
  for (let v = 0; v < 9; v++) {
    const from = Math.floor(r() * 6), gain = 0.3 + r() * 0.7, step = 0.085 + r() * 0.05; let t = r() * 1.5;
    while (t < secs - 0.4) {
      const n = 2 + Math.floor(r() * 6); for (let q = 0; q < n && t < secs - 0.4; q++) { const f = hz(S[from + Math.floor(r() * 4)] + 12), [b, y] = T[Math.floor(r() * T.length)], k = f / b, i0 = Math.floor(t * SR), m = Math.floor(y.length / k) - 1; for (let i = 0; i < m; i++) { const x = i * k, j = Math.floor(x); a[i0 + i] += (y[j] + (y[j + 1] - y[j]) * (x - j)) * gain; } t += step; }
      t += 0.4 + r() * 1.9;
    }
  }
  for (let i = 0; i < a.length; i++) a[i] = lo(a[i]); return loop(level(a, 0.5, 0.001), 0.9);
}
function birds() { const secs = 12, a = make(secs), r = rand(77); for (let k = 0; k < 26; k++) { let t = r() * (secs - 1.2); const f = 2500 + r() * 2600, n = 1 + Math.floor(r() * 5), g = 0.2 + r() * 0.8, up = r() < 0.5 ? 1 : -1; for (let s = 0; s < n; s++) { const d = 0.05 + r() * 0.09, m = Math.floor(d * SR), i0 = Math.floor(t * SR); let ph = 0; for (let i = 0; i < m; i++) { const u = i / m; ph += (f + up * 900 * u + 260 * Math.sin(u * 14)) / SR; a[i0 + i] += Math.sin(TAU * ph) * Math.sin(Math.PI * u) * g; } t += d + 0.04 + r() * 0.05; } } return loop(level(a, 0.5, 0.001), 0.3); }
function crickets() { const secs = 7, a = make(secs), r = rand(5); for (let v = 0; v < 7; v++) { const f = 3600 + r() * 1400, rate = 2.2 + r() * 1.6, off = r() * 3, g = 0.3 + r() * 0.7; for (let i = 0; i < a.length; i++) { const t = i / SR + off, u = (t * rate) % 1; if (u < 0.42) a[i] += Math.sin(TAU * f * t) * (0.5 + 0.5 * Math.sin(TAU * 52 * t)) * Math.sin(Math.PI * u / 0.42) * g; } } return loop(level(a, 0.4, 0.001), 0.5); }
/** the end fades into the beginning */
function loop(a, secs) { const n = Math.floor(secs * SR), out = a.slice(0, a.length - n); for (let i = 0; i < n; i++) { const u = i / n; out[i] = a[i] * Math.sqrt(u) + a[a.length - n + i] * Math.sqrt(1 - u); } return out; }

/** the dog: one short word that means everything */
function woof() { return level(lay(0.18, [0, zzt(560, 900, 0.055, { gate: 104, duty: 0.2, seed: 7 }), 0.8], [0.075, zzt(760, 1320, 0.085, { gate: 104, duty: 0.2, seed: 9 })]), 0.5); }
function quack() { return level(lay(0.34, ...[0, 1, 2].map((k) => [k * 0.10, zzt(690 - 70 * k, 590 - 70 * k, 0.07, { gate: 72, duty: 0.2 }), 1 - k * 0.2])), 0.42); }
function cluck() { return level(lay(0.42, ...[0, 1, 2].map((k) => [k * 0.095, zzt(1080, 980, 0.03, { gate: 120 }), 0.6]), [0.285, zzt(900, 1560, 0.11, { gate: 110 })]), 0.42); }
function moo() { return level(lay(0.5, [0, zzt(330, 278, 0.44, { gate: 44, duty: 0.36, hiss: 0.05, soft: 2600 })]), 0.4); }
/** what comes out of the box on the square: a drum machine, a bass, and a tune nobody admits to knowing */
function beat() {
  const step = 60 / 126 / 2, bars = 8, n = Math.round(step * 8 * bars * SR), a = new Float32Array(n), r = rand(12), put = (i0, len, f) => { const m = Math.floor(len * SR), s = Math.floor(i0 * step * SR); for (let i = 0; i < m; i++) a[(s + i) % n] += f(i / SR, i / m); }, hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const roots = [57, 57, 62, 62, 64, 64, 57, 57], tune = [69, 0, 72, 74, 76, 0, 74, 72, 69, 0, 67, 69, 72, 0, 0, 0, 74, 0, 74, 76, 79, 0, 76, 74, 72, 0, 74, 72, 69, 0, 0, 0, 76, 0, 79, 81, 79, 0, 76, 74, 76, 0, 74, 72, 74, 0, 0, 0, 69, 0, 72, 74, 72, 69, 67, 0, 69, 0, 0, 0, 69, 0, 0, 0];
  for (let b = 0; b < bars * 8; b++) { if (b % 2 === 0) { put(b, 0.16, (t, u) => Math.sin(TAU * (52 * t + 1.9 * (1 - Math.exp(-t / 0.02)))) * (1 - u) ** 2 * 0.95); } else put(b, 0.05, (t, u) => (r() - 0.5) * (1 - u) ** 2 * 0.5); if (b % 4 === 2) put(b, 0.12, (t, u) => (r() - 0.5) * (1 - u) ** 3 * 0.9); const f = hz(roots[Math.floor(b / 8)] - 24); if (b % 2) put(b, step * 0.8, (t, u) => (((f * t) % 1) * 2 - 1) * (1 - u) * 0.30); const m = tune[b % 64]; if (m) { const g = hz(m), l = tune[(b + 1) % 64] ? step * 0.95 : step * 1.9; put(b, l, (t, u) => { const v = g * (1 + 0.004 * Math.sin(TAU * 6 * t)); return (((v * t) % 1 < 0.5 ? 1 : -1) * 0.16 + Math.sin(TAU * v * 2 * t) * 0.10) * Math.min(1, t / 0.01) * (1 - u) ** 0.5; }); } }
  let y = 0, z = 0; for (let i = 0; i < n; i++) { y += (a[i] - y) * 0.42; z += (y - z) * 0.03; a[i] = y - z; }          // a small box, not a hall
  return level(a, 0.6, 0.0001);
}

export const VOICES = { toll, drum, erhu, harp, trumpet, honk, crowd, birds, crickets, woof, quack, cluck, moo, beat };
/** renders them one after the other, so that nothing stutters */
export async function voices(sound) { for (const k in VOICES) { if (sound.raw?.[k] || sound.buf?.[k]) continue; await new Promise((r) => setTimeout(r, 30)); sound.add(k, VOICES[k]()); } }
