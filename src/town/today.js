// What stands about in the village today: mud and grass the lake has left in the corners, things nobody took along,
// and everything people bring when there is something to see.
import { M, rnd } from './kit.js';
import { SOIL, LANE } from './houses.js';
import { P } from './props.js';
import { tuft } from './country.js';

const TAU = Math.PI * 2;
export const T = {
  /** a bank of mud, as long as a wide by b, with grass where it is dry */
  silt(B, a, b, h = 0.24, seed = 1) {
    if (B.geo) {
      const n = 26, R = [[1.04, -0.10, 0.6], [0.95, 0.03, 0.9], [0.80, h * 0.52, 1], [0.56, h * 0.84, 1], [0.28, h, 1], [0.001, h * 1.02, 1]], w = (t, r) => 1 + r * (0.20 * Math.sin(t * 2 + seed) + 0.13 * Math.sin(t * 3 + seed * 2.3) + 0.07 * Math.sin(t * 7 + seed * 1.7)), rows = [];
      for (const [r, y, ao] of R) { const row = []; for (let k = 0; k <= n; k++) { const t = k / n * TAU, q = r * w(t, r); row.push(B.v(Math.sin(t) * a * q, y + (r < 0.9 ? 0.05 * (rnd(k % n, seed, 3) - 0.5) : 0), Math.cos(t) * b * q, Math.sin(t) * h * 1.6 / a, 1, Math.cos(t) * h * 1.6 / b, M.earth, 0.66 + 0.14 * rnd(k % n, seed), ao)); } rows.push(row); }
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) B.mesh.q(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
      const g = Math.round(3 + a * b * 1.3); for (let i = 0; i < g; i++) { const t = i * 2.4 + seed, r = 0.62 * Math.sqrt((i + 0.3) / g); B.in(Math.sin(t) * a * r, Math.cos(t) * b * r, i * 50, h * 0.86, () => tuft(B, 6 + (i % 4), seed + i, 0.30 + 0.16 * rnd(i, seed))); }
    }
    if (rnd(seed, 9) < 0.7) B.in(a * 0.72, b * 0.35, 0, -0.05, () => P.reeds(B, 5 + Math.floor(rnd(seed, 4) * 5), seed + 3));
    B.solid(-a * 0.62, a * 0.62, -0.2, h * 0.86, -b * 0.62, b * 0.62);
  },
  /** two stones that ground the corn of the whole street */
  mill(B) { B.lathe(0, 0, [[0.70, 0], [0.78, 0.10], [0.78, 0.34], [0.66, 0.36], [0.64, 0.30], [0.46, 0.30]], M.stone, { seg: 16, low: 0.65 }); B.lathe(0, 0, [[0.47, 0.30], [0.48, 0.60], [0.44, 0.64], [0.10, 0.64], [0.08, 0.56]], M.stone, { seg: 14, tint: 0.92 }); B.tube([[0.40, 0.50, 0.1], [0.98, 0.54, 0.24]], 0.035, M.wood); B.solid(-0.6, 0.6, 0, 0.5, -0.6, 0.6); },
  roller(B) { B.tube([[-0.55, 0.26, 0], [0.55, 0.26, 0]], [0.28, 0.28], M.stone, { seg: 12, low: 0.7 }); B.tube([[-0.75, 0.26, 0], [0.75, 0.26, 0]], 0.04, M.metal); B.tube([[-0.72, 0.26, 0], [-0.68, 0.3, 0.9], [0.68, 0.3, 0.9], [0.72, 0.26, 0]], 0.035, M.wood); B.solid(-0.5, 0.5, 0, 0.45, -0.22, 0.22); },
  /** the stone with the name on it. It never moved */
  stele(B, name = '湖里镇') { B.box(-0.62, 0.62, -0.2, 0.42, -0.34, 0.34, M.stone, { solid: true, low: 0.7, tint: 0.94 }); B.box(-0.44, 0.44, 0.40, 2.25, -0.11, 0.11, M.stone, { solid: true, bevel: 0.05, tint: 1.03 }); const [X, Y, Z] = B.p(0, 1.34, 0.075); (B.signs ||= []).push({ x: X, y: Y, z: Z, n: name, w: 0.62, h: 1.6, turn: B.yaw }); },
  tiles(B, n = 26, seed = 1) { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, r = 0.62 * Math.sqrt(i / n), y = 0.30 * (1 - r / 0.7) * rnd(i, seed, 2); B.in(Math.sin(a) * r, Math.cos(a) * r, rnd(i, seed) * 180, y, () => B.box(-0.12, 0.12, 0, 0.035, -0.15, 0.15, M.tile, { tint: 0.85 + 0.3 * rnd(i, seed, 4), bevel: 0.012 })); } },
  /** it was new, the summer they left */
  bike(B, mat = M.wood, seatMat = M.black) {
    for (const z of [-0.52, 0.52]) { B.tube(Array.from({ length: 19 }, (_, i) => [0, 0.34 + Math.sin(i / 18 * TAU) * 0.33, z + Math.cos(i / 18 * TAU) * 0.33]), 0.024, mat, { seg: 5 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; B.tube([[0, 0.34 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32], [0, 0.34 - Math.sin(a) * 0.32, z - Math.cos(a) * 0.32]], 0.006, mat, { seg: 3 }); } }
    for (const l of [[[0, 0.34, -0.52], [0, 0.72, -0.24], [0, 0.78, 0.36], [0, 0.34, 0.02], [0, 0.72, -0.24]], [[0, 0.34, -0.52], [0, 0.34, 0.02]], [[0, 0.34, 0.52], [0, 0.98, 0.32]], [[-0.24, 1.0, 0.24], [0, 1.02, 0.34], [0.24, 1.0, 0.24]], [[0, 0.70, -0.24], [0, 0.88, -0.28]]]) B.tube(l, 0.021, mat, { seg: 5 }); B.box(-0.07, 0.07, 0.87, 0.92, -0.42, -0.18, seatMat, { bevel: 0.03 });
  },
  wheel(B, r = 0.62) { B.tube(Array.from({ length: 21 }, (_, i) => [Math.cos(i / 20 * TAU) * r, r * 0.62 + Math.sin(i / 20 * TAU) * r, Math.sin(i / 20 * TAU) * 0.12]), 0.055, M.wood, { seg: 6 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; B.tube([[Math.cos(a) * r, r * 0.62 + Math.sin(a) * r, Math.sin(a) * 0.12], [-Math.cos(a) * r, r * 0.62 - Math.sin(a) * r, -Math.sin(a) * 0.12]], 0.028, M.wood, { seg: 4 }); } },
  /** what is left of a boat when the boards have gone */
  ribs(B, L = 6.4) { B.tube([[0, 0.10, -L / 2], [0, -0.12, -L / 4], [0, -0.16, 0], [0, -0.12, L / 4], [0, 0.16, L / 2], [0, 0.75, L / 2 + 0.35]], [0.10, 0.12, 0.12, 0.12, 0.10, 0.06], M.wood, { tint: 0.72 }); for (let i = 0; i < 9; i++) { const z = -L / 2 + 0.5 + i * (L - 0.9) / 8, w = 0.95 * (1 - Math.abs(z / (L / 2)) ** 2.6 * 0.6), s = i % 4 === 2 ? 0.55 : 1; for (const q of [-1, 1]) B.tube([[0, -0.1, z], [q * w * 0.62, 0.0, z], [q * w, 0.38, z], [q * w * 1.04, 0.38 + 0.5 * (q > 0 ? s : 1), z + 0.03]], [0.055, 0.05, 0.045, 0.028], M.wood, { seg: 5, tint: 0.70 + 0.1 * rnd(i, q + 2) }); } B.solid(-0.5, 0.5, -0.3, 0.15, -L / 2, L / 2); },
  /** nets, hung up to dry between poles */
  net(B, w = 4.4, seed = 1) { const n = Math.round(w / 2.2); for (let i = 0; i <= n; i++) B.tube([[-w / 2 + w * i / n, -0.9, 0], [-w / 2 + w * i / n + 0.05 * (rnd(i, seed) - 0.5), 1.75 + 0.2 * rnd(i, seed, 1), 0]], 0.032, M.wood, { seg: 5 }); if (!B.geo) return; const top = (x) => { const k = ((x + w / 2) / w * n) % 1; return 1.66 - 0.30 * Math.sin(Math.PI * k); }; for (let i = 0; i <= w / 0.2; i++) { const x = -w / 2 + i * 0.2; if (x < w / 2 - 0.05) B.tube([[x, top(Math.min(x, w / 2 - 0.001)), 0.02], [x + 0.10, 0.34 + 0.05 * Math.sin(x * 7), 0.10]], 0.006, M.leaf, { seg: 3, tint: 1.5 }); if (x > -w / 2 + 0.1 && x < w / 2) B.tube([[x, top(x), 0.02], [x - 0.10, 0.34 + 0.05 * Math.sin(x * 7), 0.10]], 0.006, M.leaf, { seg: 3, tint: 1.5 }); } for (let i = 0; i < w / 0.36; i++) { const x = -w / 2 + 0.18 + i * 0.36; B.blob(x, top(x) + 0.02, 0.02, 0.045, i % 3 ? M.white : M.red, { seg: 6, rough: 0 }); } },
  /** red, blue, and everywhere */
  stool(B, mat = M.red) { B.lathe(0, 0, [[0.155, 0.415], [0.165, 0.44], [0.150, 0.455], [0.001, 0.455]], mat, { seg: 10 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; B.tube([[Math.sin(a) * 0.19, 0, Math.cos(a) * 0.19], [Math.sin(a) * 0.13, 0.42, Math.cos(a) * 0.13]], [0.028, 0.034], mat, { seg: 4 }); } B.lathe(0, 0, [[0.155, 0.20], [0.165, 0.23], [0.155, 0.26]], mat, { seg: 8 }); },
  parasol(B, a = M.blue, b = M.white, r = 1.35) { B.tube([[0, 0, 0], [0, 2.35, 0]], 0.03, M.metal); const n = 10; for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU, c = (p + q) / 2, m = i % 2 ? b : a; B.sheet([Math.sin(p) * r, 1.92, Math.cos(p) * r], [Math.sin(q) * r, 1.92, Math.cos(q) * r], [Math.sin(q) * 0.04, 2.38, Math.cos(q) * 0.04], [Math.sin(p) * 0.04, 2.38, Math.cos(p) * 0.04], [Math.sin(c) * 0.4, 0.9, Math.cos(c) * 0.4], m, { both: true }); B.sheet([Math.sin(p) * r, 1.78, Math.cos(p) * r], [Math.sin(q) * r, 1.78, Math.cos(q) * r], [Math.sin(q) * r, 1.92, Math.cos(q) * r], [Math.sin(p) * r, 1.92, Math.cos(p) * r], [Math.sin(c), 0, Math.cos(c)], m, { both: true }); } },
  /** the cart with the sausages: a griddle, a light, and a word everybody can read from far away */
  grill(B) {
    B.box(-0.75, 0.75, 0.42, 0.86, -0.38, 0.38, M.metal, { tint: 1.5, solid: false }); B.box(-0.80, 0.80, 0.86, 0.91, -0.43, 0.43, M.metal, { tint: 1.8 }); for (const x of [-0.62, 0.62]) B.tube([[x, 0.21, -0.3], [x, 0.21, 0.3]], [0.20, 0.20], M.black, { seg: 10 }); B.solid(-0.8, 0.8, 0, 0.9, -0.43, 0.43);
    B.box(-0.55, 0.30, 0.91, 0.95, -0.30, 0.30, M.black, { flat: true }); for (let i = 0; i < 6; i++) B.tube([[-0.48 + i * 0.13, 0.99, -0.22], [-0.48 + i * 0.13, 0.99, 0.12]], [0.042, 0.042], M.red, { seg: 7, tint: 0.92 + 0.12 * rnd(i, 3) }); B.lathe(0.55, 0.05, [[0.09, 0.91], [0.10, 1.10], [0.085, 1.10]], M.white, { seg: 9 }); for (let i = 0; i < 5; i++) B.tube([[0.52 + i * 0.015, 1.0, 0.04], [0.48 + i * 0.03, 1.34, 0.02 + i * 0.01]], 0.006, M.straw, { seg: 3 });
    for (const x of [-0.74, 0.74]) B.tube([[x, 0.9, -0.36], [x, 2.2, -0.36]], 0.022, M.metal); B.box(-0.80, 0.80, 1.98, 2.02, -0.75, 0.55, M.red, { flat: true }); for (let i = 0; i < 8; i++) B.sheet([-0.8 + i * 0.2, 1.80, 0.56], [-0.6 + i * 0.2, 1.80, 0.56], [-0.6 + i * 0.2, 2.0, 0.55], [-0.8 + i * 0.2, 2.0, 0.55], [0, 0, 1], i % 2 ? M.white : M.red, { both: true });
    B.in(1.12, 0.1, 62, 0, () => { B.tube([[0, 0, 0], [0, 1.0, 0]], 0.025, M.metal); B.box(-0.30, 0.30, 0.98, 2.12, -0.03, 0.03, M.yellow, { bevel: 0.02 }); B.box(-0.33, 0.33, 2.10, 2.17, -0.05, 0.05, M.red, {}); const [X, Y, Z] = B.p(0, 1.54, 0); (B.signs ||= []).push({ x: X, y: Y, z: Z, n: '烤肠', w: 0.52, h: 1.06, turn: B.yaw }); });
  },
  cooler(B) { B.box(-0.34, 0.34, 0, 0.42, -0.22, 0.22, M.blue, { bevel: 0.05 }); B.box(-0.36, 0.36, 0.40, 0.50, -0.24, 0.24, M.white, { bevel: 0.04 }); B.solid(-0.34, 0.34, 0, 0.5, -0.22, 0.22); },
  /** how everybody got here */
  scooter(B, mat = M.yellow) { for (const z of [-0.50, 0.55]) B.tube([[-0.055, 0.21, z], [0.055, 0.21, z]], [0.21, 0.21], M.black, { seg: 13 }); B.box(-0.14, 0.14, 0.22, 0.32, -0.30, 0.34, mat, { bevel: 0.04 }); B.box(-0.15, 0.15, 0.30, 0.66, -0.66, -0.12, mat, { bevel: 0.08 }); B.box(-0.13, 0.13, 0.66, 0.76, -0.68, -0.04, M.black, { bevel: 0.05 }); B.tube([[0, 0.24, 0.55], [0, 0.62, 0.44], [0, 1.02, 0.30]], [0.05, 0.06, 0.035], mat); B.sheet([-0.17, 0.30, 0.38], [0.17, 0.30, 0.38], [0.14, 0.80, 0.33], [-0.14, 0.80, 0.33], [0, 0.1, -1], mat, { both: true }); B.tube([[-0.30, 1.06, 0.22], [0, 1.03, 0.30], [0.30, 1.06, 0.22]], 0.022, M.black); B.blob(0, 0.92, 0.42, 0.075, M.glow, { seg: 7, rough: 0 }); for (const x of [-0.27, 0.27]) B.tube([[x, 1.06, 0.22], [x * 1.05, 1.22, 0.24]], [0.008, 0.045], M.black, { seg: 4 }); B.solid(-0.16, 0.16, 0, 0.75, -0.66, 0.5); },
  /** a board on two posts, and what the reservoir office has to say */
  board(B, text, mat = M.white) { for (const x of [-0.34, 0.34]) B.tube([[x, -0.3, 0], [x, 1.95, 0]], 0.028, M.metal); B.box(-0.42, 0.42, 0.72, 1.95, -0.025, 0.025, mat, { bevel: 0.015 }); B.box(-0.42, 0.42, 1.80, 1.95, 0.02, 0.03, M.red, { flat: true }); const [X, Y, Z] = B.p(0, 1.26, 0); (B.signs ||= []).push({ x: X, y: Y, z: Z, n: text, w: 0.5, h: 1.05, turn: B.yaw }); },
  pallet(B, seed = 1) { for (const x of [-0.48, 0, 0.48]) B.box(x - 0.05, x + 0.05, 0, 0.09, -0.5, 0.5, M.wood, { flat: true }); for (let i = 0; i < 6; i++) B.box(-0.58, 0.58, 0.09, 0.115, -0.5 + i * 0.175, -0.375 + i * 0.175, M.plank, { tint: 0.85 + 0.3 * rnd(i, seed), flat: true }); B.solid(-0.58, 0.58, -0.1, 0.115, -0.5, 0.5); },
  tape(B, pts) { for (const [x, z] of pts) B.tube([[x, -0.4, z], [x, 1.05, z]], 0.028, M.metal, { seg: 5 }); if (!B.geo) return; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 0.24)), N = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L]; for (let k = 0; k < n; k++) { const at = (t) => [a[0] + (b[0] - a[0]) * t, 0.92 - 0.16 * Math.sin(Math.PI * t), a[1] + (b[1] - a[1]) * t], p = at(k / n), q = at((k + 1) / n); B.sheet([p[0], p[1] - 0.04, p[2]], [q[0], q[1] - 0.04, q[2]], [q[0], q[1] + 0.04, q[2]], [p[0], p[1] + 0.04, p[2]], N, k % 2 ? M.white : M.red, { both: true }); } } },
  /** striped, and shorter than it was */
  pole(B, h = 3.1) { const n = 9; for (let i = 0; i < n; i++) B.tube([[0.05 * i * h / n, h * i / n - (i ? 0 : 0.4), 0], [0.05 * (i + 1) * h / n, h * (i + 1) / n, 0]], [0.085, 0.085], i % 2 ? M.white : M.red, { seg: 9 }); },
  desk(B) { P.table(B, 0.8, 0.62, false); },
  easel(B) { for (const x of [-0.26, 0.26]) B.tube([[x, 0, 0.18], [x * 0.3, 1.55, 0]], 0.018, M.wood); B.tube([[0, 0, -0.42], [0, 1.45, -0.02]], 0.018, M.wood); B.box(-0.36, 0.36, 0.72, 1.28, 0.05, 0.075, M.white, { flat: true }); B.box(-0.33, 0.33, 0.75, 0.98, 0.076, 0.080, M.blue, { flat: true, tint: 1.3 }); B.box(-0.33, 0.33, 0.98, 1.25, 0.076, 0.080, M.pink, { flat: true }); for (const [x, w, h] of [[-0.22, 0.05, 0.16], [-0.10, 0.07, 0.10], [0.05, 0.05, 0.20], [0.2, 0.06, 0.12]]) B.box(x - w, x + w, 0.96, 0.96 + h, 0.080, 0.084, M.white, { flat: true }); },
  boombox(B) { B.box(-0.34, 0.34, 0.02, 0.62, -0.18, 0.18, M.black, { bevel: 0.05 }); for (const x of [-0.15, 0.15]) B.in(x, 0.18, 0, 0.30, () => B.tube([[0, 0, -0.02], [0, 0, 0.02]], [0.125, 0.10], M.metal, { seg: 12, tint: 1.3 })); B.box(-0.20, 0.20, 0.47, 0.56, 0.17, 0.19, M.glow, { flat: true, ex: 1 }); B.tube([[-0.28, 0.62, 0], [-0.24, 0.76, 0], [0.24, 0.76, 0], [0.28, 0.62, 0]], 0.022, M.metal); B.solid(-0.34, 0.34, 0, 0.6, -0.18, 0.18); },
  buoys(B, n = 9, gap = 0.9) { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap; B.tube([[x - 0.24, 0.04, 0], [x, 0.05, 0], [x + 0.24, 0.04, 0]], [0.10, 0.17, 0.10], i % 2 ? M.white : M.orange, { seg: 8 }); } B.tube([[-n * gap / 2, 0.02, 0], [n * gap / 2, 0.02, 0]], 0.014, M.blue, { seg: 3 }); },
};

/** mud: x, z, how wide, how deep, how high */
const SILT = [[-1.95, 40.6, 0.75, 1.9, 0.24], [2.05, 34.9, 0.7, 1.3, 0.2], [2.0, 21.6, 0.8, 1.7, 0.26], [-1.9, 23.6, 0.7, 1.0, 0.2], [2.1, 14.4, 0.7, 1.5, 0.22],
  [-19.5, 7.1, 2.3, 0.9, 0.26], [-32.5, 5.7, 2.6, 0.8, 0.22], [17.5, 7.5, 2.0, 0.7, 0.24], [35.5, 6.2, 2.8, 1.0, 0.28], [-17.5, -7.3, 2.0, 0.7, 0.22], [15.2, -7.5, 1.9, 0.7, 0.24], [32.0, -6.0, 2.2, 0.8, 0.22], [-41.5, -6.8, 1.9, 1.0, 0.24], [45.5, -6.4, 2.4, 1.0, 0.26],
  [-9.9, -17.6, 1.5, 2.1, 0.28], [10.4, -14.6, 1.4, 2.2, 0.26], [4.4, -23.9, 1.7, 1.0, 0.24], [-2.9, -25.4, 1.4, 0.7, 0.18], [-3.4, -12.6, 1.2, 0.6, 0.16], [9.9, -28.6, 1.8, 1.2, 0.24], [-10.8, -25.0, 1.1, 1.5, 0.22], [4.6, -9.6, 1.5, 0.6, 0.18],
  [36.0, -12.4, 1.7, 1.1, 0.22], [42.4, -18.2, 1.6, 1.5, 0.26], [33.0, -18.8, 1.2, 1.2, 0.2], [-33.4, -16.4, 1.5, 0.6, 0.2], [-37.8, -12.4, 0.9, 1.6, 0.22], [25.0, -36.6, 1.4, 1.0, 0.2], [20.2, -33.4, 1.9, 0.6, 0.2], [-9.4, -39.6, 2.2, 1.4, 0.3], [3.2, -42.6, 2.8, 1.5, 0.34], [-24.5, -37.8, 2.4, 1.8, 0.36], [-28.0, 20.4, 2.2, 0.7, 0.24], [27.5, 19.6, 2.0, 0.7, 0.24], [13.4, 25.8, 1.5, 2.0, 0.3], [-13.6, 40.2, 1.6, 2.2, 0.32]];

export function today(B) {
  const put = (x, z, turn, fn, y = LANE) => B.in(x, z, turn, y, fn);
  SILT.forEach(([x, z, a, b, h], i) => put(x, z, (rnd(i, 7) - 0.5) * 16, () => T.silt(B, a, b, h, i + 1), Math.abs(x) > 45 || z > 55 ? SOIL : LANE - 0.02));
  // what nobody took along
  put(-2.18, 25.6, 4, () => T.bike(B)); put(2.0, 11.7, 20, () => T.mill(B)); put(-10.4, -28.4, 30, () => T.roller(B)); put(6.7, -27.2, 24, () => T.wheel(B)); put(-15.4, -7.6, -14, () => T.wheel(B, 0.52)); put(-2.0, 19.0, 0, () => T.tiles(B, 26, 3)); put(1.9, 27.0, 0, () => T.tiles(B, 22, 8)); put(20.6, -8.0, 0, () => T.tiles(B, 30, 5)); put(-24.2, 7.6, 0, () => T.tiles(B, 24, 6)); put(-23.0, -7.8, 80, () => T.roller(B));
  put(26.5, 0.8, 84, () => T.ribs(B), 0.42); put(-37.5, -1.6, 98, () => T.ribs(B, 5.4), 0.36); put(8.6, -26.4, 0, () => T.pole(B)); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; put(10.6 + Math.sin(a) * 2.5, -26.5 + Math.cos(a) * 2.5, 0, () => B.tube([[0, -0.2, 0], [Math.sin(a) * 0.12, 0.34, Math.cos(a) * 0.12]], 0.045, M.wood)); }
  for (const [x, z, t] of [[33.4, -25.2, 6], [35.9, -25.9, -8], [38.6, -25.4, 14], [36.2, -23.6, 30], [41.0, -24.2, -20]]) put(x, z, 180 + t, () => T.desk(B), SOIL + 0.32); for (const [x, z, r] of [[1.95, 17.6, 0.3], [-14.9, 8.2, 0.34], [22.2, 8.0, 0.36], [8.9, -12.4, 0.32], [-6.0, -28.9, 0.36], [30.6, -8.0, 0.34]]) put(x, z, r * 400, () => P.jar(B, r, r * 2.1, M.metal, false));
  // and what people bring
  for (let i = 0; i < 5; i++) put(0.35 + 0.25 * Math.sin(i * 2.3), 54.6 - i * 1.22, 8 * Math.sin(i * 1.7), () => T.pallet(B, i), LANE + 0.0);
  put(3.05, 53.0, -168, () => T.board(B, '水深危险'), LANE - 0.1); put(27.9, -40.3, -40, () => T.board(B, '危楼勿近')); put(24.0, -39.9, 0, () => T.tape(B, [[-1.3, 0], [0.9, 0.4], [3.0, 0.1]]));
  put(-20.5, 2.6, 84, () => T.net(B, 6.6, 2), 0.3); put(33.5, 3.6, 96, () => T.net(B, 4.4, 5), 0.3); put(-10.5, 8.0, 10, () => T.net(B, 4.4, 3));
  put(-13.25, -5.72, -100, () => T.easel(B)); put(-6.5, -10.0, 180, () => T.boombox(B)); put(-12.9, -6.9, 0, () => T.stool(B, M.blue));
  put(52.6, 0, 90, () => T.buoys(B, 10, 0.95), 0.735); put(41.0, -1.4, 68, () => P.boat(B, { roof: false, lamp: false, mat: M.blue }), 0.70);
}
/** on dry land, by the road: y comes from the hill. put(x, z, turn, fn) */
export function roadside(B, put) {
  put(-5.3, 59.4, 84, () => T.grill(B)); put(-6.7, 61.8, 0, () => T.parasol(B, M.red, M.white)); put(-6.7, 61.8, 20, () => P.table(B, 0.7, 0.52, false)); put(-5.9, 62.5, 0, () => T.stool(B, M.red)); put(-7.5, 62.2, 0, () => T.stool(B, M.blue)); put(-6.2, 60.9, 0, () => T.stool(B, M.red)); put(-4.6, 57.6, 0, () => T.cooler(B));
  put(5.6, 62.6, 100, () => T.scooter(B, M.yellow)); put(5.9, 61.4, 94, () => T.scooter(B, M.blue)); put(5.5, 60.3, 104, () => T.scooter(B, M.white)); put(6.0, 59.2, 92, () => T.bike(B, M.leaf)); put(-4.5, 65.8, -20, () => T.board(B, '湖里遗址', M.white));
}
export { rnd };
