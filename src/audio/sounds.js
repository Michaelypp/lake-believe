// Every sound in the game, written as arithmetic. Each function returns samples (Float32Array), so the
// same code can be rendered in Node and measured (tools/audio-check.mjs).
const TAU = Math.PI * 2;

function noiseGen(seed = 1) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; }; }
const make = (sr, secs) => new Float32Array(Math.ceil(sr * secs));
function finish(a, peak, fade = 0.02, sr = 44100) {
  let m = 0;
  const n = Math.floor(fade * sr);
  for (let i = 0; i < n && i < a.length; i++) a[a.length - 1 - i] *= i / n;
  for (const x of a) m = Math.max(m, Math.abs(x));
  if (m) for (let i = 0; i < a.length; i++) a[i] *= peak / m;
  return a;
}
/** two-pole resonant band-pass */
function band(sr, f, q) {
  const w = TAU * f / sr, al = Math.sin(w) / (2 * q), b0 = al, a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = (b0 * x - b0 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function low(sr, f) { const k = 1 - Math.exp(-TAU * f / sr); let y = 0; return (x) => (y += k * (x - y)); }

/** the comb of a music box: a clear tone, a metallic tine that dies at once, a tiny click */
export function bell(sr, f, secs = 2.2) {
  const a = make(sr, secs), nz = noiseGen(11), lp = low(sr, 5200);
  const parts = [[1, 1, 0.75], [2.003, 0.16, 0.42], [3.01, 0.07, 0.22], [6.27, 0.17, 0.07], [11.2, 0.04, 0.03]];
  for (let i = 0; i < a.length; i++) {
    const t = i / sr;
    let y = 0;
    for (const [r, g, d] of parts) if (f * r < sr * 0.45) y += g * Math.sin(TAU * f * r * t) * Math.exp(-t / d);
    y += lp(nz()) * 0.22 * Math.exp(-t / 0.0035);
    a[i] = y * Math.min(1, t / 0.0012);
  }
  return finish(a, 0.8, 0.05, sr);
}
/** wooden bar, for counting */
export function mallet(sr, f, secs = 0.9) {
  const a = make(sr, secs), nz = noiseGen(5), lp = low(sr, 1800);
  for (let i = 0; i < a.length; i++) {
    const t = i / sr;
    let y = Math.sin(TAU * f * t) * Math.exp(-t / 0.26) + 0.30 * Math.sin(TAU * f * 3.98 * t) * Math.exp(-t / 0.06) + 0.09 * Math.sin(TAU * f * 9.6 * t) * Math.exp(-t / 0.018);
    y += lp(nz()) * 0.7 * Math.exp(-t / 0.006);
    a[i] = y * Math.min(1, t / 0.0008);
  }
  return finish(a, 0.85, 0.04, sr);
}
/** plucked string (Karplus-Strong with a soft pick), for links */
export function pluck(sr, f, secs = 1.5) {
  const D = sr / f - 0.38, n = Math.ceil(D), fr = n - D;                       // 0.38 = delay of the damping filter
  const a = make(sr, secs), buf = new Float32Array(n), nz = noiseGen(21), lp = low(sr, 3600);
  for (let i = 0; i < n; i++) buf[i] = lp(nz());
  let mean = 0;
  for (const x of buf) mean += x / n;
  for (let i = 0; i < n; i++) buf[i] -= mean;
  for (let i = n - 1, p = Math.floor(n * 0.22); i >= p; i--) buf[i] -= buf[i - p] * 0.8;        // pick position
  let k = 0, last = 0;
  const loss = Math.pow(0.001, 1 / (f * (secs * 1.6)));
  for (let i = 0; i < a.length; i++) {
    const j = (k + 1) % n, cur = buf[k] * (1 - fr) + buf[j] * fr;
    a[i] = cur;
    buf[k] = (cur * 0.62 + last * 0.38) * loss;
    last = cur;
    k = j;
  }
  return finish(a, 0.8, 0.06, sr);
}
/** soft felt piano */
export function felt(sr, f, secs = 3.4) {
  const a = make(sr, secs), nz = noiseGen(8), lp = low(sr, 700);
  const H = [];
  for (let h = 1; h <= 9; h++) { const r = h * Math.sqrt(1 + 0.00022 * h * h); if (f * r < sr * 0.4) H.push([r, Math.pow(h, -1.75) * (h % 7 ? 1 : 0.3), 1.5 / Math.pow(h, 0.75) * Math.min(1.4, 300 / f + 0.45), h * 1.7]); }
  for (let i = 0; i < a.length; i++) {
    const t = i / sr;
    let y = 0;
    for (const [r, g, d, ph] of H) y += g * Math.sin(TAU * f * r * t + ph) * (0.75 * Math.exp(-t / d) + 0.25 * Math.exp(-t / (d * 2.6)));
    y += lp(nz()) * 0.9 * Math.exp(-t / 0.012);
    a[i] = y * Math.min(1, t / 0.006);
  }
  return finish(a, 0.7, 0.3, sr);
}
/** mirror up, curtain, mirror down */
export function shutter(sr) {
  const a = make(sr, 0.34), nz = noiseGen(3);
  const hit = (t0, g, f1, f2, d, thump) => {
    const b1 = band(sr, f1, 1.6), b2 = band(sr, f2, 3.5);
    for (let i = Math.floor(t0 * sr); i < a.length; i++) {
      const t = i / sr - t0, n = nz() * Math.exp(-t / d);
      a[i] += g * (b1(n) * 1.4 + b2(n) * 0.9 + thump * Math.sin(TAU * (150 - 260 * t) * t) * Math.exp(-t / 0.022));
    }
  };
  hit(0, 1, 2600, 5200, 0.005, 0.55);
  hit(0.014, 0.5, 3800, 7600, 0.003, 0);
  hit(0.078, 0.85, 1900, 4300, 0.007, 0.42);
  hit(0.093, 0.35, 5200, 8200, 0.003, 0);
  return finish(a, 0.9, 0.03, sr);
}
/** the wheel that winds the film on */
export function wind(sr) {
  const a = make(sr, 0.52), nz = noiseGen(9);
  for (let k = 0; k < 11; k++) {
    const t0 = 0.02 + k * 0.034 + 0.0009 * k * k, b = band(sr, 2900 + (k % 2) * 500, 5), b2 = band(sr, 900, 4);
    for (let i = Math.floor(t0 * sr); i < Math.min(a.length, (t0 + 0.05) * sr); i++) { const t = i / sr - t0, n = nz() * Math.exp(-t / 0.0028); a[i] += (b(n) + b2(n) * 0.8) * (0.5 + 0.5 * k / 11); }
  }
  return finish(a, 0.5, 0.03, sr);
}
/** something dropping into, or leaving, shallow water */
export function splash(sr, size = 1) {
  const a = make(sr, 0.5 + 0.9 * size), nz = noiseGen(17 + size * 10), b = band(sr, 900 / (0.6 + size * 0.7), 0.7), hp = low(sr, 380);
  for (let i = 0; i < a.length; i++) {
    const t = i / sr, n = nz(), e = Math.min(1, t / (0.004 + 0.02 * size)) * Math.exp(-t / (0.07 + 0.22 * size));
    const y = b(n) * 1.5 + (n - hp(n)) * 0.12;
    a[i] = y * e;
  }
  const rnd = noiseGen(77), drops = Math.floor(5 + 16 * size);
  for (let k = 0; k < drops; k++) {
    const t0 = 0.03 + Math.abs(rnd()) * (0.18 + 0.75 * size), f0 = 500 + Math.abs(rnd()) * 1500, g = 0.16 * Math.exp(-t0 * 2) * (0.4 + Math.abs(rnd()));
    for (let i = Math.floor(t0 * sr); i < Math.min(a.length, (t0 + 0.07) * sr); i++) { const t = i / sr - t0; a[i] += g * Math.sin(TAU * f0 * (t + 5 * t * t)) * Math.exp(-t / 0.016) * Math.min(1, t / 0.002); }
  }
  return finish(a, 0.7, 0.1, sr);
}
export function drip(sr) {
  const a = make(sr, 0.4);
  for (let i = 0; i < a.length; i++) { const t = i / sr; a[i] = Math.sin(TAU * (720 * t + 2600 * t * t * Math.exp(-t * 12))) * Math.exp(-t / 0.045) * Math.min(1, t / 0.002) + 0.25 * Math.sin(TAU * 1460 * t) * Math.exp(-t / 0.02); }
  return finish(a, 0.6, 0.05, sr);
}
export function whoosh(sr, up = true) {
  const a = make(sr, 0.55), nz = noiseGen(31);
  let y1 = 0, y2 = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / a.length, f = up ? 300 + 2300 * t * t : 2200 - 1800 * t, q = 1.4, w = 2 * Math.sin(Math.PI * f / sr), e = Math.sin(Math.PI * Math.pow(t, up ? 1.3 : 0.6)) ** 2;
    y1 += w * y2; const hp = nz() - y1 - y2 / q; y2 += w * hp;
    a[i] = y2 * e;
  }
  return finish(a, 0.5, 0.03, sr);
}
/** the total lands */
export function thump(sr) {
  const a = make(sr, 0.9), nz = noiseGen(41), lp = low(sr, 260);
  for (let i = 0; i < a.length; i++) { const t = i / sr; a[i] = Math.sin(TAU * (52 * t + 60 * 0.03 * (1 - Math.exp(-t / 0.03)))) * Math.exp(-t / 0.22) + lp(nz()) * 1.6 * Math.exp(-t / 0.03); }
  return finish(a, 0.95, 0.1, sr);
}
/** guns, a long way off: you can't say whether it wasn't thunder */
export function thunder(sr) {
  const a = make(sr, 3.6), nz = noiseGen(53), l1 = low(sr, 150), l2 = low(sr, 110), l3 = low(sr, 26), hits = [[0, 1], [0.34, 0.55], [0.62, 0.8], [1.25, 0.4]];
  for (let i = 0; i < a.length; i++) {
    const t = i / sr;
    let e = 0;
    for (const [at, g] of hits) if (t > at) e += g * Math.min(1, (t - at) / 0.05) * Math.exp(-(t - at) / 0.52);
    const y = l2(l1(nz())); a[i] = (y - l3(y)) * e;
  }
  return finish(a, 0.8, 0.5, sr);
}
/** a held breath of glass, for big moments */
export function shimmer(sr, f = 880) {
  const a = make(sr, 2.6), rnd = noiseGen(51), parts = [];
  for (let k = 0; k < 14; k++) parts.push([f * [1, 1.5, 2, 2.25, 3, 4, 4.5][k % 7] * (1 + rnd() * 0.004), Math.abs(rnd()) * 0.5, rnd() * 3, 0.4 + Math.abs(rnd()) * 0.9]);
  for (let i = 0; i < a.length; i++) { const t = i / sr; let y = 0; for (const [q, d, ph, g] of parts) { const u = t - d * 0.6; if (u > 0) y += g * Math.sin(TAU * q * t + ph) * Math.min(1, u / 0.02) * Math.exp(-u / 0.55) * (1 + 0.3 * Math.sin(TAU * 5.3 * t + ph)); } a[i] = y; }
  return finish(a, 0.5, 0.2, sr);
}
export function tick(sr, hi = true) {
  const a = make(sr, 0.09), nz = noiseGen(61), b = band(sr, hi ? 2500 : 1800, 9), b2 = band(sr, hi ? 5100 : 3900, 6);
  for (let i = 0; i < a.length; i++) { const t = i / sr, n = nz() * Math.exp(-t / 0.0022); a[i] = b(n) + 0.5 * b2(n); }
  return finish(a, 0.6, 0.01, sr);
}
export function wood(sr) {
  const a = make(sr, 0.16), nz = noiseGen(63), b = band(sr, 720, 7), b2 = band(sr, 1650, 5);
  for (let i = 0; i < a.length; i++) { const t = i / sr, n = nz() * Math.exp(-t / 0.004); a[i] = b(n) * 1.3 + 0.5 * b2(n); }
  return finish(a, 0.7, 0.02, sr);
}
export function no(sr) {
  const a = make(sr, 0.3);
  for (let i = 0; i < a.length; i++) { const t = i / sr; a[i] = (Math.sin(TAU * 118 * t) + 0.4 * Math.sin(TAU * 176 * t)) * Math.exp(-t / 0.07) * Math.min(1, t / 0.003); }
  return finish(a, 0.7, 0.03, sr);
}
/** an old telephone somewhere across the water */
export function ring(sr) {
  const a = make(sr, 1.7);
  for (let i = 0; i < a.length; i++) { const t = i / sr, on = t < 0.55 || (t > 0.75 && t < 1.3), k = (t * 19) % 1, e = Math.exp(-k * 3.2) * (on ? 1 : 0); a[i] = e * (Math.sin(TAU * 1180 * t) + 0.7 * Math.sin(TAU * 1490 * t) + 0.3 * Math.sin(TAU * 3140 * t)); }
  const lp = low(sr, 3000);
  for (let i = 0; i < a.length; i++) a[i] = lp(a[i]);
  return finish(a, 0.35, 0.05, sr);
}
const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

/** A little question from the cat. The mouth opens from a nasal hum, then rounds off. */
export function meow(sr) {
  const a = make(sr, 0.64), nz = noiseGen(81);
  const ee = band(sr, 2530, 3), ah = band(sr, 1370, 2.7), oo = band(sr, 710, 2);
  let ph = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / sr, open = ease((t - 0.04) / 0.11), round = ease((t - 0.23) / 0.26);
    const f = 395 + 265 * ease(t / 0.16) - 328 * ease((t - 0.17) / 0.44) + 9 * Math.sin(TAU * 6.3 * t);
    ph += TAU * f / sr;
    const tone = Math.sin(ph), voice = tone + 0.52 * Math.sin(2 * ph) + 0.31 * Math.sin(3 * ph) + 0.2 * Math.sin(4 * ph) + 0.06 * nz();
    const vowel = ee(voice) * (1 - open) + ah(voice) * open * (1 - round) + oo(voice) * round;
    a[i] = ease(t / 0.065) * ease((0.64 - t) / 0.32) * (0.52 * tone + vowel);
  }
  return finish(a, 0.42, 0.03, sr);
}

/** Two pipes on the night ferry. Air reaches the higher pipe a little later. */
export function ferry(sr) {
  const a = make(sr, 1.16), nz = noiseGen(82), air = band(sr, 600, 1.2);
  let ph = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / sr, steam = ease(t / 0.14) * ease((1.16 - t) / 0.54);
    ph += TAU * (106 + 4 * steam + 0.38 * Math.sin(TAU * 2.4 * t)) / sr;
    const horn = Math.sin(ph) + 0.45 * Math.sin(2 * ph) + 0.23 * Math.sin(3 * ph);
    const fifth = Math.sin(1.508 * ph) + 0.32 * Math.sin(3.016 * ph);
    a[i] = steam * (0.45 * air(nz()) + ease(t / 0.19) * horn + 0.65 * ease((t - 0.06) / 0.2) * fifth);
  }
  return finish(a, 0.39, 0.05, sr);
}

/** a whale, far down */
export function whale(sr) {
  const a = make(sr, 3.2);
  let ph = 0, ph2 = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / sr, f = 150 + 70 * Math.sin(t * 1.9 + 0.4) + 38 * Math.sin(t * 4.3) + 3 * Math.sin(TAU * 5.5 * t), e = Math.min(1, t / 0.5) * Math.min(1, (3.2 - t) / 1.2);
    ph += TAU * f / sr; ph2 += TAU * f * 2.01 / sr;
    a[i] = e * (Math.sin(ph) + 0.35 * Math.sin(ph2) + 0.12 * Math.sin(ph * 3));
  }
  return finish(a, 0.5, 0.2, sr);
}
export function crack(sr) {
  const a = make(sr, 0.7), nz = noiseGen(71), rnd = noiseGen(72);
  for (let k = 0; k < 13; k++) { const t0 = Math.abs(rnd()) * 0.34, b = band(sr, 1800 + Math.abs(rnd()) * 3800, 4); for (let i = Math.floor(t0 * sr); i < Math.min(a.length, (t0 + 0.04) * sr); i++) { const t = i / sr - t0; a[i] += b(nz() * Math.exp(-t / 0.002)); } }
  let ph = 0;
  for (let i = Math.floor(0.36 * sr); i < a.length; i++) { const t = i / sr - 0.36, f = 900 + 900 * Math.sin(Math.min(1, t / 0.13) * Math.PI) + 300 * t; ph += TAU * f / sr; a[i] += 0.11 * Math.sin(ph) * Math.min(1, t / 0.01) * Math.exp(-t / 0.10); }
  return finish(a, 0.6, 0.05, sr);
}
/** a room of water and stone for everything to ring in */
export function hall(sr, secs = 3.4) {
  const n = Math.ceil(sr * secs), L = new Float32Array(n), R = new Float32Array(n), a = noiseGen(101), b = noiseGen(202);
  const la = low(sr, 5200), lb = low(sr, 5200);
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = Math.exp(-t / (secs * 0.19)) * Math.min(1, t / 0.018), damp = Math.exp(-t * 0.8);
    L[i] = la(a()) * e * (0.4 + 0.6 * damp); R[i] = lb(b()) * e * (0.4 + 0.6 * damp);
  }
  for (const [d, g] of [[0.013, 0.5], [0.029, 0.4], [0.047, 0.34], [0.071, 0.25]]) { L[Math.floor(d * sr)] += g; R[Math.floor(d * 1.17 * sr)] += g; }
  let s = 0;
  for (let i = 0; i < n; i++) s += L[i] * L[i] + R[i] * R[i];
  const k = 1 / Math.sqrt(s / 2);
  for (let i = 0; i < n; i++) { L[i] *= k; R[i] *= k; }
  return [L, R];
}
/** looping beds: water lapping, rain, wind */
export function bed(sr, kind, secs = 6) {
  const n = Math.floor(sr * secs), over = Math.floor(sr * 1.2), a = new Float32Array(n + over), nz = noiseGen(kind === 'rain' ? 301 : kind === 'wind' ? 302 : 303);
  const l1 = low(sr, kind === 'rain' ? 7000 : kind === 'wind' ? 500 : 420), l2 = low(sr, kind === 'rain' ? 900 : kind === 'wind' ? 90 : 110), l3 = low(sr, kind === 'wind' ? 700 : 600);
  for (let i = 0; i < a.length; i++) {
    const t = i / sr;
    let y = kind === 'rain' ? l1(nz()) : l3(l1(nz()));
    y -= l2(y);
    const m = kind === 'rain' ? 1 : kind === 'wind' ? 0.45 + 0.35 * Math.sin(TAU * t / 3) + 0.2 * Math.sin(TAU * t / 1.5 + 1) : 0.5 + 0.3 * Math.sin(TAU * t / 3 + 2) + 0.2 * Math.sin(TAU * t / 2);
    a[i] = y * m;
  }
  const o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = i < over ? a[i] * Math.sqrt(i / over) + a[n + i] * Math.sqrt(1 - i / over) : a[i];     // seamless loop
  return finish(o, 0.6, 0, sr);
}
