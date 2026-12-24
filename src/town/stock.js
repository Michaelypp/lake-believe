// Things that move about, or that a photograph can bring along: each a mesh of its own, standing on the ground, facing +z.
import { Builder, M, rnd } from './kit.js';
import { arch, bridge, lantern } from './houses.js';
import { P } from './props.js';
import { BRIDGE, ROPE } from './map.js';
import { LANE } from './houses.js';
import { scarecrow } from './country.js';
import { LOST_MESHES } from './lost.js';

const make = (fn, geo = true) => { const B = new Builder({ geo }); fn(B); return B; };
/** the middle of the bridge as something to stand on */
export const spanSolids = () => make((B) => bridge(B, { ...BRIDGE, from: BRIDGE.gap[0] - 0.1, to: BRIDGE.gap[1] + 0.1 }), false).solids;

const L = Math.hypot(ROPE.b[0] - ROPE.a[0], ROPE.b[1] - ROPE.a[1]);
export const STOCK = {
  ...LOST_MESHES,
  arch: (B) => arch(B, 'lost'),
  bridge: (B) => B.in(0, 0, 0, -LANE, () => bridge(B, { ...BRIDGE, from: BRIDGE.gap[0] - 0.1, to: BRIDGE.gap[1] + 0.1 })),
  cart: (B) => P.cart(B),
  ladder: (B) => P.ladder(B, 3.3, 0.0),
  treeladder: (B) => { for (const x of [-0.27, 0.27]) B.tube([[x, 0, 0], [x, 5.5, -1.72]], 0.04, M.plank); for (let i = 1; i < 17; i++) { const t = i / 17; B.tube([[-0.27, 5.5 * t, -1.72 * t], [0.27, 5.5 * t, -1.72 * t]], 0.028, M.plank, { seg: 5 }); } },
  rope: (B) => { const n = 24, pts = Array.from({ length: n + 1 }, (_, i) => [0, (ROPE.y1 - ROPE.y0) * i / n - 0.03, -L / 2 + L * i / n]); B.tube(pts, 0.032, M.straw, { seg: 6 }); for (let i = 1; i < 12; i++) { const t = i / 12, y = (ROPE.y1 - ROPE.y0) * t - 0.06, z = -L / 2 + L * t; const a = B.v(-0.13, y, z, 1, 0, 0, [M.red, M.yellow, M.blue][i % 3]), b = B.v(0.13, y, z, 1, 0, 0, [M.red, M.yellow, M.blue][i % 3]), c = B.v(0, y - 0.34, z, 1, 0, 0, [M.red, M.yellow, M.blue][i % 3]); B.mesh.t(a, b, c); B.mesh.t(a, c, b); } },
  umbrella: (B) => { const n = 12, r = 0.86; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, c = (a + b) / 2, m = i % 2 ? M.white : M.red; B.sheet([Math.sin(a) * r, 0.52, Math.cos(a) * r], [Math.sin(b) * r, 0.52, Math.cos(b) * r], [Math.sin(b) * 0.03, 0.86, Math.cos(b) * 0.03], [Math.sin(a) * 0.03, 0.86, Math.cos(a) * 0.03], [Math.sin(c) * 0.4, 0.9, Math.cos(c) * 0.4], m, { both: true }); B.tube([[Math.sin(a) * 0.45, 0.68, Math.cos(a) * 0.45], [0, 0.42, 0]], 0.008, M.wood, { seg: 3 }); } B.tube([[0, -0.35, 0], [0, 0.98, 0]], 0.018, M.wood); },
  shut: (B) => { B.lathe(0, 0, [[0.02, -0.35], [0.05, -0.1], [0.07, 0.4], [0.015, 0.62]], M.red, { seg: 8 }); },
  fish: (B) => { B.blob(0, 0.05, 0, 0.17, M.metal, { seg: 9, flat: 0.45, rough: 0.02, tint: 1.45 }); B.sheet([-0.16, 0.05, 0], [-0.30, -0.04, 0], [-0.27, 0.05, 0], [-0.30, 0.14, 0], [0, 0.2, 1], M.metal, { both: true, tint: 1.3 }); B.blob(0.12, 0.09, 0.05, 0.02, M.black, { seg: 5 }); },
  tripod: (B) => P.camera(B),
  /** one of the four he keeps in the air */
  ball: (B) => { const n = 9, r = 0.105; B.lathe(0, 0, Array.from({ length: n + 1 }, (_, i) => [Math.max(0.001, Math.sin(i / n * Math.PI) * r), -Math.cos(i / n * Math.PI) * r]), M.red, { seg: 14 }); },
  lamp: (B) => P.lamp(B, 1),
  /** one bite is missing already. She let everybody taste them */
  pear: (B) => { B.lathe(0, 0, [[0.001, 0], [0.050, 0.008], [0.070, 0.045], [0.062, 0.085], [0.034, 0.122], [0.026, 0.142], [0.001, 0.150]], M.yellow, { seg: 12, tint: 1.05 }); B.tube([[0, 0.145, 0], [0.006, 0.175, 0.004]], 0.006, M.bark, { seg: 5 }); B.sheet([0.004, 0.160, 0], [0.034, 0.176, 0.016], [0.062, 0.170, 0.006], [0.034, 0.160, -0.012], [0, 1, 0], M.leaf, { both: true }); },
  /** sixty years later. Under water it was always winter, so it doesn't mind this one */
  peartree: (B) => {
    const h = 4.3; B.tube([[0, -0.4, 0], [0.10, 0.8, 0.05], [-0.06, 1.7, -0.04], [0.02, 2.5, 0.02]], [0.24, 0.19, 0.16, 0.12], M.bark, { seg: 9 });
    const tips = [[0.3, 1.9, 3.3], [1.5, 1.7, 3.6], [2.6, 1.9, 3.1], [3.7, 1.6, 3.7], [4.8, 1.9, 3.3], [5.7, 1.4, 4.0]]; for (const [a, r, y] of tips) { const s = Math.sin(a), c = Math.cos(a); B.tube([[0, 1.5 + 0.12 * a, 0], [s * r * 0.45, 2.5, c * r * 0.45], [s * r, y, c * r]], [0.11, 0.07, 0.03], M.bark, { seg: 6 }); }
    const puff = (x, y, z, r, k) => B.blob(x, y, z, r, M.white, { seg: 12, seed: k, rough: 0.30, flat: 0.80, tint: 1.06 + 0.12 * rnd(k, 3), low: 0.80 }), spots = [[0, h + 0.15, 0, 0.72]];
    tips.forEach(([a, r, y], i) => { const s = (k, q = 0) => Math.sin(a + q) * r * k, c = (k, q = 0) => Math.cos(a + q) * r * k; spots.push([s(1.0), y + 0.18, c(1.0), 0.50 + 0.12 * rnd(i, 9)], [s(0.72, 0.34), y + 0.50, c(0.72, 0.34), 0.48 + 0.10 * rnd(i, 10)], [s(0.80, -0.38), y + 0.05, c(0.80, -0.38), 0.40 + 0.10 * rnd(i, 12)], [s(0.40, 0.6), y + 0.92, c(0.40, 0.6), 0.46 + 0.10 * rnd(i, 13)]); }); spots.forEach(([x, y, z, r], i) => puff(x, y, z, r, i + 1));
    for (let i = 0; i < 300; i++) { const [x, y, z, r] = spots[i % spots.length], a = i * 2.4 + rnd(i, 24) * 2, b = Math.asin(2 * rnd(i, 22) - 1) * 0.92, q = r * (0.98 + 0.16 * rnd(i, 25)), leaf = i % 9 === 4; B.blob(x + Math.sin(a) * Math.cos(b) * q, y + Math.sin(b) * q * 0.82, z + Math.cos(a) * Math.cos(b) * q, (leaf ? 0.036 : 0.050) + 0.026 * rnd(i, 23), leaf ? M.leaf : i % 13 === 2 ? M.pink : M.white, { seg: 5, flat: 0.72, rough: 0.12, tint: leaf ? 1.4 : i % 13 === 2 ? 1.6 : 1.34, low: 0.95 }); }
  },
  petals: (B) => { for (let i = 0; i < 54; i++) { const a = i * 2.4, r = 0.35 + 2.5 * Math.sqrt(rnd(i, 31)), x = Math.sin(a) * r, z = Math.cos(a) * r, s = 0.030 + 0.022 * rnd(i, 32), q = rnd(i, 33) * 6; B.sheet([x + Math.cos(q) * s, 0.006, z + Math.sin(q) * s], [x - Math.sin(q) * s * 0.7, 0.007, z + Math.cos(q) * s * 0.7], [x - Math.cos(q) * s, 0.006, z - Math.sin(q) * s], [x + Math.sin(q) * s * 0.7, 0.007, z - Math.cos(q) * s * 0.7], [0, 1, 0], M.white, { both: true, tint: 1.1 }); } },
  portrait: (B) => { B.box(-0.312, 0.312, -0.022, 0.602, 0.012, 0.022, M.white, { flat: true }); },
  dinner: (B) => { P.table(B, 1.0, 0.72, false); for (const [x, z, m] of [[0, 0.40, M.white], [0, -0.40, M.white], [-0.40, -0.02, M.white], [0.40, -0.02, M.white], [-0.35, 0.36, M.yellow]]) { B.lathe(x, z, [[0.035, 0.72], [0.07, 0.755], [0.078, 0.79], [0.066, 0.79]], m, { seg: 10 }); B.blob(x, 0.785, z, 0.055, M.white, { seg: 7, flat: 0.5, rough: 0.1 }); }      // four of them, and five bowls
    for (const [x, z, m, h] of [[0, 0, M.white, 0.10], [0.26, 0.10, M.blue, 0.06], [-0.24, 0.16, M.white, 0.06], [0.06, -0.28, M.blue, 0.06]]) { B.lathe(x, z, [[0.05, 0.72], [0.11, 0.72 + h * 0.6], [0.13, 0.72 + h], [0.11, 0.72 + h]], m, { seg: 9 }); B.blob(x, 0.72 + h * 0.95, z, 0.095, x === 0 ? M.orange : z > 0.12 ? M.leaf : M.white, { seg: 7, flat: 0.5 }); } for (const [x, z] of [[0.38, 0.38], [-0.38, 0.38], [0.38, -0.38], [-0.38, -0.38]]) { B.lathe(x, z, [[0.03, 0.72], [0.065, 0.76], [0.07, 0.79]], M.white, { seg: 8 }); B.blob(x, 0.79, z, 0.055, M.white, { seg: 6, flat: 0.6 }); } },
  wellmoon: (B) => { B.lathe(0, 0, [[0.40, 0.0], [0.36, 0.012], [0.001, 0.02]], M.glow, { seg: 20, ex: 1 }); for (const [x, z, r] of [[-0.12, 0.05, 0.07], [0.10, 0.12, 0.05], [0.06, -0.14, 0.06]]) B.lathe(x, z, [[r, 0.021], [0.001, 0.024]], M.yellow, { seg: 9, ex: 1 }); },
  ferry: (B) => P.boat(B, { lit: 0.4 }),
  letter: (B) => { B.box(-0.15, 0.15, 0, 0.20, -0.006, 0.006, M.white, { flat: true }); B.box(-0.15, 0.15, 0.17, 0.20, -0.008, 0.008, M.straw, { flat: true }); B.box(0.07, 0.12, 0.12, 0.17, 0.004, 0.010, M.red, { flat: true }); for (let i = 0; i < 3; i++) B.box(-0.11, 0.04 + i * 0.02, 0.045 + i * 0.035, 0.055 + i * 0.035, 0.004, 0.009, M.dark, { flat: true }); },
  /** what somebody of eight has drawn on the blackboard: five of them, though the family is four */
  drawing: (B) => {
    const W = M.white, Y = M.yellow, l = (m, pts, r = 0.013) => B.tube(pts.map(([x, y], i) => [x - 0.17 + 0.007 * Math.sin(i * 2.1 + x * 9), y + 0.007 * Math.cos(i * 1.7 + y * 11), 0.008]), r, m, { seg: 4, ex: 0.42 }), o = (m, x, y, r, n = 13) => l(m, Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i / n * 6.5 + 0.4) * r, y + Math.sin(i / n * 6.5 + 0.4) * r])), eyes = (x, y) => { for (const s of [-1, 1]) l(W, [[x + s * 0.034, y + 0.012], [x + s * 0.034, y - 0.012]], 0.011); };
    // father, with his cap; mother, with her bun
    o(W, -1.24, 0.80, 0.105); eyes(-1.24, 0.81); l(W, [[-1.38, 0.90], [-1.10, 0.90]]); l(W, [[-1.32, 0.90], [-1.31, 0.99], [-1.17, 0.99], [-1.16, 0.90]]); l(W, [[-1.24, 0.69], [-1.24, 0.34]]); l(W, [[-1.43, 0.52], [-1.24, 0.60], [-1.05, 0.52]]); l(W, [[-1.36, 0.05], [-1.24, 0.34], [-1.12, 0.05]]);
    o(W, -0.68, 0.76, 0.10); eyes(-0.68, 0.77); o(W, -0.68, 0.91, 0.045, 8); l(W, [[-0.68, 0.66], [-0.88, 0.24], [-0.48, 0.24], [-0.68, 0.66]]); l(W, [[-0.88, 0.46], [-0.70, 0.56], [-0.48, 0.45]]); l(W, [[-0.74, 0.24], [-0.75, 0.05]]); l(W, [[-0.62, 0.24], [-0.61, 0.05]]);
    // her brother, shouting; and herself
    o(W, -0.14, 0.69, 0.10); eyes(-0.14, 0.72); o(W, -0.14, 0.645, 0.026, 7); l(W, [[-0.24, 0.74], [-0.22, 0.86], [-0.17, 0.78], [-0.13, 0.89], [-0.09, 0.78], [-0.05, 0.86], [-0.04, 0.74]]); l(W, [[-0.14, 0.59], [-0.14, 0.29]]); l(W, [[-0.33, 0.62], [-0.14, 0.50], [0.05, 0.63]]); l(W, [[-0.25, 0.05], [-0.14, 0.29], [-0.03, 0.05]]);
    o(W, 0.38, 0.53, 0.09); eyes(0.38, 0.545); l(W, [[0.35, 0.50], [0.38, 0.485], [0.41, 0.50]], 0.009); for (const s of [-1, 1]) l(W, [[0.38 + s * 0.085, 0.57], [0.38 + s * 0.17, 0.60], [0.38 + s * 0.18, 0.49]]); l(M.red, [[0.38, 0.44], [0.24, 0.17], [0.52, 0.17], [0.38, 0.44]]); l(W, [[0.23, 0.35], [0.36, 0.37]]); l(W, [[0.53, 0.35], [0.40, 0.37]]); l(W, [[0.34, 0.17], [0.33, 0.05]]); l(W, [[0.42, 0.17], [0.43, 0.05]]);
    // and one more, a little apart, all in yellow, with a box in front of the face
    o(Y, 1.14, 0.76, 0.135, 15); l(Y, [[1.05, 0.87], [1.15, 1.00], [1.23, 0.87]]); l(Y, [[1.06, 0.63], [0.93, 0.22], [1.36, 0.22], [1.22, 0.63]]); l(Y, [[1.03, 0.52], [1.24, 0.56], [1.00, 0.44], [1.29, 0.46], [0.97, 0.34], [1.32, 0.36], [0.98, 0.27], [1.32, 0.26]], 0.010); l(Y, [[1.04, 0.56], [0.97, 0.68], [1.06, 0.74]]); l(Y, [[1.25, 0.56], [1.32, 0.68], [1.22, 0.74]]); l(Y, [[1.07, 0.22], [1.06, 0.05], [0.99, 0.05]]); l(Y, [[1.22, 0.22], [1.23, 0.05], [1.30, 0.05]]);
    l(W, [[1.05, 0.69], [1.05, 0.82], [1.24, 0.82], [1.24, 0.69], [1.05, 0.69]], 0.012); o(W, 1.145, 0.755, 0.036, 9);
    // the teacher has counted
    l(M.red, [[1.66, 0.47], [1.53, 0.47], [1.52, 0.33], [1.61, 0.34], [1.665, 0.27], [1.63, 0.19], [1.52, 0.18]], 0.016); l(M.red, [[1.45, 0.25], [1.74, 0.41]], 0.012); l(M.red, [[1.90, 0.48], [1.81, 0.29], [1.99, 0.29]], 0.016); l(M.red, [[1.935, 0.38], [1.935, 0.16]], 0.016);
  },
  /** the head of the third post, for when it is off */
  knob: (B) => { B.lathe(0, 0, [[0.06, 0], [0.12, 0.09], [0.10, 0.20], [0.001, 0.26]], M.stone, { seg: 7 }); },
  /** stand here: the corners of a finder, lying on the ground */
  mark: (B) => { const R = 0.44, l = 0.25, t = 0.06; for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = [a * R, a * (R - l)].sort((p, q) => p - q), z = [b * R, b * (R - l)].sort((p, q) => p - q), u = [a * R, a * (R - t)].sort((p, q) => p - q), w = [b * R, b * (R - t)].sort((p, q) => p - q); B.box(x[0], x[1], 0, 0.02, w[0], w[1], M.yellow, { tint: 1.25, ex: 0.5 }); B.box(u[0], u[1], 0, 0.02, z[0], z[1], M.yellow, { tint: 1.25, ex: 0.5 }); } },
  coins: (B) => { for (let i = 0; i < 8; i++) B.in((i % 3 - 1) * 0.028 + 0.006 * i, (Math.floor(i / 3) - 1) * 0.03, i * 40, 0.006 + i * 0.006, () => B.lathe(0, 0, [[0.001, 0], [0.026, 0], [0.028, 0.004], [0.026, 0.008], [0.001, 0.008]], M.gold, { seg: 10, ex: 0.4 })); },
  creel: (B) => P.creel(B),
  scarecrow: (B) => scarecrow(B, false),
  /** opens on the water where something has been remembered */
  bloom: (B) => { for (const [x, z, r] of [[0, 0, 0.36], [0.46, 0.18, 0.27], [-0.30, 0.36, 0.24]]) { B.lathe(x, z, [[0.001, 0.012], [r * 0.6, 0.014], [r, 0.030]], M.leaf, { seg: 11, tint: 1.15 }); } for (const [n, r, y, s] of [[8, 0.105, 0.10, 0.085], [6, 0.055, 0.15, 0.075]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + y * 9; B.in(Math.sin(a) * r, Math.cos(a) * r, a * 57.3, y, () => B.blob(0, 0, 0, s, M.pink, { seg: 6, flat: 1.5, rough: 0.02, low: 0.8, tint: 1.04 })); } B.blob(0, 0.17, 0, 0.035, M.yellow, { seg: 6 }); },
  pads: (B) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.42 * Math.sqrt(i) + 0.05, r = 0.20 + 0.16 * ((i * 0.37) % 1); B.lathe(Math.sin(a) * q, Math.cos(a) * q, [[0.001, 0.008], [r * 0.7, 0.010], [r, 0.024]], M.leaf, { seg: 10, tint: 0.9 + 0.3 * ((i * 0.61) % 1) }); } },
  /** one half of her gate, hung on the left */
  leaf: (B) => { B.boards(0, 0.72, 0.03, 2.5, 0, M.lacquer, { n: 3, seed: 4, tint: 0.92 }); for (const y of [0.5, 2.0]) B.box(0, 0.72, y - 0.05, y + 0.05, -0.06, -0.03, M.wood, {}); B.in(0.58, 0.045, 0, 1.22, () => { B.lathe(0, 0, [[0.001, 0], [0.05, 0.02], [0.001, 0.06]], M.gold, { seg: 8 }); B.tube([[0, 0, 0.02], [0.05, -0.07, 0.03], [0, -0.13, 0.03], [-0.05, -0.07, 0.03], [0, 0, 0.02]], 0.010, M.gold, { seg: 4 }); }); },
  gauge: (B) => { for (let i = 0; i < 12; i++) B.box(-0.07, 0.07, -1.2 + i * 0.3, -0.9 + i * 0.3, -0.02, 0.02, i % 2 ? M.red : M.white, { flat: true }); },
};
/** a real photograph, made of as many small tiles as it has points: px is n by n, red green blue alpha */
export function portrait(px, n, size = 0.58) {
  return make((B) => {
    B.box(-size / 2 - 0.022, size / 2 + 0.022, -0.022, size + 0.022, 0.012, 0.022, M.white, { flat: true }); const at = (i, j) => { const k = (Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))) * 4; return [px[k], px[k + 1], px[k + 2]]; }, lum = (c) => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255, s = size / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = at(i, j), y = c[0] - c[2] > 62, m = y ? M.yellow : M.white, x0 = -size / 2 + i * s, y1 = size - j * s, v = (a, b) => { const l = (lum(at(i + a - 1, j + b - 1)) + lum(at(i + a, j + b - 1)) + lum(at(i + a - 1, j + b)) + lum(at(i + a, j + b))) / 4; return B.v(x0 + a * s, y1 - b * s, 0.0235, 0, 0, 1, m, y ? (l * 1.5) ** 1.7 : l ** 1.9 * 1.12, 1, 0.12); };
      B.mesh.q(v(0, 1), v(1, 1), v(1, 0), v(0, 0));
    }
  }).mesh;
}
export function stockMeshes() { const out = {}; for (const k in STOCK) { const B = make(STOCK[k]); if (B.mesh.ni) out[k] = B.mesh; } return out; }
