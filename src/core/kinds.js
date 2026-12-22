// Everything that can stand in the lake. Text lives in i18n; the numbers in the text come from here.
//   pts   base points          tier  0 = starting set, 1..3 = shop rarity
//   wide  how much room the model takes, used for placing it

export const COLORS = ['red', 'yellow', 'blue', 'white'];

export const KINDS = {
  // the six ordinary things everyone starts with
  chair: { pts: 10, tier: 0 },
  lamp: { pts: 10, tier: 0 },
  door: { pts: 10, tier: 0 },
  tub: { pts: 10, tier: 0 },
  cactus: { pts: 10, tier: 0 },
  phone: { pts: 10, tier: 0 },

  // what looking does to them
  whale: { pts: 20, tier: 1, alive: true, period: 5, air: 1.7, x: 4 },              // jumps; worth x4 in the air
  cat: { pts: 15, tier: 1, alive: true, grow: 5 },                                    // follows your eyes, loves the camera
  elephant: { pts: 25, tier: 1, alive: true, joy: 15, cap: 6 },                       // never forgets; happier each time you look back
  rabbit: { pts: 8, tier: 2, alive: true, max: 7 },                                   // one more each time you look back
  goldfish: { pts: 15, tier: 2, alive: true, secs: 7 },                               // after 7 s it thinks it is its neighbour
  egg: { pts: 5, tier: 1, alive: true, secs: 6 },                                     // hatches if you keep watching
  ghost: { pts: 60, tier: 1, alive: true, secs: 0.45 },                               // gone if you look straight at it
  candle: { pts: 5, tier: 1, rate: 6, cap: 95 },                                      // brighter the longer you watch
  snowman: { pts: 75, tier: 1, rate: 8 },                                             // melts while you watch
  owl: { pts: 15, tier: 2, alive: true, fov: 1.18 },                                  // you see wider with it in view
  clock: { pts: 10, tier: 2, slow: 0.5 },                                             // the sun slows while it is in view
  fridge: { pts: 12, tier: 2, x: 2 },                                                 // keeps its neighbours fresh, and worth double

  // where they stand in the picture
  flamingo: { pts: 15, tier: 1, alive: true, add: 5 },                                // at the edge of the picture
  mirror: { pts: 10, tier: 2 },                                                       // becomes what stands opposite
  streetlamp: { pts: 10, tier: 1 },                                                   // the thing to its right counts twice
  hand: { pts: 10, tier: 1, x: 3, period: 3 },                                        // points left, then right
  blackhole: { pts: 0, tier: 3, x: 4 },                                               // eats both neighbours
  spider: { pts: 8, tier: 2, alive: true },                                           // ties neighbours together

  // how they link
  chameleon: { pts: 15, tier: 2, alive: true },                                       // every colour
  octopus: { pts: 15, tier: 2, alive: true },                                         // every kind

  // when you press the shutter
  moon: { pts: 10, tier: 1, late: 100 },                                              // worth more as the sun sinks
  signal: { pts: 15, tier: 1, add: 6, red: 1.9, green: 1.5, yellow: 0.7 },            // go on green
  cake: { pts: 15, tier: 1, add: 12 },                                                // on the last frame of the day
  hourglass: { pts: 10, tier: 1, secs: 6 },                                           // turns the sun back
  vending: { pts: 10, tier: 1, light: 6 },                                            // pays out light
  gift: { pts: 10, tier: 2 },                                                         // one more frame today
  ufo: { pts: 15, tier: 2 },                                                          // takes the thing on its right away for good
  copier: { pts: 10, tier: 3 },                                                       // prints another of the thing on its left

  // never sold
  dino: { pts: 90, tier: -1, alive: true },
  eye: { pts: 0, tier: -1, dark: true, fast: 2.5 },
  shadow: { pts: 0, tier: -1, dark: true, x: 0.5 },
  photographer: { pts: 40, tier: -1, alive: true, rate: 1 / 130, period: 2.9, flash: 0.55, x: 2 },   // somebody else, taking a picture of you
};

export const BASICS = Object.keys(KINDS).filter((k) => KINDS[k].tier === 0);
export const SPECIALS = Object.keys(KINDS).filter((k) => KINDS[k].tier > 0);
export const PRICE = { 0: 5, 1: 8, 2: 12, 3: 17 };

// lenses and small gear: always on, five pockets
export const GEAR = {
  wide: { price: 26, tier: 2, fov: 1.25 },
  tele: { price: 24, tier: 2, fov: 0.7, x: 2.5 },
  fish: { price: 34, tier: 3, fov: 1.5, less: 5 },
  redf: { price: 18, tier: 1, color: 'red' },
  yellowf: { price: 18, tier: 1, color: 'yellow' },
  bluef: { price: 18, tier: 1, color: 'blue' },
  whitef: { price: 18, tier: 1, color: 'white' },
  mono: { price: 32, tier: 3, k: 0.75 },
  macro: { price: 20, tier: 1, x: 2.5 },
  golden: { price: 26, tier: 2, x: 2, secs: 15 },
  first: { price: 17, tier: 1, add: 7 },
  last: { price: 26, tier: 2, x: 2.5 },
  long: { price: 20, tier: 1, rate: 0.35, cap: 7 },
  shaky: { price: 20, tier: 1, add: 6, speed: 70 },
  tripod: { price: 18, tier: 1, add: 4, secs: 2 },
  yarn: { price: 24, tier: 2 },
  twins: { price: 24, tier: 2, n: 3 },
  loner: { price: 18, tier: 1, pts: 30 },
  crowd: { price: 24, tier: 2, n: 6, x: 2 },
  sym: { price: 18, tier: 1, add: 4 },
  four: { price: 18, tier: 1, add: 5 },
  album: { price: 24, tier: 2, every: 4 },
  heart: { price: 22, tier: 2, grow: 4 },
  note: { price: 22, tier: 2 },
  watch: { price: 18, tier: 1, secs: 15 },
  roll: { price: 24, tier: 2, films: 1 },
  tidy: { price: 20, tier: 1, base: 28, k: 1.5 },
  hoard: { price: 20, tier: 1, every: 9 },
  still: { price: 38, tier: 3, x: 2 },
};
export const GEAR_SLOTS = 5;

/** points a photographed thing keeps for good */
export const GROW = 3;

// cameras: how a week begins
export const CAMERAS = {
  simple: { films: 4, secs: 60 },
  instant: { films: 3, secs: 60, grow: 7 },
  slr: { films: 5, secs: 48, gear: 'filter' },
  roll: { roll: 24, secs: 60 },                       // one film for the whole week
  pinhole: { films: 2, secs: 70, x: 2.2 },
};

// special weather, on the calendar from the start of the week. ease = how much the day's target is lowered,
// measured with tools/sim/weather.mjs and then rounded towards the player
export const WEATHER = {
  clear: { ease: 1 },
  fog: { sides: 0.10, ease: 0.6 },
  upside: { roll: Math.PI, ease: 0.9 },
  blink: { every: 7, ease: 0.9 },
  solstice: { secs: 0.62, ease: 0.82 },
  rain: { colorless: true, ease: 0.58 },
  wind: { speed: 0.17, ease: 0.9 },
  meteor: { every: 3.4, ease: 0.92 },
  eyes: { add: ['eye', 'eye', 'eye'], ease: 0.82 },
  eclipse: { add: ['shadow', 'shadow'], dark: true, ease: 0.8 },
  slip: { slip: 4, ease: 0.82 },                                                         // the last rule breaks: things change even while you look
};
export const WEATHER_BY_DAY = { 3: ['fog', 'upside', 'blink', 'solstice'], 5: ['rain', 'wind', 'meteor', 'eyes'], 7: ['eclipse', 'slip'] };
