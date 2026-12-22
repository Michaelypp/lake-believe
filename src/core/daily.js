// The lake of the day: the same for everyone, worked out from the number of the day alone. Some days are special.
import { SPECIALS, COLORS, GEAR } from './kinds.js';
import { Rng } from './rng.js';

export const DAY_ONE = Date.UTC(2026, 11, 21);
/** day number for a calendar date, counted in the player's own time zone */
export const dayNumber = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAY_ONE) / 864e5) + 1;

const c = (s) => s.split(' ').map((x) => { const [k, l] = x.split(':'); return [k, { r: 'red', y: 'yellow', b: 'blue', w: 'white' }[l]]; });
export const HOLIDAYS = {
  solstice: { kinds: c('snowman:w candle:y moon:w owl:b hourglass:r clock:y'), weather: 'solstice', theme: 'wed' },
  christmas: { kinds: c('snowman:w gift:r gift:y candle:r cake:w owl:w'), weather: 'clear', theme: 'thu' },
  eve: { kinds: c('clock:y hourglass:r candle:w cake:r moon:y whale:b'), weather: 'meteor', theme: 'fri' },
  newyear: { kinds: c('egg:w egg:r cake:y clock:b goldfish:r elephant:w'), weather: 'clear', theme: 'mon' },
  spring: { kinds: c('goldfish:r gift:r candle:r streetlamp:r cake:r cat:y'), gear: 'redf', weather: 'clear', theme: 'sat' },
  valentine: { kinds: c('flamingo:r flamingo:w mirror:w cake:r candle:r cat:b'), gear: 'twins', weather: 'clear', theme: 'sat' },
  fools: { kinds: c('chameleon:r octopus:b mirror:y egg:w goldfish:y hand:r'), weather: 'upside', theme: 'tue' },
  midautumn: { kinds: c('moon:y moon:w moon:r moon:b rabbit:w cake:y'), weather: 'clear', theme: 'fri' },
  halloween: { kinds: c('ghost:w ghost:y spider:r cat:b owl:y candle:y'), weather: 'eyes', theme: 'fri' },
};
const FIXED = { '12-21': 'solstice', '12-22': 'solstice', '12-24': 'christmas', '12-25': 'christmas', '12-31': 'eve', '1-1': 'newyear', '2-14': 'valentine', '4-1': 'fools', '10-31': 'halloween' };
const LUNAR = { '2027-2-6': 'spring', '2027-9-15': 'midautumn', '2028-1-26': 'spring', '2028-10-3': 'midautumn', '2029-2-13': 'spring', '2029-9-22': 'midautumn' };

export function holiday(n) {
  const d = new Date(DAY_ONE + (n - 1) * 864e5), day = `${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
  return LUNAR[`${d.getUTCFullYear()}-${day}`] || FIXED[day] || null;
}

export function dailyLake(n) {
  const r = new Rng('lake-' + n), pool = r.shuffle(SPECIALS.filter((k) => !['ufo', 'copier', 'vending'].includes(k)));
  const gears = r.shuffle(Object.keys(GEAR).filter((g) => !['heart', 'roll', 'watch', 'tidy', 'album', 'fish'].includes(g)));
  const plain = { kinds: pool.slice(0, 6).map((k) => [k, r.pick(COLORS)]), gear: gears.slice(0, 2), weather: r.chance(0.45) ? r.pick(['fog', 'upside', 'blink', 'wind', 'meteor', 'eyes', 'rain', 'eclipse']) : 'clear', theme: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'][r.int(6)] };
  const id = holiday(n), h = HOLIDAYS[id];
  if (!h) return plain;
  return { ...plain, ...h, id, gear: h.gear ? [h.gear, gears.find((g) => g !== h.gear)] : plain.gear };
}
