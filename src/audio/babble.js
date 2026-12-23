// Nobody here speaks a language anybody knows. They bleep: one short electronic sound for every character, in tune
// with the music, and the words appear one by one along with them.
const SR = 44100, TAU = Math.PI * 2;
/** b is round, with a knock at the start. z buzzes. w opens and closes like a mouth. Three of each, by how thin the wave is */
export const KINDS = ['b0', 'b1', 'b2', 'z0', 'z1', 'z2', 'w0', 'w1', 'w2'];
/** the tones they are made at. The nearest one is taken, so that none of them has to be stretched much */
export const TONES = [110, 220, 440, 880];

export function bleep(kind, hz) {
  const k = kind[0], v = +kind[1], L = k === 'b' ? 0.085 : k === 'w' ? 0.115 : 0.105, n = Math.round(SR * L), y = new Float32Array(n), duty = [0.5, 0.34, 0.22][v];
  let p = 0, a = 0, b = 0, c = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = t / L, f = hz * (k === 'b' ? 1 + 0.6 * Math.exp(-t * 95) : k === 'w' ? 0.88 + 0.14 * Math.min(1, u * 2.5) : 1 + 0.012 * Math.sin(TAU * 36 * t));
    p = (p + f / SR) % 1; const sq = p < duty ? 1 - duty : -duty, saw = p - 0.5, tri = Math.abs(p - 0.5) * 2 - 0.5;
    let x = k === 'b' ? 0.75 * tri + 0.7 * sq : k === 'w' ? 1.1 * sq : 0.9 * saw + 0.5 * sq; if (k === 'z') x *= 0.42 + 0.58 * (Math.sin(TAU * (62 + 9 * v) * t) > -0.2 ? 1 : 0.15);
    const cut = k === 'b' ? 1500 + 3400 * Math.exp(-t * 34) : k === 'w' ? 700 + (2500 + 500 * v) * Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 2 : 4300 + 500 * v, q = 1 - Math.exp(-TAU * cut / SR);
    a += (x - a) * q; b += (a - b) * q; c += (b - c) * 0.010;                       // twice softer, and nothing below what a small speaker can do
    const out = u > 0.6 ? Math.cos((u - 0.6) / 0.4 * Math.PI / 2) ** 2 : 1; y[i] = (b - c) * Math.min(1, t / 0.003) * out;
  }
  let e = 0; for (const s of y) e += s * s; e = 0.2 / Math.sqrt(e / n); for (let i = 0; i < n; i++) y[i] *= e; return y;
}

/** how somebody sounds. up: steps on the scale; rate: bleeps a second; mix: which sounds, and how often */
export const WHO = {
  granny: { up: 0, rate: 9, mix: 'bzwbbzwb' }, old: { up: -1, rate: 8, mix: 'bwzb' }, grandpa: { up: -5, rate: 7.5, mix: 'zbbz' }, man: { up: -4, rate: 10, mix: 'bzzb' }, lad: { up: 1, rate: 12, mix: 'zzbw' }, woman: { up: 3, rate: 11, mix: 'wzbw' }, child: { up: 6, rate: 12, mix: 'bwzbw' },
};
const REST = { '，': 0.12, ',': 0.12, '、': 0.08, '…': 0.2, '。': 0.24, '.': 0.2, '？': 0.28, '?': 0.28, '！': 0.24, '!': 0.24, '；': 0.18, ';': 0.18, '：': 0.18, ':': 0.18 }, CJK = /[\u3400-\u9fff]/, WORD = /[\u3400-\u9fff\p{L}\p{N}’']/u;
const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };

/** when each letter is said, and with which bleep. The tune goes down over a sentence, and up at the end of a question */
export function plan(text, who = WHO.granny) {
  const at = new Array(text.length).fill(0), notes = []; let t = 0.05;
  for (const m of text.matchAll(/[^，,。.？?！!…、；;：:]*[，,。.？?！!…、；;：:]*/g)) {
    const p = m[0]; if (!p) continue; const from = m.index, ask = /[？?]/.test(p), beats = [];
    for (const w of p.matchAll(/[\u3400-\u9fff]|[\p{L}\p{N}’']+/gu)) { const n = CJK.test(w[0]) ? 1 : Math.max(1, Math.round(w[0].length / 3)); for (let k = 0; k < n; k++) beats.push([from + w.index, k ? 0 : w[0].length, w[0] + k]); }
    beats.forEach(([i, len, s], k) => {
      const u = beats.length > 1 ? k / (beats.length - 1) : 1, h = hash(s + (k % 3)), kind = who.mix[(h >>> 3) % who.mix.length];
      notes.push({ at: t, step: who.up + Math.round(3.4 - 3 * u) + ((h >>> 8) % 3) - 1 + (ask && u > 0.7 ? 3 : 0), kind: kind + ((h >>> 14) % 3), g: 0.8 + 0.2 * ((h >>> 20) % 3) / 2 });
      for (let q = i; q < i + len; q++) at[q] = t; t += (k === beats.length - 1 ? 1.3 : 1) / who.rate * (0.92 + 0.16 * ((h >>> 24) % 5) / 4);
    });
    for (let q = from; q < from + p.length; q++) if (!WORD.test(text[q])) { at[q] = Math.max(0, t - 0.04); t += REST[text[q]] || 0; }
  }
  return { at, notes, end: t };
}
