// A mason and a carpenter: walls with holes in them, tiled roofs, posts, stairs, bridges, foliage. Everything the
// village is made of comes from here, as it stood and as the lake left it. The same calls say what you bump into.
import { clamp, smooth } from '../gfx/math.js';

/** what things are made of; the colours are in draw.js, in this order */
export const M = {
  plaster: 0, old: 1, tile: 2, wood: 3, lacquer: 4, stone: 5, dark: 6, brick: 7, paper: 8, red: 9, yellow: 10, blue: 11, leaf: 12, earth: 13, metal: 14, glow: 15,
  white: 16, straw: 17, flag: 18, grass: 19, hill: 20, gold: 21, bark: 22, moss: 23, black: 24, pink: 25, reed: 26, plank: 27, skin: 28, water: 29, orange: 30, sign: 31,
};
const DEG = Math.PI / 180;

/** the same number for the same place, 0 to 1 */
export const rnd = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const n1 = (x, k) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return rnd(i, k) * (1 - u) + rnd(i + 1, k) * u; };

/** geometry: position (3 floats), normal (3 signed bytes), material, tint, shade, extra */
export class Mesh {
  constructor(n = 2048) { this.nv = 0; this.ni = 0; this.f = new Float32Array(n * 5); this.b = new Int8Array(this.f.buffer); this.u = new Uint8Array(this.f.buffer); this.idx = new Uint32Array(n * 3); this.lo = [1e9, 1e9, 1e9]; this.hi = [-1e9, -1e9, -1e9]; }
  v(x, y, z, nx, ny, nz, mat, tint, ao, ex = 0) {
    if ((this.nv + 1) * 5 > this.f.length) { const f = new Float32Array(this.f.length * 2); f.set(this.f); this.f = f; this.b = new Int8Array(f.buffer); this.u = new Uint8Array(f.buffer); }
    const o = this.nv * 5, q = this.nv * 20, l = Math.hypot(nx, ny, nz) || 1;
    this.f[o] = x; this.f[o + 1] = y; this.f[o + 2] = z;
    this.b[q + 12] = nx / l * 127; this.b[q + 13] = ny / l * 127; this.b[q + 14] = nz / l * 127;
    this.u[q + 16] = mat; this.u[q + 17] = clamp(tint * 128, 0, 255); this.u[q + 18] = clamp(ao) * 255; this.u[q + 19] = clamp(ex) * 255;
    if (x < this.lo[0]) this.lo[0] = x; if (y < this.lo[1]) this.lo[1] = y; if (z < this.lo[2]) this.lo[2] = z;
    if (x > this.hi[0]) this.hi[0] = x; if (y > this.hi[1]) this.hi[1] = y; if (z > this.hi[2]) this.hi[2] = z;
    return this.nv++;
  }
  t(a, b, c) { if (this.ni + 3 > this.idx.length) { const i = new Uint32Array(this.idx.length * 2); i.set(this.idx); this.idx = i; } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  q(a, b, c, d) { this.t(a, b, c); this.t(a, c, d); }
}

/** puts shapes somewhere: a position, a turn and a height, inside of each other if need be */
export class Builder {
  /** geo: false when only the walls matter */
  constructor({ geo = true } = {}) { this.geo = geo; this.mesh = geo ? new Mesh() : null; this.solids = []; this.x = 0; this.y = 0; this.z = 0; this.c = 1; this.s = 0; this.yaw = 0; this.id = ''; }
  in(x, z, turn, y, fn) {
    const k = [this.x, this.y, this.z, this.c, this.s, this.yaw], [X, , Z] = this.p(x, 0, z);
    this.x = X; this.z = Z; this.y += y; this.yaw += turn * DEG; this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw);
    fn(this);
    [this.x, this.y, this.z, this.c, this.s, this.yaw] = k;
    return this;
  }
  p(x, y, z) { return [this.x + x * this.c + z * this.s, this.y + y, this.z - x * this.s + z * this.c]; }
  v(x, y, z, nx, ny, nz, mat, tint = 1, ao = 1, ex = 0) { return this.mesh.v(this.x + x * this.c + z * this.s, this.y + y, this.z - x * this.s + z * this.c, nx * this.c + nz * this.s, ny, -nx * this.s + nz * this.c, mat, tint, ao, ex); }

  /** something to bump into or to stand on: a box in the place we are. ramp: [height at the near end (+z), at the far end (-z)] */
  solid(x0, x1, y0, y1, z0, z1, o = null) {
    const [X, , Z] = this.p((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const s = { x: X, z: Z, yaw: this.yaw, hw: Math.abs(x1 - x0) / 2, hd: Math.abs(z1 - z0) / 2, y0: this.y + y0, y1: this.y + y1, c: this.c, s: this.s, id: this.id, ...o };
    if (o?.ramp) s.ramp = o.ramp.map((h) => this.y + h);
    this.solids.push(s);
    return s;
  }

  /* shapes ------------------------------------------------------------------------------------ */
  /** a box with soft edges */
  box(x0, x1, y0, y1, z0, z1, mat, { tint = 1, ao = 1, low = null, bevel = null, solid = false, ex = 0, flat = false } = {}) {
    if (solid) this.solid(x0, x1, y0, y1, z0, z1);
    if (!this.geo) return;
    const b = flat ? 0 : Math.min(bevel ?? 0.028, (x1 - x0) * 0.24, (y1 - y0) * 0.24, (z1 - z0) * 0.24), at = [];
    const lo = low ?? ao, sh = (y) => (y > (y0 + y1) / 2 ? ao : lo);
    // four corners of each face, pulled in by the bevel; the edges between them are drawn with both normals
    const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], X = [x0, x1], Y = [y0, y1], Z = [z0, z1], id = {};
    F.forEach((n, f) => { for (let i = 0; i < 8; i++) { const c = [i & 1, i >> 1 & 1, i >> 2 & 1], a = n.findIndex((q) => q); if ((n[a] > 0) !== !!c[a]) continue; const p = [X[c[0]], Y[c[1]], Z[c[2]]].map((q, k) => (k === a ? q : q + (c[k] ? -b : b))); id[`${f}${i}`] = this.v(...p, ...n, mat, tint, sh(p[1]), ex); } });
    const g = (f, i) => id[`${f}${i}`], m = this.mesh;
    m.q(g(0, 1), g(0, 3), g(0, 7), g(0, 5)); m.q(g(1, 0), g(1, 4), g(1, 6), g(1, 2)); m.q(g(2, 2), g(2, 6), g(2, 7), g(2, 3)); m.q(g(3, 0), g(3, 1), g(3, 5), g(3, 4)); m.q(g(4, 4), g(4, 5), g(4, 7), g(4, 6)); m.q(g(5, 0), g(5, 2), g(5, 3), g(5, 1));
    if (!b) return at;
    const face = [[1, 0], [3, 2], [5, 4]];                      // the faces a corner touches, by axis and side
    for (let a = 0; a < 3; a++) for (let s = 0; s < 2; s++) for (let t = 0; t < 2; t++) {      // the twelve edges
      const u = (a + 1) % 3, w = (a + 2) % 3, i = (s << u) | (t << w), j = i | (1 << a), p = face[u][s], q = face[w][t];
      if ((s ^ t) === 0) m.q(g(p, i), g(p, j), g(q, j), g(q, i)); else m.q(g(p, i), g(q, i), g(q, j), g(p, j));
    }
    for (let i = 0; i < 8; i++) { const c = [i & 1, i >> 1 & 1, i >> 2 & 1], f = c.map((s, a) => face[a][s]), odd = (c[0] + c[1] + c[2]) & 1; if (odd) m.t(g(f[0], i), g(f[1], i), g(f[2], i)); else m.t(g(f[0], i), g(f[2], i), g(f[1], i)); }
    return at;
  }

  /** turned on a lathe: [[radius, height], …] from the bottom up */
  lathe(x, z, prof, mat, { seg = 10, tint = 1, ao = 1, low = null, ex = 0, squash = 1, turn = 0 } = {}) {
    if (!this.geo) return;
    const m = this.mesh, rows = prof.map(([r, y, mt], i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], dy = b[1] - a[1], dr = b[0] - a[0], f = prof.length > 1 ? i / (prof.length - 1) : 1, row = [];
      for (let k = 0; k <= seg; k++) { const t = k / seg * Math.PI * 2 + turn, s = Math.sin(t), c = Math.cos(t); row.push(this.v(x + s * r, y, z + c * r * squash, s * dy, -dr, c * dy, mt ?? mat, tint, low === null ? ao : low + (ao - low) * f, ex)); }
      return row;
    });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < seg; k++) m.q(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
  }
  cyl(x, z, y0, y1, r0, r1, mat, o = {}) {
    const e = Math.min(0.03, r1 * 0.3), f = Math.min(0.03, r0 * 0.3);
    this.lathe(x, z, [[0.001, y0], [r0 - f, y0], [r0, y0 + f], [r1, y1 - e], [r1 - e, y1], [0.001, y1]], mat, { seg: 9, ...o });
    if (o.solid) this.solid(x - r0 * 0.9, x + r0 * 0.9, y0, y1, z - r0 * 0.9, z + r0 * 0.9);
  }
  /** a rope, a branch, a rail: along points, with a radius for each */
  tube(pts, r, mat, { seg = 6, tint = 1, ao = 1, ex = 0 } = {}) {
    if (!this.geo) return;
    const m = this.mesh, R = (i) => (Array.isArray(r) ? r[Math.min(i, r.length - 1)] : r), rows = [];
    let up = [0, 1, 0.01];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
      d.forEach((_, k) => { d[k] /= l; });
      if (Math.abs(d[1]) > 0.98) up = [1, 0, 0.01];
      let s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const sl = Math.hypot(...s) || 1; s = s.map((q) => q / sl);
      const w = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]], row = [];
      for (let k = 0; k <= seg; k++) { const t = k / seg * Math.PI * 2, c = Math.cos(t), n = Math.sin(t), q = [s[0] * c + w[0] * n, s[1] * c + w[1] * n, s[2] * c + w[2] * n]; row.push(this.v(p[0] + q[0] * R(i), p[1] + q[1] * R(i), p[2] + q[2] * R(i), ...q, mat, tint, ao, ex)); }
      rows.push(row);
    });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < seg; k++) m.q(rows[i][k + 1], rows[i][k], rows[i + 1][k], rows[i + 1][k + 1]);
    for (const [row, s] of [[rows[0], 1], [rows[rows.length - 1], -1]]) for (let k = 1; k + 1 < seg; k++) if (s > 0) m.t(row[0], row[k], row[k + 1]); else m.t(row[0], row[k + 1], row[k]);
  }
  /** a lump of leaves, a rock, a heap */
  blob(x, y, z, r, mat, { seg = 9, tint = 1, rough = 0.16, flat = 0.86, ao = 1, low = 0.55, seed = 0 } = {}) {
    if (!this.geo) return;
    const m = this.mesh, rows = [], H = Math.max(5, Math.round(seg * 0.62));
    for (let i = 0; i <= H; i++) { const e = -Math.PI / 2 + i / H * Math.PI, row = []; for (let k = 0; k <= seg; k++) { const t = (k % seg) / seg * Math.PI * 2, a = [Math.cos(e) * Math.sin(t), Math.sin(e), Math.cos(e) * Math.cos(t)], q = 1 + rough * (Math.sin(a[0] * 5.1 + seed * 3.7 + a[1] * 2) + Math.sin(a[2] * 6.3 + seed * 1.9) + Math.sin(a[1] * 5.7 + a[0] * 3 + seed)) * 0.5; row.push(this.v(x + a[0] * r * q, y + a[1] * r * q * flat, z + a[2] * r * q, a[0], a[1] * 1.1, a[2], mat, tint * (0.93 + 0.14 * rnd(i, k % seg, seed)), low + (ao - low) * smooth(-0.9, 0.6, a[1]))); } rows.push(row); }
    for (let i = 0; i < H; i++) for (let k = 0; k < seg; k++) m.q(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
  }
  /** a flat piece facing one way */
  sheet(a, b, c, d, n, mat, o = {}) { if (!this.geo) return; const { tint = 1, ao = 1, ex = 0 } = o, q = [a, b, c, d].map((p, i) => this.v(...p, ...n, mat, tint, Array.isArray(ao) ? ao[i] : ao, ex)); this.mesh.q(...q); if (o.both) { const w = [a, d, c, b].map((p) => this.v(...p, -n[0], -n[1], -n[2], mat, tint, Array.isArray(ao) ? ao[0] : ao * 0.8, ex)); this.mesh.q(...w); } }

  /* walls --------------------------------------------------------------------------------------- */
  /** a wall from (x0, z0) to (x1, z1). holes: [{ at, w, lo, hi }] measured along it. top: a number, or a function of the
      distance along it, for the ones the water has been at. bare: what shows where it is broken */
  wall(x0, z0, x1, z1, lo, hi, { t = 0.24, holes = [], top = null, mat = M.plaster, inside = mat, bare = M.brick, tint = 1, solid = true, step = 0.42, eave = 0, foot = 0.7 } = {}) {
    const L = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(-(z1 - z0), x1 - x0) / DEG;
    this.in(x0, z0, turn, 0, () => {
      const us = new Set([0, L]);
      for (const h of holes) { us.add(clamp(h.at - h.w / 2, 0, L)); us.add(clamp(h.at + h.w / 2, 0, L)); }
      if (top) { const n = Math.max(1, Math.round(L / step)); for (let i = 1; i < n; i++) us.add(i * L / n); }
      const U = [...us].sort((a, b) => a - b).filter((u, i, a) => !i || u - a[i - 1] > 1e-3), cols = [];
      for (let i = 0; i + 1 < U.length; i++) {
        const u = (U[i] + U[i + 1]) / 2, h = top ? Math.min(hi, Math.round(top(u) / 0.2) * 0.2) : hi;
        let parts = h > lo + 0.05 ? [[lo, h]] : [];
        for (const q of holes) if (u > q.at - q.w / 2 && u < q.at + q.w / 2) parts = parts.flatMap(([a, b]) => [[a, Math.min(b, q.lo)], [Math.max(a, q.hi), b]].filter(([c, d]) => d - c > 0.02));
        cols.push({ a: U[i], b: U[i + 1], parts, broken: h < hi - 0.01, h });
      }
      if (solid) for (let i = 0; i < cols.length; i++) {        // neighbours that are alike make one box
        let j = i; const key = JSON.stringify(cols[i].parts);
        while (j + 1 < cols.length && JSON.stringify(cols[j + 1].parts) === key) j++;
        for (const [a, b] of cols[i].parts) this.solid(cols[i].a, cols[j].b, a, b, -t / 2, t / 2);
        i = j;
      }
      if (!this.geo) return;
      const h = t / 2, sh = (y, out) => (0.62 + 0.38 * smooth(lo - 0.1, lo + foot, y)) * (eave ? 1 - 0.42 * smooth(eave - 1.1, eave, y) : 1) * (out ? 1 : 0.80);
      cols.forEach((c, i) => {
        const near = (j) => cols[j]?.parts || [];
        for (const [a, b] of c.parts) {
          const cuts = [a]; for (const k of [lo + 0.28, lo + foot, eave ? eave - 0.55 : 0]) if (k > a + 0.05 && k < b - 0.05) cuts.push(k);
          if (c.broken && b === c.h && b - a > 0.5) cuts.push(b - 0.22 - 0.3 * rnd(c.a, lo, 3));
          cuts.push(b); cuts.sort((p, q) => p - q);
          for (let k = 0; k + 1 < cuts.length; k++) {
            const p = cuts[k], q = cuts[k + 1], raw = c.broken && k === cuts.length - 2, tn = tint * (0.97 + 0.05 * rnd(i, k, L));
            for (const s of [1, -1]) { const mt = raw ? bare : s > 0 ? mat : inside, A = [s > 0 ? c.a : c.b, p, s * h], B = [s > 0 ? c.b : c.a, p, s * h]; this.sheet(A, B, [B[0], q, s * h], [A[0], q, s * h], [0, 0, s], mt, { tint: tn, ao: [sh(p, s > 0), sh(p, s > 0), sh(q, s > 0), sh(q, s > 0)] }); }
          }
          if (c.broken && b === c.h && rnd(c.a + x0, z0, 17) < 0.20) { const gx = (c.a + c.b) / 2, n = 3 + Math.floor(rnd(c.a, z0, 5) * 3); for (let g = 0; g < n; g++) { const r = (g / n - 0.4) * 0.34, hh = 0.16 + 0.26 * rnd(c.a, g, 7), ln = (rnd(g, c.a, 9) - 0.5) * 0.3; this.sheet([gx + r - 0.018, b, 0], [gx + r + 0.018, b, 0], [gx + r + ln + 0.004, b + hh, 0.03], [gx + r + ln - 0.004, b + hh, 0.03], [0, 0.5, 0.8], M.moss, { both: true, tint: 1.1 + 0.3 * rnd(g, c.b) }); } }      // grass takes the first chance it gets
          const m2 = c.broken ? bare : mat;
          this.sheet([c.a, b, h], [c.b, b, h], [c.b, b, -h], [c.a, b, -h], [0, 1, 0], m2, { tint, ao: 0.95 });
          if (a > lo + 0.01) this.sheet([c.a, a, -h], [c.b, a, -h], [c.b, a, h], [c.a, a, h], [0, -1, 0], mat, { tint, ao: 0.5 });
          for (const [j, u, s] of [[i - 1, c.a, -1], [i + 1, c.b, 1]]) {            // the ends, as far as nobody stands next to them
            let open = [[a, b]];
            for (const [p, q] of near(j)) open = open.flatMap(([e, f]) => [[e, Math.min(f, p)], [Math.max(e, q), f]].filter(([g, k]) => k - g > 0.01));
            for (const [e, f] of open) this.sheet([u, e, s * h], [u, e, -s * h], [u, f, -s * h], [u, f, s * h], [s, 0, 0], c.broken ? bare : mat, { tint, ao: [sh(e, true) * 0.9, sh(e, true) * 0.9, sh(f, true) * 0.9, sh(f, true) * 0.9] });
          }
        }
      });
    });
  }

  /** a window with paper in it, standing in a wall that runs along x */
  window(x, y, z, w, h, { open = 0, lit = 1, bars = 3, mat = M.lacquer, back = true } = {}) {
    if (!this.geo) return;
    const f = 0.055, d = 0.05;
    this.box(x - w / 2, x + w / 2, y, y + f * 1.3, z - d, z + d, mat); this.box(x - w / 2, x + w / 2, y + h - f, y + h, z - d, z + d, mat);
    this.box(x - w / 2, x - w / 2 + f, y, y + h, z - d, z + d, mat); this.box(x + w / 2 - f, x + w / 2, y, y + h, z - d, z + d, mat);
    if (open > 0.5) return;
    this.box(x - 0.022, x + 0.022, y, y + h, z - d * 0.8, z + d * 0.8, mat, { flat: true });
    for (let i = 1; i < bars + 1; i++) this.box(x - w / 2 + f, x + w / 2 - f, y + h * i / (bars + 1) - 0.014, y + h * i / (bars + 1) + 0.014, z - 0.022, z + 0.030, mat, { flat: true });
    for (const s of [-1, 1]) for (let i = 1; i < 3; i++) this.box(x + s * w * 0.5 * i / 3 - 0.012, x + s * w * 0.5 * i / 3 + 0.012, y + f, y + h - f, z - 0.02, z + 0.028, mat, { flat: true });
    this.sheet([x - w / 2 + f, y + f, z], [x + w / 2 - f, y + f, z], [x + w / 2 - f, y + h - f, z], [x - w / 2 + f, y + h - f, z], [0, 0, 1], M.paper, { ex: lit, ao: 0.85, both: back });
  }
  /** boards next to each other: a door, a shop front that is shut, a crate */
  boards(x0, x1, y0, y1, z, mat = M.wood, { n = Math.max(2, Math.round((x1 - x0) / 0.27)), d = 0.03, gap = 0.012, seed = 0, tint = 1 } = {}) {
    if (!this.geo) return;
    for (let i = 0; i < n; i++) this.box(x0 + (x1 - x0) * i / n + gap / 2, x0 + (x1 - x0) * (i + 1) / n - gap / 2, y0, y1, z - d, z + d, mat, { tint: tint * (0.86 + 0.26 * rnd(i, seed, x0)), low: 0.72, bevel: 0.012 });
  }
  /** a railing along x */
  rail(x0, x1, y, z, { h = 0.92, mat = M.wood, gap = 0.22, solid = true } = {}) {
    if (solid) this.solid(x0, x1, y, y + h, z - 0.05, z + 0.05);
    if (!this.geo) return;
    this.box(x0, x1, y + h - 0.07, y + h, z - 0.05, z + 0.05, mat); this.box(x0, x1, y + 0.08, y + 0.14, z - 0.03, z + 0.03, mat);
    const n = Math.max(1, Math.round((x1 - x0) / gap));
    for (let i = 0; i <= n; i++) { const big = i % 5 === 0 || i === n, u = x0 + 0.04 + (x1 - x0 - 0.08) * i / n, r = big ? 0.045 : 0.018; this.box(u - r, u + r, y, y + h - (big ? -0.05 : 0.06), z - r, z + r, mat, { flat: !big }); }
  }
  /** steps going up towards -z, with a slope under them for the feet */
  steps(x0, x1, z0, z1, y0, y1, mat = M.stone, { n = Math.max(1, Math.round((y1 - y0) / 0.17)), solid = true, open = false, tint = 1 } = {}) {
    if (solid) this.solid(x0, x1, y0 - 0.4, y1, z1, z0, { ramp: [y0, y1] });
    if (!this.geo) return;
    for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, y = y0 + (y1 - y0) * (i + 1) / n; this.box(x0, x1, open ? y - 0.06 : y0 - 0.02, y, b, a + 0.03, mat, { tint: tint * (0.95 + 0.1 * rnd(i, x0)), low: 0.7, bevel: 0.02 }); }
    if (open) for (const x of [x0 + 0.03, x1 - 0.03]) this.tube([[x, y0, z0], [x, y1, z1]], 0.05, mat, { seg: 4 });
  }

  /* roofs --------------------------------------------------------------------------------------------- */
  /** rows of round tiles down one side: ridge at z = 0, eave at z = reach (either sign) */
  slope(x0, x1, y1, y0, reach, { sag = 0.10, row = 0.30, mat = M.tile, tint = 1, cut = null, under = M.wood, lip = 0.16 } = {}) {
    if (!this.geo) return;
    const m = this.mesh, n = Math.max(2, Math.round((x1 - x0) / row)), S = [0, 0.2, 0.42, 0.64, 0.84, 1], s = Math.sign(reach), k = [0, 0.18, 0.5, 0.82], up = [0, 0.040, 0.062, 0.040], lean = [-0.9, -0.55, 0, 0.55];
    const yAt = (t) => y1 + (y0 - y1) * t - sag * Math.sin(Math.PI * t) + lip * Math.max(0, t - 0.72) ** 1.5, len = Math.hypot(y1 - y0, reach), rows = [];
    for (const t of S) {
      const e = 0.01, dy = (yAt(Math.min(1, t + e)) - yAt(Math.max(0, t - e))) / (Math.min(1, t + e) - Math.max(0, t - e)), nz = -dy * s / len, ny = Math.abs(reach) / len, r = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j < (i === n ? 1 : 4); j++) r.push(this.v(x0 + (x1 - x0) * (i + k[j]) / n, yAt(t) + up[j], reach * t, lean[j] * 0.75, ny, nz, mat, tint * (0.90 + 0.2 * rnd(i, Math.floor(t * 5), x0 + y0)), j === 0 ? 0.62 : 1));
      rows.push(r);
    }
    const gone = (i, a) => cut && cut((x0 + (x1 - x0) * (Math.floor(i / 4) + 0.5) / n), a / 5);
    for (let a = 0; a + 1 < S.length; a++) for (let i = 0; i + 1 < rows[0].length; i++) { if (gone(i, a)) continue; const [p, q, u, w] = [rows[a][i], rows[a][i + 1], rows[a + 1][i + 1], rows[a + 1][i]]; if (s > 0) m.q(w, u, q, p); else m.q(p, q, u, w); }
    // the ends of the tiles, and the boards they lie on
    for (let i = 0; i < n; i++) { if (gone(i * 4, 4)) continue; const x = x0 + (x1 - x0) * (i + 0.5) / n; this.box(x - 0.075, x + 0.075, yAt(1) - 0.055, yAt(1) + 0.055, reach - 0.03, reach + 0.03, mat, { tint: tint * 1.08, bevel: 0.03 }); }
    if (under !== null) for (let a = 0; a + 1 < S.length; a++) { if (gone(n * 2, a)) continue; const A = [x0 + 0.05, yAt(S[a]) - 0.05, reach * S[a]], B = [x1 - 0.05, yAt(S[a + 1]) - 0.05, reach * S[a + 1]], q = [[A[0], A[1], A[2]], [B[0], A[1], A[2]], [B[0], B[1], B[2]], [A[0], B[1], B[2]]]; this.sheet(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), [0, -1, 0], under, { ao: a > 3 ? 0.55 : 0.42 }); }
  }
  ridge(x0, x1, y, { mat = M.tile, curl = 0.42 } = {}) {
    if (!this.geo) return;
    this.box(x0, x1, y - 0.06, y + 0.13, -0.11, 0.11, mat, { tint: 0.95 }); this.box(x0 - 0.02, x1 + 0.02, y + 0.12, y + 0.20, -0.075, 0.075, mat, { tint: 1.15 });
    for (const [x, s] of [[x0, -1], [x1, 1]]) if (curl) this.tube([[x - s * 0.35, y + 0.14, 0], [x, y + 0.18, 0], [x + s * 0.22, y + 0.30, 0], [x + s * 0.30, y + 0.14 + curl, 0]], [0.09, 0.09, 0.07, 0.03], mat, { tint: 1.1 });
  }
  /** a whole roof over a house that is w wide and d deep */
  roof(w, d, eave, rise, { over = 0.62, side = 0.3, cut = null, tint = 1, curl = 0.42, mat = M.tile, hip = false } = {}) {
    const x0 = -w / 2 - side, x1 = w / 2 + side, y1 = eave + rise, k = (d / 2 + over) / (d / 2), y0 = y1 - rise * k;
    for (const s of [1, -1]) this.slope(x0, x1, y1, y0, s * (d / 2 + over), { cut: cut && ((x, t) => cut(x, t, s)), tint, mat });
    if (!cut) this.ridge(x0, x1, y1 + 0.05, { mat, curl: hip ? 0 : curl });
    // for feet: two slopes, gentle enough to walk on
    if (!cut) for (const s of [1, -1]) this.in(0, 0, s > 0 ? 0 : 180, 0, () => this.solid(x0, x1, y0 - 0.3, y1, 0, d / 2 + over, { ramp: [y0 + 0.03, y1 + 0.03], roof: true }));
  }
  /** the stepped gable that keeps a fire from jumping to the next house */
  gable(x, d, eave, rise, { t = 0.26, up = 0.46, mat = M.plaster, top = null, lo = 0, holes = [], over = 0.34 } = {}) {
    const E = d / 2 + over, y = (z) => eave + rise * (1 - Math.min(1, Math.abs(z) / (d / 2))), zs = [0.20, 0.36, 0.52].map((k) => Math.min(E, k * d / 0.52 * (E / d))), H = [y(0) + up, y(zs[0] * 0.9) + up, y(zs[1] * 0.96) + up];
    const at = (z) => { const a = Math.abs(z); return a < zs[0] ? H[0] : a < zs[1] ? H[1] : H[2]; };
    const cuts = [-E, -zs[1], -zs[0], zs[0], zs[1], E];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1], h = at((a + b) / 2), hs = holes.filter((q) => q.at > a && q.at < b).map((q) => ({ ...q, at: b - q.at }));
      this.wall(x, b, x, a, lo, h, { t, mat, holes: hs, top: top && ((u) => top(b - u)), solid: true });
      if (top || !this.geo) continue;
      const c = t / 2 + 0.17, A = a - (i <= 2 && i > 0 ? 0 : 0.10) - (i === 0 ? 0.1 : 0), B = b + (i >= 2 && i < 4 ? 0 : 0.10) + (i === 4 ? 0.1 : 0);
      this.box(x - c, x + c, h, h + 0.09, A - 0.05, B + 0.05, M.tile, { tint: 0.92 }); this.box(x - 0.1, x + 0.1, h + 0.08, h + 0.20, A, B, M.tile, { tint: 1.1, bevel: 0.05 });
      if (i <= 2) this.tube([[x, h + 0.10, A + 0.24], [x, h + 0.14, A], [x, h + 0.26, A - 0.17], [x, h + 0.40, A - 0.20]], [0.09, 0.09, 0.07, 0.03], M.tile, { tint: 1.05 });
      if (i >= 2) this.tube([[x, h + 0.10, B - 0.24], [x, h + 0.14, B], [x, h + 0.26, B + 0.17], [x, h + 0.40, B + 0.20]], [0.09, 0.09, 0.07, 0.03], M.tile, { tint: 1.05 });
    }
  }
}

/** how much of a wall the lake has left: a ragged line between lo and hi */
export const ragged = (seed, lo, hi, scale = 0.55) => (u) => lo + (hi - lo) * clamp(n1(u * scale, seed) * 0.75 + n1(u * scale * 2.7, seed + 9) * 0.35);
