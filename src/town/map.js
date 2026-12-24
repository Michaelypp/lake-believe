// The village of Huli, 湖里: where everything stands, then and now. x runs east, z runs south; the canal lies along z = 0.
import { ROOMS, LEFT } from './rooms.js';
import { YARDS } from './yards.js';
import { Builder, Mesh, M, rnd, ragged } from './kit.js';
import { house, arch, bridge, camphor, tree, hills, sign, lantern, SOIL, LANE, FLOOR } from './houses.js';
import { P } from './props.js';
import { country } from './country.js';
import { today, roadside, T } from './today.js';

export const WATER = { now: 0.735, then: 0.06 };          // how high the lake stands: over the paving by a finger, and far below the edge of the canal
export const BRIDGE = { L: 10.6, wide: 3.6, top: 2.7, base: LANE, gap: [-2.4, 2.2] };
export const TREE = [-6.8, -21.5], TOWER = [25, -44], STAGE = [0, -35], HOME = [-34, -21], WELL = [7.4, -19.5], JAR = [-30.5, -14.2];
/** the table in the yard, and the four stone seats around it. Hers is the one with its back to the gate */
/** Grandma's chair, by the gate */
export const SHE = [-1.75, 73.9];
export const TABLE = [-33.6, -13.3], SEATS = [[-33.6, -12.32], [-34.58, -13.3], [-33.6, -14.28], [-32.62, -13.3]];
/** her gate: shut since sixty years, and barred from the inside */
/** where she buried the core */
export const PEAR = [-37.3, -13.0];
export const GATE = { x: -34, z: -9.55, w: 0.73, y: LANE - 0.08 };
/** the second post on the north side of the bridge. Its head comes off */
export const POST = { x: 1.67, z: -3.22, y: 2.36 };
/** the rope from the tree to the tower: two ends, and how high */
export const ROPE = { a: [-5.4, -22.3], b: [22.2, -41.6], y0: LANE + 5.25, y1: LANE + 6.35 };

const door = { lo: 0, hi: 2.2, kind: 'door' }, win = (at, w = 0.8) => ({ at, w, lo: 1.1, hi: 1.95 });
const shelves = (kind, at = 0) => (B, r) => { for (let i = 0; i < 3; i++) B.in(r.x0 + 1.3 + i * (r.x1 - r.x0 - 2.6) / 2, r.z0 + 0.42, 0, r.y, () => P.shelf(B, 1.7, 1.9, i + at, kind)); };

/** the houses. now: what the lake has left */
export const HOUSES = [
  // Old Street, west side, from the gate to the canal
  { id: 'coop', board: '供销社', x: -6.3, z: 42.6, turn: 90, w: 8.4, d: 6.8, floors: 2, front: 'shop', bays: 'cdo', seed: 3, fill: shelves('jars', 1), now: { back: [2.4, 5.2], west: [1.9, 5.0], east: 'whole', roof: 'bones', slab: [[-4, -1.4, -3.2, 0.6]] } },
  { id: 'rice', board: '米铺', x: -6.2, z: 34.2, turn: 90, w: 7.4, d: 6.6, floors: 1, front: 'shop', bays: 'occ', seed: 5, fill: (B, r) => { for (let i = 0; i < 4; i++) B.in(r.x0 + 1.2 + i * 1.6, r.z0 + 1.0 + (i % 2) * 0.5, i * 20, r.y, () => P.sacks(B, 6)); }, now: { back: [1.9, 2.8], west: [1.8, 2.6], east: [1.8, 2.2], heap: 1.2 } },
  { id: 'tailor', board: '裁缝', x: -6.2, z: 26.6, turn: 90, w: 7.0, d: 6.6, floors: 2, front: 'shop', bays: 'wdw', seed: 8, fill: shelves('cloth', 5), now: { back: [2.0, 3.6], west: 'whole', east: [1.9, 3.0] } },
  { id: 'tea', board: '茶馆', x: -6.9, z: 13.8, turn: 90, w: 10.4, d: 7.8, floors: 2, front: 'open', balcony: true, exit: 2, seed: 11, back: [{ at: 1.6, w: 1.2, ...door }], fill: (B, r) => { for (const [x, z] of [[-3.0, 1.4], [0.2, 1.7], [3.4, 1.3], [0.4, -1.4], [3.6, -1.6]]) B.in(x, z, x * 12, r.y, () => { P.table(B); P.teaset(B); }); B.in(-1.8, -2.9, 0, r.y, () => P.counter(B, 2.2)); for (const [x, z] of [[1.6, 0.6], [3.6, -0.4]]) B.in(x, z, 20, r.up, () => { P.table(B); P.teaset(B); }); }, now: { back: [2.8, 5.0], west: 'whole', east: 'whole', roof: 'part', slab: [[-5.1, 5.1, -0.6, 3.7], [1.4, 5.1, -3.8, -0.6]], heap: 0.3 } },
  // east side
  { id: 'inn', board: '客栈', x: 6.4, z: 42.2, turn: -90, w: 8.8, d: 7.0, floors: 2, front: 'door', seed: 14, now: { back: [1.9, 3.0], west: 'whole', east: [1.8, 3.8], front: [1.6, 4.6], frame: true } },
  { id: 'herbs', board: '药铺', x: 6.2, z: 33.0, turn: -90, w: 7.8, d: 6.6, floors: 1, front: 'shop', bays: 'cwc', seed: 17, fill: shelves('drawers', 2), now: { back: [1.8, 2.8], west: [1.8, 2.4], east: 'whole', roof: 'bones' } },
  { id: 'photo', board: '照相', x: 6.4, z: 24.4, turn: -90, w: 7.6, d: 7.0, floors: 2, front: 'door', eyes: [-2.5, 2.5], seed: 20, stairs: false, fill: studio, now: { back: [2.0, 4.6], west: [1.8, 3.6], east: 'whole', front: [1.8, 3.2], frame: true, roof: 'bones', heap: 0.12 } },
  { id: 'noodles', board: '面馆', x: 6.3, z: 12.8, turn: -90, w: 8.0, d: 6.8, floors: 1, front: 'open', seed: 23, fill: (B, r) => { for (const [x, z] of [[-2.4, 1.2], [0.6, 1.5], [2.6, 0.4]]) B.in(x, z, x * 9, r.y, () => P.table(B)); B.in(-0.6, -2.0, 0, r.y, () => { P.counter(B, 3); B.lathe(-0.8, 0, [[0.30, 0.95], [0.42, 1.22], [0.40, 1.22], [0.05, 1.02]], M.metal, { seg: 12 }); B.lathe(0.5, 0, [[0.34, 0.95], [0.34, 1.35], [0.28, 1.35], [0.26, 1.2]], M.metal, { seg: 12 }); }); }, now: { back: [0.8, 2.6], west: [0.6, 2.0], east: [1.0, 3.0], heap: 0.9 } },
  // behind them
  { id: 'w1', x: -18.5, z: 41, turn: 180, w: 9, d: 7, floors: 1, front: 'door', seed: 26, now: { west: 'whole' } }, { id: 'w2', x: -18, z: 29.6, turn: 90, w: 8.6, d: 7, floors: 2, front: 'door', seed: 29, now: { east: 'whole', back: [2.0, 4.4] } }, { id: 'w6', x: -34, z: 44, turn: 90, w: 9, d: 7, floors: 1, front: 'door', seed: 31, now: { west: 'whole' } },
  { id: 'w3', x: -20, z: 13.6, turn: 180, w: 10, d: 7.0, floors: 2, front: 'door', seed: 32, back: [win(-2), win(2)], now: { west: 'whole', east: 'whole', back: [1.4, 4.4], roof: 'bones' } }, { id: 'w4', board: '豆腐', x: -33, z: 13.2, turn: 180, w: 9, d: 7, floors: 1, front: 'shop', bays: 'dod', seed: 35, now: { east: 'whole' } },
  { id: 'e1', x: 18.6, z: 40, turn: 180, w: 9, d: 7, floors: 2, front: 'door', seed: 41, now: { east: 'whole', back: [1.0, 3.0] } }, { id: 'e2', x: 18, z: 30.0, turn: -90, w: 8.4, d: 7, floors: 1, front: 'door', ajar: 72, seed: 44, now: { west: 'whole' } }, { id: 'e6', x: 34, z: 45, turn: 200, w: 9, d: 7, floors: 1, front: 'door', seed: 45, now: { east: 'whole' } },
  { id: 'e3', board: '布庄', x: 19.4, z: 13.4, turn: 180, w: 9.6, d: 7, floors: 2, front: 'shop', bays: 'cdwc', openUp: 'cco', seed: 47, fill: shelves('cloth', 9), now: { west: 'whole', roof: 'bones', back: [1.8, 4.8] } }, { id: 'e4', board: '杂货', x: 32.6, z: 13.4, turn: 180, w: 10, d: 7.0, floors: 1, front: 'open', seed: 50, fill: (B, r) => { for (let i = 0; i < 5; i++) B.in(r.x0 + 1.3 + i * 1.8, r.z0 + 1.0, i * 30, r.y, () => (i % 2 ? P.crate(B, 0.8) : P.jar(B, 0.4, 0.8, M.orange))); }, now: { east: 'whole' } }, { id: 'e5', x: 33.6, z: 30.6, turn: -90, w: 9, d: 7, floors: 1, front: 'door', seed: 53, now: {} },
  // north of the canal
  { id: 'n1', board: '酱园', x: -17.6, z: -13.4, turn: 0, w: 8.4, d: 7, floors: 2, front: 'shop', bays: 'odc', seed: 56, fill: shelves('jars', 3), now: { east: 'whole', back: [1.6, 4.8], roof: 'bones' } }, { id: 'n2', board: '书局', x: 18.4, z: -13.4, turn: 0, w: 9, d: 7, floors: 1, front: 'shop', bays: 'cdoc', seed: 59, fill: shelves('drawers', 7), now: { west: 'whole' } },
  { id: 'n3', x: -19, z: -27, turn: 90, w: 9, d: 7, floors: 1, front: 'door', seed: 62, now: { west: 'whole' } }, { id: 'n4', x: 18.6, z: -26, turn: -90, w: 8, d: 7, floors: 2, front: 'door', seed: 65, now: { east: 'whole', back: [2.0, 4.0] } }, { id: 'n5', x: -18, z: -42, turn: 90, w: 9, d: 7, floors: 2, front: 'door', seed: 67, now: { east: 'whole', back: [1.6, 4.0], roof: 'bones' } },
  { id: 'school', board: '学堂', boardAt: -2.9, x: 38, z: -25, turn: 0, w: 14, d: 7.4, floors: 1, front: 'shop', bays: 'wdwwdw', seed: 68, rise: 2.4, fill: (B, r) => { for (let i = 0; i < 8; i++) B.in(r.x0 + 2.6 + (i % 4) * 2.6, -0.6 + Math.floor(i / 4) * 1.7, 180, r.y, () => { P.table(B, 0.8, 0.62, false); B.in(0, -0.6, 0, 0, () => P.stool(B)); }); B.box(r.x0 + 0.4, r.x0 + 0.5, r.y + 0.9, r.y + 2.1, -2.4, 1.2, M.black); }, now: { west: 'whole', east: 'whole', back: [1.4, 3.6], roof: 'part' } },
  // hers
  { id: 'home', x: HOME[0], z: HOME[1], turn: 0, w: 11, d: 7.6, floors: 2, front: 'door', eyes: [-3.7, 3.7], seed: 70, ajar: 78, now: { back: [2.4, 5.0], west: 'whole', east: 'whole', front: [2.6, 4.4], frame: true, roof: 'part', slab: [[-5.4, 5.4, -3.7, 0.4]], heap: 0.15 } },
];

/** the photographer's: a painted lake, a lamp, a chair nobody sat still on */
function studio(B, r) {
  B.box(-2.0, 2.0, r.y, r.y + 2.45, r.z0 + 0.34, r.z0 + 0.40, M.blue, { tint: 0.75, flat: true });
  B.box(-2.0, 2.0, r.y, r.y + 0.85, r.z0 + 0.40, r.z0 + 0.42, M.blue, { tint: 1.25, flat: true });
  for (const [x, y, s] of [[-1.2, 1.9, 0.30], [-0.8, 1.95, 0.24], [0.9, 1.6, 0.26], [1.3, 1.66, 0.2]]) B.blob(x, r.y + y, r.z0 + 0.42, s, M.white, { flat: 0.6, seg: 8 });
  B.lathe(0, 0, [], M.white); if (B.geo) { B.in(0.55, r.z0 + 0.44, 0, r.y + 2.0, () => { for (let i = 0; i < 9; i++) { const a = -1.4 + i * 0.35; B.blob(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, 0.055 + 0.02 * Math.cos(a), M.glow, { seg: 6 }); } }); }
  B.in(-2.9, 0.4, 40, r.y, () => { B.tube([[0, 0, 0], [0, 2.0, 0]], 0.03, M.metal); B.lathe(0, 0, [[0.30, 1.86], [0.08, 2.14], [0.03, 2.2]], M.white, { seg: 10 }); });
  for (let i = 0; i < 5; i++) B.box(r.x1 - 0.42, r.x1 - 0.38, r.y + 1.1 + (i % 2) * 0.6, r.y + 1.5 + (i % 2) * 0.6, -1.6 + i * 0.62, -1.2 + i * 0.62, M.wood, {});
  B.in(2.5, -1.8, -30, r.y, () => P.shelf(B, 1.2, 1.9, 4, 'drawers')); B.in(0.0, 0.95, 180, r.y, () => P.camera(B)); B.in(0, -1.86, 0, r.y, () => P.bench(B, 1.5));
}

/** a garden wall with a tiled top */
function fence(B, x0, z0, x1, z1, h, { holes = [], now = false, left = null, t = 0.26 } = {}) {
  B.wall(x0, z0, x1, z1, -0.4, h, { t, holes, mat: now ? M.old : M.plaster, top: left, foot: 0.9 });
  if (left || !B.geo) return;
  const L = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(-(z1 - z0), x1 - x0) * 180 / Math.PI, over = holes.filter((q) => q.hi >= h).sort((a, b) => a.at - b.at);
  let u = 0; const runs = [];
  for (const q of over) { runs.push([u, q.at - q.w / 2]); u = q.at + q.w / 2; } runs.push([u, L]);
  B.in(x0, z0, turn, h, () => { for (const [a, b] of runs) if (b - a > 0.3) { for (const s of [1, -1]) B.slope(a, b, 0.24, 0.02, s * 0.36, { sag: 0, lip: 0.1, row: 0.26 }); B.box(a, b, 0.18, 0.30, -0.09, 0.09, M.tile, { tint: 1.1 }); } });
}

const lane = (B, x0, x1, z0, z1, o = {}) => B.box(x0, x1, SOIL - 0.3, LANE + (o.up || 0), z0, z1, M.flag, { solid: true, ex: o.across ? 1 : 0, bevel: 0.05, low: 0.7, tint: o.tint ?? 1 });

/** the ground: two banks with the canal between them, lanes, the square, the road down from the hill */
function land(B, now) {
  const top = now ? M.earth : M.grass, bank = (x0, x1, z0, z1) => { B.box(x0, x1, -3.6, SOIL - 0.02, z0, z1, M.dark, { solid: true, bevel: 0.1, low: 0.7 }); B.sheet([x0 + 0.4, SOIL, z1 - 0.4], [x1 - 0.4, SOIL, z1 - 0.4], [x1 - 0.4, SOIL, z0 + 0.4], [x0 + 0.4, SOIL, z0 + 0.4], [0, 1, 0], top, {}); };
  bank(-46, 54, 4.4, 56); bank(-46, 54, -58, -4.4);
  lane(B, -2.5, 2.5, 8.4, 56); lane(B, -46, 54, 4.5, 8.4, { across: true }); lane(B, -46, 54, -8.4, -4.5, { across: true });
  lane(B, -12.5, 12.5, -31, -8.4, { up: 0.01 }); lane(B, 12.5, 31, -34.6, -32.2, { across: true, tint: 0.95 }); lane(B, 22.6, 27.4, -47, -34.6, { tint: 0.95 });
  lane(B, -36, -2.5, 19.6, 21.6, { across: true, tint: 0.94 }); lane(B, 2.5, 36, 18.6, 20.4, { across: true, tint: 0.94 });
  lane(B, 31, 45, -21.1, -9.6, { tint: 0.92, up: 0.02 }); lane(B, -39.4, -28.6, -17.1, -9.7, { tint: 0.90, up: 0.02 });
  // kerbs, and steps down to the water
  for (const [z, s] of [[4.42, 1], [-4.42, -1]]) for (let x = -45; x < 53; x += 2) { if (Math.abs(x + 1) < 3) continue; if ((Math.abs(x + 35) < 1.2 && s < 0) || (Math.abs(x - 11) < 1.2 && s > 0)) continue; B.box(x, x + 1.98, LANE - 0.25, LANE + 0.10, z - 0.16, z + 0.16, M.stone, { tint: 0.95 + 0.1 * rnd(x, z), low: 0.8 }); }
  for (const [x, z, turn] of [[-34, -4.4, 180], [12, 4.4, 0]]) B.in(x, z, turn, 0, () => { for (let i = 0; i < 6; i++) B.box(-1.15, 1.15, LANE - 0.9 - i * 0.2, LANE - 0.14 - i * 0.2, -0.34 - i * 0.34, 0.0 - i * 0.34, M.stone, { solid: true, tint: 0.95, low: 0.75 }); });
  // the road comes down the hill in the south
  B.solid(-198, 198, -3, 14, 51.6, 93, { h: hill });
  if (!B.geo) return;
  for (let i = 0; i < 19; i++) { const a = 55 + i, y = LANE + 3.5 * i / 19; B.sheet([-3.4, y, a], [-3.4, y + 3.5 / 19, a + 1], [3.4, y + 3.5 / 19, a + 1], [3.4, y, a], [0, 1, -0.18], M.flag, { tint: 0.92 }); }
  hillside(B, top);
}
/** how high the hill in the south is */
export const hill = (x, z) => {
  const a = Math.abs(x), road = LANE - 0.03 + 3.5 * Math.min(1, Math.max(0, (z - 55) / 19)), t = Math.min(1, Math.max(0, (z - 52) / 20)), up = t * t * (3 - 2 * t), side = SOIL - 0.3 + up * (5.2 + 1.7 * Math.sin(x * 0.13 + 1.2) + 1.0 * Math.sin(x * 0.33 + z * 0.21) + (a > 30 ? Math.min(a - 30, 46) * 0.10 : 0)), flat = z > 72 ? 6.4 : 3.5, k = Math.min(1, Math.max(0, (a - flat) / 5.5)), s = k * k * (3 - 2 * k), low = z > 86 ? (z - 86) * 0.5 : 0;
  return road + (side - road) * s - low;
};
function hillside(B, mat) {
  const m = B.mesh, nx = 96, nz = 24, X = (i) => { const k = i - 48; return Math.sign(k) * (Math.abs(k) <= 31 ? Math.abs(k) * 2 : 62 + (Math.abs(k) - 31) * 8); }, Z = (j) => 51.5 + j * 1.75, id = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X(i), z = Z(j), y = hill(x, z), e = 0.6; id.push(B.v(x, y, z, -(hill(x + e, z) - hill(x - e, z)) / (2 * e), 1, -(hill(x, z + e) - hill(x, z - e)) / (2 * e), mat, 0.94 + 0.12 * rnd(i, j), 1)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; m.q(id[a + nx + 1], id[a + nx + 2], id[a + 1], id[a]); }
}

/** what came down across Old Street. From the north it is a slope, from the south it is a wall */
function rubble(B) {
  B.solid(-3.2, 3.2, -0.2, 1.95, 28.7, 31.4); B.solid(-3.2, 3.2, -0.2, 1.95, 26.4, 28.8, { ramp: [1.95, 0.0] }); B.solid(2.7, 9.9, 0, 2.4, 28.1, 29.2);
  if (!B.geo) return;
  for (let i = 0; i < 150; i++) { const x = -3 + rnd(i, 1) * 6, z = 26.9 + rnd(i, 2) * 4.2, top = z > 28.8 ? 1.95 : 1.95 * (z - 26.4) / 2.4, y = top * (0.25 + 0.75 * rnd(i, 3)) - 0.16, s = 0.18 + rnd(i, 4) * 0.30; B.in(x, z, rnd(i, 5) * 180, y, () => B.box(-s, s, -s * 0.5, s * 0.42, -s * 0.7, s * 0.7, [M.brick, M.old, M.brick, M.stone, M.tile][i % 5], { tint: 0.85 + rnd(i, 6) * 0.2, low: 0.7 })); }
  for (let i = 0; i < 34; i++) B.in(-2.9 + rnd(i, 11) * 5.8, 29.0 + rnd(i, 12) * 2.2, rnd(i, 13) * 180, 1.80, () => B.box(-0.34, 0.34, -0.12, 0.14, -0.26, 0.26, [M.brick, M.old, M.stone][i % 3], { tint: 0.9 }));
  for (const [x, z, a, l] of [[-1.4, 30.9, 24, 2.6], [1.0, 29.6, -50, 2.2], [2.0, 31.3, 80, 1.7]]) B.in(x, z, a, 1.5, () => B.tube([[-l / 2, -0.3, 0], [l / 2, 0.75, 0]], 0.10, M.wood, { tint: 0.75 }));
}

/** the stage: stone legs, boards, a roof with its corners in the air */
function stage(B, now) {
  const w = 10, d = 7.4, h = 1.35, x0 = -w / 2, z1 = d / 2, eave = 4.9;
  for (const x of [-4.6, -1.6, 1.6, 4.6]) for (const z of [-3.3, 0, 3.3]) B.box(x - 0.22, x + 0.22, -0.3, h - 0.18, z - 0.22, z + 0.22, M.stone, { solid: true, low: 0.7 });
  if (!now) { B.box(x0, -x0, h - 0.18, h, -z1, z1, M.plank, { solid: true, low: 0.5 }); for (let i = 0; i < 16; i++) B.box(x0 + 0.05 + i * 0.62, x0 + 0.60 + i * 0.62, 0.02, h - 0.16, z1 - 0.06, z1, M.lacquer, { tint: 0.9 + 0.2 * rnd(i, 2) }); B.solid(x0, -x0, 0, h, z1 - 0.06, z1); } else { B.box(x0, 1.2, h - 0.18, h, -z1, z1, M.plank, { solid: true, low: 0.5, tint: 0.8 }); B.box(1.2, -x0, h - 0.18, h, -z1, -0.6, M.plank, { solid: true, low: 0.5, tint: 0.75 }); }
  B.in(-5.6, 2.2, -90, 0, () => { for (let i = 0; i < 4; i++) B.box(-0.7, 0.7, -0.2, 0.33 + i * 0.33, -0.3 - i * 0.0 + 0.3 - i * 0.28, 0.34 - i * 0.28, M.stone, { solid: true, low: 0.75 }); });
  for (const [x, z] of [[-4.6, 3.3], [4.6, 3.3], [-4.6, -3.3], [4.6, -3.3], [-1.9, 3.3], [1.9, 3.3]]) { const k = now ? (x < 0 && z < 0 ? eave : x < -4 ? 3.4 : rnd(x, z) * 1.6) : eave; if (k > 0.3) B.box(x - 0.15, x + 0.15, h, k, z - 0.15, z + 0.15, M.lacquer, { solid: true, tint: now ? 0.8 : 1, low: 0.75 }); }
  if (now) { B.in(3.0, 1.9, 30, 0.1, () => { for (const s of [1, -1]) B.slope(-1.9, 1.9, 1.0, 0.2, s * 1.7, { tint: 0.85, cut: (x, t) => rnd(Math.floor(x * 3), Math.floor(t * 5), 5) > 0.7 }); }); B.solid(1.4, 4.9, 0, 0.9, 0.2, 3.6); return; }
  B.box(x0 + 0.2, -x0 - 0.2, eave - 0.42, eave, 3.16, 3.44, M.lacquer, {}); B.box(x0 + 0.2, -x0 - 0.2, eave - 0.42, eave, -3.44, -3.16, M.lacquer, {}); for (const x of [-4.6, 4.6]) B.box(x - 0.14, x + 0.14, eave - 0.42, eave, -3.3, 3.3, M.lacquer);
  for (let i = 0; i < 9; i++) B.box(-4.2 + i * 1.05 - 0.36, -4.2 + i * 1.05 + 0.36, eave - 0.36, eave - 0.08, 3.44, 3.48, i % 2 ? M.gold : M.blue, { flat: true });
  // the back wall, painted: a sun over water
  B.box(-3.4, 3.4, h, eave - 0.4, -2.4, -2.3, M.yellow, { solid: true, tint: 0.9 }); B.box(-3.4, 3.4, h, h + 0.9, -2.3, -2.27, M.blue, { flat: true }); B.in(0, -2.28, 0, h + 1.9, () => { for (let i = 0; i < 12; i++) B.in(0, 0, 0, 0, () => B.box(-0.62 * Math.cos(i / 12 * Math.PI) , 0.62 * Math.cos(i / 12 * Math.PI) + 0.001, 0.62 * Math.sin(i / 12 * Math.PI) - 0.1, 0.62 * Math.sin(i / 12 * Math.PI) + 0.06, 0, 0.03, M.red, { flat: true })); });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.sheet([s * (3.4 + i * 0.30) - 0.16, h, -2.2 + (i % 2) * 0.1], [s * (3.4 + i * 0.30) + 0.16, h, -2.2 + ((i + 1) % 2) * 0.1], [s * (3.4 + i * 0.30) + 0.16, eave - 0.4, -2.2], [s * (3.4 + i * 0.30) - 0.16, eave - 0.4, -2.2], [0, 0, 1], M.lacquer, { both: true });
  // the roof: two slopes and four corners that want to fly
  for (const s of [1, -1]) B.slope(-5.6, 5.6, eave + 2.5, eave - 0.05, s * 4.9, { sag: 0.34, lip: 1.2 });
  B.ridge(-4.9, 4.9, eave + 2.52, { curl: 0.7 }); for (const x of [-1, 1]) for (const z of [-1, 1]) B.tube([[x * 4.6, eave + 0.55, z * 3.7], [x * 5.4, eave + 0.18, z * 4.7], [x * 6.0, eave + 0.36, z * 5.3], [x * 6.3, eave + 0.95, z * 5.6]], [0.10, 0.12, 0.09, 0.03], M.tile);
  for (const s of [-1, 1]) { B.wall(s * 5.3, s > 0 ? 3.4 : -3.4, s * 5.3, s > 0 ? -3.4 : 3.4, eave, eave + 0.3, { t: 0.1, solid: false }); }
  for (const x of [-3.4, -1.1, 1.1, 3.4]) lantern(B, x, eave - 0.85, 3.9, 0.23, M.red, 0.4);
  B.solid(-5.6, 5.6, eave, eave + 2.4, -4.6, 4.6);
}

/** the bell tower: stone below, a gallery, a room with stairs, the bell on top */
function tower(B, now) {
  const s = 2.5, g = 6.35, top = 10.9;
  B.box(-s, s, -0.6, g - 0.2, -s, s, M.dark, { solid: true, low: 0.7, tint: 1.2, bevel: 0.08 }); for (let i = 0; i < 4; i++) B.box(-s - 0.10, s + 0.10, 1.4 * i + 0.9, 1.4 * i + 1.05, -s - 0.10, s + 0.10, M.stone, {});
  B.box(-0.8, 0.8, 0, 2.5, s, s + 0.10, now ? M.brick : M.lacquer, { flat: true }); B.box(-1.0, 1.0, 2.5, 2.8, s - 0.02, s + 0.2, M.stone); for (const x of [-0.95, 0.95]) B.box(x - 0.14, x + 0.14, 0, 2.6, s - 0.02, s + 0.18, M.stone);
  // the gallery
  const o = s + 1.15; B.box(-o, o, g - 0.22, g, -o, o, M.plank, { solid: true, low: 0.5, tint: now ? 0.85 : 1 }); for (const a of [0, 90, 180, 270]) B.in(0, 0, a, 0, () => { if (a !== 90 || !now) { B.rail(-o + 0.08, a === 270 ? 2.15 : o - 0.08, g, o - 0.08); } for (const x of [-1.6, 0, 1.6]) B.tube([[x, g - 0.24, o - 0.2], [x, g - 1.0, s]], 0.07, M.wood); });
  // the room above it
  const r = 1.95; for (const a of [0, 90, 180, 270]) B.in(0, 0, a, 0, () => B.wall(-r, r, r, r, g, top - 0.2, { t: 0.2, mat: now ? M.old : M.plaster, holes: a === 270 || a === 0 ? [{ at: r, w: 1.2, lo: g, hi: g + 2.2 }] : [{ at: r, w: 0.9, lo: g + 1.0, hi: g + 2.1 }], eave: 0 }));
  B.steps(-1.8, -0.9, 1.7, -1.6, g, top, M.wood, { open: true }); B.box(-0.85, 1.85, top - 0.15, top, -1.85, 1.85, M.plank, { solid: true, low: 0.5 }); B.box(-1.85, -0.85, top - 0.15, top, -1.85, -1.55, M.plank, { solid: true, low: 0.5 });
  // the open top
  for (const a of [0, 90, 180, 270]) B.in(0, 0, a, 0, () => { B.box(-r - 0.06, r + 0.06, top - 0.05, top + 0.08, r - 0.16, r + 0.1, M.stone); B.rail(-r + 0.1, r - 0.1, top, r - 0.08, { h: 0.8 }); });
  for (const x of [-r + 0.1, r - 0.1]) for (const z of [-r + 0.1, r - 0.1]) B.box(x - 0.13, x + 0.13, top, top + 2.7, z - 0.13, z + 0.13, M.wood, { solid: true });
  const e = top + 2.7; for (const a of [0, 90, 180, 270]) B.in(0, 0, a, 0, () => { B.box(-r, r, e - 0.2, e, r - 0.2, r, M.wood); if (!B.geo) return; const m = B.mesh, n = 14, rows = []; for (let i = 0; i <= 4; i++) { const t = i / 4, w = 2.75 * t + 0.05, row = []; for (let j = 0; j <= n * 2; j++) row.push(B.v(-w + 2 * w * j / (n * 2), e + 1.7 - 1.75 * t + 0.35 * t ** 4 - 0.25 * Math.sin(Math.PI * t) + (j % 2) * 0.05 + 0.25 * t ** 3 * (Math.abs(j - n) / n) ** 6, w, (j % 2 ? 0.3 : -0.3), 0.86, 0.5, M.tile, 0.92 + 0.14 * rnd(j, i), 1)); rows.push(row); } for (let i = 0; i < 4; i++) for (let j = 0; j < n * 2; j++) m.q(rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1], rows[i][j]); B.sheet([-2.7, e - 0.02, 2.7], [2.7, e - 0.02, 2.7], [0.1, e + 1.5, 0.05], [-0.1, e + 1.5, 0.05], [0, -0.8, 0.4], M.wood, { both: true, ao: 0.5 }); });
  B.lathe(0, 0, [[0.2, e + 1.6], [0.24, e + 1.85], [0.10, e + 2.0], [0.16, e + 2.2], [0.02, e + 2.6]], M.gold, { seg: 9 });
  B.tube([[-r, e - 0.12, 0], [r, e - 0.12, 0]], 0.10, M.wood);
  if (!now) bell(B, e - 0.2);
}
export function bell(B, y) { B.lathe(0, 0, [[0.62, y - 1.45], [0.58, y - 1.36], [0.48, y - 1.0], [0.42, y - 0.5], [0.30, y - 0.22], [0.02, y - 0.12]], M.gold, { seg: 14 }); B.lathe(0, 0, [[0.02, y - 0.6], [0.44, y - 1.0], [0.55, y - 1.4]].reverse(), M.gold, { seg: 14, tint: 0.5 }); B.tube([[0, y - 0.1, 0], [0, y + 0.1, 0]], 0.05, M.metal); B.solid(-0.5, 0.5, y - 1.4, y, -0.5, 0.5); }

/** her house: the yard, its wall and its gate */
function yard(B, now) {
  const x0 = -39.6, x1 = -28.4, z0 = -17.2, z1 = -9.55, h = 2.55, gate = { at: 5.6, w: 1.5, lo: 0, hi: h };
  fence(B, x0, z1, x1, z1, h, { holes: [gate], now }); fence(B, x0, z0, x0, z1, h, { now }); fence(B, x1, z1, x1, z0, h, { now });
  for (const s of [-1, 1]) B.box(-34 + s * 0.86 - 0.13, -34 + s * 0.86 + 0.13, 0, 2.75, z1 - 0.2, z1 + 0.2, M.stone, { solid: true }); B.box(-35.15, -32.85, 2.65, 2.92, z1 - 0.22, z1 + 0.22, M.stone);
  B.in(-34, z1, 0, 2.95, () => { for (const s of [1, -1]) B.slope(-1.5, 1.5, 0.5, 0.1, s * 0.72, { sag: 0.04, lip: 0.4 }); B.ridge(-1.3, 1.3, 0.52, { curl: 0.3 }); });
  if (now) { B.solid(-34 - GATE.w, -34 + GATE.w, 0, 2.5, z1 - 0.08, z1 + 0.08, { door: 'gate' }); for (let i = 0; i < 3; i++) B.in(-38.6 + i * 0.8, -16.2, 0, 0.12, () => P.jar(B, 0.32, 0.66, M.metal, false)); B.in(JAR[0], JAR[1], 0, 0, () => P.vat(B, true)); for (const [x, z] of SEATS) B.in(x, z, 0, 0, () => P.drum(B)); return; }
  B.in(JAR[0], JAR[1], 0, 0, () => P.vat(B)); for (const [x, z] of SEATS) B.in(x, z, 0, 0, () => P.drum(B)); B.in(TABLE[0], TABLE[1], 0, 0.10, () => P.table(B, 1.0, 0.72, false)); B.tube([[TABLE[0] - 2.4, 3.1, TABLE[1] - 3.6], [TABLE[0], 2.72, TABLE[1]], [TABLE[0] + 1.6, 2.6, TABLE[1] + 3.75]], 0.012, M.metal, { seg: 3 }); lantern(B, TABLE[0], 2.3, TABLE[1], 0.20, M.glow, 0.9);
  B.in(-38.7, -10.9, 0, 0.12, () => P.jar(B, 0.42, 0.8, M.blue)); B.in(-38.7, -12.0, 0, 0.12, () => P.jar(B, 0.36, 0.7, M.metal)); B.in(-29.6, -10.8, 0, 0.12, () => P.pots(B, 4)); B.in(-29.4, -16.0, -90, 0.12, () => P.pots(B, 7)); B.in(-37.6, -14.8, 0, 0.12, () => B.in(0, 0, 0, 0, () => tree(B, 0, 0, { h: 3.4, r: 1.25, mat: M.leaf, seed: 5 }))); for (let i = 0; i < 7; i++) B.blob(-37.6 + Math.sin(i * 1.9) * 1.1, 2.6 + (i % 3) * 0.35, -14.8 + Math.cos(i * 1.9) * 1.1, 0.12, M.orange, { seg: 6 });
  B.in(-31.6, -16.6, 0, 0.12, () => P.bench(B, 1.4)); B.in(-29.2, -13.2, 90, 0, () => P.washing(B, 5.2, 2.5, 6));
}

/** the school yard: a flag, a bell, a wall full of chalk */
function schoolyard(B, now) {
  fence(B, 31, -9.55, 45, -9.55, 1.5, { holes: [{ at: 7, w: 2.6, lo: 0, hi: 2.4 }], now, left: now ? ragged(9, 0.5, 1.5) : null }); fence(B, 45, -9.55, 45, -21, 1.5, { now, left: now ? ragged(12, 0.3, 1.5) : null });
  for (const s of [-1, 1]) B.box(38 + s * 1.45 - 0.22, 38 + s * 1.45 + 0.22, 0, 2.3, -9.8, -9.3, M.brick, { solid: true });
  B.tube([[38, 0, -14], [38, 7.4, -14]], 0.05, M.white); B.box(37.5, 38.5, 0, 0.35, -14.5, -13.5, M.stone, { solid: true });
  if (now) return;
  B.sheet([38.05, 6.2, -14], [39.6, 6.3, -13.9], [39.6, 7.25, -13.9], [38.05, 7.2, -14], [0, 0, 1], M.red, { both: true });
  B.in(33.2, -12.4, 0, 0, () => { for (const x of [-0.9, 0.9]) B.tube([[x, 0, 0], [x * 0.9, 1.9, 0]], 0.05, M.wood); B.tube([[-0.9, 1.88, 0], [0.9, 1.88, 0]], 0.05, M.wood); for (const x of [-0.25, 0.25]) B.tube([[x, 1.88, 0], [x, 0.55, 0.12]], 0.012, M.straw, { seg: 3 }); B.box(-0.32, 0.32, 0.50, 0.55, 0.02, 0.24, M.plank); });
  B.in(42.4, -12.6, 20, 0, () => { B.box(-1.6, 1.6, 0.46, 0.54, -0.14, 0.14, M.plank); B.box(-0.15, 0.15, 0, 0.46, -0.2, 0.2, M.lacquer); });
}

/** the life in the streets that stays where it is all day */
function dress(B, now) {
  const put = (x, z, turn, fn, y = LANE) => (B.pick ? B.pick(x, z, turn, fn, y) : B.in(x, z, turn, y, fn));
  if (now) {
    for (const [x, z, s] of [[-5.5, 8.9, 1], [4.4, 8.7, 2], [-13.6, 9.0, 3], [25, 9.2, 4], [-9, -9, 5], [13.4, -9.2, 6], [-24, -9.2, 7], [28, -9.4, 8], [-41, 5.2, 9], [44, 5.4, 10], [-12.8, 33, 11], [11.8, 38, 12], [-26, 38, 13], [27, 33, 14], [-10.5, -33, 15], [10, -31.6, 16], [30, -38, 17], [-30, -32, 18], [14, 52, 19], [-12, 53, 20]]) put(x, z, s * 40, () => P.reeds(B, 7 + s % 5, s), SOIL);
    put(-4.6, 48.4, 30, () => P.lion(B, true)); put(3.0, 47.2, -70, () => { B.in(0, 0, 0, -0.25, () => P.lion(B, true)); }); put(-28.75, -7.9, 0, () => { B.box(-0.55, 0.55, -0.1, 0.82, -0.46, 0.46, M.stone, { solid: true, low: 0.65, tint: 0.9 }); });
    put(9.5, -9.6, 0, () => P.jar(B, 0.4, 0.8, M.metal, false)); put(23.4, 6.9, 0, () => P.jar(B, 0.36, 0.7, M.metal, false)); put(-13.6, 6.8, 60, () => B.in(0, 0, 0, -0.1, () => P.boat(B, { roof: false, lamp: false })), SOIL); put(46, 2.0, 74, () => B.in(0, 0, 0, 0.0, () => P.boat(B, { roof: false, lamp: false, mat: M.wood })), WATER.now - 0.08);
    for (const [x, z] of [[-3.1, 44.4], [3.1, 26.0], [-3.1, 9.0], [11, -9.0], [-11, -9.0], [11, 9.0]]) put(x, z, 0, () => { B.box(-0.06, 0.06, 0, 1.4 + rnd(x, z) * 1.5, -0.06, 0.06, M.wood, { solid: true, tint: 0.8 }); });
    put(2.87, 25.85, -90, () => P.showcase(B, true)); put(WELL[0], WELL[1], 0, () => P.well(B, true));
    put(TREE[0], TREE[1], 0, () => perch(B, true)); put(5.5, 52.3, -10, () => T.stele(B));
    today(B); roadside(B, (x, z, turn, fn) => B.in(x, z, turn, hill(x, z) - 0.02, fn));
    return;
  }
  // Old Street
  put(5.5, 52.3, -10, () => T.stele(B));
  for (const [x, z, turn] of LAMPS) put(x, z, turn, () => P.lamp(B, 0));
  put(2.87, 25.85, -90, () => P.showcase(B, false));
  put(-4.6, 48.4, 0, () => P.lion(B)); put(4.6, 48.4, 0, () => P.lion(B));
  for (const [z, w] of [[46.6, 5.4], [38.1, 5.6], [21.0, 5.6]]) put(0, z, 0, () => P.lights(B, w, 4.0, 5, 0.25)); for (const z of [42.4, 35.4, 26.4]) put(0, z, 0, () => P.flags(B, 5.4, 4.6)); put(0, 17.6, 0, () => P.washing(B, 6.0, 4.1, 3));
  put(-2.1, 39.0, 90, () => P.stall(B, { w: 1.7, cloth: M.blue, goods: 'toys', seed: 2 })); put(2.15, 45.6, -90, () => P.pots(B, 2)); put(2.2, 38.0, -90, () => P.bench(B)); put(2.1, 29.0, -90, () => { P.crate(B); B.in(0.6, 0.1, 20, 0, () => P.basket(B, 0.3, 0.3, 3)); }); put(-2.2, 22.6, 90, () => { P.jar(B, 0.34, 0.7, M.orange); B.in(0.75, 0, 0, 0, () => P.jar(B, 0.28, 0.56, M.metal)); }); put(2.2, 17.2, -90, () => P.bench(B)); put(-2.4, 8.0, 100, () => P.pots(B, 9)); put(2.4, 34.8, -90, () => P.pots(B, 11)); put(-2.3, 46.9, 90, () => P.pots(B, 12));
  // along the canal, south
  put(6.6, 7.2, 180, () => P.stall(B, { w: 2.4, cloth: M.blue, goods: 'fish', seed: 3 })); put(15.6, 7.4, 180, () => P.stall(B, { w: 2.2, cloth: M.red, goods: 'fruit', seed: 4 })); put(26, 7.4, 180, () => P.stall(B, { w: 2.2, cloth: M.leaf, goods: 'fruit', seed: 6 })); put(-14.4, 7.5, 180, () => P.stall(B, { w: 2.4, cloth: M.yellow, goods: 'cloth', seed: 5 })); put(-26, 7.4, 180, () => { P.crate(B, 0.7); B.in(0.8, 0.1, 15, 0, () => P.crate(B, 0.6)); B.in(0.3, 0, 40, 0.56, () => P.crate(B, 0.5)); }); put(40, 7.2, 180, () => { for (let i = 0; i < 4; i++) B.in(i * 0.85 - 1.2, (i % 2) * 0.3, i * 25, 0, () => (i % 2 ? P.crate(B, 0.75) : P.jar(B, 0.36, 0.72, M.orange))); });
  for (const x of [-22, -9, 9.5, 21, 33, 45]) { put(x, 8.6, 0, () => P.bamboo(B, 6, 4.2, x), SOIL); } for (const x of [-28, -9.5, 13.4, 27, 47]) put(x, -9.0, 0, () => P.bamboo(B, 7, 4.6, x), SOIL);
  put(-39, 1.2, 0, () => P.lotus(B, 14, 3), WATER.then); put(-20, -2.4, 0, () => P.lotus(B, 10, 5), WATER.then); put(20, 2.6, 0, () => P.lotus(B, 12, 7), WATER.then); put(34, -2.6, 0, () => P.lotus(B, 9, 9), WATER.then);
  put(-22.8, 2.9, 90, () => P.boat(B, { lit: 0.3 }), WATER.then); put(44, 3.0, 84, () => P.boat(B, { lit: 0.3 }), WATER.then); put(50, -2.2, 95, () => P.boat(B, { roof: false }), WATER.then); put(15.5, -3.0, 90, () => P.boat(B, { roof: true, lit: 0.3 }), WATER.then);
  // the square
  put(TREE[0], TREE[1], 0, () => perch(B, false)); put(WELL[0], WELL[1], 0, () => P.well(B)); put(0, -20, 0, () => { }); for (const s of [-1, 1]) { put(s * 9.4, -30.4, 0, () => P.bigdrum(B)); put(s * 10.4, -12, s * -90, () => P.stall(B, { w: 2.2, cloth: s > 0 ? M.red : M.yellow, goods: s > 0 ? 'toys' : 'sweets', seed: 8 + s })); }
  for (const [z, w] of [[-10.4, 22], [-29.6, 18]]) put(0, z, 0, () => P.flags(B, w, 5.2)); put(0, -16.6, 0, () => P.lights(B, 24, 5.6, 9, 0.25)); for (let i = 0; i < 6; i++) put(-3.75 + i * 1.5, -28.4 + (i % 2) * 1.1, 0, () => P.bench(B, 1.25));
  put(10.6, -26.5, 0, () => P.tent(B, 2.2, 3.8));
  // odds and ends behind the houses
  put(-26.4, 26, 0, () => { P.washing(B, 5, 2.2, 5); }, SOIL); put(26, 24.6, 30, () => P.washing(B, 5, 2.2, 7), SOIL); for (const [x, z, s] of [[-27, 34, 1], [27, 34, 2], [-27, -20, 3], [28.8, -20, 4]]) put(x, z, s * 30, () => { P.crate(B, 0.7); B.in(0.9, 0, 0, 0, () => P.jar(B)); B.in(0.4, 0.8, 20, 0, () => P.basket(B, 0.3, 0.3, s)); }, SOIL);
}
/** the life in the streets, piece by piece, for when some of it comes back: [{ x, z, y, turn, mesh, floats }] */
export function pieces() {
  const B = new Builder(), out = [];
  B.pick = (x, z, turn, fn, y) => { if (Math.hypot(x - TREE[0], z - TREE[1]) < 0.1 || Math.hypot(x - WELL[0], z - WELL[1]) < 0.1) return; B.mesh = new Mesh(512); B.solids = []; fn(B); if (B.mesh.ni) out.push({ x, z, y, turn, mesh: B.mesh, floats: y === WATER.then }); };
  dress(B, false);
  return out;
}
/** boards nailed around the big tree, a long way up */
function perch(B, now) { const y = ROPE.y0 - LANE; for (let i = 0; i < 9; i++) { const a = i / 9 * 360; if (now && (i === 4 || i === 5)) continue; B.in(0, 0, a, 0, () => B.box(-0.62, 0.62, y - 0.14, y, 0.55, 1.75, M.plank, { tint: (now ? 0.8 : 1) * (0.9 + 0.2 * rnd(i, 3)), low: 0.55 })); } B.solid(-1.6, 1.6, y - 0.14, y, -1.6, 1.6); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; B.tube([[Math.sin(a) * 1.5, y - 0.12, Math.cos(a) * 1.5], [Math.sin(a) * 0.55, y - 1.1, Math.cos(a) * 0.55]], 0.06, M.wood); } }

/** street lamps: x, z, turn. The lamplighter comes to each with his ladder */
export const LAMPS = [[-3.15, 44.4, 90], [3.15, 35.6, -90], [-3.0, 22.4, 90], [3.15, 26.0, -90], [-11, 9.0, 180], [11, 9.0, 180], [-11, -9.0, 0], [11, -9.0, 0]];

/** everything that doesn't move, as a list of meshes, and what is solid in it */
export function build(now, geo = true) {
  const chunks = [], solids = [], signs = [], part = (id, fn) => { const B = new Builder({ geo }); B.id = id; fn(B); if (geo) chunks.push(B.mesh); solids.push(...B.solids); if (B.signs) signs.push(...B.signs); return B; };
  part('land', (B) => land(B, now)); country(part, now);
  part('arch', (B) => B.in(0, 50, 0, LANE, () => arch(B, now)));
  part('bridge', (B) => { if (now) { bridge(B, { ...BRIDGE, to: BRIDGE.gap[0], bare: [1, 5] }); bridge(B, { ...BRIDGE, from: BRIDGE.gap[1] }); } else bridge(B, BRIDGE); });
  for (const h of HOUSES) part(h.id, (B) => B.in(h.x, h.z, h.turn, SOIL, () => house(B, { fill: ROOMS[h.id], wreck: LEFT[h.id], ...h }, now)));
  part('tree', (B) => B.in(TREE[0], TREE[1], 0, LANE, () => camphor(B, now)));
  part('stage', (B) => B.in(STAGE[0], STAGE[1], 0, LANE, () => stage(B, now)));
  part('tower', (B) => B.in(TOWER[0], TOWER[1], 0, LANE, () => tower(B, now)));
  part('yard', (B) => B.in(0, 0, 0, LANE - 0.08, () => yard(B, now)));
  part('school-yard', (B) => B.in(0, 0, 0, LANE - 0.08, () => schoolyard(B, now)));
  part('walls', (B) => B.in(0, 0, 0, SOIL, () => {              // garden walls that keep the south to itself
    fence(B, -46, 23.0, -9.7, 23.0, 2.7, { now, holes: now ? [] : [{ at: 12, w: 1.6, lo: 0, hi: 2.3 }] }); fence(B, 9.9, 22.2, 54, 22.2, 2.7, { now, holes: now ? [] : [{ at: 20, w: 1.6, lo: 0, hi: 2.3 }] });
    fence(B, 9.6, 28.7, 9.6, 22.2, 2.7, { now }); fence(B, -45.6, 56, -45.6, 23, 2.7, { now, left: now ? ragged(3, 1.9, 2.7) : null }); fence(B, 53.6, 22, 53.6, 56, 2.7, { now, left: now ? ragged(4, 1.9, 2.7) : null });
  }));
  for (const id in YARDS) part(id, (B) => B.in(0, 0, 0, SOIL, () => YARDS[id](B, now)));
  if (now) part('rubble', (B) => B.in(0, 0, 0, LANE, () => rubble(B)));
  part('dress', (B) => dress(B, now));
  part('trees', (B) => B.in(0, 0, 0, SOIL, () => { for (const [x, z, h, r, m] of [[-26, 20.4, 3.6, 1.4], [-13, 36, 3.2, 1.2], [13, 34.6, 3.4, 1.3, M.pink], [26, 21.2, 3.0, 1.2], [42, 12, 3.6, 1.5], [-41, 11, 3.4, 1.4, M.pink], [27.6, -16, 3.8, 1.5], [-26, -33, 3.6, 1.5, M.pink], [12.6, 47, 3.0, 1.1], [-13, 47, 3.3, 1.3], [48, -14, 3.2, 1.3], [-26, 48, 3.8, 1.5], [27, 46, 3.6, 1.4], [42, 32, 3.7, 1.5], [-42, 34, 3.5, 1.4], [-41, -30, 3.8, 1.5], [-32, -40, 3.4, 1.3], [36, -40, 3.7, 1.5], [-14, 66, 3.4, 1.3], [-9.6, 71.5, 3.0, 1.1, M.pink], [12.6, 68, 3.6, 1.5], [21, 74, 3.8, 1.6], [-24, 73, 3.7, 1.5], [44, -36, 3.3, 1.3, M.pink], [9, -47, 3.6, 1.4], [-6, -50, 3.9, 1.6], [-40, -48, 3.5, 1.4], [17, -54, 3.4, 1.4], [50, -48, 3.8, 1.5]]) tree(B, x, z, { h, r, seed: x + z, dead: now, mat: m || M.leaf, y: z > 56 ? hill(x, z) - SOIL : 0 }); }));
  const far = [];
  if (geo) for (const [r, h, seed, tint] of [[230, 46, 1, 0.80], [330, 82, 4, 0.98], [460, 130, 8, 1.12]]) { const B = new Builder(); hills(B, { r, h, seed, tint, n: 96 }); far.push(B.mesh); }
  return { chunks, solids, signs, far };
}
