// One photograph of that day in eleven letters: where the camera stood, which way it pointed, and at what hour.
// And how close a second one has come to it. No drawing in here.
import { DAY, HOUR } from './paths.js';
import { clamp, wrap } from '../gfx/math.js';

const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_', TAU = Math.PI * 2;
/** what is written down: name, from, how much of it, in how many steps. 63 bits, and three to notice a slip of the pen */
const PARTS = [['x', -102.4, 204.8, 12], ['z', -140, 245.76, 13], ['y', -1, 25.6, 9], ['yaw', 0, TAU, 10], ['pitch', -1.2, 2.4, 8], ['tau', 0, DAY, 11]];
const check = (n) => { let c = 5n; for (let m = n; m > 0n; m >>= 3n) c = (c * 3n + (m & 7n)) % 7n; return c; };

export function pack(q) {
  let n = 0n; for (const [k, from, all, bits] of PARTS) { const N = 2 ** bits, v = k === 'yaw' ? ((q.yaw % TAU) + TAU) % TAU : q[k]; n = (n << BigInt(bits)) | BigInt(clamp(Math.round((v - from) / all * N), 0, N - 1)); }
  n = (n << 3n) | check(n); let s = ''; for (let i = 0; i < 11; i++) { s = ABC[Number(n & 63n)] + s; n >>= 6n; } return s;
}
export function unpack(s) {
  if (!/^[0-9a-zA-Z_-]{11}$/.test(s || '')) return null; let n = 0n; for (const c of s) n = (n << 6n) | BigInt(ABC.indexOf(c)); const c = n & 7n; n >>= 3n; if (check(n) !== c) return null;
  const q = {}; for (const [k, from, all, bits] of [...PARTS].reverse()) { const N = BigInt(2 ** bits); q[k] = from + Number(n % N) / Number(N) * all; n /= N; } q.yaw = wrap(q.yaw); return n ? null : q;
}

/** how far off: metres, minutes (late is more than none), and how far the camera was turned the wrong way, in degrees */
export function apart(want, got) {
  const dy = Math.abs(want.y - got.y), far = Math.hypot(want.x - got.x, want.z - got.z, dy > 0.6 ? dy * 1.5 : 0), late = (got.tau - want.tau) / HOUR * 60, v = (q) => [Math.sin(q.yaw) * Math.cos(q.pitch), Math.sin(q.pitch), -Math.cos(q.yaw) * Math.cos(q.pitch)], a = v(want), b = v(got);
  return { far, late, off: Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)) * 360 / TAU };
}
/** out of a hundred. Half of it is standing in the right place */
export function points({ far, late, off }) {
  const place = 50 * Math.exp(-Math.max(0, far - 0.8) / 13), hour = 30 * Math.exp(-Math.max(0, Math.abs(late) - 6) / 95), way = 20 * Math.exp(-Math.max(0, off - 2.5) / 22) * Math.exp(-Math.max(0, far - 4) / 18);
  return Math.round(place + hour + way);
}
/** close enough that nobody could tell the two pictures apart at a glance */
export const FOUND = 90;
/** five squares, the way people show each other how it went */
export const squares = (p) => { const n = p >= FOUND ? 10 : Math.min(9, Math.round(p / 10)); return '🟩'.repeat(n >> 1) + (n % 2 ? '🟨' : '') + '⬜'.repeat(5 - (n >> 1) - (n % 2)); };
