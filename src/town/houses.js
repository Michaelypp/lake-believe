// The buildings. Each is described once and can be put up the way it was (now = false) or the way the lake left it.
import { M, rnd, ragged } from './kit.js';
import { clamp, smooth } from '../gfx/math.js';

export const SOIL = 0.60, LANE = 0.70, FLOOR = 0.35;      // how high the ground is, the paved lanes, and a doorstep above the ground
const H1 = 3.0;

/** a house with its front towards +z. front: shop | door | open | wall */
export function house(B, q, now) {
  const { w = 7, d = 6.6, floors = 1, seed = 1, front = 'shop', rise = d * 0.27, tint = 1, wall = M.plaster } = q, H2 = q.h2 ?? 2.7, eave = floors > 1 ? H1 + H2 : H1 + 0.25, R = q.now || {}, x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, T = 0.24;
  const left = (k, lo = 0.5, hi = 2.6) => { const r = R[k]; if (r === 'whole') return null; const [a, b] = Array.isArray(r) ? r : [lo, hi]; return ragged(seed * 7 + k.length * 3 + k.charCodeAt(0), a, b); };
  const oldWall = now ? M.old : wall;
  B.box(x0 - 0.16, x1 + 0.16, -0.9, FLOOR, z0 - 0.16, z1 + 0.16, M.stone, { solid: true, tint: 0.94, low: 0.7, bevel: 0.05 });
  // floor boards, or tiles, just above the plinth
  B.box(x0 + 0.1, x1 - 0.1, FLOOR - 0.03, FLOOR + 0.02, z0 + 0.1, z1 - 0.1, now ? M.earth : front === 'shop' || front === 'open' ? M.flag : M.plank, { flat: true, tint: 0.92, ao: 0.74 });
  if (front === 'door' || front === 'shop') B.box(-0.8, 0.8, -0.3, FLOOR * 0.5, z1 + 0.14, z1 + 0.52, M.stone, { solid: true, low: 0.75 });

  // the back, and the two ends
  const back = (q.back || []).map((h) => ({ at: h.at, w: h.w, lo: FLOOR + h.lo, hi: FLOOR + h.hi, kind: h.kind }));
  B.wall(x1, z0, x0, z0, 0, eave + 0.1, { holes: back.map((h) => ({ ...h, at: x1 - h.at })), top: now ? left('back') : null, mat: oldWall, eave: now ? 0 : eave, tint });
  if (!now) for (const h of back) if (h.kind !== 'door') B.in(0, z0, 180, 0, () => B.window(-h.at, h.lo, 0, h.w, h.hi - h.lo, { mat: M.wood, lit: q.lit ?? 0.8, bars: 2 }));
  for (const [s, k] of [[-1, 'west'], [1, 'east']]) {
    const holes = (q[k] || []).map((h) => ({ at: h.at, w: h.w, lo: FLOOR + h.lo, hi: FLOOR + h.hi, kind: h.kind }));
    const x = s * (w / 2 - 0.02), whole = !now || R[k] === 'whole';
    if (q.gable === false && !now) B.wall(x, s > 0 ? z1 : z0, x, s > 0 ? z0 : z1, 0, eave + rise * 0.4, { holes, mat: oldWall, eave, tint });
    else B.gable(x, d, eave, rise, { mat: oldWall, holes, top: whole ? null : left(k, 0.6, floors > 1 ? 4.6 : 3.0), up: q.up ?? 0.46 });
    if (!now) for (const h of holes) if (h.kind !== 'door') B.in(x, h.at, s * 90, 0, () => B.window(0, h.lo, 0, h.w, h.hi - h.lo, { mat: M.wood, lit: q.lit ?? 0.8, bars: 2 }));
  }

  // the front
  const bays = Math.max(2, Math.round((w - 0.4) / 2.3)), bw = (w - 0.36) / bays, px = (i) => x0 + 0.18 + bw * i, zf = z1 - 0.12;
  if (front === 'shop' || front === 'open') {
    for (let i = 0; i <= bays; i++) {
      const x = px(i), h = now ? (rnd(seed, i) < 0.28 ? 0 : 0.8 + rnd(seed, i, 2) * 2.4) : H1;
      if (h) { B.box(x - 0.09, x + 0.09, FLOOR, FLOOR + h - (now ? 0 : FLOOR), zf - 0.09, zf + 0.09, M.wood, { solid: true, tint: now ? 0.8 : 1, low: 0.7 }); if (!now) B.box(x - 0.15, x + 0.15, FLOOR, FLOOR + 0.16, zf - 0.15, zf + 0.15, M.stone); }
    }
    if (!now) {
      B.box(x0 + 0.1, x1 - 0.1, H1 - 0.34, H1, zf - 0.10, zf + 0.10, M.wood, { tint: 0.95 });
      for (let i = 0; i < bays; i++) {
        const a = px(i) + 0.1, b = px(i + 1) - 0.1, kind = front === 'open' ? 'open' : (q.bays || 'cod')[i % (q.bays || 'cod').length];      // c counter, o open, d boards, w window
        if (kind === 'd') { B.boards(a, b, FLOOR, H1 - 0.34, zf, M.wood, { seed: seed + i, tint: 0.95 }); B.solid(a, b, FLOOR, H1, zf - 0.05, zf + 0.05); }
        if (kind === 'c') { B.box(a, b, FLOOR, FLOOR + 0.92, zf - 0.3, zf + 0.12, M.wood, { solid: true, tint: 1.05, low: 0.75 }); B.box(a - 0.04, b + 0.04, FLOOR + 0.92, FLOOR + 1.0, zf - 0.36, zf + 0.2, M.plank); }
        if (kind === 'w') { B.wall(a, zf, b, zf, FLOOR, H1 - 0.3, { t: 0.1, holes: [{ at: (b - a) / 2, w: (b - a) * 0.74, lo: FLOOR + 0.8, hi: H1 - 0.6 }], mat: M.wood }); B.window((a + b) / 2, FLOOR + 0.8, zf, (b - a) * 0.74, H1 - 1.4 - FLOOR + 0.0, { lit: q.lit ?? 0.8 }); }
      }
    }
  } else {
    const holes = [];
    if (front === 'door') { holes.push({ at: w / 2 + (q.door ?? 0), w: 1.36, lo: FLOOR, hi: FLOOR + 2.3 }); for (const x of q.eyes ?? [-w * 0.32, w * 0.32]) holes.push({ at: w / 2 + x, w: 0.95, lo: FLOOR + 1.05, hi: FLOOR + 2.0, eye: true }); }
    B.wall(x0, zf, x1, zf, 0, floors > 1 ? H1 + 0.05 : eave + 0.05, { holes, top: now ? left('front', 0.4, 2.4) : null, mat: oldWall, eave: now || floors > 1 ? 0 : eave, tint });
    if (front === 'door') {
      const x = q.door ?? 0;
      if (!now || R.frame) { for (const s of [-1, 1]) B.box(x + s * 0.76 - 0.1, x + s * 0.76 + 0.1, 0, FLOOR + 2.4, zf - 0.17, zf + 0.17, M.stone, { solid: true }); B.box(x - 1.0, x + 1.0, FLOOR + 2.3, FLOOR + 2.55, zf - 0.19, zf + 0.19, M.stone, {}); }
      if (!now) {
        B.in(x, zf + 0.12, 0, 0, () => { B.slope(-1.15, 1.15, FLOOR + 3.05, FLOOR + 2.78, 0.62, { sag: 0.02, lip: 0.3 }); B.box(-1.2, 1.2, FLOOR + 3.0, FLOOR + 3.14, -0.08, 0.10, M.tile, { tint: 1.1 }); for (const s of [-1, 1]) B.box(s * 0.95 - 0.05, s * 0.95 + 0.05, FLOOR + 2.55, FLOOR + 2.85, 0, 0.42, M.wood); });
        if (!q.noDoor) { B.in(x - 0.66, zf, q.ajar ?? 0, 0, () => { B.boards(0, 0.66, FLOOR, FLOOR + 2.3, 0, M.lacquer, { n: 2, seed }); B.lathe(0.55, 0.05, [[0.001, FLOOR + 1.1], [0.04, FLOOR + 1.12], [0.001, FLOOR + 1.16]], M.gold, { seg: 6 }); }); B.in(x + 0.66, zf, -(q.ajar ?? 0), 0, () => B.boards(-0.66, 0, FLOOR, FLOOR + 2.3, 0, M.lacquer, { n: 2, seed: seed + 1 })); if (!q.ajar) B.solid(x - 0.66, x + 0.66, FLOOR, FLOOR + 2.3, zf - 0.05, zf + 0.05); }
        for (const e of holes.filter((h) => h.eye)) B.window(e.at - w / 2, e.lo, zf, e.w, e.hi - e.lo, { mat: M.wood, lit: q.lit ?? 0.8 });
      }
    }
  }

  // upstairs
  if (floors > 1) {
    const hole = q.stairs === false ? null : { x0: x0 + 0.3, x1: x0 + 1.35, z0: z0 + 0.35, z1: z0 + 3.6 }, slab = (a, b, c, e, tn = 1) => B.box(a, b, H1 - 0.12, H1 + 0.06, c, e, M.plank, { solid: true, tint: tn, ao: 0.85, low: 0.45, bevel: 0.015 });
    if (!now) {
      if (hole) { slab(hole.x1, x1 - 0.12, z0 + 0.1, z1 - 0.1); slab(x0 + 0.12, hole.x1, hole.z1, z1 - 0.1); slab(x0 + 0.12, hole.x1, z0 + 0.1, hole.z0); B.steps(hole.x0, hole.x1, hole.z1 + 0.2, hole.z0 + 0.1, FLOOR, H1 + 0.06, M.wood, { open: true }); } else slab(x0 + 0.12, x1 - 0.12, z0 + 0.1, z1 - 0.1);
      B.box(x0 + 0.1, x1 - 0.1, H1 - 0.06, H1 + 0.16, zf - 0.13, zf + 0.13, M.wood, { tint: 0.9 });
      const y = H1 + 0.1, n = q.panes ?? bays, pw = (w - 0.3) / n, open = q.openUp || '';
      B.wall(x0 + 0.1, zf, x1 - 0.1, zf, y, eave, { t: 0.10, mat: M.wood, holes: Array.from({ length: n }, (_, i) => ({ at: 0.05 + pw * (i + 0.5), w: pw * 0.72, lo: (q.balcony && i === (q.exit ?? 1) ? y : y + 0.62), hi: eave - 0.42 })), foot: 0.2, eave, solid: true });
      for (let i = 0; i < n; i++) { const gate = q.balcony && i === (q.exit ?? 1); if (!gate) B.window(x0 + 0.15 + pw * (i + 0.5), y + 0.62, zf, pw * 0.72, eave - 0.42 - y - 0.62, { lit: q.lit ?? 0.8, open: open[i] === 'o' ? 1 : 0 }); }
    } else for (const [a, b, c, e] of R.slab || []) slab(a, b, c, e, 0.8);
    if (q.balcony && (!now || R.balcony !== false)) {
      const o = 1.15; B.box(x0 + 0.05, x1 - 0.05, H1 - 0.10, H1 + 0.06, z1 - 0.1, z1 + o, M.plank, { solid: true, low: 0.5, tint: now ? 0.8 : 1 });
      for (let i = 0; i <= bays; i += Math.max(1, bays)) { const x = px(i); B.tube([[x, H1 - 0.12, z1 + o - 0.12], [x, H1 - 0.7, z1]], 0.06, M.wood); }
      if (!now) { B.in(0, 0, 0, 0, () => { B.rail(x0 + 0.08, x1 - 0.08, H1 + 0.06, z1 + o - 0.08); }); for (const s of [-1, 1]) B.in(s * (w / 2 - 0.08), z1 + o / 2, 90, 0, () => B.rail(-o / 2 + 0.08, o / 2, H1 + 0.06, 0)); } else if (R.rail) B.rail(R.rail[0], R.rail[1], H1 + 0.06, z1 + o - 0.08);
      for (let i = 0; !now && i <= bays; i++) B.box(px(i) - 0.06, px(i) + 0.06, H1 + 0.06, eave - 0.1, z1 + o - 0.16, z1 + o - 0.04, M.wood);
    }
  }

  // the roof
  const over = q.balcony ? 1.35 : 0.62;
  if (!now) {
    const y1 = eave + rise;
    for (const s of [1, -1]) { const o = s > 0 ? over : 0.62, k = (d / 2 + o) / (d / 2); B.slope(x0 + 0.16, x1 - 0.16, y1, y1 - rise * k, s * (d / 2 + o), { tint }); B.in(0, 0, s > 0 ? 0 : 180, 0, () => B.solid(x0, x1, y1 - rise * k - 0.35, y1, 0, d / 2 + o, { ramp: [y1 - rise * k + 0.03, y1 + 0.03], roof: true })); }
    B.ridge(x0 + 0.3, x1 - 0.3, y1 + 0.05, { curl: 0 });
    for (let i = 0; i <= bays; i++) B.box(px(i) - 0.07, px(i) + 0.07, eave - 0.16, eave + 0.02, z1 - 0.1, z1 + over - 0.1, M.wood, { ao: 0.6 });
  } else {
    if (R.roof === 'bones' || R.roof === 'part') {              // a ridge pole and some rafters
      const y1 = eave + rise * 0.92;
      B.tube([[x0, y1, 0], [x1, y1 - 0.1, 0]], 0.10, M.wood, { tint: 0.7 });
      for (let i = 1; i < bays * 2; i++) for (const s of [1, -1]) if (rnd(seed, i, s) < 0.7) { const x = x0 + w * i / (bays * 2), k = 0.35 + 0.65 * rnd(seed + 3, i, s); B.tube([[x, y1, 0], [x + 0.05, y1 - rise * k, s * d / 2 * k]], 0.05, M.wood, { tint: 0.7, seg: 5 }); }
      if (R.roof === 'part') B.slope(x0 + 0.16, x1 - 0.16, eave + rise, eave, -(d / 2 + 0.4), { tint: 0.85, cut: (x, t) => rnd(Math.floor(x * 2.2), Math.floor(t * 5), seed) + (x - x0) / w * 1.3 + t * 0.4 > 1.05 });
    }
    // what came down
    const heap = R.heap ?? 0.5;
    for (let i = 0; i < heap * 14; i++) { const x = x0 + 0.7 + rnd(seed, i, 5) * (w - 1.4), z = z0 + 0.6 + rnd(seed, i, 6) * (d - 1.6), s = 0.12 + rnd(seed, i, 7) * 0.24; B.in(x, z, rnd(seed, i, 8) * 180, FLOOR, () => B.box(-s, s, -0.1, s * 0.8, -s * 0.7, s * 0.7, [M.brick, M.tile, M.stone, M.brick][i % 4], { tint: 0.85 + 0.2 * rnd(i, seed) })); }
  }
  if (q.board) {                                             // the name of the shop, hanging over the street
    const h = 0.52 * [...q.board].length + 0.22, x = (q.boardAt ?? (x0 + 0.62)), y = H1 - 0.18 - h / 2, z = z1 + (q.balcony ? 1.5 : 0.62);
    if (!now) { B.box(x - 0.03, x + 0.03, y + h / 2 + 0.06, y + h / 2 + 0.12, z1 - 0.1, z + 0.3, M.wood); sign(B, x, y, z, q.board, { w: 0.52, h, turn: 90 }); } else if (rnd(seed, 91) < 0.6) B.in(x, z1 + 0.5, 40 + seed * 17, 0.0, () => { B.box(-0.29, 0.29, 0.02, 0.09, -h / 2, h / 2, M.sign, { bevel: 0.02, tint: 1.3 }); });
  }
  if (q.fill && !now) q.fill(B, { x0, x1, z0, z1, y: FLOOR, up: H1 + 0.06, eave });
  if (q.wreck && now) q.wreck(B, { x0, x1, z0, z1, y: FLOOR, up: H1 + 0.06, eave });
}

/** a board with the name of the shop, hanging out over the street */
export function sign(B, x, y, z, n, { w = 0.5, h = 1.5, turn = 0 } = {}) {
  B.in(x, z, turn, y, () => { B.box(-w / 2 - 0.05, w / 2 + 0.05, -h / 2 - 0.05, h / 2 + 0.05, -0.035, 0.035, M.sign, { bevel: 0.02 }); });
  const [X, Y, Z] = B.p(x, y, z); (B.signs ||= []).push({ x: X, y: Y, z: Z, n, w, h, turn: B.yaw + turn * Math.PI / 180 });
}

/** a paper lantern */
export function lantern(B, x, y, z, r = 0.17, mat = M.red, lit = 0) {
  B.lathe(x, z, [[0.03, y - r * 1.25], [r * 0.55, y - r * 1.05, M.gold], [r * 0.9, y - r * 0.6], [r * 1.08, y], [r * 0.9, y + r * 0.6], [r * 0.55, y + r * 1.05, M.gold], [0.03, y + r * 1.25]], mat === M.red ? M.red : M.glow, { seg: 10, ex: lit });
  B.tube([[x, y + r * 1.2, z], [x, y + r * 2.1, z]], 0.012, M.metal, { seg: 3 });
  B.tube([[x, y - r * 1.2, z], [x, y - r * 2.4, z]], [0.03, 0.045], M.yellow, { seg: 5 });
}

/** the gate at the edge of the village. part: 'left' and 'right' halves, for when one of them has fallen */
export function arch(B, now) {
  const P = [-4.3, -2.0, 2.0, 4.3], H = [4.5, 5.7, 5.7, 4.5], st = { solid: true, tint: 0.98, low: 0.7 };
  const post = (i, h = H[i]) => { B.box(P[i] - 0.26, P[i] + 0.26, -0.4, h, -0.26, 0.26, M.stone, st); B.box(P[i] - 0.42, P[i] + 0.42, -0.4, 0.75, -0.62, 0.62, M.stone, { ...st, tint: 0.9 }); };
  const beam = (a, b, y, h, o = {}) => B.box(a, b, y, y + h, -0.19, 0.19, M.stone, { tint: 1.03, low: 0.7, ...o });
  const cap = (x, w, y) => { B.in(x, 0, 0, 0, () => { for (const s of [1, -1]) B.slope(-w / 2, w / 2, y + 0.42, y + 0.10, s * 0.62, { sag: 0.02, lip: 0.5, row: 0.26 }); B.box(-w / 2, w / 2, y - 0.05, y + 0.12, -0.32, 0.32, M.stone); B.ridge(-w / 2 + 0.1, w / 2 - 0.1, y + 0.44, { curl: 0.34 }); }); };
  const leftHalf = () => { post(0); post(1); beam(P[0], P[1], 3.5, 0.38); beam(P[0], P[1], 4.15, 0.30); cap((P[0] + P[1]) / 2, 2.9, 4.55); };
  const middle = () => { beam(P[1], P[2], 3.75, 0.42); beam(P[1] + 0.1, P[2] - 0.1, 4.25, 0.95, { mat: 0 }); beam(P[1], P[2], 5.25, 0.36); cap(0, 5.0, 5.72); for (const x of [-1.5, 1.5]) lantern(B, x, 3.42, 0, 0.21); };
  const rightHalf = () => { post(2); post(3); beam(P[2], P[3], 3.5, 0.38); beam(P[2], P[3], 4.15, 0.30); cap((P[2] + P[3]) / 2, 2.9, 4.55); };
  if (!now) { leftHalf(); middle(); rightHalf(); return; }
  if (now === 'lost') { middle(); rightHalf(); return; }          // exactly what is missing today
  leftHalf(); post(3, 1.7);
  B.in(1.6, 2.6, 34, -0.1, () => B.box(-2.2, 1.8, 0, 0.42, -0.2, 0.2, M.stone, { solid: true, tint: 0.85 })); B.in(3.4, -1.6, -58, 0.0, () => B.box(-1.4, 1.5, -0.1, 0.36, -0.24, 0.24, M.stone, { solid: true, tint: 0.85 })); B.in(0.7, 1.0, 80, -0.1, () => B.box(-0.9, 0.9, 0, 0.36, -0.22, 0.22, M.stone, { solid: true, tint: 0.8 }));
}

/** a stone bridge along z, from -L/2 to L/2, with a round hole for the boats. from, to: only this part of it */
export function bridge(B, { L = 9.4, wide = 3.5, top = 2.5, base = 0.1, from = -9, to = 9, ends = true, rail = true, tint = 1, bare = null }) {
  const n = 28, deck = (z) => base + (top - base) * (0.5 + 0.5 * Math.cos(clamp(z / (L / 2), -1, 1) * Math.PI)) ** 0.82, R = L * 0.31, hole = (z) => (Math.abs(z) < R ? Math.sqrt(R * R - z * z) * 0.92 - 0.35 : -1.2);
  for (let i = 0; i < n; i++) {
    const a = -L / 2 + L * i / n, b = a + L / n, m = (a + b) / 2;
    if (m < from || m > to) continue;
    const y = deck(m), lo = hole(m);
    if (B.geo) {
      B.box(-wide / 2, wide / 2, Math.max(lo, y - 0.22), y, a - 0.004, b + 0.03, M.stone, { tint: tint * (0.94 + 0.1 * rnd(i, 3)), bevel: 0.025, low: 0.7 });
      if (y - 0.22 > lo) B.box(-wide / 2 + 0.05, wide / 2 - 0.05, lo, y - 0.2, a, b, M.dark, { flat: true, tint: tint * 1.18, low: 0.72 });
    }
    B.solid(-wide / 2, wide / 2, lo, y, a, b, { ramp: [deck(b), deck(a)] });
    if (rail) for (const s of [-1, 1]) {
      const x = s * (wide / 2 - 0.13);
      B.solid(x - 0.1, x + 0.1, y - 0.1, y + 0.78, a, b);
      if (!B.geo) continue;
      if (i % 4 === 1) { B.box(x - 0.11, x + 0.11, y - 0.1, y + 0.86, m - 0.11, m + 0.11, M.stone, { tint: 1.05 }); if (!(bare && s === bare[0] && i === bare[1])) B.lathe(x, m, [[0.06, y + 0.86], [0.12, y + 0.95], [0.10, y + 1.06], [0.001, y + 1.12]], M.stone, { seg: 7 }); } else B.box(x - 0.055, x + 0.055, y + 0.12, y + 0.66, a - 0.01, b + 0.01, M.stone, { tint: 0.98, flat: true });
    }
  }
}

/** the big tree on the square. dead: only what is left of it */
export function camphor(B, dead) {
  const limb = (pts, r) => B.tube(pts, r, M.bark, { tint: dead ? 0.95 : 1, seg: 7 });
  B.lathe(0, 0, [[0.95, -0.2], [0.72, 0.35], [0.56, 1.1], [0.52, 2.2], [0.50, 3.2]], M.bark, { seg: 11, low: 0.65 });
  B.solid(-0.6, 0.6, -0.3, 5, -0.6, 0.6);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; B.tube([[Math.sin(a) * 0.5, 0.35, Math.cos(a) * 0.5], [Math.sin(a) * 1.0, 0.05, Math.cos(a) * 1.0], [Math.sin(a) * 1.55, -0.12, Math.cos(a) * 1.55]], [0.22, 0.16, 0.05], M.bark); }
  limb([[0, 2.9, 0], [0.7, 4.3, 0.2], [2.0, 5.4, 0.5], [3.5, 5.9, 0.4]], [0.40, 0.30, 0.19, 0.08]); limb([[0, 2.9, 0], [-0.8, 4.4, -0.3], [-2.2, 5.6, -1.0], [-3.4, 6.5, -1.4]], [0.40, 0.30, 0.18, 0.07]); limb([[0, 3.0, 0], [0.1, 4.7, -0.7], [0.5, 6.4, -1.7], [0.6, 7.6, -2.0]], [0.36, 0.27, 0.17, 0.07]); limb([[0, 3.0, 0], [-0.2, 4.6, 0.9], [-0.9, 6.0, 2.0], [-1.3, 6.9, 2.7]], [0.34, 0.25, 0.16, 0.06]);
  for (const [a, b] of [[[2.0, 5.4, 0.5], [2.7, 6.8, 1.4]], [[-2.2, 5.6, -1.0], [-2.6, 6.8, 0.2]], [[0.5, 6.4, -1.7], [1.9, 7.4, -2.4]]]) limb([a, b], [0.13, 0.04]);
  if (dead) return;
  const G = [[0, 7.6, 0, 2.5], [2.5, 6.9, 0.6, 2.0], [-2.6, 7.2, -0.8, 2.1], [0.7, 7.9, -2.2, 1.9], [-1.0, 7.4, 2.3, 1.9], [3.7, 6.2, -0.7, 1.35], [-3.9, 6.4, 0.5, 1.35], [1.6, 6.3, 2.2, 1.4], [-1.7, 6.3, -2.6, 1.4], [0.4, 9.3, 0.2, 1.6]];
  B.solid(-3.0, 3.0, 7.3, 10.6, -3.0, 3.0);
  G.forEach(([x, y, z, r], i) => B.blob(x, y + 1.5, z, r, M.leaf, { seg: 13, seed: i, tint: 0.92 + 0.16 * rnd(i, 4), rough: 0.22, low: 0.5 }));
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.1 + rnd(i, 1) * 2.6, y = 4.9 + rnd(i, 2) * 0.9; B.sheet([Math.sin(a) * r - 0.045, y - 0.55 - rnd(i) * 0.4, Math.cos(a) * r], [Math.sin(a) * r + 0.045, y - 0.55 - rnd(i) * 0.4, Math.cos(a) * r], [Math.sin(a) * r + 0.045, y + 0.6, Math.cos(a) * r], [Math.sin(a) * r - 0.045, y + 0.6, Math.cos(a) * r], [Math.sin(a), 0, Math.cos(a)], M.red, { both: true }); }
}

/** a round tree, a small one, for gardens and fields */
export function tree(B, x, z, { h = 3.4, r = 1.35, mat = M.leaf, seed = 1, dead = false, tint = 1, y = 0 } = {}) {
  B.in(x, z, rnd(seed, 1) * 360, y, () => {
    B.tube([[0, -0.3, 0], [0.05, h * 0.3, 0.03], [-0.04, h * 0.62, 0]], [0.17, 0.12, 0.09], M.bark); B.solid(-0.16, 0.16, -0.3, h * 0.6, -0.16, 0.16);
    for (const [a, k] of [[0.6, 0.9], [2.7, 0.8], [4.6, 1.0]]) B.tube([[0, h * 0.45, 0], [Math.sin(a) * r * 0.5, h * 0.72, Math.cos(a) * r * 0.5], [Math.sin(a) * r * 0.8 * k, h * (0.86 + 0.1 * k), Math.cos(a) * r * 0.8 * k]], [0.08, 0.05, 0.02], M.bark, { seg: 5 });
    if (dead) return;
    B.solid(-r * 0.78, r * 0.78, h * 0.62, h * 1.14, -r * 0.78, r * 0.78);
    B.blob(0, h * 0.92, 0, r, mat, { seg: 11, seed, tint, rough: 0.2 }); B.blob(r * 0.62, h * 0.78, r * 0.2, r * 0.62, mat, { seg: 9, seed: seed + 3, tint: tint * 0.95 }); B.blob(-r * 0.58, h * 0.74, -r * 0.3, r * 0.66, mat, { seg: 9, seed: seed + 5, tint: tint * 1.05 }); B.blob(-r * 0.1, h * 0.8, r * 0.62, r * 0.55, mat, { seg: 9, seed: seed + 7, tint });
  });
}

/** mountains all around, one behind the other */
export function hills(B, { r = 300, h = 60, n = 72, seed = 1, tint = 1, gap = null } = {}) {
  if (!B.geo) return;
  const m = B.mesh, rows = [[], []];
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), f = (k, p) => 0.5 + 0.5 * Math.sin(a * k + p + seed), y = h * (0.28 + 0.42 * f(3, 0.4) * f(5, 1.7) + 0.30 * f(11, 2.2) * f(7, 0.3) + 0.10 * f(23, 1)) * (gap ? 1 - 0.92 * smooth(gap[1], gap[1] * 0.4, Math.abs(((a - gap[0] + Math.PI * 3) % (Math.PI * 2)) - Math.PI)) : 1);
    rows[0].push(m.v(s * r, -4, c * r, -s, 0.3, -c, M.hill, tint, 0.8)); rows[1].push(m.v(s * r * 1.02, y, c * r * 1.02, -s, 0.8, -c, M.hill, tint, 1));
  }
  for (let i = 0; i < n; i++) m.q(rows[0][i + 1], rows[0][i], rows[1][i], rows[1][i + 1]);
}
