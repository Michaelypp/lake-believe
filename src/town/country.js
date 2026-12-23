// What lies around the village. Then: rice, mustard and beans between two lines of hills, a river, a pagoda on its own
// little mountain. Now: a lake, and in it, as thin as pencil lines, the paths between the fields.
import { M, rnd } from './kit.js';
import { tree } from './houses.js';
import { clamp, lerp, smooth } from '../gfx/math.js';

const W = -46, E = 54, N = -58, S = 52, BANK = 4.4;              // the village itself, and half its canal
export const FIELD = 0.50, BED = 0.45, LINE = 0.76;              // how high the fields lie, what is left of them under the lake, and the tops of the paths
export const EDGE = { w: -71, e: 71, n: -71, s: 51 };            // as far as anybody can wade
const ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
const away = (x) => Math.max(0, W - x, x - E);
/** the river, once it has left the village: where its two banks are */
export const river = (x) => { const d = away(x), c = (x < 0 ? -20 : 15) * ease((d - 16) / 105), w = BANK + 3.4 * ease((d - 6) / 70); return [c - w, c + w]; };

const OUT = [0, 13, 27, 42, 59, 80, 108, 146, 190], MID = [-46, -32, -18, -4, 11, 26, 40, 54], UP = [0, 12, 25, 39, 55, 75, 101, 135, 178];
const jit = (x, z, k) => (rnd(Math.round(x * 3), Math.round(z * 3), k) - 0.5);
/** the corners of the fields, block by block: each block is a list of rows, each row a list of [x, z] */
function blocks() {
  const out = [], side = [OUT.map((d) => W - d).reverse(), OUT.map((d) => E + d)];
  const shake = (x, z, s = 1) => {                                 // nobody lays out a rice field with a ruler, except next to a wall
    const far = 1 + clamp(Math.max(away(x), N - z) / 60) * 1.6, onSide = (Math.abs(x - W) < 0.01 || Math.abs(x - E) < 0.01) && z > N - 0.01, onTop = Math.abs(z - N) < 0.01 && x > W - 0.01 && x < E + 0.01;
    return [x + (onSide ? 0 : jit(x, z, 1) * 4.4 * far * s), z + (onTop || (onSide && s === 0) ? 0 : jit(x, z, 2) * 3.6 * far * s)];
  };
  for (const X of side) {
    const north = [0, 0.23, 0.48, 0.74, 1].map((t) => X.map((x) => { const z = lerp(river(x)[0], N, t); return t === 0 ? [x, z] : shake(x, z); })), up = UP.slice(1).map((d) => X.map((x) => shake(x, N - d)));
    out.push({ rows: [...north, ...up], side: 'n' }); out.push({ rows: [0, 0.25, 0.5, 0.76, 1].map((t) => X.map((x) => { const z = lerp(river(x)[1], S, t); return t === 0 ? [x, z] : t === 1 ? [shake(x, z)[0], z] : shake(x, z); })), side: 's' });
  }
  out.push({ rows: UP.map((d) => MID.map((x) => shake(x, N - d))), side: 'n' });
  return out;
}

/* the mountain with the pagoda ---------------------------------------------------------------------- */
export const PEAK = { x: -13, z: -117, r: 48, top: 9.5, h: 13.6 };
/** how high it is here, over the fields */
export const peak = (x, z) => { const d = Math.hypot(x - PEAK.x, (z - PEAK.z) * 0.96), t = clamp((PEAK.r - d) / (PEAK.r - PEAK.top)), n = (0.9 * Math.sin(x * 0.31) * Math.sin(z * 0.27) + 0.4 * Math.sin(x * 0.7 + z * 0.5)) * Math.sin(Math.PI * t); return PEAK.h * (0.45 * t + 0.55 * t * t * (3 - 2 * t)) + n * ease(Math.abs(pathX(z) - x) / 6 - 0.35) - 0.9 * (1 - ease(t * 9)); };
/** the way up winds a little */
export const pathX = (z) => lerp(-7.5, PEAK.x, ease((-66 - z) / 40)) + 3.2 * Math.sin((z + 66) * 0.16) * ease((-66 - z) / 8) * ease((z + 107) / 9);

function mountain(B, now) {
  B.solid(PEAK.x - PEAK.r, PEAK.x + PEAK.r, -3, PEAK.h + 1, PEAK.z - PEAK.r, PEAK.z + PEAK.r, { h: (x, z) => { const y = peak(x, z); return y > 0.05 ? FIELD - 0.12 + y : -50; } });
  B.in(PEAK.x, PEAK.z, 0, FIELD - 0.12 + PEAK.h - 0.02, () => pagoda(B, now));
  if (!B.geo) return;
  const m = B.mesh, rings = 26, seg = 64, id = [];
  for (let i = 0; i <= rings; i++) for (let k = 0; k <= seg; k++) { const r = PEAK.r * 1.01 * (1 - i / rings), a = (k % seg) / seg * Math.PI * 2, x = PEAK.x + Math.sin(a) * r, z = PEAK.z + Math.cos(a) * r / 0.96, e = 0.5, y = peak(x, z); id.push(B.v(x, FIELD - 0.12 + y, z, -(peak(x + e, z) - peak(x - e, z)) / (2 * e), 1, -(peak(x, z + e) - peak(x, z - e)) / (2 * e), M.grass, 0.86 + 0.14 * rnd(i, k), 1)); }
  for (let i = 0; i < rings; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k; m.q(id[a], id[a + 1], id[a + seg + 2], id[a + seg + 1]); }
  // stone steps
  for (let z = -67.5; z > -106.5; z -= 0.62) { const x = pathX(z), y = FIELD - 0.12 + peak(x, z), turn = Math.atan2(pathX(z + 0.4) - pathX(z - 0.4), 0.8) * 180 / Math.PI; B.in(x, z, turn, y, () => B.box(-1.25 - 0.12 * rnd(z, 5), 1.25 + 0.12 * rnd(z, 6), -0.24, 0.05, -0.30, 0.30, M.flag, { tint: 0.88 + 0.16 * rnd(z, 3), low: 0.6 })); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4 + 0.5, r = 14 + 30 * Math.sqrt(rnd(i, 5)), x = PEAK.x + Math.sin(a) * r, z = PEAK.z + Math.cos(a) * r; if (Math.abs(pathX(z) - x) < 3.4 || (Math.abs(x - PEAK.x) < 15 && z > PEAK.z)) continue; const y = FIELD - 0.12 + peak(x, z); if (rnd(i, 9) < 0.45) pine(B, x, z, y, 5 + 2.6 * rnd(i, 1), i); else tree(B, x, z, { h: 3.6 + 1.6 * rnd(i, 2), r: 1.5 + 0.7 * rnd(i, 3), seed: i, y, mat: M.leaf, tint: 0.9 + 0.2 * rnd(i, 4) }); }
}
function pine(B, x, z, y, h, seed) { B.in(x, z, rnd(seed) * 360, y, () => { B.tube([[0, -0.4, 0], [0.1, h * 0.5, 0], [0, h, 0.05]], [0.20, 0.13, 0.05], M.bark, { seg: 6 }); for (let i = 0; i < 4; i++) { const t = 0.42 + i * 0.17, a = i * 2.2 + seed; B.blob(Math.sin(a) * 0.5 * (1 - t), h * t, Math.cos(a) * 0.5 * (1 - t), h * 0.30 * (1.15 - t), M.leaf, { seg: 9, flat: 0.42, seed: seed + i, tint: 0.72 + 0.1 * i, rough: 0.22 }); } }); }
function pagoda(B, now) {
  B.lathe(0, 0, [[5.4, -0.9], [5.4, 0.22], [5.15, 0.30], [0.001, 0.30]], M.stone, { seg: 8, turn: Math.PI / 8, low: 0.7 }); B.solid(-3.9, 3.9, -0.9, 0.30, -4.9, 4.9); B.solid(-4.9, 4.9, -0.9, 0.30, -3.9, 3.9);
  let y = 0.30, r = 2.55; B.solid(-r * 0.92, r * 0.92, 0, 18, -r * 0.92, r * 0.92);
  for (let i = 0; i < 5; i++) {
    const h = 2.35 - i * 0.18;
    B.lathe(0, 0, [[r, y], [r * 0.97, y + h]], now ? M.old : M.plaster, { seg: 8, turn: Math.PI / 8, low: i ? 1 : 0.7 });
    for (let k = 0; k < 4; k++) B.in(0, 0, k * 90, y, () => { const q = r * Math.cos(Math.PI / 8); if (i === 0 && k === 0) { B.box(-0.55, 0.55, 0, 1.75, q - 0.02, q + 0.05, M.lacquer, {}); } else B.box(-0.34, 0.34, h * 0.34, h * 0.72, q - 0.03, q + 0.04, M.paper, { ex: 0.9 }); });
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; B.tube([[Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a) * r * 0.97, y + h, Math.cos(a) * r * 0.97]], 0.09, M.lacquer, { seg: 5 }); }
    B.lathe(0, 0, [[r * 0.95, y + h - 0.30], [r * 1.62, y + h - 0.06], [r * 1.66, y + h + 0.04], [r * 1.30, y + h + 0.22], [r * 0.98, y + h + 0.52], [r * 0.84, y + h + 0.62]], M.tile, { seg: 8, turn: Math.PI / 8 });
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); B.tube([[s * r * 1.05, y + h + 0.42, c * r * 1.05], [s * r * 1.5, y + h + 0.10, c * r * 1.5], [s * r * 1.80, y + h + 0.16, c * r * 1.80], [s * r * 1.92, y + h + 0.42, c * r * 1.92]], [0.08, 0.09, 0.07, 0.03], M.tile, { seg: 5 }); }
    y += h + 0.55; r *= 0.845;
  }
  B.lathe(0, 0, [[r * 1.0, y - 0.1], [r * 1.5, y + 0.02], [r * 0.9, y + 0.5], [0.22, y + 1.5], [0.30, y + 1.7], [0.14, y + 1.9], [0.24, y + 2.1], [0.10, y + 2.3], [0.16, y + 2.5], [0.02, y + 3.4]], M.gold, { seg: 8, turn: Math.PI / 8 });
  // a wall to sit on, at the edge, with a gap where the steps arrive
  for (let k = 0; k < 14; k++) { const a = (k + 0.5) / 14 * Math.PI * 2; if (Math.cos(a) > 0.86) continue; B.in(Math.sin(a) * 8.4, Math.cos(a) * 8.4, a * 180 / Math.PI, 0, () => { if (now && rnd(k, 3) < 0.3) return; B.box(-1.7, 1.7, -0.5, 0.46, -0.16, 0.16, M.stone, { solid: true, tint: 0.96, low: 0.7 }); }); }
}

/* fields -------------------------------------------------------------------------------------------------- */
const mid = (...p) => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
const pull = (p, c, d) => { const l = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, k = Math.min(0.32, d / l); return [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k]; };
const flat = (B, q, y, mat, o) => B.sheet(...q.map(([x, z]) => [x, y, z]), [0, 1, 0], mat, o);
/** a carpet of something that grows: a top and four sides */
function carpet(B, q, y0, y1, top, skirt, o = {}) { flat(B, q, y1, top, { ...o, ex: 1 }); for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; B.sheet([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [-(b[1] - a[1]) / l, 0.2, (b[0] - a[0]) / l], skirt, { ao: [0.6, 0.6, 1, 1], tint: o.tint ?? 1 }); } }
const at = (q, u, v) => { const a = [lerp(q[0][0], q[1][0], u), lerp(q[0][1], q[1][1], u)], b = [lerp(q[3][0], q[2][0], u), lerp(q[3][1], q[2][1], u)]; return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };

/** every field there is: its corners (southwest first, against the clock), its middle, its number, what grows on it, how far from the village */
const KINDS = [[0.24, 'paddy'], [0.50, 'rice'], [0.70, 'mustard'], [0.82, 'beans'], [0.92, 'stubble'], [2, 'meadow']];
let every = null;
export const fields = () => (every ||= blocks().flatMap(({ rows, side }, n) => rows.slice(1).flatMap((hi, j) => hi.slice(1).map((_, i) => { const lo = rows[j], q = side === 'n' ? [lo[i], lo[i + 1], hi[i + 1], hi[i]] : [hi[i], hi[i + 1], lo[i + 1], lo[i]], c = mid(...q), seed = n * 97 + j * 13 + i * 3 + 1; return { n, i, j, q, c, seed, side, k: rnd(seed, 1), kind: KINDS.find((f) => rnd(seed, 1) < f[0])[1], d: Math.max(away(c[0]), N - c[1], 0), half: i >= Math.ceil((hi.length - 1) / 2) }; }))).filter((f) => Math.hypot(f.c[0] - PEAK.x, f.c[1] - PEAK.z) > PEAK.r - 10));
/** the field of this kind that is closest to a place */
export const nearest = (kind, x, z) => fields().filter((f) => f.kind === kind).reduce((a, f) => (!a || Math.hypot(f.c[0] - x, f.c[1] - z) < Math.hypot(a.c[0] - x, a.c[1] - z) ? f : a), null);

/** as it was */
function field(B, { q, seed, k, c }, near) {
  const p = q.map((a) => pull(a, c, 1.05));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; flat(B, [q[i], q[j], p[j], p[i]], FIELD, M.grass, { tint: 0.96 + 0.1 * rnd(seed, i) }); }
  if (k < 0.24) {                                                 // water, with the sky in it
    for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; B.sheet([b[0], -0.2, b[1]], [a[0], -0.2, a[1]], [a[0], FIELD, a[1]], [b[0], FIELD, b[1]], [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], M.earth, { tint: 0.72 }); }
    if (near) for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const [x, z] = at(p, (i + 0.5) / 6, (j + 0.5) / 7), h = 0.32 + 0.14 * rnd(i, j, seed); for (let b = 0; b < 5; b++) { const t = b * 1.257 + i + j * 0.7, sx = Math.sin(t), sz = Math.cos(t), k = h * (0.8 + 0.3 * rnd(b, i, j)); B.sheet([x + sx * 0.02 - sz * 0.018, -0.02, z + sz * 0.02 + sx * 0.018], [x + sx * 0.02 + sz * 0.018, -0.02, z + sz * 0.02 - sx * 0.018], [x + sx * 0.16 + sz * 0.004, k, z + sz * 0.16 - sx * 0.004], [x + sx * 0.16 - sz * 0.004, k, z + sz * 0.16 + sx * 0.004], [sx * 0.4, 0.8, sz * 0.4], M.leaf, { both: true, tint: 1.2 + 0.2 * rnd(b, j) }); } }
  } else if (k < 0.50) carpet(B, p, FIELD, FIELD + 0.36, M.leaf, M.leaf, { tint: 1.16 + 0.22 * rnd(seed, 3) });
  else if (k < 0.70) carpet(B, p, FIELD, FIELD + 0.52, M.yellow, M.leaf);
  else if (k < 0.82) { flat(B, p, FIELD - 0.04, M.earth, { tint: 0.86 }); if (near) for (let i = 0; i < 5; i++) { const a = at(p, (i + 0.5) / 5, 0.06), b = at(p, (i + 0.5) / 5, 0.94), n = 9; for (let j = 0; j < n; j++) { const x = lerp(a[0], b[0], j / (n - 1)), z = lerp(a[1], b[1], j / (n - 1)); B.blob(x, FIELD + 0.12, z, 0.34, i % 2 ? M.leaf : M.moss, { seg: 6, flat: 0.75, seed: i * 9 + j, tint: 1.05 }); } } } else if (k < 0.92) { flat(B, p, FIELD - 0.02, M.straw, { tint: 0.88 }); for (let i = 0; i < 2 + (k > 0.87 ? 1 : 0); i++) { const [x, z] = at(p, 0.25 + 0.5 * rnd(seed, i, 5), 0.25 + 0.5 * rnd(seed, i, 6)); haystack(B, x, z, 0.8 + 0.4 * rnd(seed, i, 7)); } } else { flat(B, p, FIELD - 0.005, M.grass, { tint: 1.06 }); if (near) for (let i = 0; i < 3; i++) { const [x, z] = at(p, 0.2 + 0.6 * rnd(seed, i, 5), 0.2 + 0.6 * rnd(seed, i, 6)); tree(B, x, z, { h: 3 + rnd(seed, i, 2), r: 1.2 + 0.5 * rnd(seed, i, 3), seed: seed + i, y: FIELD, mat: i === 1 ? M.pink : M.leaf }); } }
}
export function haystack(B, x, z, k = 1) { B.in(x, z, rnd(x, z) * 90, FIELD, () => { B.lathe(0, 0, [[0.95 * k, 0], [1.15 * k, 0.55 * k], [0.95 * k, 1.15 * k], [0.45 * k, 1.75 * k], [0.10 * k, 2.15 * k], [0.02, 2.3 * k]], M.straw, { seg: 10, low: 0.62 }); B.solid(-0.85 * k, 0.85 * k, 0, 1.2 * k, -0.85 * k, 0.85 * k); }); }

/** as it is: a line of mud where a path was, broken in places. It carries you with dry feet */
function line(B, a, b, seed) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.5)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, far = (x, z) => Math.max(away(x), N - z, 0), P = [];
  for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n) + uz * 0.35 * jit(i, seed, 4), z = lerp(a[1], b[1], i / n) - ux * 0.35 * jit(i, seed, 5), d = far(x, z), wave = Math.sin(i * 0.7 + seed) * 0.5 + Math.sin(i * 1.9 + seed * 2.3) * 0.5; P.push([x, z, LINE + 0.05 * wave - (rnd(seed, Math.floor(i / 3), 8) < 0.16 ? 0.12 : 0) - Math.max(0, d - 46) * 0.0030, 0.24 + 0.16 * rnd(i, seed, 6)]); }
  if (B.geo) {
    const rows = P.map(([x, z, y, w], i) => [[-w - 0.5, BED - 0.2, -0.5, 0.4], [-w, y, -0.3, 1], [w, y, 0.3, 1], [w + 0.5, BED - 0.2, 0.5, 0.4]].map(([o, yy, nx, ao]) => B.v(x + uz * o, yy, z - ux * o, uz * nx, 0.9, -ux * nx, rnd(seed, Math.floor(i / 4), 2) < 0.5 ? M.moss : M.earth, 0.74 + 0.14 * rnd(i, seed), ao)));
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) B.mesh.q(rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]);
  }
  const m = mid(a, b); if (m[0] > EDGE.w - 6 && m[0] < EDGE.e + 6 && m[1] > EDGE.n - 6) B.in(m[0], m[1], Math.atan2(ux, uz) * 180 / Math.PI, 0, () => B.solid(-0.42, 0.42, -0.2, LINE - 0.02, -L / 2, L / 2));
  return P;
}
/** tall and thin, in a row: by the river they planted poplars */
function poplar(B, x, z, h, seed, dead) { B.in(x, z, rnd(seed) * 360, BED, () => { const lean = (rnd(seed, 2) - 0.5) * (dead ? 0.9 : 0.2); B.tube([[0, -0.6, 0], [lean * 0.4, h * 0.45, 0], [lean, h * (dead ? 0.72 + 0.2 * rnd(seed, 3) : 1), 0.05]], [0.17, 0.12, 0.04], M.bark, { seg: 6, tint: dead ? 0.9 : 1 }); B.solid(-0.16, 0.16, 0, h * 0.7, -0.16, 0.16); if (dead) { for (let i = 0; i < 4; i++) { const t = 0.42 + i * 0.1, a = i * 2.4 + seed; B.tube([[lean * t, h * t, 0], [lean * t + Math.sin(a) * 0.45, h * (t + 0.13), Math.cos(a) * 0.45]], [0.05, 0.015], M.bark, { seg: 4 }); } return; } for (let i = 0; i < 4; i++) B.blob(lean * (0.35 + i * 0.2) + 0.12 * Math.sin(seed + i * 2), h * (0.34 + i * 0.185), 0.12 * Math.cos(seed + i * 2), [0.74, 0.80, 0.66, 0.44][i], M.leaf, { seg: 11, flat: 1.75, seed: seed + i, tint: 0.92 + 0.08 * i, rough: 0.26, low: 0.6 }); }); }
function farm(B, x, z, turn, k = 1) { B.in(x, z, turn, FIELD, () => { const w = 3.6 * k, d = 2.6 * k, h = 2.7 * k, r = 1.7 * k; B.box(-w, w, -0.2, h, -d, d, M.plaster, { low: 0.75 }); for (const s of [1, -1]) { B.slope(-w - 0.3, w + 0.3, h + r, h - 0.15, s * (d + 0.6), { row: 0.6 }); B.sheet([s * w, h, -d], [s * w, h, d], [s * w, h + r - 0.1, 0.02], [s * w, h + r - 0.1, -0.02], [s, 0, 0], M.plaster, { both: true }); } B.box(-0.6, 0.6, 0, 1.9, d, d + 0.05, M.lacquer, {}); for (const q of [-2.2, 2.2]) B.box(q * k - 0.4, q * k + 0.4, 1.0, 1.8, d, d + 0.05, M.paper, { ex: 0.8 }); B.solid(-w, w, 0, h + 0.8, -d, d); }); }
export const FARMS = [[-88, -46, 60, 1], [-104, -58, 40, 1.1], [-122, 22, 90, 1], [-96, 38, 120, 0.95], [92, -52, -40, 1], [118, -30, -60, 1.1], [104, 34, -100, 1], [132, 12, -80, 1], [46, -104, 10, 1], [64, -92, -20, 0.95]];
/** two crossed poles in the west. He had a hat on, once */
export const SCARECROW = [-57.5, -21.5];
export function scarecrow(B, now) { B.tube([[0, -0.6, 0], [0.02, 1.95, 0]], 0.045, M.wood); B.tube([[-0.82, 1.38, 0.02], [0.82, now ? 1.24 : 1.40, -0.02]], 0.035, M.wood); if (now) return; B.box(-0.30, 0.30, 0.72, 1.48, -0.10, 0.12, M.blue, { bevel: 0.07, tint: 0.9 }); for (const s of [-1, 1]) B.box(s * 0.52 - 0.26, s * 0.52 + 0.26, 1.28, 1.48, -0.08, 0.08, M.blue, { bevel: 0.05, tint: 0.95 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.tube([[s * 0.78, 1.36, 0], [s * (0.94 + 0.02 * i), 1.30 - i * 0.03, (i - 1.5) * 0.06]], 0.010, M.straw, { seg: 3 }); B.blob(0, 1.72, 0, 0.23, M.straw, { seg: 10, rough: 0.03 }); for (const s of [-1, 1]) B.blob(s * 0.08, 1.75, 0.20, 0.028, M.black, { seg: 5 }); B.tube([[-0.06, 1.63, 0.205], [0, 1.60, 0.215], [0.06, 1.63, 0.205]], 0.012, M.red, { seg: 4 }); B.lathe(0, 0, [[0.52, 1.86], [0.24, 1.93], [0.20, 2.08], [0.001, 2.12]], M.straw, { seg: 12, tint: 1.08 }); B.lathe(0, 0, [[0.001, 1.88], [0.24, 1.90], [0.52, 1.852]].map(([r, y]) => [r, y]), M.straw, { seg: 12, tint: 0.8 }); }

/** everything outside the walls: hands over one mesh after the other, so that only what is in the picture gets drawn. part(id, fn) */
export function country(part, now) {
  for (let n = 0; n < 5; n++) for (const half of [false, true]) {
    part(`fields${n}${+half}`, (B) => {
      for (const f of fields()) { if (f.n !== n || f.half !== half) continue;
        const { q, c, seed, d, side, j } = f;
        if (!now) { if (B.geo) { field(B, f, d < 62); if (j === 0 && Math.abs(q[0][1]) < 60 && (c[0] < W || c[0] > E)) { const [a, b] = side === 'n' ? [q[0], q[1]] : [q[2], q[3]], s = side === 'n' ? 1 : -1; B.sheet([a[0], -1.5, a[1]], [b[0], -1.5, b[1]], [b[0], FIELD, b[1]], [a[0], FIELD, a[1]], [0, 0, s], M.earth, { tint: 0.8 }); } } if (rnd(seed, 21) < 0.42 && d < 95) tree(B, ...q[1], { h: 3.2 + 1.6 * rnd(seed, 22), r: 1.3 + 0.7 * rnd(seed, 23), seed, y: FIELD, mat: rnd(seed, 24) < 0.12 ? M.pink : M.leaf }); continue; }
        if (B.geo && Math.max(Math.abs(c[0]), Math.abs(c[1])) < 82) flat(B, q, BED - Math.max(0, d - 14) * 0.012, M.earth, { tint: 0.62 + 0.10 * rnd(seed, 2) });
        if (d < 110) { const P = [line(B, q[0], q[1], seed), line(B, q[0], q[3], seed + 50)]; if (B.geo && d < 60) for (const l of P) for (let k = 1; k < l.length; k++) if (rnd(seed, k, l.length) < 0.13) B.in(l[k][0], l[k][1], k * 40, LINE - 0.1, () => tuft(B, 5 + (k % 4), seed + k)); }
        if (rnd(seed, 21) < 0.42 && d < 80) tree(B, ...q[1], { h: 3.2 + 1.6 * rnd(seed, 22), r: 1.3 + 0.7 * rnd(seed, 23), seed, y: BED, dead: true });
      }
    });
  }
  part('ground', (B) => { const y = now ? BED : FIELD, [w, e, n] = now ? [EDGE.w, EDGE.e, EDGE.n] : [-230, 240, -240]; for (const [a, b, c, d] of [[w, W, n, -BANK], [w, W, BANK, S], [E, e, n, -BANK], [E, e, BANK, S], [W, E, n, N]]) B.solid(a, b, -3.6, y, c, d); });
  part('mountain', (B) => mountain(B, now));
  part('poplars', (B) => { for (let i = 0; i < 13; i++) { const x = -51 - i * 7.2, z = river(x)[1] + 1.4; if (now && rnd(i, 77) < 0.12) continue; poplar(B, x, z, 6.4 + 1.8 * rnd(i, 71), i + 5, now); } for (let i = 0; i < 9; i++) { const x = 60 + i * 8, z = river(x)[0] - 1.6; poplar(B, x, z, 6 + 1.8 * rnd(i, 72), i + 40, now); } });
  if (!now) part('farms', (B) => { for (const [x, z, t, k] of FARMS) farm(B, x, z, t, k); });
  if (now) part('scarecrow', (B) => B.in(...SCARECROW, 62, BED, () => scarecrow(B, true)));
}
/** grass that has had one dry winter */
export function tuft(B, n = 6, seed = 1, h = 0.34) { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, r = 0.06 + 0.16 * rnd(seed, i), x = Math.sin(a) * r, z = Math.cos(a) * r, k = h * (0.7 + 0.8 * rnd(seed, i, 2)); B.sheet([x - 0.018, 0, z], [x + 0.018, 0, z], [x * 2.1 + 0.004, k, z * 2.1], [x * 2.1 - 0.004, k, z * 2.1], [0, 0.6, 0.6], M.moss, { both: true, tint: 1.1 + 0.3 * rnd(seed, i, 3) }); } }
