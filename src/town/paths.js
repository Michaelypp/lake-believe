// Getting people from one place to the next: corners of the village, the ways between them, and timetables.
import { clamp } from '../gfx/math.js';

export const DAY = 192, HOUR = 12;                        // a day from six in the morning to ten at night, in seconds
export const at = (h) => (h - 6) * HOUR;
export const clock = (tau) => { const m = Math.round((tau / HOUR + 6) * 60 / 5) * 5; return [Math.floor(m / 60), m % 60]; };

export const N = {
  road: [0, 66], gateS: [0, 55], gate: [0, 50], s44: [0, 44], s38: [0, 38], s33: [0, 33], s28: [0, 28], s23: [0, 23], s20: [0, 20.4], s15: [0, 15], s10: [0, 10], c: [0, 7],
  bS: [0, 5.3], bT: [0, 0], bN: [0, -5.3], n: [0, -7], q0: [0, -11], q1: [0, -17], q2: [0, -24], qW: [-6.4, -13], qW2: [-9.6, -20], qE: [6.4, -13], qE2: [9.6, -21.6], tentS: [8.4, -22.6], treeE: [-4.3, -20.3],
  w1: [-9, 6.4], w2: [-18, 6.4], w3: [-27, 6.4], w4: [-37, 6.4], e1: [9, 6.0], e2: [18, 6.0], e3: [29, 6.2], e4: [40, 6.2], wharf: [50, 6.4],
  m1: [-10, -6.6], m2: [-20, -6.6], m3: [-29, -6.6], hg: [-34, -7.4], far: [-44, -6.6], hi: [-34, -11.4], hd: [-34, -16.6], hin: [-34, -19.4],
  o1: [10, -6.6], o2: [20, -6.6], o3: [30, -6.6], sg: [38, -7.6], si: [38, -11.6], sy: [38, -17.4], sd: [38, -21.4],
  la: [12.6, -30.4], lb: [16, -33.4], lc: [25, -34.6], tw: [25, -40.6], stW: [-7.4, -32.4], stN: [-7.2, -39.6], stB: [0, -40.4],
  aw: [-8.6, 20.6], aw2: [-20, 20.6], aw3: [-31, 20.6], ae: [9, 19.5], ae2: [20, 19.5], ae3: [32, 19.5],
};
const E = `road gateS gate s44 s38 s33 s28 s23 s20 s15 s10 c bS bT bN n q0 q1 q2|c w1 w2 w3 w4|c e1 e2 e3 e4 wharf|n m1 m2 m3 hg far|hg hi hd hin|n o1 o2 o3 sg si sy sd|q0 qW treeE|qW qW2 stW stN stB|q1 treeE|q0 qE tentS qE2|q1 tentS|q2 tentS|q2 stW|tentS la lb lc tw|q2 la|s20 aw aw2 aw3|s20 ae ae2 ae3`;
const near = {};
for (const row of E.split('|')) { const a = row.split(' '); for (let i = 0; i + 1 < a.length; i++) { (near[a[i]] ||= []).push(a[i + 1]); (near[a[i + 1]] ||= []).push(a[i]); } }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const known = {};
/** the shortest way between two corners */
export function route(a, b) {
  const k = `${a}>${b}`;
  if (known[k]) return known[k];
  const d = { [a]: 0 }, from = {}, open = new Set([a]);
  while (open.size) { let u = null; for (const q of open) if (u === null || d[q] < d[u]) u = q; open.delete(u); if (u === b) break; for (const v of near[u] || []) { const l = d[u] + far(N[u], N[v]); if (d[v] === undefined || l < d[v]) { d[v] = l; from[v] = u; open.add(v); } } }
  const out = [b]; while (out[0] !== a) { if (!from[out[0]]) throw new Error(`no way from ${a} to ${b}`); out.unshift(from[out[0]]); }
  return (known[k] = out);
}
/** things to look at that nobody walks to */
export const MARKS = { table: [-33.6, -13.3] };      // the same as TABLE in map.js
const spot = (p) => (typeof p === 'string' ? N[p] || MARKS[p] : p);
const corner = (p) => { if (typeof p === 'string') return p; let best = null; for (const k in N) if (best === null || far(N[k], p) < far(N[best], p)) best = k; return best; };

/** a timetable: [[hour, place, { look, via, … }], …]. Twice the same place means waiting there. ground(x, z, y): how high the floor is */
export function timetable(keys, floor, { hop = 0.07, side = 0, slow = 0.26 } = {}) {
  const ground = (x, z, y) => { const g = floor(x, z, y); return g > -100 ? g : floor(x, z, 6); };      // the road down from the hill starts higher up
  const legs = [], K = keys.map(([h, p, o = {}]) => ({ t: at(h), p, xz: spot(p), o }));
  for (let i = 0; i < K.length; i++) {
    const a = K[i], b = K[i + 1];
    const y0 = a.o.y ?? ground(a.xz[0], a.xz[1], a.y ?? 1.2);
    a.y = y0;
    if (!b) { legs.push({ t0: a.t, t1: 1e9, stay: [a.xz[0], y0, a.xz[1]], o: a.o }); break; }
    if (far(a.xz, b.xz) < 0.05 && !b.o.via) { legs.push({ t0: a.t, t1: b.t, stay: [a.xz[0], y0, a.xz[1]], o: { ...a.o, do: a.o.do ?? b.o.do } }); b.y = b.o.y ?? y0; continue; }
    // the corners in between, unless we are told exactly how
    let pts;
    if (b.o.via) pts = [a.xz, ...b.o.via, b.xz]; else {
      const r = route(corner(a.p), corner(b.p)).map((k) => N[k]);
      pts = [a.xz, ...r, b.xz];
      // no detour to a corner that lies behind us
      for (const e of [0, 1]) { if (e) pts.reverse(); while (pts.length > 2 && ((pts[1][0] - pts[0][0]) * (pts[2][0] - pts[1][0]) + (pts[1][1] - pts[0][1]) * (pts[2][1] - pts[1][1]) < 0 || far(pts[0], pts[1]) < 0.4)) pts.splice(1, 1); if (e) pts.reverse(); }
    }
    // cut into short steps, each with its height
    const step = [], S = [0]; let y = y0;
    for (let j = 0; j + 1 < pts.length; j++) { const p = pts[j], q = pts[j + 1], n = Math.max(1, Math.ceil(far(p, q) / 0.4)); for (let k = j ? 1 : 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n; if (p[2] !== undefined || q[2] !== undefined) y = (p[2] ?? y) + ((q[2] ?? p[2] ?? y) - (p[2] ?? y)) * k / n; else { const g = ground(x, z, y); if (g > -100) y = g; } step.push([x, y, z]); } }
    for (let j = 1; j < step.length; j++) S.push(S[j - 1] + Math.hypot(step[j][0] - step[j - 1][0], step[j][1] - step[j - 1][1], step[j][2] - step[j - 1][2]));
    if (side) for (let j = 0; j < step.length; j++) { const p = step[Math.max(0, j - 1)], q = step[Math.min(step.length - 1, j + 1)], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, w = side * clamp(Math.min(S[j], S[S.length - 1] - S[j]) / 2); step[j] = [step[j][0] + (q[2] - p[2]) / l * -w, step[j][1], step[j][2] + (q[0] - p[0]) / l * w]; }
    b.y = b.o.y ?? step[step.length - 1][1];
    legs.push({ t0: a.t, t1: b.t, step, S, len: S[S.length - 1], o: b.o, from: a.o });
  }
  const raw = (t) => {
    let l = legs[0]; for (const q of legs) if (q.t0 <= t) l = q; else break;
    if (l.o.gone && (l.stay || l.from?.gone)) return { hide: true };      // between two places where nobody sees them, too
    if (l.stay) { const [x, y, z] = l.stay, q = l.o.look, yaw = q === undefined ? 0 : typeof q === 'number' ? q * Math.PI / 180 : Math.atan2(spot(q)[0] - x, spot(q)[1] - z); return { x, y, z, yaw, do: l.o.do, mesh: l.o.mesh, still: true }; }
    const u = clamp((t - l.t0) / Math.max(0.01, l.t1 - l.t0)), s = u * l.len; let i = 1; while (i < l.S.length - 1 && l.S[i] < s) i++;
    const a = l.step[i - 1], b = l.step[i], k = clamp((s - l.S[i - 1]) / Math.max(1e-6, l.S[i] - l.S[i - 1])), v = l.len / Math.max(0.01, l.t1 - l.t0);
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k + (l.o.glide ? 0 : hop * Math.abs(Math.sin(s * 2.6))), z: a[2] + (b[2] - a[2]) * k, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), roll: l.o.glide ? 0 : 0.06 * Math.sin(s * 2.6), walk: v, do: l.o.on };
  };
  // nobody turns round in no time: the direction is the mean of a short while before and after
  const f = (t) => {
    const p = raw(t); if (p.hide) return p; const a = raw(t - slow), b = raw(t + slow); if (a.hide || b.hide || Math.abs(turn(b.yaw - a.yaw)) + Math.abs(turn(p.yaw - a.yaw)) < 0.03) return p;
    let sum = 0, y = a.yaw; for (let i = 0; i < 9; i++) { const q = raw(t + slow * (i / 4 - 1)); if (!q.hide) y += turn(q.yaw - y); sum += y; } p.yaw = sum / 9; return p;
  };
  f.legs = legs;
  return f;
}
const turn = (a) => { const q = a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2)); return q <= -Math.PI + 1e-6 ? Math.PI : q; };
