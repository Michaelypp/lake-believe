// Nobody here speaks a language anybody knows. They go zzt: one short electric sound for every character, high, dry and
// in tune with the music, and the words appear one by one along with them. So do the dog, the goose and the elephant.
// Nothing in here may sound like a throat: what is nearly a voice is frightening, and a small radio isn't.
const SR = 44100, TAU = Math.PI * 2;
const pass = (type, f, q, db = 0) => {      // the usual filters, written down once
  const w = TAU * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (db / 40), [b0, b1, b2, a0, a1, a2] = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al] : type === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al] : [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x) => { const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
};
/** a thin wave without the parts that would fold back into it and grate */
const thin = (p, f, duty) => { let x = 0; for (let k = 1; k * f < 9000 && k < 34; k++) x += (1.4 * Math.sin(Math.PI * k * duty) * Math.cos(TAU * k * (p - duty / 2)) - 0.8 * Math.sin(TAU * k * p)) / (Math.PI * k); return x; };
/** zzt: from one pitch to another. gate: how many sparks a second; duty: how thin; hiss: how much of it is only air; soft: nothing above */
export function zzt(f0, f1, secs, { gate = 92, duty = 0.24, hiss = 0.16, vib = 0, soft = 5600, peak = 0.5, seed = 5 } = {}) {
  const n = Math.round(SR * secs), y = new Float32Array(n), hp = pass('high', Math.max(260, Math.min(f0, f1) * 0.8), 0.7), pk = pass('peak', 2700, 1.1, 7), lp = pass('low', soft, 0.7), hs = pass('high', 3800, 0.8); let p = 0, r = seed * 7919 >>> 0 || 1;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = t / secs, f = f0 * (f1 / f0) ** Math.min(1, u * 1.25) * (1 + vib * Math.sin(TAU * 11 * t)); p = (p + f / SR) % 1; r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0;
    const spark = 0.30 + 0.70 * (0.5 + 0.5 * Math.cos(TAU * gate * t)) ** 2, x = thin(p, f, duty), air = hs(r / 2147483648 - 1) * hiss * (1 + 1.6 * Math.exp(-t / 0.012));
    const env = Math.min(1, t / 0.004) * (u > 0.5 ? Math.cos((u - 0.5) * Math.PI) ** 2 : 1); y[i] = lp(pk(hp(x)) + air) * spark * env;
  }
  let m = 1e-6; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) y[i] *= peak / m; return y;
}
/** z: zzt, thinner and thinner. b: a round little beep. c: a chirp. Three of each */
export const KINDS = ['z0', 'z1', 'z2', 'b0', 'b1', 'b2', 'c0', 'c1', 'c2'];
export const STYLES = { zi: 'z', bi: 'b', ji: 'c' };
/** the tones they are made at. The nearest one is taken, so that none of them has to be stretched much */
export const TONES = [330, 660, 1320];

export function bleep(kind, hz) {
  const k = kind[0], v = +kind[1]; let y;
  if (k === 'z') y = zzt(hz * (0.94 - 0.03 * v), hz * (1.03 + 0.03 * v), 0.078 + 0.006 * v, { gate: 88 + 9 * v, duty: 0.30 - 0.06 * v, seed: 3 + v });
  else {
    const L = k === 'b' ? 0.066 : 0.074, n = Math.round(SR * L), lp = pass('low', k === 'b' ? 2600 + 500 * v : 5200, 0.7); y = new Float32Array(n); let p = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, u = t / L, f = k === 'b' ? hz * (1 + 0.05 * v * u) : hz * (0.80 + 0.12 * v) * 1.7 ** u; p = (p + f / SR) % 1; const x = k === 'b' ? (Math.abs(p - 0.5) * 4 - 1) * 0.8 + (p < 0.5 ? 0.22 : -0.22) : Math.sin(TAU * p) + 0.14 * Math.sin(TAU * 2 * p); y[i] = lp(x) * Math.min(1, t / 0.004) * (u > 0.45 ? Math.cos((u - 0.45) / 0.55 * Math.PI / 2) ** 2 : 1); }
  }
  let e = 0; for (const s of y) e += s * s; e = (k === 'z' ? 0.115 : 0.16) / Math.sqrt(e / y.length); for (let i = 0; i < y.length; i++) y[i] *= e; return y;
}

/** how somebody sounds. up: steps on the scale; rate: how many a second. Nobody is lower than a small radio */
export const WHO = {
  granny: { up: 0, rate: 10 }, old: { up: -1, rate: 9 }, grandpa: { up: -2, rate: 8.5 }, man: { up: -1, rate: 11 }, lad: { up: 1, rate: 12.5 }, woman: { up: 2, rate: 12 }, child: { up: 4, rate: 13 },
};
const REST = { '，': 0.12, ',': 0.12, '、': 0.08, '…': 0.2, '。': 0.24, '.': 0.2, '？': 0.28, '?': 0.28, '！': 0.24, '!': 0.24, '；': 0.18, ';': 0.18, '：': 0.18, ':': 0.18 }, CJK = /[\u3400-\u9fff]/, WORD = /[\u3400-\u9fff\p{L}\p{N}’']/u;
const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };

/** when each letter is said, and with which sound. The tune goes down over a sentence, and up at the end of a question. Whoever goes on for long gets quieter */
export function plan(text, who = WHO.granny, style = 'zi') {
  const at = new Array(text.length).fill(0), notes = []; let t = 0.05;
  for (const m of text.matchAll(/[^，,。.？?！!…、；;：:]*[，,。.？?！!…、；;：:]*/g)) {
    const p = m[0]; if (!p) continue; const from = m.index, ask = /[？?]/.test(p), beats = [];
    for (const w of p.matchAll(/[\u3400-\u9fff]|[\p{L}\p{N}’']+/gu)) { const n = CJK.test(w[0]) ? 1 : Math.max(1, Math.round(w[0].length / 3)); for (let k = 0; k < n; k++) beats.push([from + w.index, k ? 0 : w[0].length, w[0] + k]); }
    beats.forEach(([i, len, s], k) => {
      const u = beats.length > 1 ? k / (beats.length - 1) : 1, h = hash(s + (k % 3)), kind = STYLES[style] || 'z';
      notes.push({ at: t, step: who.up + Math.round(3.4 - 3 * u) + ((h >>> 8) % 3) - 1 + (ask && u > 0.7 ? 3 : 0), kind: kind + ((h >>> 14) % 3), g: (0.8 + 0.2 * ((h >>> 20) % 3) / 2) * Math.max(0.5, 1 - 0.022 * notes.length) });
      for (let q = i; q < i + len; q++) at[q] = t; t += (k === beats.length - 1 ? 1.3 : 1) / who.rate * (0.92 + 0.16 * ((h >>> 24) % 5) / 4);
    });
    for (let q = from; q < from + p.length; q++) if (!WORD.test(text[q])) { at[q] = Math.max(0, t - 0.04); t += REST[text[q]] || 0; }
  }
  return { at, notes, end: t };
}
