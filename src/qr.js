// A square that a phone can read, so that a picture can carry a link. Bytes only, up to 106 of them, and it can still be
// read with fifteen in a hundred of its dots gone.

/** for each size: how many bytes repair one block, how many blocks, how many bytes of text in each */
const SIZES = [[10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27]];
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 0x11d : 0); }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

/** the bytes that put a block right again */
function repair(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) g = [...g, 0].map((c, j) => c ^ mul(g[j - 1] || 0, EXP[i]));
  const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const k = r[i]; if (k) for (let j = 0; j <= n; j++) r[i + j] ^= mul(g[j], k); } return r.slice(data.length);
}
const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];

/** rows of ones and noughts, without the white border it needs around it */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = SIZES.findIndex(([, blocks, each]) => blocks * each - 2 >= bytes.length) + 1; if (!v) return null;
  const [fix, blocks, each] = SIZES[v - 1], room = blocks * each, bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(bytes.length, 8); for (const b of bytes) put(b, 8); put(0, Math.min(4, room * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; data.length < room; i++) data.push(i % 2 ? 17 : 236);
  const parts = Array.from({ length: blocks }, (_, i) => data.slice(i * each, (i + 1) * each)), mends = parts.map((p) => repair(p, fix)), all = [];
  for (let i = 0; i < each; i++) for (const p of parts) all.push(p[i]); for (let i = 0; i < fix; i++) for (const p of mends) all.push(p[i]);

  const N = 17 + 4 * v, M = Array.from({ length: N }, () => Array(N).fill(null)), eye = (r, c) => { for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) if (M[r + i]?.[c + j] !== undefined) M[r + i][c + j] = +(i >= 0 && i < 7 && j >= 0 && j < 7 && (i % 6 === 0 || j % 6 === 0 || i > 1 && i < 5 && j > 1 && j < 5)); };
  eye(0, 0); eye(0, N - 7); eye(N - 7, 0); for (let i = 8; i < N - 8; i++) M[6][i] = M[i][6] = +(i % 2 === 0);
  if (v > 1) { const m = N - 7; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) M[m + i][m + j] = +(Math.max(Math.abs(i), Math.abs(j)) !== 1); }
  const notes = []; for (let i = 0; i < 15; i++) notes.push([[i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8], [8, i < 8 ? N - 1 - i : i === 8 ? 7 : 14 - i]]);      // where it says which mask was used, twice
  for (const l of notes) for (const [r, c] of l) M[r][c] = 0; M[N - 8][8] = 1;

  const cells = []; for (let c = N - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < N; i++) for (const d of [0, 1]) { const r = up ? N - 1 - i : i; if (M[r][c - d] === null) cells.push([r, c - d]); } }
  let best = null, least = Infinity;
  for (let k = 0; k < 8; k++) {
    const Q = M.map((r) => [...r]); cells.forEach(([r, c], i) => { Q[r][c] = (all[i >> 3] >> 7 - i % 8 & 1 || 0) ^ +(MASKS[k](r, c) === 0); });
    let e = k << 10; for (let i = 14; i > 9; i--) if (e >> i & 1) e ^= 0x537 << i - 10; const f = (k << 10 | e) ^ 0x5412; notes.forEach((l, i) => { for (const [r, c] of l) Q[r][c] = f >> i & 1; });
    const p = ugly(Q); if (p < least) { least = p; best = Q; }
  }
  return best;
}
/** long runs, blots, things that look like an eye, too much black: all of it makes a camera hesitate */
function ugly(Q) {
  const N = Q.length; let p = 0, dark = 0;
  for (const get of [(a, b) => Q[a][b], (a, b) => Q[b][a]]) for (let a = 0; a < N; a++) {
    let run = 0, last = -1, s = ''; for (let b = 0; b < N; b++) { const q = get(a, b); s += q; if (q === last) run++; else { if (run > 4) p += run - 2; run = 1; last = q; } } if (run > 4) p += run - 2;
    for (let i = 0; i + 11 <= N; i++) { const t = s.slice(i, i + 11); if (t === '10111010000' || t === '00001011101') p += 40; }
  }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { dark += Q[r][c]; if (r && c && Q[r][c] + Q[r - 1][c] + Q[r][c - 1] + Q[r - 1][c - 1] === (Q[r][c] ? 4 : 0)) p += 3; }
  return p + Math.floor(Math.abs(dark / N / N - 0.5) * 20) * 10;
}
/** on a white card, at x, y, with a side of s */
export function drawQr(ctx, text, x, y, s, ink = '#17131f') {
  const m = qr(text); if (!m) return false; const N = m.length + 6, d = s / N; ctx.fillStyle = '#fff'; ctx.fillRect(x, y, s, s); ctx.fillStyle = ink; m.forEach((r, i) => r.forEach((q, j) => { if (q) ctx.fillRect(x + (j + 3) * d - 0.3, y + (i + 3) * d - 0.3, d + 0.6, d + 0.6); })); return true;
}
