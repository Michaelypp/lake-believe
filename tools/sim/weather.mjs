// How much does each kind of weather cost? Used to set the target discount.   node weather.mjs [n]
import { Week } from '../../src/core/week.js';
import { Rng } from '../../src/core/rng.js';
import { WEATHER, COLORS, GEAR } from '../../src/core/kinds.js';
import { playDay } from './bots.mjs';
const N = +(process.argv[2] || 200);
const res = {};
for (const w of Object.keys(WEATHER)) for (const skill of ['novice', 'decent', 'expert']) {
  let s = 0;
  for (let i = 0; i < N; i++) {
    const r = new Rng(i * 7 + 3), k = new Week({ seed: 300 + i * 11 });
    for (const x of ['flamingo', 'moon', 'spider', 'snowman']) k.add(x, r.pick(COLORS));
    k.gear.add(r.pick(['redf', 'bluef', 'yellowf', 'whitef'])); k.gear.add(r.pick(['tripod', 'first', 'sym', 'macro']));
    for (const c of k.deck) c.memo = r.int(3);
    k.photos = 12; k.day = 4; k.plan = { 5: w };
    const L = k.startDay(); k.target = Infinity; playDay(k, L, skill, new Rng(i + 9)); s += L.total;
  }
  (res[w] ||= {})[skill] = s / N;
}
for (const w in res) console.log(w.padEnd(10), Object.entries(res[w]).map(([s, v]) => `${s} ${(v / res.clear[s]).toFixed(2)}`).join('  '));
