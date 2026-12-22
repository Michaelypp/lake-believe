// Renders the sounds to WAV and prints level, brightness and decay, because the author cannot hear them.
import fs from 'fs';
import * as S from '../src/audio/sounds.js';
const sr = 44100, out = process.argv[2] || '/tmp/audio';
fs.mkdirSync(out, { recursive: true });
export function wav(chs) {
  const n = chs[0].length, c = chs.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(chs[k][i] * 32767))), 44 + (i * c + k) * 2);
  return b;
}
const list = { bell: S.bell(sr, 880), belllow: S.bell(sr, 440), mallet: S.mallet(sr, 523), pluck: S.pluck(sr, 587), felt: S.felt(sr, 220), shutter: S.shutter(sr), wind: S.wind(sr), splash: S.splash(sr, 1), splashs: S.splash(sr, 0.2), drip: S.drip(sr), whoosh: S.whoosh(sr), thump: S.thump(sr), thunder: S.thunder(sr), shimmer: S.shimmer(sr), tick: S.tick(sr), wood: S.wood(sr), no: S.no(sr), ring: S.ring(sr), whale: S.whale(sr), crack: S.crack(sr), water: S.bed(sr, 'water'), rain: S.bed(sr, 'rain'), gale: S.bed(sr, 'wind') };
for (const [k, a] of Object.entries(list)) {
  let pk = 0, e = 0, nan = 0, zc = 0, dc = 0;
  for (let i = 0; i < a.length; i++) { const x = a[i]; if (!Number.isFinite(x)) nan++; pk = Math.max(pk, Math.abs(x)); e += x * x; dc += x; if (i && Math.sign(a[i]) !== Math.sign(a[i - 1])) zc++; }
  let acc = 0, t60 = a.length;
  for (let i = 0; i < a.length; i++) { acc += a[i] * a[i]; if (acc > e * 0.99) { t60 = i; break; } }
  console.log(k.padEnd(9), `len ${(a.length / sr).toFixed(2)}s peak ${pk.toFixed(2)} rms ${(20 * Math.log10(Math.sqrt(e / a.length))).toFixed(1)}dB energy99 ${(t60 / sr).toFixed(2)}s zero-cross ${(zc / a.length * sr / 2).toFixed(0)}Hz dc ${(dc / a.length).toFixed(4)} ${nan ? 'NaN!' : ''}`);
  fs.writeFileSync(`${out}/${k}.wav`, wav([a]));
}
