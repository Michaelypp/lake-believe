// Behind the houses, where the work was done. What has to dry was out on the grass that day: cloth, umbrellas, noodles,
// soy sauce for the year after next. Today the poles are still standing, and the jars, and the ribs of a boat.
import { M, rnd } from './kit.js';
import { P } from './props.js';

const flat = { flat: true }, stick = (B, a, b, r, m = M.wood, o = {}) => B.tube([a, b], r, m, { seg: 5, ...o });

/** stepping stones from one door to the next */
function stones(B, pts, seed, now) {
  for (let i = 0, k = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], l = Math.hypot(c - a, d - b), n = Math.round(l / 0.78); for (let j = 0; j < n; j++, k++) { const u = (j + 0.5) / n, s = 0.26 + 0.12 * rnd(seed, k, 1), x = a + (c - a) * u + 0.20 * (rnd(seed, k, 2) - 0.5), z = b + (d - b) * u + 0.20 * (rnd(seed, k, 3) - 0.5); if (now && rnd(seed, k, 9) < 0.18) continue; B.in(x, z, rnd(seed, k, 4) * 60 - 30, 0, () => B.box(-s, s, -0.10, now ? 0.035 : 0.055, -s * 0.78, s * 0.78, M.stone, { bevel: 0.03, tint: (now ? 0.82 : 1) * (0.9 + 0.16 * rnd(seed, k, 5)), low: 0.8 })); } }
}
/** a low fence of split bamboo */
const paling = (B, x0, z0, x1, z1, now, seed = 1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 0.26), m = now ? M.wood : M.straw; B.in(x0, z0, -Math.atan2(z1 - z0, x1 - x0) * 180 / Math.PI, 0, () => { for (let i = 0; i <= n; i++) { if (now && rnd(seed, i, 2) < 0.45) continue; const h = (now ? 0.35 : 0.62) + 0.14 * rnd(seed, i, 1), t = now ? 0.1 * (rnd(seed, i, 3) - 0.5) : 0; stick(B, [i * l / n, 0, 0], [i * l / n + t, h, t], 0.020, m, { tint: now ? 0.7 : 0.95, seg: 3 }); } if (!now) for (const y of [0.22, 0.48]) stick(B, [0, y, 0.015], [l, y, 0.015], 0.015, M.straw, { seg: 3 }); }); };

/** blue by the yard, five metres up */
function dye(B, now) {
  for (let r = 0; r < 4; r++) {
    const z = 36.6 + r * 3.5, x0 = 42.6, x1 = 51.8, H = 4.5; for (let i = 0; i < 4; i++) { const x = x0 + (x1 - x0) * i / 3, gone = now && rnd(r, i, 5) < 0.32, h = gone ? 1.2 + rnd(r, i, 6) : H, t = now ? 0.25 * (rnd(r, i, 7) - 0.5) : 0; B.tube([[x, -0.3, z], [x + t, h, z + t]], [0.075, 0.055], M.wood, { seg: 7, tint: now ? 0.72 : 1.1 }); B.solid(x - 0.09, x + 0.09, 0, h, z - 0.09, z + 0.09); } if (!now || r % 2) stick(B, [x0 - 0.3, H, z], [x1 + 0.3, H - (now ? 0.5 : 0), z], 0.05, M.wood, { tint: now ? 0.72 : 1.1 });
    for (let i = 0; i < 7; i++) {
      const w = 0.56, x = x0 + 0.68 + i * 1.31, kind = (i * 3 + r) % 5; if (now) { if (r % 2 && rnd(r, i, 8) < 0.45) { const l = 0.7 + 1.5 * rnd(r, i, 9); B.sheet([x - w * 0.7, H - 0.2, z], [x + w * 0.5, H - 0.25, z], [x + w * 0.2, H - l, z + 0.1], [x - w * 0.6, H - l * 0.8, z + 0.05], [0, 0, 1], M.blue, { both: true, tint: 0.8 }); } continue; }
      const bow = 0.16 * (rnd(r, i, 1) - 0.4), bot = 0.42 + 0.25 * rnd(r, i, 2), n = 5, m = kind === 4 ? M.water : M.blue, tint = kind === 4 ? 1.1 : [0.40, 0.72, 0.52, 0.46][kind]; let last = null;
      for (let k = 0; k <= n; k++) { const u = k / n, y = H + 0.02 - (H - bot) * u, dz = bow * Math.sin(u * 3.0) + 0.05 * Math.sin(u * 9 + i); if (last) B.sheet([x - w, last[0], z + last[1]], [x + w, last[0], z + last[1]], [x + w, y, z + dz], [x - w, y, z + dz], [0, 0, 1], m, { both: true, tint }); if (kind % 2 === 0 && k < n && k) for (const a of [-0.34, 0, 0.34]) for (const f of [-1, 1]) B.sheet([x + a, y - 0.39, z + dz + 0.012 * f], [x + a + 0.09 * f, y - 0.3, z + dz + 0.012 * f], [x + a, y - 0.21, z + dz + 0.012 * f], [x + a - 0.09 * f, y - 0.3, z + dz + 0.012 * f], [0, 0, f], M.white); last = [y, dz]; }
    }
  }
  for (const [x, z, s] of [[41.4, 36.2, 1], [41.2, 39.0, 0.9], [41.5, 41.4, 1]]) { B.lathe(x, z, [[0.62 * s, 0], [0.74 * s, 0.5 * s], [0.76 * s, 0.86 * s], [0.70 * s, 0.86 * s], [0.66 * s, 0.7 * s]], now ? M.brick : M.wood, { seg: 16, low: 0.7, tint: now ? 0.8 : 1.1 }); B.lathe(x, z, [[0.68 * s, 0.74 * s], [0.001, 0.745 * s]], now ? M.earth : M.blue, { seg: 14, tint: now ? 0.9 : 0.7 }); B.solid(x - 0.6 * s, x + 0.6 * s, 0, 0.8 * s, z - 0.6 * s, z + 0.6 * s); }
}
/** umbrellas, open, waiting for the varnish */
function brollies(B, now) {
  const C = [M.red, M.yellow, M.blue, M.pink, M.leaf, M.orange, M.white];
  for (let i = 0; i < 17; i++) {
    const x = 23.6 + (i % 5) * 1.42 + 0.35 * rnd(i, 1), z = 36.4 + Math.floor(i / 5) * 1.55 + 0.35 * rnd(i, 2), r = 0.62 + 0.14 * rnd(i, 3), a = rnd(i, 4) * 6.283, t = 0.30, n = 12; if (z > 41.6 && x > 28.4) continue; if (now && i % 3) continue; const m = C[(i * 3 + Math.floor(i / 5)) % C.length], q = [], top = [x, 0.42, z];
    for (let k = 0; k < n; k++) { const b = k / n * 6.283; const px = Math.sin(b) * r, pz = Math.cos(b) * r, d = px * Math.sin(a) + pz * Math.cos(a); q.push([x + px, 0.03 + (d / r + 1) * 0.5 * t, z + pz]); }
    if (now) { for (let k = 0; k < n; k++) if (rnd(i, k, 6) < 0.8) stick(B, top, q[k], 0.010, M.wood, { tint: 0.7, seg: 3 }); continue; }
    for (let k = 0; k < n; k++) { const u = q[k], w = q[(k + 1) % n], nx = (u[0] + w[0]) / 2 - x, nz = (u[2] + w[2]) / 2 - z, l = Math.hypot(nx, nz) || 1; B.sheet(top, u, w, top, [nx / l * 0.45, 0.89, nz / l * 0.45], m, { both: true, tint: k % 2 ? 1 : 0.88 }); } stick(B, [x, 0.36, z], [x, 0.56, z], 0.025, M.wood); if (i % 2) for (let k = 0; k < 5; k++) B.blob(x + Math.sin(k * 1.257 + a) * r * 0.5, 0.24 + 0.10 * Math.cos(k), z + Math.cos(k * 1.257 + a) * r * 0.5, 0.06, m === M.white ? M.red : M.white, { seg: 6, flat: 0.4 });
  }
  if (!now) B.in(23.9, 34.7, 8, 0, () => { B.box(-0.8, 0.8, 0.66, 0.72, -0.3, 0.3, M.wood, { tint: 1.3 }); for (const a of [-0.7, 0.7]) for (const b of [-0.24, 0.24]) B.box(a - 0.03, a + 0.03, 0, 0.66, b - 0.03, b + 0.03, M.wood, flat); for (let i = 0; i < 4; i++) B.lathe(-0.55 + i * 0.22, 0, [[0.06, 0.72], [0.075, 0.82], [0.001, 0.80]], [M.red, M.yellow, M.blue, M.white][i], { seg: 9 }); for (let i = 0; i < 12; i++) stick(B, [0.45 + 0.02 * (i % 4), 0.74, -0.2 + 0.03 * i], [0.75, 0.75 + 0.02 * (i % 3), -0.2 + 0.03 * i], 0.008, M.straw, { seg: 3 }); });
}
/** noodles, combed */
function noodles(B, now) {
  for (let r = 0; r < 4; r++) { const z = 25.6 + r * 2.0, x0 = -44.2, x1 = -38.6; for (const x of [x0, (x0 + x1) / 2, x1]) { const h = now && rnd(r, x, 3) < 0.4 ? 0.8 : 2.0; B.tube([[x, -0.2, z], [x, h, z]], 0.045, M.wood, { seg: 6, tint: now ? 0.7 : 1.15 }); B.solid(x - 0.06, x + 0.06, 0, h, z - 0.06, z + 0.06); } if (now) { if (r % 2) stick(B, [x0, 1.9, z], [x1, 1.1, z], 0.03, M.wood, { tint: 0.7 }); continue; } stick(B, [x0 - 0.2, 2.0, z], [x1 + 0.2, 2.0, z], 0.03, M.wood, { tint: 1.15 });
    for (let i = 0; i < 26; i++) { const x = x0 + 0.16 + i * 0.207, l = 0.34 + 0.10 * rnd(r, i, 1); if (i % 13 === 0) continue; for (const s of [-0.03, 0.03]) B.box(x - 0.075, x + 0.075, l, 2.03, z + s - 0.007, z + s + 0.007, M.paper, { flat: true, tint: 1.10 + 0.08 * (i % 2) }); } }
  if (!now) B.in(-37.2, 27.2, 90, 0, () => { B.box(-1.1, 1.1, 0.70, 0.78, -0.42, 0.42, M.wood, { tint: 1.35 }); for (const a of [-1, 1]) for (const b of [-0.34, 0.34]) B.box(a - 0.04, a + 0.04, 0, 0.70, b - 0.04, b + 0.04, M.wood, flat); B.blob(-0.45, 0.86, 0, 0.20, M.paper, { seg: 11, flat: 0.6, rough: 0.06, tint: 1.15 }); B.blob(0.15, 0.84, 0.1, 0.15, M.paper, { seg: 11, flat: 0.6, rough: 0.06, tint: 1.15 }); stick(B, [0.5, 0.82, -0.2], [0.9, 0.82, 0.25], 0.035, M.straw); });
}
/** soy sauce takes three summers. These have had two */
function soy(B, now) {
  for (let r = 0; r < 5; r++) for (let i = 0; i < 3; i++) {
    const x = -27.2 + i * 1.62, z = -19.2 + r * 1.86, k = r * 3 + i, broken = now && k % 4 === 2, lean = now ? 0.10 * (rnd(k, 3) - 0.5) : 0; if (r === 0 && i === 0) continue;
    B.lathe(x + lean, z, broken ? [[0.36, -0.05], [0.56, 0.24], [0.62, 0.44], [0.55, 0.40], [0.40, 0.10]] : [[0.36, -0.05], [0.56, 0.28], [0.63, 0.56], [0.54, 0.84], [0.50, 0.90], [0.54, 0.95], [0.46, 0.94], [0.44, 0.80]], M.metal, { seg: 14, low: 0.65, tint: (now ? 0.75 : 0.95) + 0.1 * rnd(k, 1) }); B.solid(x - 0.46, x + 0.46, 0, broken ? 0.36 : 0.92, z - 0.46, z + 0.46);
    if (!now && k !== 8) { B.lathe(x, z, [[0.72, 0.93], [0.70, 0.97], [0.34, 1.22], [0.05, 1.42], [0.001, 1.44]], M.straw, { seg: 14, tint: 0.95 + 0.12 * rnd(k, 2) }); } else if (!now) B.lathe(x, z, [[0.46, 0.80], [0.001, 0.81]], M.dark, { seg: 12, tint: 0.7 });
  }
}
/** a boat before it is one */
function boat(B, now) {
  const L = 3.9, n = 9; B.in(48.2, 14.4, 4, 0, () => {
    for (const x of [-2.4, 0, 2.4]) { for (const s of [-1, 1]) stick(B, [x, 0, s * 0.75], [x, 0.62, s * 0.2], 0.06, M.wood, { tint: now ? 0.7 : 1.1 }); B.box(x - 0.09, x + 0.09, 0.56, 0.68, -0.8, 0.8, M.wood, { tint: now ? 0.7 : 1.1 }); }
    const m = now ? M.wood : M.plank, t = now ? 0.72 : 1.35; B.tube([[-L - 0.4, 1.75, 0], [-L, 1.05, 0], [-L * 0.6, 0.76, 0], [0, 0.70, 0], [L * 0.6, 0.76, 0], [L, 1.05, 0], [L + 0.4, 1.75, 0]], 0.085, m, { seg: 6, tint: t });
    const rib = (u) => { const x = u * L, w = 1.05 * Math.sqrt(Math.max(0.03, 1 - (u * 0.96) ** 2)), y0 = 0.70 + 0.34 * u * u * u * u, h = 1.62 + 0.24 * u * u; return [[x, h, -w], [x, y0 + 0.36, -w * 0.94], [x, y0 + 0.04, -w * 0.42], [x, y0, 0], [x, y0 + 0.04, w * 0.42], [x, y0 + 0.36, w * 0.94], [x, h, w]]; };
    for (let i = 0; i < n; i++) { const u = -0.86 + 1.72 * i / (n - 1), p = rib(u); if (now && rnd(i, 7) < 0.22) { B.tube(p.slice(0, 4), 0.05, m, { seg: 5, tint: t }); continue; } B.tube(p, 0.05, m, { seg: 5, tint: t }); }
    const edge = (s, k) => Array.from({ length: 13 }, (_, i) => { const u = -0.93 + 1.86 * i / 12, p = rib(u); const q = s < 0 ? p[k] : p[6 - k]; return [q[0], q[1], q[2]]; });
    for (const s of [-1, 1]) { if (!now || s > 0) B.tube(edge(s, 0), 0.055, m, { seg: 5, tint: t }); if (!now) for (const k of [1, 2]) B.tube(edge(s, k), 0.045, m, { seg: 4, tint: t }); }
    if (!now) for (let i = 0; i < 12; i++) { const a = rib(-0.93 + 1.86 * i / 12), b = rib(-0.93 + 1.86 * (i + 1) / 12); if (i > 4) for (const [k, l] of [[2, 1], [3, 2]]) B.sheet(a[k], b[k], b[l], a[l], [0, -0.5, -0.86], M.plank, { both: true, tint: 1.05 }); }      // half of it has its planks
    B.solid(-3.2, 3.2, 0.5, 1.0, -0.7, 0.7);
  });
  B.in(44.6, 17.6, 70, 0, () => { for (let i = 0; i < 8; i++) B.box(-1.7 + 0.1 * rnd(i, 1), 1.7 + 0.2 * rnd(i, 2), Math.floor(i / 4) * 0.09 + 0.02, Math.floor(i / 4) * 0.09 + 0.09, -0.62 + (i % 4) * 0.31, -0.36 + (i % 4) * 0.31, now ? M.wood : M.plank, { tint: now ? 0.65 : 1.3 }); }); if (!now) { for (let i = 0; i < 26; i++) B.in(46.4 + rnd(i, 1) * 4.2, 12.2 + rnd(i, 2) * 4.4, rnd(i, 3) * 360, 0.03, () => B.tube([[0, 0, 0], [0.04, 0.05, 0.02], [0.08, 0.01, 0.05]], 0.012, M.straw, { seg: 3, tint: 1.2 })); B.in(51.6, 16.6, 20, 0, () => { P.crate(B, 0.6); }); }
}
/** what there was for supper */
function garden(B, now, x0, z0, w, d, seed) {
  paling(B, x0, z0, x0 + w, z0, now, seed); paling(B, x0, z0 + d, x0 + w, z0 + d, now, seed + 1); paling(B, x0, z0, x0, z0 + d, now, seed + 2); paling(B, x0 + w, z0, x0 + w, z0 + d * 0.55, now, seed + 3);
  const rows = Math.round(d / 0.95); for (let r = 0; r < rows; r++) { const z = z0 + (r + 0.5) * d / rows; B.box(x0 + 0.35, x0 + w - 0.35, -0.05, now ? 0.05 : 0.13, z - 0.28, z + 0.28, M.earth, { bevel: 0.05, tint: now ? 0.8 : 1 }); if (now) continue; const kind = (r + seed) % 4; for (let i = 0; i < w / 0.5 - 1; i++) { const x = x0 + 0.6 + i * 0.5; if (kind === 0) B.blob(x, 0.24, z, 0.17, M.moss, { seg: 6, flat: 0.8, rough: 0.2, seed: i, tint: 1.6 }); else if (kind === 1) for (let k = 0; k < 4; k++) stick(B, [x + 0.03 * k - 0.05, 0.12, z + 0.02 * (k % 2)], [x + 0.06 * k - 0.1, 0.44, z + 0.05 * (k % 2)], 0.013, M.moss, { tint: 1.7, seg: 3 }); else if (kind === 2) { B.blob(x, 0.20, z, 0.11, M.moss, { seg: 5, flat: 0.7, rough: 0.2, seed: i, tint: 1.4 }); B.blob(x + 0.05, 0.14, z + 0.10, 0.065, M.orange, { seg: 5, flat: 0.9 }); } else { stick(B, [x, 0.1, z], [x, 0.9, z], 0.012, M.straw, { seg: 3 }); for (let k = 0; k < 3; k++) B.blob(x + 0.05 * (k % 2 ? 1 : -1), 0.35 + k * 0.2, z, 0.08, k === 1 ? M.red : M.moss, { seg: 4, tint: k === 1 ? 1 : 1.5 }); } } }
}
/** a roof of leaves with gourds hanging from it */
function pergola(B, now) {
  B.in(20.4, 49.2, 0, 0, () => { for (const x of [-2.4, 0, 2.4]) for (const z of [-1.5, 1.5]) { const h = now && (x + z) % 2 > 0.5 ? 1.1 : 2.3; B.tube([[x, -0.2, z], [x, h, z]], 0.05, M.wood, { seg: 6, tint: now ? 0.7 : 1.1 }); B.solid(x - 0.06, x + 0.06, 0, h, z - 0.06, z + 0.06); } if (now) { stick(B, [-2.6, 2.3, -1.5], [2.6, 1.4, -1.5], 0.035, M.wood, { tint: 0.7 }); return; }
    for (const z of [-1.5, -0.5, 0.5, 1.5]) stick(B, [-2.7, 2.3, z], [2.7, 2.3, z], 0.03, M.straw); for (let i = 0; i < 7; i++) stick(B, [-2.6 + i * 0.87, 2.34, -1.8], [-2.6 + i * 0.87, 2.34, 1.8], 0.022, M.straw); for (let i = 0; i < 40; i++) B.blob(-2.6 + 5.2 * rnd(i, 1), 2.42 + 0.12 * rnd(i, 2), -1.7 + 3.4 * rnd(i, 3), 0.24 + 0.14 * rnd(i, 4), M.moss, { seg: 7, flat: 0.45, rough: 0.25, seed: i, tint: 1.35 + 0.35 * rnd(i, 5) });
    for (let i = 0; i < 9; i++) { const x = -2.1 + 4.2 * rnd(i, 6), z = -1.2 + 2.4 * rnd(i, 7), y = 1.95 - 0.35 * rnd(i, 8); stick(B, [x, 2.3, z], [x, y, z], 0.012, M.moss, { seg: 3 }); B.lathe(x, z, [[0.001, y - 0.42], [0.10, y - 0.38], [0.13, y - 0.28], [0.06, y - 0.17], [0.075, y - 0.08], [0.02, y], [0.001, y + 0.02]], i % 3 ? M.yellow : M.moss, { seg: 10, tint: i % 3 ? 1 : 1.7 }); } B.in(0.4, 0.2, 0, 0, () => { P.table(B, 0.8); }); });
}
/** three of them, and one who thinks she is alone */
function pigs(B, now) {
  const x0 = -27.6, z0 = -52.4, w = 5.4, d = 4.2; const wall = (a, b, c, e) => B.box(a, b, -0.1, now ? 0.42 : 0.72, c, e, M.stone, { solid: true, low: 0.6, tint: now ? 0.82 : 1 }); wall(x0, x0 + w, z0, z0 + 0.26); wall(x0, x0 + 0.26, z0, z0 + d); wall(x0 + w - 0.26, x0 + w, z0, z0 + d); wall(x0, x0 + w * 0.4, z0 + d - 0.26, z0 + d); wall(x0 + w * 0.62, x0 + w, z0 + d - 0.26, z0 + d); if (now) return;
  B.box(x0 + 0.3, x0 + w - 0.3, -0.02, 0.05, z0 + 0.3, z0 + d - 0.3, M.earth, flat); for (const x of [x0 + 0.3, x0 + 2.4]) for (const z of [z0 + 0.3, z0 + 1.9]) stick(B, [x, 0, z], [x, z < z0 + 1 ? 1.9 : 1.6, z], 0.05); B.sheet([x0 + 0.05, 1.92, z0], [x0 + 2.7, 1.92, z0], [x0 + 2.7, 1.52, z0 + 2.2], [x0 + 0.05, 1.52, z0 + 2.2], [0, 1, 0.2], M.straw, { both: true });
  for (const [x, z, a, s] of [[x0 + 3.6, z0 + 1.3, 30, 1], [x0 + 4.1, z0 + 2.8, 200, 0.85], [x0 + 1.5, z0 + 2.6, 100, 0.9], [x0 + 2.9, z0 + 3.3, -40, 0.5]]) B.in(x, z, a, 0.03, () => { const t = { tint: 1.25, rough: 0.03 }; B.blob(0, 0.42 * s, 0, 0.34 * s, M.pink, { seg: 14, flat: 0.86, ...t }); B.blob(0, 0.42 * s, 0.24 * s, 0.31 * s, M.pink, { seg: 14, flat: 0.86, ...t }); B.blob(0, 0.42 * s, -0.24 * s, 0.30 * s, M.pink, { seg: 14, flat: 0.86, ...t }); B.blob(0, 0.50 * s, 0.56 * s, 0.21 * s, M.pink, { seg: 12, flat: 0.95, ...t }); B.box(-0.085 * s, 0.085 * s, 0.42 * s, 0.55 * s, 0.70 * s, 0.80 * s, M.pink, { bevel: 0.03, tint: 1 }); for (const k of [-1, 1]) { B.blob(k * 0.035 * s, 0.485 * s, 0.80 * s, 0.018 * s, M.dark, { seg: 5 }); B.blob(k * 0.09 * s, 0.57 * s, 0.73 * s, 0.020 * s, M.black, { seg: 6 }); B.sheet([k * 0.06 * s, 0.67 * s, 0.56 * s], [k * 0.20 * s, 0.64 * s, 0.54 * s], [k * 0.19 * s, 0.58 * s, 0.66 * s], [k * 0.10 * s, 0.63 * s, 0.68 * s], [0, 0.6, 0.8], M.pink, { both: true, tint: 1.1 }); for (const q of [-0.26, 0.26]) stick(B, [k * 0.16 * s, 0.24 * s, q * s], [k * 0.16 * s, 0, q * s], 0.055 * s, M.pink, { tint: 1.15 }); } B.tube([[0, 0.50 * s, -0.52 * s], [0.05 * s, 0.56 * s, -0.58 * s], [0, 0.60 * s, -0.56 * s], [-0.03 * s, 0.55 * s, -0.62 * s]], 0.014 * s, M.pink, { seg: 4 }); });
  B.box(x0 + 3.4, x0 + 4.7, 0.02, 0.24, z0 + 0.35, z0 + 0.72, M.wood, { tint: 1.1 });
}
/** red, yellow and orange, out in the sun */
function trays(B, now) {
  if (now) return; for (let i = 0; i < 9; i++) { const x = 13.6 + (i % 4) * 1.55 + 0.2 * rnd(i, 1), z = -34.9 - Math.floor(i / 4) * 1.6 - 0.2 * rnd(i, 2), r = 0.62; B.lathe(x, z, [[r, 0.10], [r + 0.03, 0.18], [r - 0.03, 0.17], [r - 0.06, 0.12], [0.001, 0.115]], M.straw, { seg: 18, tint: 1.05 }); const kind = i % 3; for (let k = 0; k < 34; k++) { const a = k * 2.4, q = Math.sqrt(k / 34) * (r - 0.12), px = x + Math.sin(a) * q, pz = z + Math.cos(a) * q; if (kind === 0) B.tube([[px, 0.14, pz], [px + 0.07 * Math.cos(k), 0.15, pz + 0.07 * Math.sin(k)]], [0.020, 0.006], M.red, { seg: 3 }); else if (kind === 1) { if (k % 2) B.blob(px, 0.15, pz, 0.05, M.yellow, { seg: 4, flat: 0.8 }); } else if (k % 3 === 0) B.blob(px, 0.17, pz, 0.08, M.orange, { seg: 6, flat: 0.75 }); } }
}
/** the teacher's trees, and boxes with a hum in them */
function orchard(B, now) {
  for (let i = 0; i < 9; i++) { const x = 38.6 + (i % 3) * 3.6 + 0.5 * rnd(i, 1), z = -55.6 + Math.floor(i / 3) * 3.7 + 0.5 * rnd(i, 2), h = 1.5 + 0.3 * rnd(i, 3); B.tube([[x, -0.2, z], [x + 0.08, h * 0.6, z], [x - 0.05, h, z + 0.05]], [0.11, 0.09, 0.07], M.bark, { seg: 7, tint: now ? 0.6 : 1 }); B.solid(x - 0.10, x + 0.10, 0, h, z - 0.10, z + 0.10); if (now) { for (let k = 0; k < 4; k++) { const a = k * 1.7 + i; stick(B, [x, h * 0.9, z], [x + Math.sin(a) * 0.7, h + 0.5 + 0.3 * rnd(i, k), z + Math.cos(a) * 0.7], 0.035, M.bark, { tint: 0.6 }); } continue; } for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; B.blob(x + Math.sin(a) * 0.52, h + 0.45 + 0.18 * (k % 2), z + Math.cos(a) * 0.52, 0.55, M.leaf, { seg: 9, rough: 0.2, seed: i * 7 + k }); } B.blob(x, h + 0.9, z, 0.6, M.leaf, { seg: 9, rough: 0.2, seed: i }); for (let k = 0; k < 9; k++) { const a = k * 2.4 + i, q = 0.85; B.blob(x + Math.sin(a) * q, h + 0.25 + 0.75 * rnd(i, k, 4), z + Math.cos(a) * q, 0.08, M.orange, { seg: 5, flat: 1 }); } }
  for (let i = 0; i < 4; i++) B.in(34.6, -55.4 + i * 1.7, 90, 0, () => { B.box(-0.30, 0.30, 0.22, 0.66, -0.24, 0.24, now ? M.wood : [M.yellow, M.blue, M.white, M.red][i], { bevel: 0.01, tint: now ? 0.65 : 1, solid: true }); if (!now || i % 2) B.box(-0.35, 0.35, 0.66, 0.72, -0.29, 0.29, M.wood, { tint: now ? 0.7 : 1.2 }); for (const a of [-0.24, 0.24]) B.box(a - 0.03, a + 0.03, 0, 0.22, -0.2, 0.2, M.wood, { ...flat, tint: now ? 0.7 : 1 }); B.box(-0.12, 0.12, 0.26, 0.29, 0.24, 0.255, M.dark, flat); });
}

/** each of them a piece of its own, so that what is behind you needn't be drawn. y = 0 is the grass */
export const YARDS = {
  dye, brollies, noodles, soy, boat, pergola, pigs, trays, orchard,
  gardens: (B, now) => { garden(B, now, -23.4, 45.8, 8.6, 4.6, 1); garden(B, now, -44.0, 37.4, 5.2, 7.2, 6); }, patch: (B, now) => garden(B, now, -10.8, -56.8, 8.4, 3.8, 11),
  paths: (B, now) => { stones(B, [[-34, 23.8], [-33, 31], [-27.6, 37.2], [-18.5, 36.8], [-14.6, 33.4], [-13.6, 29.6]], 1, now); stones(B, [[-29.8, 44], [-27.6, 37.2]], 2, now); stones(B, [[29.9, 23.0], [28.2, 30.6], [26.6, 34.2], [18.6, 35.8], [14.6, 32.6], [13.4, 30]], 3, now); stones(B, [[28.2, 30.6], [31, 35], [31.6, 40]], 4, now); },
  paths2: (B, now) => { stones(B, [[-13.4, -42], [-10, -38.6], [-7.8, -33]], 5, now); stones(B, [[-14.4, -27], [-11.4, -26.4]], 6, now); stones(B, [[14, -26], [11.6, -25.4]], 7, now); stones(B, [[-13.6, -43], [-17, -48.4], [-22, -48.9]], 8, now); },
};
