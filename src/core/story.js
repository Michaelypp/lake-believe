// Somebody's grandmother is starting to forget. She says everything is still in the lake.
// Every photograph is asked for in one of her sentences, and there is one way (or a few) to make it come true.
// The places work like those in levels.js; what is new:
//   after    what happens once a photograph is taken, by its number
//   says     what she says to pictures that aren't it yet: [name of the line, when]. The first that fits is said
//   tide     something that goes on by itself
//   lift, scale   how high things hang here, and how big they are
import { ASKS } from './asks.js';

/** is this in the picture, more or less? */
const see = (v, kind, k = 0.5) => v.find((o) => o.kind === kind && o.in > k && o.open > 0.4);
const toys = (v) => v.filter((o) => !o.prop && o.in > 0.4 && (o.clear ?? o.open) > 0.4);
const many = (v, kind) => v.filter((o) => o.kind === kind && o.in > 0.14 && o.open > 0.3).length;
const try_ = (is, q) => (v, S) => ASKS[is].test({ is, ...q }, v, S);
/** something else sits on it: which kind? */
const on = (b, not) => (v, S) => { const r = ASKS.on.test({ is: 'on', b }, v, S); return r && r[0].kind !== not && { a: r[0].kind }; };
/** the wrong thing in front of his face */
const mask = (b, kind) => try_('face', { a: kind, b });

const CAT = { cat: 'yellow', moon: 'yellow', fullmoon: 'yellow', ghost: 'white', hen: 'white', kid: 'yellow' };      // it's always the same cat

// What went on the envelope depends on the photograph taken in the fog.
export const LETTER = {
  home: ['house', 'red', 0.77], boat: ['boat', 'yellow', 1.18],
  helmet: ['helmet', 'white', 1.7], moon: ['moon', 'yellow', 0.78],
};

const HOUSEHOLD = [['cat', 'yellow'], ['radio', 'blue'], ['clock', 'red'], ['thermos', 'red'], ['sewing', 'white'], ['hen', 'white']];
export const MEMORIES = ['cat', 'radio', 'clock'];
export function endingFor({ stayed, both, packed }) {
  if (stayed) return 'tomorrow';
  if (MEMORIES.every((kind) => packed?.some(([k]) => k === kind))) return 'remember';
  return both ? 'together' : 'goodbye';
}

function movingDay(kept) {
  const choices = [...HOUSEHOLD];
  for (const item of kept || []) if (!choices.some(([kind]) => item[0] === kind)) choices.push(item);
  return choices.map(([kind, color], i) => {
    const a = 2 * Math.PI * i / choices.length;
    return [Math.sin(a) * 4.2, -Math.cos(a) * 4.2, { first: [kind, color], still: true, turn: -a * 180 / Math.PI }];
  });
}

// Looking away takes one year, no matter how long the cake is out of sight.
function birthday(S, dt) {
  if (!S.asks[0].done || S.asks[1].done || S.candles <= 1) return;
  const cake = S.props.find((p) => p.kind === 'cake');
  if (!S.away(cake)) {
    if (cake.o?.in > 0.55) S.sawCake = true;
    S.awayTime = 0;
  } else if (S.sawCake) {
    S.awayTime = (S.awayTime || 0) + dt;
    if (S.awayTime < 0.14) return;
    S.candles--;
    S.sawCake = false;
    S.events.push({ type: 'wish' });
  }
}

// The last picture belongs to her. The player can step away at any time.
export function inPlace(S) {
  const [x, z] = S.level.mark;
  const granny = S.props.find((p) => p.kind === 'granny');
  return Math.hypot(S.x - x, S.z - z) < 1.05 && Math.hypot(S.vx, S.vz) < 0.12
    && Math.cos(S.yaw - Math.atan2(granny.x - S.x, S.z - granny.z)) > 0.9 && Math.abs(S.pitch) < 0.6;
}

export const STORY = [
  {
    id: 'chair', sky: ['mon', 0.12, 0.42, 34], start: [0, 2.4, 0], radius: 11, gentle: true, tint: CAT, lucky: 0.42,
    props: [['tree', 7.2, -8.4, { color: 'red', s: 0.95 }], ['house', -7.6, -8.2, { color: 'red', turn: 30, s: 0.95 }]],
    spots: [[0, -1.5, { first: ['chair', 'red'], still: true, turn: 118 }]],
    /** the lake fills up once you have your first picture */
    after: { 0: (S) => { for (const [x, z] of [[-3.1, -5.0], [2.9, -5.6], [0.3, -6.8], [-3.8, 4.4], [3.9, 4.0]]) S.addSpot({ x, z, wait: true }); } },
    pool: [['cat', 1.7], 'lamp', 'thermos', 'cactus', 'radio', 'hen'],
    asks: [{ is: 'count', kind: 'chair' }, { is: 'count', kind: 'cat' }, { is: 'on', a: 'cat', b: 'chair' }],
    says: {
      1: [['nocat', (v) => !toys(v).some((o) => o.kind !== 'chair')], ['notcat', (v) => { const o = toys(v).find((q) => q.kind !== 'chair'); return o && { a: o.kind }; }]],
      2: [['other', on('chair', 'cat')], ['back', (v, S) => { const c = see(v, 'chair'); return c && see(v, 'cat') && Math.abs(S.facing(v.cam, c.t)) > 0.7; }], ['apart', (v) => see(v, 'chair') && see(v, 'cat')], ['nochair', (v) => see(v, 'cat')], ['empty', (v) => see(v, 'chair')]],
    },
  },
  {
    id: 'moons', sky: ['thu', 1.10, 1.18, 200], night: true, glass: 0.4, start: [0, 6.4, 0], radius: 14, tint: CAT, lucky: 0.4, lift: { moon: 1.6 }, scale: { moon: 0.76 },
    props: [['boy', -3.0, 0.2, { color: 'blue', turn: 6 }], ['angler', 2.7, 1.0, { color: 'blue', turn: -4 }], ['house', 8.2, -8.8, { color: 'red', turn: -26, s: 0.95 }], ['tree', -9.4, -7.6, { color: 'blue' }]],
    spots: [[-1.7, -5.2], [3.6, -6.4], [-6.0, -4.4], [7.2, -3.4], [1.0, -9.6], [-7.8, 3.6], [6.6, 7.0]],
    pool: [['moon', 2.1], 'candle', 'owl', 'cat', 'streetlamp', 'lamp'],
    where: { moon: [0, 1, 2, 4, 5] },
    asks: [{ is: 'both', kind: 'moon', ease: 0.88 }, { is: 'on', a: 'moon', b: 'boy' }, { is: 'hook', a: 'moon', b: 'angler' }],
    says: {
      0: [['half', (v) => { const m = v.find((o) => o.kind === 'moon' && o.in > 0.6); return m && m.mirror < 0.97; }], ['one', (v) => v.some((o) => o.kind === 'moon')]],
      1: [['other', on('boy', 'moon')], ['almost', (v) => see(v, 'boy') && see(v, 'moon')], ['noboy', (v) => see(v, 'moon')], ['nomoon', (v) => see(v, 'boy')]],
      2: [['sky', (v) => see(v, 'angler') && v.some((o) => o.kind === 'moon' && o.in > 0.4)], ['bare', (v) => see(v, 'angler')], ['nobody', (v) => v.some((o) => o.kind === 'moon')]],
    },
  },
  {
    id: 'helmet', sky: ['ash', 0.50, 0.80, -38], start: [0, 5.2, 0], radius: 13, tint: CAT, lucky: 0.4, lift: { moon: -0.20 }, scale: { moon: 0.80 }, war: true,
    leaver: { kind: 'soldier', color: 'blue', x: 0.6, z: -11, far: 13.5, most: 34 },
    props: [['chair', -2.7, -0.4, { color: 'red', turn: 118 }], ['plinth', 2.5, 0.9, { color: 'white', s: 0.5, turn: 12 }], ['helmet', 2.5, 0.9, { turn: 20, y: 0.51 }], ['tree', 4.6, -8.2, { color: 'white', s: 0.92 }], ['hat', -7.4, -5.2, { turn: 40 }], ['hat', -5.8, -8.6, { turn: -30 }], ['hat', 8.4, -3.0, { turn: 80 }], ['hat', -9.4, 1.0, { turn: 10 }], ['hat', 9.4, 3.4, { turn: 200 }]],
    spots: [[-4.6, -5.0], [2.0, -5.0], [-7.4, -1.6], [6.8, -6.0], [-3.6, 6.2], [5.8, 5.6], [-0.8, -8.2]],
    pool: [['cat', 1.5], ['moon', 1.6], 'lamp', 'hen', 'clock', 'radio'],
    where: { moon: [0, 1, 4, 6] },
    asks: [{ is: 'size', a: 'soldier', b: 'cat', hi: 0.86 }, { is: 'on', a: 'moon', b: 'chair' }, { is: 'on', a: 'tree', b: 'helmet' }],
    says: {
      0: [['bigger', (v) => see(v, 'soldier') && see(v, 'cat')], ['alone', (v) => see(v, 'soldier')], ['stayed', (v) => see(v, 'cat')]],
      1: [['other', on('chair', 'moon')], ['back', (v, S) => { const c = see(v, 'chair'); return c && see(v, 'moon') && Math.abs(S.facing(v.cam, c.t)) > 0.7; }], ['almost', (v) => see(v, 'chair') && see(v, 'moon')], ['empty', (v) => see(v, 'chair')], ['nochair', (v) => see(v, 'moon')]],
      2: [['other2', on('helmet', 'tree')], ['apart', (v) => see(v, 'helmet') && see(v, 'tree', 0.3)], ['bare', (v) => see(v, 'helmet')], ['where', (v) => see(v, 'tree', 0.3)], ['hats', (v) => see(v, 'hat')]],
    },
  },
  {
    id: 'water', sky: ['mon', 0.24, 0.60, -30], rain: true, glass: 0.34, start: [0, 6.2, 0], radius: 13, tint: CAT, lucky: 0.34,
    props: [['house', -3.7, -3.0, { color: 'red', turn: 24, sinks: 1.62 }], ['house', 4.4, -5.6, { color: 'blue', turn: -20, s: 0.95, sinks: 1.50 }], ['house', -9.2, -9.4, { color: 'yellow', turn: 40, s: 0.95, sinks: 1.5 }], ['streetlamp', 0.6, -7.2, { color: 'blue', sinks: 1.9 }], ['tree', 9.4, -8.8, { color: 'white', sinks: 1.9 }],
      ['stairs', 7.0, 2.4, { color: 'white', turn: -40 }], ['boat', 0.2, 1.0, { color: 'yellow', turn: 10, s: 1.15 }]],
    spots: [[-2.5, 0.6], [2.7, -0.7], [-0.7, -2.8], [-6.6, 0.8], [1.9, -9.6], [-6.8, -7.2], [6.4, 7.0], [-5.6, 6.6], [7.6, -9.6], [-3.6, -9.8]],
    pool: [['cat', 1.7], 'sewing', 'hen', 'radio', 'thermos', 'clock', ['elephant', 0.7], ['cake', 0.6], 'lamp', ['octopus', 0.5]],
    where: { cat: [0, 1, 2, 3, 4, 5, 7, 8, 9] },
    asks: [{ is: 'with', b: 'boat', n: 3 }, { is: 'on', a: 'cat', b: 'house' }, { is: 'mirror', kind: 'stairs', prop: true, far: 6.4 }],
    after: { 0: (S, who) => { S.water = 1; if (who) S.kept = who.filter((o) => !o.prop).map((o) => [o.kind, o.color]); } },
    /** the water comes: slowly at first, faster once the boat is full. Houses go down to their roofs */
    tide(S, dt) { S.rise = (S.rise || 0) + dt; for (const p of S.props) if (p.sinks) { const to = p.sinks * (S.water ? 1 : Math.min(0.36, S.rise / 200)); p.sunk = Math.min(to, (p.sunk || 0) + dt * (S.water ? 0.085 : 0.02)); } },
    says: {
      0: [['noboat', (v) => !see(v, 'boat')], ['toomany', (v) => toys(v).length > 3], ['more', (v) => toys(v).length < 3], ['half', () => true]],
      1: [['other', on('house', 'cat')], ['roof', (v) => see(v, 'cat') && v.some((o) => o.kind === 'house' && o.in > 0.4)], ['low', (v) => see(v, 'cat')], ['nocat', (v) => v.some((o) => o.kind === 'house' && o.in > 0.4)]],
      2: [['up', (v) => v.some((o) => o.kind === 'stairs' && o.in > 0.38)], ['part', (v) => v.some((o) => o.kind === 'stairs' && o.mirror > 0.1)], ['house', (v) => v.some((o) => o.kind === 'house' && o.in > 0.3)]],
    },
  },
  {
    id: 'grandpa', sky: ['sat', 0.805, 0.845, 0], start: [2.6, 6.4, -14], radius: 14, tint: CAT, lucky: 0.42, lift: { fullmoon: 1.08, moon: 0.4 }, scale: { moon: 0.72 }, clear: true,
    props: [['boat', -3.0, 1.0, { color: 'red', turn: 8, s: 1.15 }], ['grandpa', 3.7, -0.8, { color: 'white', turn: -8 }], ['wick', -6.6, 2.6, { color: 'white', s: 1.5 }], ['tree', -10, -7.6, { color: 'blue', s: 1.1 }]],
    spots: [[-6.8, -5.4], [-2.4, -7.8], [1.3, 1.5], [6.4, 1.7], [2.2, -5.4], [6.9, -3.9], [-9.6, 0.6], [-3.2, 6.4], [7.6, 5.0], [0.8, 10.8]],
    pool: [['elephant', 1.35], ['fullmoon', 1.5], ['moon', 0.7], 'clock', 'lamp', 'flamingo', 'whale', 'egg', 'octopus', 'snowman'],
    where: { fullmoon: [2, 3, 4, 5], elephant: [0, 1, 2, 3, 4, 6, 7, 8, 9] },
    asks: [{ is: 'on', a: 'elephant', b: 'boat' }, { is: 'face', a: 'fullmoon', b: 'grandpa' }, { is: 'sun', b: 'wick', flame: true }],
    says: {
      0: [...['flamingo', 'snowman', 'cat', 'whale', 'octopus', 'clock', 'egg', 'lamp', 'moon', 'fullmoon'].map((k) => [`in_${k}`, try_('on', { a: k, b: 'boat' })]), ['almost', (v) => see(v, 'boat') && see(v, 'elephant')], ['empty', (v) => see(v, 'boat')], ['noboat', (v) => see(v, 'elephant')], ['him', (v) => see(v, 'grandpa')]],
      1: [...['moon', 'clock', 'lamp', 'egg', 'snowman', 'elephant', 'octopus', 'whale'].map((k) => [`as_${k}`, mask('grandpa', k)]), ['face', (v) => see(v, 'grandpa') && see(v, 'fullmoon')], ['dark', (v) => see(v, 'grandpa')], ['nohim', (v) => see(v, 'fullmoon')]],
      2: [['near', (v, S) => see(v, 'wick') && S.sunAt(v.cam) && Math.abs(S.sunAt(v.cam).X) < 1.1], ['unlit', (v) => see(v, 'wick')], ['sun', (v, S) => { const s = S.sunAt(v.cam); return s && Math.abs(s.X) < 0.9 && Math.abs(s.Y) < 0.9; }]],
    },
  },
  {
    id: 'dinner', sky: ['fri', 0.10, 0.56, 28], start: [0, 6.6, 0], radius: 14, tint: CAT, breeds: true, seats: [[-2.2, -2.4], [3.75, -0.5], [-3.75, -0.5], [2.2, -2.4]],
    props: [['table', 0, -2.2, { color: 'red' }], ['chair', -2.9, -1.0, { color: 'red', turn: 118 }], ['chair', -1.5, -3.6, { color: 'red', turn: 70 }], ['chair', 1.5, -3.6, { color: 'red', turn: -14 }], ['chair', 2.9, -1.0, { color: 'red', turn: -62 }], ['house', -8.0, -8.0, { color: 'yellow', turn: 32 }], ['phone', 3.1, 4.1, { color: 'white', turn: -28, s: 0.84 }]],
    spots: [[-2.2, -2.4, { first: ['rabbit', 'white'] }], [-6.8, 3.0], [6.6, -6.2], [-2.8, 8.4]],
    pool: ['hen', 'cat', 'thermos', 'lamp', 'cake', 'radio'],
    asks: [{ is: 'each', a: 'rabbit', b: 'chair', least: 3 }, { is: 'last', kind: 'rabbit' }, { is: 'on', a: 'rabbit', b: 'phone' }],
    after: {
      /** they are all there. From now on there is one less each time */
      0: (S, who) => { S.grown = true; S.phase = 'leave'; const at = new Set((who || []).map((o) => o.t)), all = S.spots.filter((s) => s.t?.kind === 'rabbit'); let n = 0; for (const s of all) if (!at.has(s.t) && (who || ++n > 4)) { if (s.t.visible) s.fate = 'vanish'; else { s.t = null; s.empty = true; } } S.home = S.spots.filter((s) => s.t?.kind === 'rabbit' && s.fate !== 'vanish'); S.counted = true; },
      1: (S) => { S.phase = null; for (const s of S.spots) if (s.t?.kind === 'rabbit') s.still = true; },
    },
    /** nobody left: she thinks it over again from the beginning */
    tide(S) { if (S.phase !== 'leave' || S.spots.some((s) => s.t?.kind === 'rabbit')) return (S.alone = 0); S.alone ||= S.time; if (S.time > S.alone + 1.6 && S.home.every((s) => S.away(s))) { for (const s of S.home) { s.empty = false; s.fate = undefined; S.make(s, ['rabbit', s.last?.[1] || 'white']); } S.counted = false; S.events.push({ type: 'again' }); } },
    says: {
      0: [['standing', (v) => many(v, 'rabbit') > many(v, 'chair') && many(v, 'chair') > 1], ['missing', (v) => many(v, 'chair') > many(v, 'rabbit') && many(v, 'rabbit') > 0], ['few', (v) => many(v, 'chair') > 0 && many(v, 'chair') < 3 && many(v, 'rabbit') === many(v, 'chair')], ['nobody', (v) => many(v, 'chair') > 1], ['kids', (v) => many(v, 'rabbit') > 0]],
      1: [['notyet', (v) => many(v, 'rabbit') > 1], ['others', (v, S) => many(v, 'rabbit') === 1 && S.spots.filter((s) => s.t?.kind === 'rabbit').length > 1], ['gone', (v) => many(v, 'rabbit') === 0 && many(v, 'chair') > 1]],
      2: [['other', on('phone', 'rabbit')], ['almost', (v) => see(v, 'phone') && see(v, 'rabbit')], ['silent', (v) => see(v, 'phone')], ['kid', (v) => see(v, 'rabbit')]],
    },
  },
  {
    id: 'you', sky: ['tue', 0.30, 0.76, -40], start: [0, 6.2, 0], radius: 12, tint: CAT, lucky: 0.42,
    props: [['granny', -1.9, -1.4, { color: 'blue', turn: 8 }], ['house', -6.2, -6.6, { color: 'red', turn: 28 }], ['chair', -4.4, 0.4, { color: 'red', turn: 60 }], ['tree', 8.6, -7.4, { color: 'red' }]],
    spots: [[1.2, -0.9, { fate: 'grow', first: ['kid', 'yellow'] }], [3.8, 1.6], [-5.6, 4.0], [0.4, -5.6], [5.6, -4.0], [-2.4, 7.4]],
    pool: [['cat', 1.9], 'hen', 'radio', 'thermos', 'clock', 'cake'],
    /** no photograph keeps you small; and one day you aren't there at all. Where you went there is a light in every window */
    after: { 0: (S) => { S.spots.find((q) => q.fate === 'grow').free = true; }, 1: (S) => { S.spots.find((q) => q.fate === 'grow').age = 9; S.far = 1; } },
    tide(S) { const s = S.far === 1 && S.spots.find((q) => q.fate === 'grow'); if (s && !s.t && S.away({ x: 4, z: -30 }) && S.away({ x: -4, z: -30 })) { S.far = 2; S.props.push(S.put(['city', 1.5, -52, { color: 'blue' }]), S.put(['photographer', -1.6, -27, { color: 'yellow', turn: 4 }])); } },
    asks: [{ is: 'size', a: 'kid', b: 'cat', lo: 0.88, hi: 1.13 }, { is: 'size', a: 'kid', b: 'granny', lo: 1.12 }, { is: 'none', kind: 'kid', with: 'granny' }],
    says: {
      0: [['tall', (v, S) => try_('size', { a: 'kid', b: 'cat', lo: 1.13 })(v, S)], ['small', (v, S) => try_('size', { a: 'kid', b: 'cat', hi: 0.88 })(v, S)], ['nocat', (v) => see(v, 'kid')], ['nokid', (v) => see(v, 'cat')], ['her', (v) => see(v, 'granny')]],
      1: [['notyet', (v, S) => try_('size', { a: 'kid', b: 'granny', hi: 1.12 })(v, S)], ['nome', (v) => see(v, 'kid')], ['gone', (v) => see(v, 'granny')]],
      2: [['still', (v) => see(v, 'kid', 0.03)], ['where', () => true]],
    },
  },
  {
    id: 'names', sky: ['fog', 0.34, 0.52, 20], fog: true, fogs: [13.6, 10.4, 8.8], glass: 0.62, start: [0, 5.8, 0], radius: 13, tint: CAT, lucky: 0.3, lift: { moon: 0.9 },
    props: [['boat', -3.2, 1.6, { color: 'yellow', turn: 12 }], ['granny', 2.5, 0.0, { color: 'blue', turn: -8, twin: 'girl' }], ['house', -7.4, -7.0, { color: 'red', turn: 34 }], ['plinth', 7.6, -5.4, { color: 'white', s: 0.5 }], ['helmet', 7.6, -5.4, { turn: 10, y: 0.51 }], ['tree', 9.3, -7.4, { color: 'white', s: 0.9 }], ['phone', 0.2, -3.6, { color: 'white', s: 0.84, turn: 14 }], ['moon', 0.4, 11.2, { color: 'yellow', turn: 180 }]],
    spots: [[-1.2, -1.4], [-5.8, -1.6], [2.2, -6.6], [5.8, 2.8], [-6.6, 5.6], [-2.6, -9.0], [4.6, 7.4], [-9.6, 0.8]],
    pool: ['elephant', ['cat', 1.2], 'hen', 'sewing', 'clock', 'whale', 'flamingo', 'octopus', 'lamp', 'snowman', 'cake'],
    /** it gets thicker with every photograph */
    tide(S, dt) { const n = Math.min(2, S.asks.filter((a) => a.done).length); S.sight += (S.level.fogs[n] - S.sight) * Math.min(1, dt * 0.35); S.mist = [S.sight * 0.46, S.sight * 1.26]; },
    asks: [{ is: 'on', ease: 1.6 }, { is: 'mirror', kind: 'granny', prop: true, far: 4 }, { is: 'answer', of: { home: ['house'], boat: ['boat'], helmet: ['helmet', 'tree'], moon: ['moon'] } }],
    says: {
      0: [['two', (v) => toys(v).length > 1], ['one', (v) => toys(v).length === 1], ['none', () => true]],
      1: [['old', (v) => v.some((o) => o.kind === 'granny' && o.in > 0.38)], ['part', (v) => v.some((o) => o.kind === 'granny' && o.mirror > 0.1)]],
      2: [['which', (v) => ['house', 'boat', 'helmet', 'moon'].filter((k) => v.some((o) => o.kind === k && o.in > 0.2 && o.open > 0.3)).length > 1], ['far', (v) => v.some((o) => ['house', 'boat', 'helmet', 'moon', 'tree'].includes(o.kind) && o.open > 0.05)], ['you', () => true]],
    },
  },
  {
    id: 'letter', sky: ['sat', 0.84, 0.86, 0], clear: true, start: [0, 3.8, 0], radius: 13, tint: CAT, lift: { moon: 0.76 },
    props: [['frame', 0, 0, { color: 'red', s: 1.12 }], ['tree', -7, -7, { color: 'white' }], ['tree', 8, 8, { color: 'red' }]],
    spots: [[-0.86, 6.4, { first: ['boy', 'blue'], turn: 172, still: true }], [0.86, 6.4, { first: ['girl', 'red'], turn: 188, still: true }], [-6.4, 2.4], [7.2, -2.4]],
    pool: ['cat', 'thermos', 'radio', 'hen', 'clock'],
    asks: [{ is: 'framed', a: 'house', b: 'frame', fill: 0.12 }, { is: 'framed', a: 'boy', also: 'girl', b: 'frame', fill: 0.18 }, { is: 'sun', b: 'frame', through: true }],
    says: {
      0: [['apart', (v, S) => see(v, 'frame') && see(v, S.asks[0].a)], ['bare', (v) => see(v, 'frame')], ['frame', () => true]],
      1: [['almost', (v) => see(v, 'frame') && see(v, 'boy') && see(v, 'girl')], ['pair', (v) => see(v, 'boy') || see(v, 'girl')], ['back', () => true]],
      2: [['near', (v, S) => see(v, 'frame') && Math.abs(S.sunAt(v.cam)?.X) < 1], ['stamp', () => true]],
    },
  },
  {
    id: 'portrait', sky: ['fri', 0.46, 0.77, -32], start: [0, 6.6, 0], radius: 13, glass: 0.7, tint: CAT,
    props: [['photographer', 0.95, -1.6, { color: 'yellow', turn: -8, twin: 'kid' }], ['chair', -4.6, -2.8, { color: 'red', turn: 28 }], ['house', 7.6, -7.6, { color: 'red', turn: -30 }], ['tree', -8.6, -8.4, { color: 'red' }]],
    spots: [[-6.6, 3.6], [6.2, 4.6], [3.4, 9.6], [-4.2, 8.6]],
    pool: ['cat', 'cake', 'lamp', 'clock', 'radio', 'hen'],
    asks: [{ is: 'shown', kind: 'photographer', size: 0.32 }, { is: 'mirror', kind: 'photographer', prop: true, far: 5 }, { is: 'portrait', of: ['granny', 'photographer'] }],
    // She steps in only once both places are out of sight. Never move the player.
    tide(S) {
      if (!S.asks[1].done || S.joined || S.asks[2].done) return;
      const here = { x: -0.95, z: -1.6 };
      const photographer = S.props.find((p) => p.kind === 'photographer');
      if (!S.away(here) || !S.away(photographer) || Math.hypot(S.x - here.x, S.z - here.z) < 1.6) return;
      S.joined = S.put(['granny', here.x, here.z, { color: 'blue', turn: 8, twin: 'girl' }]);
      S.props.push(S.joined);
      S.events.push({ type: 'join', t: S.joined });
    },
    says: {
      0: [['far', (v) => see(v, 'photographer')], ['yellow', () => true]],
      1: [['old', (v) => see(v, 'photographer', 0.38)], ['part', () => true]],
      2: [['turn', (v, S) => !S.joined], ['half', (v) => see(v, 'granny') && see(v, 'photographer')], ['one', (v) => see(v, 'granny') || see(v, 'photographer')], ['here', () => true]],
    },
  },
  {
    id: 'birthday', sky: ['thu', 0.84, 1.06, -24], start: [0, 5.8, 0], radius: 12, tint: CAT, glass: 0.55, gentle: true,
    props: [['cake', 0, -1.2, { color: 'red', s: 1.42 }], ['tree', 6, -8, { color: 'blue' }], ['house', -6.2, -7.6, { color: 'yellow', turn: 22 }], ['chair', 4, 3, { color: 'red', turn: -36 }]],
    spots: [[-3.6, 1.3, { first: ['cat', 'yellow'], still: true, turn: 26 }], [5.8, -3], [-4.8, 6.4], [1.2, 9]],
    pool: ['radio', 'clock', 'hen', 'thermos', 'lamp'],
    asks: [{ is: 'shown', kind: 'cake', size: 0.22 }, { is: 'wish' }, { is: 'share', of: ['cake', 'cat'] }],
    after: { 0: (S) => { S.candles = 3; S.sawCake = true; }, 1: (S) => { S.candles = 1; } },
    tide: birthday,
    says: {
      0: [['near', (v) => see(v, 'cake')], ['cake', () => true]],
      1: [['again', (v, S) => S.candles > 1], ['last', () => true]],
      2: [['alone', (v) => see(v, 'cake')], ['hungry', (v) => see(v, 'cat')]],
    },
  },
  {
    id: 'moving', sky: ['sat', 0.46, 0.83, 36], start: [0, 0, 0], radius: 12, tint: CAT, gentle: true,
    props: [['house', -5.8, -8.8, { color: 'red', turn: 18 }], ['tree', 6.2, -8.2, { color: 'yellow' }], ['boat', 2.4, 8.6, { color: 'white', turn: -12 }]],
    spots: movingDay(), pool: HOUSEHOLD.map(([kind]) => kind),
    asks: [{ is: 'pack' }, { is: 'pack' }, { is: 'pack' }],
    says: Object.fromEntries([0, 1, 2].map((i) => [i, [
      ['kept', (v, S) => toys(v).some((o) => Math.abs(o.X) < 0.25 && S.packed?.some(([k]) => k === o.kind))],
      ['near', (v) => toys(v).length], ['empty', () => true],
    ]])),
    after: Object.fromEntries([0, 1, 2].map((i) => [i, (S, who) => {
      if (!who) return;
      const o = who[0];
      (S.packed ||= []).push([o.kind, o.color]);
      o.t.spot.fate = 'vanish';
      o.t.packed = true;
      o.t.pinned = false;
    }])),
  },
  {
    id: 'shore', sky: ['sat', 0.80, 1.02, 14], start: [0, 5.4, 0], radius: 12, tint: CAT, quiet: true, door: 'red', gentle: true,
    props: [['chair', 0, -1.2, { color: 'red', turn: 28 }]],
    spots: [[0, -1.2, { first: ['sitter', 'blue'], turn: 28, still: true }], [-1.7, -0.7, { first: ['cat', 'yellow'], turn: 24, still: true }]],
    kept: [[-3.4, -2.6], [2.3, -2.4], [3.9, -1.2]],
    pool: ['lamp', 'cat', 'clock', 'cactus', 'hen', 'radio'],
    asks: [{ is: 'shown', kind: 'sitter', size: 0.13 }, { is: 'shown', kind: 'door', size: 0.16 }],
    tide(S) { if (S.asks[0].done && !S.visitorGone && S.away({ x: 16, z: -18 })) S.visitorGone = true; },
    after: {
      /** she is on the last photograph now. Everything that isn't will be gone once you look away */
      0: (S) => { for (const s of S.spots) if (s.t) { s.still = false; s.fate = 'vanish'; } const q = S.behind(), s = S.addSpot({ x: q.x, z: q.z, fate: 'door', first: ['door', 'red'], turn: (Math.atan2(S.x - q.x, S.z - q.z) * 180) / Math.PI, s: 1.12 }); s.t.fresh = true; S.homeward = s; S.events.push({ type: 'door', t: s.t }); },
      /** the way out is on it now. Is she? */
      1: (S, who) => { const s = S.homeward, t = s.t; S.both = !!who && S.spots.some((q) => q.t?.kind === 'sitter' && q.t.visible && q.t.o?.in > 0.3); s.t = null; s.empty = true; S.door = S.put(['door', t.x, t.z, { color: 'red', s: 1.12 }]); Object.assign(S.door, { yaw: t.yaw, open: true, solid: 0, born: S.time, exit: true }); S.events.push({ type: 'open', t: S.door }); },
    },
    says: {
      0: [['far', (v) => v.some((o) => o.kind === 'sitter' && o.in > 0.5)], ['me', () => true]],
      1: [],
    },
  },
  {
    id: 'herturn', sky: ['fri', 0.22, 0.54, -32], start: [0, 4.3, 0], radius: 11, tint: CAT, gentle: true,
    mark: [0.55, 1.65],
    props: [['granny', 0, -3.8, { color: 'blue', turn: 6 }], ['chair', -1.18, 1.65, { color: 'red', turn: 200 }],
      ['tree', 5.3, 9, { color: 'red' }], ['house', -6.5, 9.1, { color: 'red', turn: 156 }]],
    spots: [[2.45, 1.84, { first: ['cat', 'yellow'], still: true, turn: 195 }]], pool: ['cat'],
    asks: [{ is: 'shown', kind: 'granny', size: 0.13 }, { is: 'smile' }],
    tide(S, dt) {
      if (!S.asks[0].done || S.asks[1].done || S.hush > S.time) return;
      S.pose = inPlace(S) ? (S.pose || 0) + dt : 0;
    },
    says: { 0: [['near', (v) => see(v, 'granny')], ['over', () => true]], 1: [] },
  },
];
// A loose roll of negatives, separate from the numbered pages and their ending.
export const ROLL = [
  {
    id: 'broadcast', sky: ['fri', 0.74, 0.92, 38], start: [-1.85, 3.2, 0], radius: 13, gentle: true, tint: CAT,
    props: [['house', -6.6, -8, { color: 'red', turn: 22 }], ['tree', 6.5, -7, { color: 'yellow' }], ['chair', 5.4, 4, { color: 'red', turn: -48 }]],
    spots: [[-1.85, -1, { first: ['radio', 'blue'], turn: 12, still: true }], [1.85, -1, { first: ['clock', 'red'], turn: -12, still: true }]],
    pool: ['cat'], asks: [{ is: 'shown', kind: 'radio', size: 0.2 }, { is: 'close', kind: 'clock', size: 0.46 }, { is: 'share', of: ['radio', 'cat', 'clock'] }],
    tide(S) {
      if (!S.asks[1].done || S.asks[2].done || S.guest) return;
      const seat = { x: 0, z: -0.7 };
      if (!S.away(seat) || Math.hypot(S.x - seat.x, S.z - seat.z) < 1.4) return;
      S.guest = S.addSpot({ ...seat, first: ['cat', 'yellow'], still: true, turn: -12 }).t;
      S.events.push({ type: 'join', t: S.guest });
    },
    says: {
      0: [['blue', () => true]],
      1: [['near', (v) => see(v, 'clock')], ['right', () => true]],
      2: [['turn', (_, S) => !S.guest], ['wide', () => true]],
    },
  },
  {
    id: 'ferry', sky: ['thu', 1.08, 1.17, 180], start: [2.5, 5.5, -24], radius: 15, night: true, glass: 0.75, gentle: true, tint: CAT,
    props: [['boat', 0, 0, { color: 'yellow', s: 1.14 }], ['streetlamp', -5.2, -2.2, { color: 'blue' }], ['house', -10.2, -6, { color: 'red', turn: 38 }], ['tree', -8.4, -8.4, { color: 'blue' }]],
    spots: [[1.9, -3.05, { first: ['moon', 'yellow'], still: true, turn: -12 }]], pool: ['moon'],
    lift: { moon: 0 }, scale: { moon: 0.72 },
    asks: [{ is: 'shown', kind: 'boat', size: 0.2 }, { is: 'mirror', kind: 'moon' }, { is: 'on', a: 'moon', b: 'boat', ease: 1.32, show: 0.13 }],
    says: {
      0: [['boat', () => true]],
      1: [['high', (v) => see(v, 'moon')], ['water', () => true]],
      2: [['apart', (v) => see(v, 'moon') && see(v, 'boat')], ['back', () => true]],
    },
  },
  {
    id: 'window', sky: ['mon', 0.09, 0.36, -38], start: [0, 2.95, 0], radius: 16, gentle: true, tint: CAT,
    props: [['frame', 0, 0, { color: 'red' }], ['house', 7, -9, { color: 'yellow', turn: -25 }], ['tree', -6.2, 9, { color: 'red' }]],
    spots: [[0, -3.8, { first: ['girl', 'red'], turn: 0, still: true }], [0, 3.8, { first: ['kid', 'yellow'], turn: 180, still: true }]],
    pool: ['cat'],
    asks: [{ is: 'framed', a: 'girl', b: 'frame', ink: 'red', fill: 0.22, clear: true }, { is: 'framed', a: 'kid', b: 'frame', ink: 'yellow', fill: 0.22, clear: true }, { is: 'profile', of: ['girl', 'kid'] }],
    says: {
      0: [['girl', () => true]],
      1: [['other', (v) => see(v, 'girl')], ['kid', () => true]],
      2: [['edge', (v) => see(v, 'kid') && see(v, 'girl')], ['both', () => true]],
    },
  },
];
export const PAGES = [...STORY, ...ROLL];
export const pageIndex = (id) => PAGES.findIndex((l) => l.id === id);
export const PHOTOS = STORY.reduce((n, l) => n + l.asks.length, 0);

// Optional hints point to one workable view. They never feed back into the camera or scoring.
export function rollView(id, i, aspect) {
  const tall = aspect < 1.2;
  if (id === 'broadcast') return [
    [-1.85, 3.2, 0, -0.18], [1.85, tall ? 0.6 : 1.88, 0, -0.26], [0, tall ? 7.2 : 4.2, 0, -0.1],
  ][i];
  if (id === 'ferry') return [
    [2.5, 5.5, -0.42, -0.13], [1.9, tall ? 0.55 : 1.05, 0, aspect < 0.75 ? -1.04 : aspect < 1.25 ? -0.86 : -0.74], [-4.6, 7.4, 0.553, -0.09],
  ][i];
  if (id === 'window') return [
    [0, 2.95, 0, -0.02], [0, -2.95, Math.PI, -0.02], [tall ? -13 : -8, 0, Math.PI / 2, -0.06],
  ][i];
}

/** a page, with what the family carried out of the village standing about on the last ones */
export function pageFor(i, { kept = null, answer = null, packed = null } = {}) {
  const L = PAGES[i], out = { ...L, story: true, steps: true, page: i, rollPage: i >= STORY.length, scale: { cat: 0.8, ...L.scale } };
  if (L.id === 'letter') {
    out.answer = Object.hasOwn(LETTER, answer) ? answer : 'home';
    const [kind, color, s] = LETTER[out.answer];
    out.spots = [...L.spots, [2.1, -5.6, { first: [kind, color], turn: 0, s, still: true }]];
    out.asks = [{ ...L.asks[0], a: kind, ink: color }, ...L.asks.slice(1)];
  }
  if (L.id === 'moving') out.spots = movingDay(kept);
  const luggage = packed?.length ? packed : kept;
  if (L.kept && luggage) out.spots = [...L.spots, ...luggage.filter(([kind]) => kind !== 'cat').map(([kind, color], k) => [...L.kept[k], { first: [kind, color], still: true }])];
  return out;
}
