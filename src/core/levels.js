// Twelve places on the lake, one roll of film. Metres; the player starts looking north (-z).
//   sky    [theme, time at the start, time after a few minutes, where the sun stands in degrees]
//   props  [model, x, z, { s: size, turn: degrees, color }]   these never change
//   spots  [x, z, { first: [kind, colour], pool, still }]     these do, whenever you can't see them
//   pool   what they turn into: kinds, or [kind, weight]
//   asks   the photographs on the slip; see asks.js
export const LEVELS = [
  {
    id: 'shore', sky: ['mon', 0.16, 0.5, 34], start: [0, 1.5, 0], radius: 11, par: 4, steps: true, gentle: true,
    props: [['boat', -4.6, -5.2, { color: 'yellow', turn: 24 }], ['tree', 7.4, -8.5, { color: 'red', s: 0.95 }]],
    spots: [[0, -3.6, { first: ['chair', 'red'] }]],
    later: [[-2.7, -6.4], [2.9, -5.4], [-3.4, 4.2], [3.8, 3.2]],
    pool: ['chair', 'lamp', 'phone', ['cat', 1.2], 'cactus'],
    asks: [{ is: 'count', kind: 'chair' }, { is: 'count', kind: 'cat' }, { is: 'close', kind: 'cat', size: 0.5 }],
  },
  {
    id: 'memory', sky: ['tue', 0.3, 0.72, -40], start: [0, 3, 0], radius: 12, par: 7, lucky: 0.46,
    props: [['tree', -8.4, -7, { color: 'yellow' }], ['stairs', 8.2, -6.5, { color: 'white', turn: -28, s: 0.9 }]],
    spots: [[-3.6, -2.6], [-1.3, -5.2], [1.5, -4.4], [4, -2.2], [3.2, 5.6], [-3.4, 6.2]],
    pool: [['cat', 2], 'chair', 'lamp', 'cactus', 'goldfish', 'owl'],
    asks: [{ is: 'count', kind: 'cat', n: 2 }, { is: 'count', color: 'red', n: 2 }, { is: 'count', kind: 'cat', n: 3 }],
  },
  {
    id: 'tricks', sky: ['wed', 0.22, 0.6, 60], start: [0, 6, 0], radius: 14, par: 7,
    props: [['boat', -2.6, 1.6, { color: 'red', turn: 8, s: 1.15 }], ['tub', 2.7, 2.2, { color: 'white', turn: -10 }], ['plinth', 0.2, -1.2, { color: 'blue' }]],
    spots: [[-6.4, -5.6], [-2.2, -8.4], [2.6, -7.6], [6.6, -4.8], [9.4, 2.4], [-9, 3.2]],
    pool: [['elephant', 1.4], ['whale', 1.2], ['flamingo', 1.3], 'snowman', 'octopus', 'dino'], stays: [],
    asks: [{ is: 'on', a: 'elephant', b: 'boat' }, { is: 'on', a: 'flamingo', b: 'plinth' }, { is: 'on', a: 'whale', b: 'tub' }],
  },
  {
    id: 'rabbits', sky: ['fri', 0.18, 0.66, 28], start: [0, 4, 0], radius: 12, par: 6, breeds: true, most: 14, steps: true,
    props: [['house', -5.2, -6.6, { color: 'red', turn: 28 }]],
    spots: [[0.4, -1.8, { first: ['rabbit', 'white'] }], [3.8, -4.4], [-2.6, -3.6], [4.4, 3.6], [-4.8, 4]],
    pool: ['cactus', 'chair', 'gift', 'lamp', 'cake'],
    asks: [{ is: 'count', kind: 'rabbit', n: 2 }, { is: 'count', kind: 'rabbit', n: 6 }, { is: 'none', kind: 'rabbit', with: 'house' }],
  },
  {
    id: 'sun', clear: true, sky: ['sat', 0.835, 0.86, 0], start: [3.4, 6.4, -14], radius: 14, par: 4,
    props: [['palm', -1.2, 0.4, { color: 'yellow', s: 1.06 }], ['frame', 3.6, -1.6, { color: 'red', s: 0.98 }], ['candle', -5.6, 1.4, { color: 'blue', s: 1.5 }], ['boat', 6.8, -6.4, { color: 'white', turn: -30 }], ['tree', -9, -8, { color: 'blue', s: 1.1 }]],
    spots: [[-2.8, 8.4], [2.2, 10], [7.6, 4.6]],
    pool: ['flamingo', 'chair', 'whale', 'owl', 'cactus'],
    asks: [{ is: 'sun', b: 'frame', through: true }, { is: 'sun', b: 'palm' }, { is: 'sun', b: 'candle', flame: true }],
  },
  {
    id: 'columns', sky: ['sat', 0.2, 0.62, 48], start: [0, 6.6, 0], radius: 13, par: 10,
    props: [[-3, 2], [3, 2], [-3, -2], [3, -2], [-3, -6], [3, -6], [0, -9]].map(([x, z]) => ['column', x, z, { color: 'white' }]),
    spots: [[-1.5, 0], [1.4, -1.6], [-0.4, -4.4], [-5.4, -0.4], [5.4, -1], [2.2, -7.6], [-2.4, -8]],
    pool: [['cat', 1.2], 'owl', 'phone'], colors: ['red', 'yellow', 'blue'], lucky: 0.36,
    asks: [{ is: 'between', a: 'cat', b: 'column' }, { is: 'row', of: ['red', 'yellow', 'blue'], loose: true }, { is: 'alike', n: 3 }],
  },
  {
    id: 'fog', sky: ['fog', 0.3, 0.5, 20], start: [0, 5, 0], radius: 13, par: 7, sight: 8.4, fog: true,
    props: [['stairs', 4.8, -8, { color: 'white', turn: 20 }]],
    spots: [[-1.4, 0.6], [2, -1.8], [-3.8, -3.6], [0.6, -5.4], [5, 1.8], [-6, 3.2], [6.6, -3.6], [-3, 8], [3, 8.6], [-8, -2.6]],
    pool: [['streetlamp', 1.5], ['elephant', 1.3], 'clock', 'snowman', 'fridge'],
    asks: [{ is: 'count', kind: 'streetlamp', n: 2 }, { is: 'none' }, { is: 'both', kind: 'elephant' }],
  },
  {
    id: 'whales', sky: ['wed', 0.4, 0.78, -30], start: [0, 6.5, 0], radius: 14, par: 6, sync: true,
    props: [['house', 0, -3.4, { color: 'blue', s: 0.9 }], ['boat', 5.6, 2.2, { color: 'red', turn: 40 }]],
    spots: [[-5.2, -4.4], [-1.6, -8.6], [3.2, -8], [6.8, -4.4], [-7.6, 2.6], [7.8, 7]],
    pool: [['whale', 2.6], 'flamingo', 'octopus', 'tub', 'goldfish'], lucky: 0.36,
    asks: [{ is: 'air', kind: 'whale' }, { is: 'air', kind: 'whale', over: 'house' }, { is: 'air', kind: 'whale', n: 3 }],
  },
  {
    id: 'night', sky: ['thu', 1.14, 1.2, 200], start: [0, 6, 0], radius: 13, par: 7, shy: true, night: true, tint: { moon: 'yellow', ghost: 'white' },
    props: [['house', -2.6, -1.4, { color: 'red', turn: 16 }], ['streetlamp', 5, 1.4, { color: 'blue' }], ['tree', 7.4, -7, { color: 'blue' }]],
    spots: [[2, -1.6], [-5.8, 2.4], [0.8, -6], [-4.8, -8], [4.6, -5], [8.6, -1.4], [-9, -3]],
    pool: [['ghost', 1.3], ['moon', 1.3], 'candle', ['cat', 1.2], 'owl', 'lamp'],
    asks: [{ is: 'count', kind: 'ghost' }, { is: 'on', a: 'moon', b: 'house' }, { is: 'count', kind: 'ghost', n: 2 }],
  },
  {
    id: 'upside', sky: ['tue', 0.2, 0.6, 24], start: [0, 6, 0], radius: 13, par: 6, upside: true,
    props: [['stairs', -6.4, -5.6, { color: 'yellow', turn: 30 }], ['boat', 5.4, 1, { color: 'blue', turn: -20 }]],
    spots: [[-1.8, -0.6], [2.2, -2.2], [-3.6, -4.4], [0.6, -6.4], [6, -5.2], [-6.6, 1.6]],
    pool: ['chair', 'flamingo', ['cat', 1.8], 'lamp', 'elephant'], lucky: 0.36,
    asks: [{ is: 'both', kind: 'flamingo' }, { is: 'mirror', kind: 'chair' }, { is: 'mirror', kind: 'cat', n: 2 }],
  },
  {
    id: 'someone', sky: ['fri', 0.5, 0.84, -24], start: [0, 6, 0], radius: 13, par: 5, visitor: true,
    props: [['tree', -7.2, -7, { color: 'yellow', s: 1.05 }], ['plinth', 2.6, -0.6, { color: 'white' }]],
    spots: [[-2.6, -1.4], [0.6, -4.2], [4.8, -3.8], [-5.4, -3.4], [-3.6, 5], [6.4, 3.4]],
    pool: [['cat', 1.4], 'flamingo', 'chair', 'cactus', 'elephant', 'phone'],
    asks: [{ is: 'someone' }, { is: 'someone', you: true }, { is: 'someone', kind: 'cat' }],
  },
  {
    id: 'middle', clear: true, sky: ['sat', 0.78, 0.82, -17], start: [0, 6.4, 0], radius: 13, par: 10, door: 'yellow', word: true,
    props: [],
    spots: [[-4.35, -5.6, { at: 0 }], [-1.45, -6.2, { at: 1 }], [1.45, -6.2, { at: 2 }], [4.35, -5.6, { at: 3 }], [-7, 3], [7, 3]],
    asks: [{ is: 'row', word: 1 }, { is: 'row', word: 2 }, { is: 'row', word: 4 }],
  },
];

/** the last place is about the name of the game, and that depends on the language */
export function levelFor(i, lang) {
  const L = LEVELS[i];
  if (!L.word) return L;
  const word = lang === 'zh' ? ['zh0', 'zh1', 'zh0', 'zh2'] : ['enL', 'enA', 'enK', 'enE'], letters = [...new Set(word)];
  return { ...L, spell: word, pool: [...letters.map((k) => [k, 1.6]), 'cat', 'chair', 'whale', 'cactus'], asks: L.asks.map((a) => ({ is: a.is, of: word.slice(0, a.word), word: a.word })) };
}
export const levelIndex = (id) => LEVELS.findIndex((l) => l.id === id);
