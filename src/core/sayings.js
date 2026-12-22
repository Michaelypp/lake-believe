// Pictures of sayings. You get a few words that everybody knows and have to make them come true on the lake.
// Each saying has a small place of its own, laid out like those in levels.js, and one photograph.
//   lit(v, S)   which parts of the saying are in the picture already; the words light up one by one (ui/words.js)
//   zh, en      what is different when it is asked for in that language; false if it has no such saying
import { ASKS, PEOPLE, crew } from './asks.js';
import { COLORS } from './kinds.js';
import { fovFor } from './walk.js';
import { ABC, put, get, turn } from './same.js';

const see = (v, kind, k = 0.5, color) => v.find((o) => o.kind === kind && o.in > k && (o.clear ?? o.open) > 0.4 && (!color || o.color === color));
const wet = (v, kind, k = 0.9) => v.find((o) => o.kind === kind && o.mirror > k && o.open > 0.4);
const sun = (v, S, k = 1) => { const s = S.sunAt(v.cam); return !!s && Math.abs(s.X) < k && Math.abs(s.Y) < k; };
const RING = [[-3.6, -5.4], [1.0, -7.0], [4.8, -4.4], [-6.6, -0.6], [6.4, 1.6], [-3.4, 6.0], [3.6, 6.6]];
const GOLD = { moon: 'yellow', fullmoon: 'yellow', ghost: 'white', hen: 'white', cat: 'yellow', kid: 'yellow', frog: 'yellow', leaf: 'yellow' };
const base = { start: [0, 6, 0], radius: 13, lucky: 0.44, tint: GOLD };

export const SAYINGS = [
  {
    id: 'feast', sky: ['fri', 0.24, 0.6, 30],
    props: [['frame', 0.5, 0.4, { color: 'red', turn: 6 }], ['tree', -8.4, -7.6, { color: 'yellow' }]], spots: RING,
    pool: [['cake', 1.6], 'egg', 'goldfish', 'gift', 'hen', 'clock'], where: { cake: [0, 1, 2, 5, 6] },
    ask: { is: 'framed', a: 'cake', b: 'frame', fill: 0.3 },
    lit: (v) => ({ frame: see(v, 'frame'), cake: see(v, 'cake') }),
  },
  {
    id: 'root', sky: ['mon', 0.2, 0.5, 40],
    props: [['tree', -2.8, -0.6, { color: 'red', s: 0.82 }], ['leaf', 3.0, 0.2, { color: 'yellow', turn: -14 }], ['stairs', 8.0, -6.6, { color: 'white', turn: -28, s: 0.9 }]], spots: RING.filter((_, i) => i !== 1),
    pool: ['chair', 'lamp', 'cactus', 'flamingo', 'streetlamp'],
    ask: { is: 'mirror', kind: 'tree', prop: true, dry: 0.24, far: 7.5 }, en: { ask: { is: 'mirror', kind: 'leaf', prop: true, dry: 0.24, far: 6 } },
    lit: (v, S, q) => ({ it: v.some((o) => o.kind === q.kind && (o.in > 0.4 || o.mirror > 0.4)), over: v.some((o) => o.kind === q.kind && o.mirror > 0.6) && !v.some((o) => o.kind === q.kind && o.in > 0.24) }),
  },
  {
    id: 'apple', sky: ['tue', 0.34, 0.7, -36], unique: true, lift: { apple: 1.02, fullmoon: 1.0, egg: 0.9, clock: 0.7, cake: 0.9 }, lucky: 0.34,
    props: [['grandpa', 0.4, -2.2, { color: 'white', turn: 2 }], ['chair', -4.2, -4.6, { color: 'red', turn: 40 }], ['tree', 8.6, -7.8, { color: 'blue' }]],
    spots: [[-1.6, 0.6], [2.2, 0.4], [-3.4, -1.0], [4.0, -0.8], [-0.2, 2.4], [3.4, 3.4], [-4.4, 4.0], [0.6, 9.4]],
    pool: [['apple', 2.4], 'fullmoon', 'egg', 'clock', 'cake'], where: { apple: [0, 1, 2, 3, 4, 5] },
    ask: { is: 'face', a: 'apple', b: 'grandpa', color: 'red' }, en: { ask: { is: 'face', a: 'apple', b: 'grandpa' } },
    lit: (v, S, q) => ({ face: v.some((o) => o.kind === 'grandpa' && o.in > 0.6 && S.head(v.cam, o.t).front), apple: see(v, 'apple', 0.5, q.color) }),
  },
  {
    id: 'well', en: false, sky: ['wed', 0.26, 0.6, 52],
    props: [['well', 0.2, 1.2, { color: 'white', s: 1.08 }], ['tree', -8.0, -7.4, { color: 'yellow' }], ['house', 8.4, -8.2, { color: 'red', turn: -30, s: 0.95 }]], spots: RING,
    pool: [['frog', 1.7], 'goldfish', 'owl', 'hen', 'snowman', 'cactus'],
    ask: { is: 'on', a: 'frog', b: 'well', ease: 1.15, show: 0.5 },
    lit: (v) => ({ well: see(v, 'well'), frog: see(v, 'frog') }),
  },
  {
    id: 'pond', zh: false, sky: ['wed', 0.26, 0.6, 52],
    props: [['well', 0.2, 1.2, { color: 'white', s: 1.2 }], ['tree', -8.0, -7.4, { color: 'yellow' }], ['house', 8.4, -8.2, { color: 'red', turn: -30, s: 0.95 }]], spots: RING,
    pool: [['whale', 1.7], 'goldfish', 'owl', 'hen', 'snowman', 'cactus'],
    ask: { is: 'on', a: 'whale', b: 'well', ease: 1.4, show: 0.46 },
    lit: (v) => ({ pond: see(v, 'well'), whale: see(v, 'whale') }),
  },
  {
    id: 'candle', sky: ['thu', 1.08, 1.16, 200], night: true, glass: 0.3, unique: true, lift: { moon: 2.4 },
    props: [['house', 7.6, -8.6, { color: 'red', turn: -26, s: 0.95 }], ['tree', -8.8, -7.0, { color: 'blue' }]], spots: RING,
    pool: [['candle', 1.7], 'lamp', 'streetlamp', 'owl', 'cat', 'moon', 'thermos'],
    ask: { is: 'both', kind: 'candle', ease: 0.93, size: 0.12 },
    lit: (v) => ({ candle: see(v, 'candle', 0.6), ends: v.some((o) => o.kind === 'candle' && o.in > 0.8 && o.mirror > 0.8) }),
  },
  {
    id: 'boat', sky: ['mon', 0.3, 0.64, -34], unique: true,
    props: [['boat', 0, 1.4, { color: 'yellow', turn: 6, s: 1.25 }], ['tree', 8.8, -7.4, { color: 'red' }]],
    spots: [[-2.6, -3.0], [0.4, -4.2], [3.0, -2.6], [-5.6, -5.4], [5.8, -5.8], [-6.8, 1.6], [6.8, 2.6], [0.2, 9.6]],
    pool: ['cat', 'elephant', 'owl', 'snowman', 'rabbit', 'hen', 'octopus', 'frog', 'kid'],
    ask: { is: 'aboard', b: 'boat', n: 2, ease: 1.25, show: 0.62 }, 
    lit: (v, S, q) => { const r = crew(q, v, S); return { boat: see(v, 'boat', 0.7), one: r?.who.length > 0, two: r?.who.length > 1 }; },
  },
  {
    id: 'dragon', sky: ['tue', 0.16, 0.5, -28], unique: true, hatch: 6.5,
    props: [['tree', -7.6, -7.8, { color: 'white' }], ['boat', 7.8, -4.6, { color: 'blue', turn: 40 }]], spots: RING,
    pool: [['egg', 1.8], 'hen', 'cake', 'thermos', 'cactus', 'clock'],
    ask: { is: 'born', kind: 'dino', of: 'egg' },
    lit: (v) => { const e = see(v, 'egg'), d = see(v, 'dino'); return { egg: e || d, watch: d || e?.t.seen > 1.6, dragon: d }; },
  },
  {
    id: 'nobody', sky: ['fri', 0.36, 0.7, 24],
    props: [['eye', 0, -1.4, { color: 'blue', turn: 0, s: 1.15 }], ['stairs', -8.2, -7.0, { color: 'yellow', turn: 30, s: 0.9 }]],
    spots: [[-2.8, -4.4], [3.0, -4.0], [0.2, -7.0], [-5.6, -0.8], [5.4, -0.4], [-3.2, 3.2], [3.4, 3.4], [-1.6, 9.0], [7.4, 4.8]],
    pool: ['grandpa', 'soldier', 'kid', 'boy', 'granny', 'photographer', ['chair', 1.3], ['lamp', 1.3], ['cactus', 1.3]],
    ask: { is: 'nobody', with: 'eye' }, en: { ask: { is: 'nobody', with: 'eye', n: 2 } },
    lit: (v, S, q) => { const n = v.filter((o) => PEOPLE.has(o.kind) && o.in > (q.n ? 0.6 : 0.02) && o.open > 0.1).length; return { eye: see(v, 'eye', 0.7), none: !n, public: n >= 2 }; },
  },
  {
    id: 'stairs', sky: ['thu', 1.02, 1.12, 190], night: true, glass: 0.3, unique: true, lift: { moon: 2.9 }, scale: { moon: 0.9 },
    props: [['stairs', 0, -1.6, { color: 'white', turn: 16, s: 0.74 }], ['tree', -8.6, -7.2, { color: 'blue' }]],
    spots: [[-3.6, -6.0], [1.2, -7.6], [5.6, -5.4], [-7.4, -1.6], [7.4, 0.6], [-4.6, 5.8], [4.6, 7.0]],
    pool: [['moon', 1.7], 'owl', 'streetlamp', 'candle', 'cat', 'ghost'], where: { moon: [2, 3, 4, 5] },
    ask: { is: 'on', a: 'moon', b: 'stairs', ease: 1.7 },
    lit: (v) => ({ stairs: see(v, 'stairs'), moon: see(v, 'moon') }),
  },
  {
    id: 'crowd', sky: ['wed', 0.18, 0.56, -46], unique: true,
    props: [['hen', -1.7, -0.6, { color: 'white', turn: 30 }], ['hen', -0.4, -2.2, { color: 'white', turn: -50 }], ['hen', 1.0, -0.4, { color: 'white', turn: 80 }], ['hen', 2.2, -1.9, { color: 'white', turn: 10 }], ['hen', -2.6, -2.6, { color: 'white', turn: 140 }], ['house', -8.4, -8.0, { color: 'red', turn: 32, s: 0.95 }]],
    spots: [[-3.4, -6.0], [0.8, -6.4], [4.6, -5.0], [-6.6, -0.8], [6.6, 0.4], [-4.0, 5.4], [4.4, 6.0], [0.4, 9.6]],
    pool: [['flamingo', 1.5], 'cat', 'owl', 'snowman', 'chair', 'goldfish'], scale: { flamingo: 1.3 },
    ask: { is: 'crowd', a: 'flamingo', b: 'hen', n: 3 },
    lit: (v) => { const b = v.filter((o) => o.kind === 'hen' && o.in > 0.3 && o.open > 0.4), a = see(v, 'flamingo', 0.8); return { bird: a, tall: a && b.length > 1 && b.every((o) => a.h > o.h * 1.05 && a.e > o.e), crowd: b.filter((o) => o.in > 0.8).length > 2 }; },
  },
  {
    id: 'shade', sky: ['sat', 0.795, 0.83, 0], clear: true, start: [1.6, 6.4, -10], unique: true, scale: { hand: 1.16 },
    props: [['tree', -9.4, -7.4, { color: 'blue', s: 1.1 }], ['boat', 7.2, -5.6, { color: 'red', turn: -28 }]],
    spots: [[-2.6, -1.6], [1.4, -3.4], [4.4, 0.2], [-6.2, 2.2], [-0.6, 3.0], [6.6, 5.4], [0.4, 10.4]],
    pool: [['hand', 1.7], 'cactus', 'chair', 'flamingo', 'owl', 'lamp'],
    ask: { is: 'shade', a: 'hand' },
    lit: (v, S) => ({ hand: see(v, 'hand', 0.45), sun: sun(v, S) }),
  },
  {
    id: 'paper', sky: ['ash', 0.52, 0.78, -30], unique: true,
    props: [['table', -3.0, -3.4, { color: 'red' }], ['house', 7.6, -8.0, { color: 'yellow', turn: -28, s: 0.95 }]], spots: [[-3.8, -6.2], [0.6, -4.2], [4.6, -3.6], [-6.6, 0.2], [6.2, 2.2], [-3.2, 6.2], [3.4, 6.8]],
    pool: [['soldier', 1.6], 'hen', 'chair', 'clock', 'sewing', 'cactus'],
    ask: { is: 'paper', kind: 'soldier' }, en: { ask: { is: 'paper' }, gentle: true },
    lit: (v, S, q) => ({ it: q.kind ? see(v, q.kind) : v.some((o) => !o.prop && o.in > 0.8), paper: v.some((o) => !o.prop && o.t.pinned && (!q.kind || o.kind === q.kind) && o.in > 0.6) }),
  },
  {
    id: 'eyes', sky: ['mon', 0.4, 0.74, 26],
    props: [['eye', -2.2, 0.2, { color: 'red', turn: 14 }], ['tree', 8.4, -7.6, { color: 'yellow' }]], spots: [[-4.8, -5.6], [-0.4, -5.0], [3.8, -6.6], [3.4, -1.4], [6.8, 1.0], [-6.8, 3.6], [2.8, 7.0]],
    pool: [['eye', 1.5], 'owl', 'goldfish', 'clock', 'egg', 'cat'],
    ask: { is: 'size', a: 'eye', b: 'eye', lo: 2.1 }, en: { ask: { is: 'size', a: 'eye', b: 'eye', lo: 0.9, hi: 1.12 } },
    lit: (v) => { const e = v.filter((o) => o.kind === 'eye' && o.in > 0.7 && (o.clear ?? o.open) > 0.6).sort((a, b) => b.h - a.h); return { one: e.length > 0, two: e.length > 1, big: e[0]?.h > 0.42 || (e.length > 1 && e[0].h > e[1].h * 1.6), small: e.length > 1 && e[0].h > e[e.length - 1].h * 1.6 }; },
  },
  {
    id: 'trio', sky: ['thu', 1.12, 1.18, 170], night: true, glass: 0.3, unique: true, lift: { moon: 1.9 },
    props: [['photographer', 0, 0.6, { color: 'yellow', turn: 0 }], ['boat', -6.4, -5.2, { color: 'red', turn: 24 }], ['tree', 8.6, -7.8, { color: 'blue' }]], spots: RING,
    pool: [['moon', 1.6], 'owl', 'candle', 'lamp', 'streetlamp', 'cat'],
    ask: { is: 'trio', b: 'photographer', kind: 'moon' },
    lit: (v) => ({ who: see(v, 'photographer', 0.9), twin: v.some((o) => o.kind === 'photographer' && o.in > 0.9 && o.mirror > 0.86), moon: see(v, 'moon', 0.9) }),
  },
  {
    id: 'stump', sky: ['tue', 0.24, 0.56, 38], waits: 9,
    props: [['tree', 0.4, -2.2, { color: 'red', s: 0.9 }], ['house', -8.4, -8.0, { color: 'yellow', turn: 30, s: 0.95 }]], spots: [[-4.6, -5.0], [5.2, -4.6], [-6.6, 1.0], [6.6, 2.4], [-3.2, 6.8], [3.6, 7.2]],
    pool: ['chair', 'hen', 'cactus', 'lamp', 'thermos', 'gift'],
    ask: { is: 'waited', kind: 'rabbit', b: 'tree' },
    /** stand still long enough and something runs into the tree */
    tide(S) {
      const tree = S.props[0], o = S.list.find((q) => q.t === tree), s = S.hare;
      S.waits = s?.t ? 9 : o && o.in > 0.45 ? S.calm : 0;
      if (s?.t || S.waits < S.level.waits) return;
      const c = S.camera(), side = o.X > 0 ? -1 : 1, x = tree.x + c.r[0] * side * 0.95 - c.f[0] * 0.2, z = tree.z + c.r[2] * side * 0.95 - c.f[2] * 0.2;      // from outside the picture
      if (s) { s.x = x; s.z = z; s.empty = false; } else S.spots.push((S.hare = { x, z, s: 1, t: null, last: null, fate: 'vanish' }));
      const t = S.make(S.hare, ['rabbit', 'white']);
      t.run = { x: x + c.r[0] * side * 11 + c.f[0] * 3, z: z + c.r[2] * side * 11 + c.f[2] * 3, at: S.time, secs: 1.7, hops: 5 }; t.x = t.run.x; t.z = t.run.z;
      S.events.push({ type: 'run', t });
    },
    lit: (v, S) => ({ tree: see(v, 'tree', 0.45), wait: S.waits > 2.2, still: S.waits > 5.2, hare: see(v, 'rabbit') }),
  },
  {
    id: 'bottle', sky: ['ash', 0.4, 0.7, 30], unique: true, lift: { thermos: 0.86, fullmoon: 0.86, egg: 0.8, clock: 0.6, lamp: 0.2, radio: 0.86 },
    props: [['soldier', 0.2, -2.4, { color: 'blue', turn: 4 }], ['tree', -8.2, -7.6, { color: 'white' }]],
    spots: [[-1.8, 0.4], [2.0, 0.6], [-3.6, -1.2], [3.8, -0.8], [0.2, 2.6], [-3.6, 3.6], [4.4, 4.0], [0.4, 9.4]],
    pool: [['thermos', 2], 'fullmoon', 'egg', 'clock', 'radio'], where: { thermos: [0, 1, 2, 3, 4, 5, 6] },
    ask: { is: 'face', a: 'thermos', b: 'soldier' },
    lit: (v, S) => ({ mouth: v.some((o) => o.kind === 'soldier' && o.in > 0.6 && S.head(v.cam, o.t).front), flask: see(v, 'thermos') }),
  },
  {
    id: 'dance', sky: ['mon', 0.04, 0.34, 30], unique: true,
    props: [['hen', 0.2, -0.8, { color: 'white', turn: -24, s: 1.1 }], ['clock', -4.6, -1.8, { color: 'red', turn: 24 }], ['house', 7.8, -8.2, { color: 'red', turn: -28, s: 0.95 }]],
    spots: [[-2.4, -6.6], [2.4, -6.0], [5.6, -2.8], [-7.8, -4.4], [-4.8, 4.0], [4.6, 5.0], [0.2, 9.0]],
    pool: [['whale', 1.9], 'goldfish', 'flamingo', 'octopus', 'cactus'],
    ask: { is: 'air', kind: 'whale', over: 'hen' }, en: { ask: { is: 'air', kind: 'whale', over: 'clock' } },
    lit: (v, S, q) => ({ below: see(v, q.over), whale: v.some((o) => o.kind === 'whale' && o.in > 0.4), jump: v.some((o) => o.kind === 'whale' && o.t.air && o.in > 0.5) }),
  },
  {
    id: 'ghost', sky: ['fri', 0.44, 0.7, -20], shy: true, unique: true,
    props: [['mirror', -4.4, -3.4, { color: 'yellow', turn: 40 }], ['house', 7.4, -7.8, { color: 'blue', turn: -30 }]], spots: RING,
    pool: [['ghost', 1.7], 'lamp', 'snowman', 'chair', 'egg', 'cactus'],
    ask: { is: 'spook', kind: 'ghost', size: 0.32 },
    lit: (v) => { const g = v.find((o) => o.kind === 'ghost' && o.in > 0.6); return { ghost: g, near: g?.h > 0.32 }; },
  },
  {
    id: 'over', sky: ['thu', 1.06, 1.14, 180], night: true, glass: 0.3, unique: true, lift: { moon: 2.35 },
    props: [['grandpa', -0.2, -1.0, { color: 'white', turn: 0 }], ['tree', 8.4, -7.6, { color: 'red' }], ['boat', -7.0, -4.8, { color: 'red', turn: 30 }]], spots: RING,
    pool: [['moon', 1.7], 'owl', 'candle', 'lamp', 'cat', 'streetlamp'],
    ask: { is: 'on', a: 'moon', b: 'grandpa', ease: 2.2 },
    lit: (v) => ({ moon: see(v, 'moon'), man: see(v, 'grandpa') }),
  },
  {
    id: 'cow', zh: false, sky: ['thu', 1.06, 1.14, 180], night: true, glass: 0.3, unique: true,
    props: [['moon', -0.2, -1.0, { color: 'yellow', y: -2.5 }], ['tree', 8.4, -7.6, { color: 'red' }], ['boat', -7.0, -4.8, { color: 'red', turn: 30 }]], spots: RING,
    pool: [['whale', 1.9], 'owl', 'candle', 'lamp', 'cat', 'hen'],
    ask: { is: 'air', kind: 'whale', over: 'moon' },
    lit: (v) => ({ moon: see(v, 'moon'), jump: v.some((o) => o.kind === 'whale' && o.t.air && o.in > 0.5) }),
  },
  {
    id: 'sunmoon', sky: ['sat', 0.80, 0.84, 0], clear: true, start: [-2.4, 6.4, 14], unique: true, lift: { moon: 1.5 }, scale: { moon: 0.92 },
    props: [['tree', 9.2, -7.8, { color: 'blue', s: 1.1 }], ['house', -9.0, -7.0, { color: 'red', turn: 34 }]],
    spots: [[-2.0, -2.6], [1.8, -4.4], [-4.8, -5.8], [4.8, -1.4], [0.2, -8.4], [-6.6, 1.8], [6.4, 4.8]],
    pool: [['moon', 2.2], 'owl', 'cactus', 'candle', 'chair', 'flamingo'], where: { moon: [0, 1, 2, 3, 4] },
    ask: { is: 'sunmoon', kind: 'moon' },
    lit: (v, S) => { const m = see(v, 'moon', 0.8), s = S.sunAt(v.cam), on = sun(v, S, 0.96); return { moon: m, sun: on, even: m && on && m.h > s.h * 0.72 && m.h < s.h * 1.45 }; },
  },
  {
    id: 'blind', sky: ['wed', 0.3, 0.66, 30], unique: true,
    props: [['eye', 0.3, -2.2, { color: 'blue', turn: 0, s: 1.1 }], ['column', -7.4, -6.6, { color: 'white' }]],
    spots: [[-1.8, 0.2], [2.2, 0.6], [-3.8, -1.4], [4.2, -1.0], [0.2, 2.4], [-3.4, 4.0], [4.0, 4.2], [0.4, 9.4]],
    pool: [['leaf', 1.9], 'cactus', 'hand', 'thermos', 'flamingo', 'lamp'], where: { leaf: [0, 1, 2, 3, 4] },
    ask: { is: 'face', a: 'leaf', b: 'eye' },
    lit: (v) => ({ leaf: see(v, 'leaf'), eye: see(v, 'eye') }),
  },
  {
    id: 'equal', sky: ['fri', 0.26, 0.62, -30], unique: true,
    props: [['chair', -4.8, -4.2, { color: 'red', turn: 60 }], ['tree', 8.2, -7.8, { color: 'red' }]], spots: RING,
    pool: [['elephant', 1.5], ['cat', 1.5], 'owl', 'hen', 'cactus', 'snowman'],
    ask: { is: 'even', a: 'elephant', b: 'cat' },
    lit: (v) => { const a = see(v, 'elephant', 0.8), b = see(v, 'cat', 0.8); return { big: a, small: b, close: a && b && a.h / b.h < 1.5 && a.h / b.h > 0.6 }; },
  },
  {
    id: 'stare', sky: ['mon', 0.5, 0.8, -26], roamer: { kind: 'eye', color: 'red', x: 1.4, z: -2.0, s: 0.86, speed: 2.1 },
    props: [['column', -4.0, -3.0, { color: 'white' }], ['column', 4.4, -5.2, { color: 'white' }], ['column', 5.2, 2.6, { color: 'white' }], ['column', -5.4, 3.8, { color: 'white' }]], spots: [[-1.4, -7.6], [7.8, -1.2], [-8.2, 0.2], [0.4, 8.6]],
    pool: ['owl', 'cactus', 'lamp', 'clock', 'chair'],
    ask: { is: 'stare', kind: 'eye', secs: 9 },
    lit: (v, S) => { const h = S.actors[0].held; return { a: h > 0.4, b: h > 3, c: h > 6, d: h >= 9 }; },
  },
  {
    id: 'hook', en: false, sky: ['thu', 1.10, 1.18, 200], night: true, glass: 0.4, unique: true, lift: { moon: 1.6 }, scale: { moon: 0.8 },
    props: [['angler', 0.6, 0.6, { color: 'blue', turn: -4 }], ['house', 8.2, -8.8, { color: 'red', turn: -26, s: 0.95 }], ['tree', -9.4, -7.6, { color: 'blue' }]],
    spots: [[-1.7, -5.2], [3.6, -6.4], [-6.0, -4.4], [7.2, -3.4], [1.0, -9.6], [-7.8, 3.6], [6.6, 7.0]],
    pool: [['moon', 1.8], 'candle', 'owl', 'cat', 'streetlamp', 'lamp'],
    ask: { is: 'hook', a: 'moon', b: 'angler' },
    lit: (v) => ({ water: wet(v, 'moon', 0.7), man: see(v, 'angler'), moon: v.some((o) => o.kind === 'moon' && (o.in > 0.6 || o.mirror > 0.6)) }),
  },
];

export const sayingIndex = (id) => SAYINGS.findIndex((s) => s.id === id);
/** the sayings of one language, in the order in which they are offered */
export const sayingsIn = (lang) => SAYINGS.filter((s) => s[lang] !== false).map((s) => s.id);
/** the place for a saying */
export function sayingFor(id, lang) {
  const { ask, zh, en, ...L } = { ...base, ...SAYINGS[sayingIndex(id)] }, own = (lang === 'zh' ? zh : en) || {};
  return { ...L, ...own, saying: id, asks: [own.ask || ask] };
}
/** which parts of it are true right now */
export function parts(L, v, S) { const q = S.asks[0], on = !!ASKS[q.is].test(q, v, S), r = L.lit(v, S, q); return { ...r, done: on }; }

/* a photograph of a saying as a few letters, so that a friend can be asked what it is ------------------------ */
// g-<language><number>-<time, camera, shape of the window><everything that moves>-<things>
const kindsOf = (L) => [...new Set([...L.pool.map((p) => (Array.isArray(p) ? p[0] : p)), 'dino', 'rabbit'])];
const R = 25, PI = Math.PI;

export function packSaying(S, lang, t) {
  const L = S.level, K = kindsOf(L), v = S.frame(), who = v.filter((o) => !o.prop && !o.t.actor && (o.in > 0.02 || o.mirror > 0.02)).slice(0, 14), a = S.actors[0];
  const things = who.map(({ t: q }) => put(q.x, -R, R) + put(q.z, -R, R) + ABC[K.indexOf(q.kind)] + ABC[COLORS.indexOf(q.color)] + put(turn(q.yaw), -PI, PI) + put(q.k / S.size(q.kind), 0.4, 1.8, 1) + ABC[(q.pinned ? 1 : 0) + (q.points < 0 ? 2 : 0)] + put(q.air ? q.jump : 0, 0, 1, 1)).join('');
  return `g-${lang === 'zh' ? 'z' : 'e'}${sayingIndex(L.saying).toString(36)}-${put(t, 0, 1.3) + put(S.x, -R, R) + put(S.z, -R, R) + put(turn(S.yaw), -PI, PI) + put(S.pitch, -1.3, 1.3) + put(S.aspect, 0.3, 3) + put(S.zoom || 1, 1, 2.6, 1) + (a ? put(a.x, -R, R) + put(a.z, -R, R) : '')}-${things}`;
}
export function unpackSaying(hash) {
  const m = /^#?g-([ze])([0-9a-z]{1,2})-([0-9a-zA-Z]{13}(?:[0-9a-zA-Z]{4})?)-((?:[0-9a-zA-Z]{11}){0,14})$/.exec(hash || ''), n = m && parseInt(m[2], 36), lang = m?.[1] === 'z' ? 'zh' : 'en';
  if (!m || !SAYINGS[n] || SAYINGS[n][lang] === false) return null;
  const L = sayingFor(SAYINGS[n].id, lang), K = kindsOf(L), h = m[3];
  const things = (m[4].match(/.{11}/g) || []).map((q) => { const kind = K[ABC.indexOf(q[4])], color = COLORS[ABC.indexOf(q[5])], f = ABC.indexOf(q[9]); return kind && color && { x: get(q.slice(0, 2), -R, R), z: get(q.slice(2, 4), -R, R), kind, color, yaw: get(q.slice(6, 8), -PI, PI), s: get(q[8], 0.4, 1.8), pinned: !!(f & 1), points: f & 2 ? -1 : 1, jump: get(q[10], 0, 1) }; });
  if (things.some((t) => !t)) return null;
  return { id: SAYINGS[n].id, lang, t: get(h.slice(0, 2), 0, 1.3), cam: { x: get(h.slice(2, 4), -R, R), z: get(h.slice(4, 6), -R, R), yaw: get(h.slice(6, 8), -PI, PI), pitch: get(h.slice(8, 10), -1.3, 1.3) }, aspect: get(h.slice(10, 12), 0.3, 3), zoom: get(h[12], 1, 2.6), actor: h.length > 13 ? [get(h.slice(13, 15), -R, R), get(h.slice(15, 17), -R, R)] : null, things };
}
/** everything back to where it stood when the picture was taken */
export function restage(S, d) {
  for (const s of S.spots) { s.t = null; s.empty = true; }
  for (const q of d.things) { const s = { x: q.x, z: q.z, s: 1, t: null, last: null, still: true }; S.spots.push(s); S.make(s, [q.kind, q.color], { yaw: q.yaw, k: S.size(q.kind, q.s), pinned: q.pinned, points: q.points, air: q.jump > 0, jump: q.jump, fresh: false, visible: true, sees: true, hatched: q.kind === 'dino' }); }
  if (d.actor && S.actors[0]) { S.actors[0].x = d.actor[0]; S.actors[0].z = d.actor[1]; S.actors[0].yaw = Math.atan2(d.cam.x - d.actor[0], d.cam.z - d.actor[1]); }
  Object.assign(S, { x: d.cam.x, z: d.cam.z, yaw: d.cam.yaw, pitch: d.cam.pitch });
  S.zoom = d.zoom || 1; S.setView(d.aspect, fovFor(d.aspect));
}
