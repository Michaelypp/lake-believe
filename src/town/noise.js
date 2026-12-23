// The village as arithmetic: a bronze bell, a drum, two strings, an elephant, and the talk of a street.
const TAU = Math.PI * 2, SR = 44100;
const make = (s) => new Float32Array(Math.ceil(SR * s));
const rand = (seed) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
function level(a, peak, fade = 0.03) { const n = Math.floor(fade * SR); for (let i = 0; i < n && i < a.length; i++) a[a.length - 1 - i] *= i / n; let m = 1e-6; for (const x of a) m = Math.max(m, Math.abs(x)); for (let i = 0; i < a.length; i++) a[i] *= peak / m; return a; }
const band = (f, q) => { const w = TAU * f / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = (al * x - al * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };

function toll() { const a = make(5.5), P = [[0.5, 0.55, 3.8], [1, 1, 2.8], [1.19, 0.6, 2.0], [1.51, 0.42, 1.5], [2.0, 0.5, 1.2], [2.62, 0.25, 0.7], [3.4, 0.16, 0.35], [5.1, 0.10, 0.12]], n = rand(3); for (let i = 0; i < a.length; i++) { const t = i / SR; let y = 0; for (const [r, g, d] of P) y += g * Math.sin(TAU * 196 * r * t * (1 + 0.0009 * r)) * Math.exp(-t / d); a[i] = (y + (n() - 0.5) * 1.6 * Math.exp(-t / 0.006)) * Math.min(1, t / 0.002); } return level(a, 0.85, 0.4); }
function drum() { const a = make(0.9), n = rand(7); for (let i = 0; i < a.length; i++) { const t = i / SR, f = 82 + 60 * Math.exp(-t / 0.03); a[i] = Math.sin(TAU * f * t) * Math.exp(-t / 0.20) + (n() - 0.5) * 0.9 * Math.exp(-t / 0.012); } return level(a, 0.9); }
/** two strings and a snake's skin: a line of the song, sliding into every note */
function erhu() { const notes = [[69, 0.55], [71, 0.25], [73, 0.9], [71, 0.3], [69, 0.3], [66, 1.2]], len = notes.reduce((s, q) => s + q[1], 0) + 0.4, a = make(len), b1 = band(900, 2.2), b2 = band(1900, 3), b3 = band(3100, 4); let f = 400, ph = 0, k = 0, end = notes[0][1], amp = 0; for (let i = 0; i < a.length; i++) { const t = i / SR; if (t > end && k < notes.length - 1) { k++; end += notes[k][1]; } const go = 440 * 2 ** ((notes[k][0] - 69) / 12); f += (go - f) * 0.0009; const vib = 1 + 0.010 * Math.sin(TAU * 5.6 * t) * Math.min(1, t * 2); ph += f * vib / SR; const s = 2 * (ph % 1) - 1, on = t < end || k < notes.length - 1 ? 1 : 0; amp += ((on ? 1 : 0) - amp) * 0.0006; const x = s * amp; a[i] = x * 0.10 + b1(x) * 0.8 + b2(x) * 0.7 + b3(x) * 0.35; } return level(a, 0.6, 0.2); }
function trumpet() { const a = make(1.3), b1 = band(850, 1.6), b2 = band(1700, 2.4), n = rand(19); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / SR, u = t / 1.3, f = 330 + 260 * Math.sin(Math.min(1, u * 2.2) * Math.PI / 2) - 170 * Math.max(0, u - 0.6) + 16 * Math.sin(TAU * 27 * t); ph += f / SR; const x = (2 * (ph % 1) - 1) * 0.7 + (n() - 0.5) * 0.5, e = Math.min(1, t / 0.05) * Math.max(0, 1 - u) ** 0.6; a[i] = (b1(x) + b2(x) * 0.8) * e; } return level(a, 0.7); }
function honk() { const a = make(0.55), b1 = band(700, 3), b2 = band(1500, 4); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / SR, q = t < 0.24 ? t / 0.24 : (t - 0.26) / 0.28, e = q > 0 && q < 1 ? Math.sin(Math.PI * q) ** 0.5 : 0; ph += (t < 0.25 ? 300 + 90 * q : 360 - 60 * q) / SR; const x = (ph % 1 < 0.3 ? 1 : -0.4); a[i] = (b1(x) + b2(x) * 0.7) * e; } return level(a, 0.6); }

/** ten small reeds: a boy at the top of a pagoda, and somebody down there who is listening */
function harp() {
  const REED = new Float32Array(1024); for (let k = 1; k < 9; k++) for (let i = 0; i < 1024; i++) REED[i] += Math.sin(TAU * k * i / 1024) / k ** 0.75;
  const N = [[67, 0.34], [71, 0.34], [74, 0.68], [76, 0.34], [74, 0.34], [71, 0.68], [69, 0.34], [71, 0.34], [67, 1.5]], len = N.reduce((s, q) => s + q[1], 0) + 0.5, a = make(len), b1 = band(1300, 1.1), b2 = band(2700, 1.8); let t0 = 0;
  for (const [m, l] of N) { const n0 = Math.floor(t0 * SR), n1 = Math.min(a.length, Math.floor((t0 + l + 0.10) * SR)); for (const [d, g] of [[0, 1], [-3, 0.45], [12, 0.18]]) { const f = 440 * 2 ** ((m + d - 69) / 12); for (let i = n0; i < n1; i++) { const t = (i - n0) / SR, e = Math.min(1, t / 0.05) * Math.min(1, Math.max(0, (l + 0.10 - t) / 0.12)), v = 1 - 0.22 * (0.5 + 0.5 * Math.sin(TAU * 5.6 * (i / SR))) * Math.min(1, t / 0.3); const u = f * t, w = u * 1.0022; a[i] += (REED[(u - Math.floor(u)) * 1024 | 0] + REED[(w - Math.floor(w)) * 1024 | 0]) * e * v * g * 0.12; } } t0 += l; }
  for (let i = 0; i < a.length; i++) a[i] = a[i] * 0.45 + b1(a[i]) * 1.4 + b2(a[i]) * 0.7; return level(a, 0.8, 0.2);
}
/** talk without words: throats, each with its own rhythm */
function crowd() {
  const secs = 11, a = make(secs), r = rand(41);
  for (let v = 0; v < 13; v++) {
    const f0 = v % 3 === 0 ? 105 + r() * 30 : v % 3 === 1 ? 190 + r() * 50 : 260 + r() * 70, V = [[700, 1150], [480, 1700], [360, 2100], [560, 900], [420, 820]], gain = 0.3 + r() * 0.7; let t = r() * 1.5;
    while (t < secs - 0.4) {
      const n = 2 + Math.floor(r() * 6);
      for (let s = 0; s < n && t < secs - 0.4; s++) { const d = 0.10 + r() * 0.14, [p, q] = V[Math.floor(r() * 5)], b1 = band(p, 5), b2 = band(q, 7), f = f0 * (0.9 + r() * 0.28), slope = (r() - 0.5) * 0.3, i0 = Math.floor(t * SR), m = Math.floor(d * SR); let ph = 0; for (let i = 0; i < m; i++) { const u = i / m; ph += f * (1 + slope * u) / SR; const x = 2 * (ph % 1) - 1; a[i0 + i] += (b1(x) + b2(x) * 0.6) * Math.sin(Math.PI * u) * gain; } t += d + 0.015 + r() * 0.03; }
      t += 0.3 + r() * 1.7;
    }
  }
  return loop(level(a, 0.6, 0.001), 0.9);
}
function birds() { const secs = 12, a = make(secs), r = rand(77); for (let k = 0; k < 26; k++) { let t = r() * (secs - 1.2); const f = 2500 + r() * 2600, n = 1 + Math.floor(r() * 5), g = 0.2 + r() * 0.8, up = r() < 0.5 ? 1 : -1; for (let s = 0; s < n; s++) { const d = 0.05 + r() * 0.09, m = Math.floor(d * SR), i0 = Math.floor(t * SR); let ph = 0; for (let i = 0; i < m; i++) { const u = i / m; ph += (f + up * 900 * u + 260 * Math.sin(u * 14)) / SR; a[i0 + i] += Math.sin(TAU * ph) * Math.sin(Math.PI * u) * g; } t += d + 0.04 + r() * 0.05; } } return loop(level(a, 0.5, 0.001), 0.3); }
function crickets() { const secs = 7, a = make(secs), r = rand(5); for (let v = 0; v < 7; v++) { const f = 3600 + r() * 1400, rate = 2.2 + r() * 1.6, off = r() * 3, g = 0.3 + r() * 0.7; for (let i = 0; i < a.length; i++) { const t = i / SR + off, u = (t * rate) % 1; if (u < 0.42) a[i] += Math.sin(TAU * f * t) * (0.5 + 0.5 * Math.sin(TAU * 52 * t)) * Math.sin(Math.PI * u / 0.42) * g; } } return loop(level(a, 0.4, 0.001), 0.5); }
/** the end fades into the beginning */
function loop(a, secs) { const n = Math.floor(secs * SR), out = a.slice(0, a.length - n); for (let i = 0; i < n; i++) { const u = i / n; out[i] = a[i] * Math.sqrt(u) + a[a.length - n + i] * Math.sqrt(1 - u); } return out; }

/** one short word that means everything */
function woof() { const a = make(0.26), n = rand(31), b1 = band(520, 2.2), b2 = band(1150, 3), b3 = band(2300, 3); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / SR, u = t / 0.26, f = 250 + 190 * Math.exp(-((u - 0.22) ** 2) / 0.02) - 90 * u; ph += f / SR; const x = (2 * (ph % 1) - 1) * 0.8 + (n() - 0.5) * 0.7, e = Math.min(1, t / 0.012) * Math.exp(-Math.max(0, t - 0.06) / 0.05); a[i] = (b1(x) + b2(x) * 0.9 + b3(x) * 0.35) * e; } return level(a, 0.8, 0.04); }
function quack() { const a = make(0.42), b1 = band(900, 3), b2 = band(1900, 4); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / SR, k = Math.floor(t / 0.14), u = (t % 0.14) / 0.12, e = u < 1 ? Math.sin(Math.PI * u) ** 0.6 * (1 - k * 0.25) : 0; ph += (260 - 50 * u - 12 * k) / SR; const x = ph % 1 < 0.22 ? 1 : -0.3; a[i] = (b1(x) + b2(x) * 0.8) * e; } return level(a, 0.5); }
function cluck() { const a = make(0.62), n = rand(9), b1 = band(1050, 4), b2 = band(2300, 5); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / SR, k = Math.floor(t / 0.16), long = k === 3, u = (t - k * 0.16) / (long ? 0.14 : 0.055), e = u < 1 ? Math.sin(Math.PI * u) ** 0.5 : 0; ph += (long ? 520 + 260 * u : 430) / SR; const x = (2 * (ph % 1) - 1) + (n() - 0.5) * 0.4; a[i] = (b1(x) + b2(x) * 0.6) * e * (long ? 1 : 0.6); } return level(a, 0.5); }
function moo() { const a = make(1.7), b1 = band(330, 2), b2 = band(760, 3); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / SR, u = t / 1.7, f = 118 + 34 * Math.sin(Math.PI * Math.min(1, u * 1.4)) + 2 * Math.sin(TAU * 6 * t); ph += f / SR; const x = 2 * (ph % 1) - 1, e = Math.min(1, t / 0.14) * Math.max(0, 1 - u) ** 0.7; a[i] = (b1(x) + b2(x) * (0.3 + 0.7 * u)) * e; } return level(a, 0.7); }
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
