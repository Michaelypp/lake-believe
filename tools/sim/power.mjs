// How strong is each lens and each thing? Average day score with it, against without it.
//   node power.mjs [skill] [n]
import { Week } from '../../src/core/week.js';
import { Rng } from '../../src/core/rng.js';
import { GEAR, SPECIALS, COLORS } from '../../src/core/kinds.js';
import { playDay } from './bots.mjs';

const skill = process.argv[2] || 'decent', N = +(process.argv[3] || 250);
function trial(setup, seed, day = 4) {
  const w = new Week({ seed });
  setup(w, new Rng(seed + 5));
  w.day = day - 1;
  w.plan = {};
  const L = w.startDay();
  w.target = Infinity;
  playDay(w, L, skill, new Rng(seed + 99));
  return L.total;
}
const mean = (f) => { let s = 0; for (let i = 0; i < N; i++) s += trial(f, 1000 + i * 17); return s / N; };
// a middling world to measure in: a few specials already bought, things photographed a couple of times
const mid = (w, r) => { for (const k of ['flamingo', 'moon', 'elephant']) w.add(k, r.pick(COLORS)); for (const c of w.deck) c.memo = r.int(3); w.photos = 14; };
const base = mean(mid);
console.log('base', skill, Math.round(base));
const out = {};
for (const id of Object.keys(GEAR)) out[id] = mean((w, r) => { mid(w, r); w.gear.add(id); }) / base;
for (const k of SPECIALS) out[k] = mean((w, r) => { mid(w, r); w.add(k, r.pick(COLORS)); w.add(k, r.pick(COLORS)); }) / base;
const rows = Object.entries(out).sort((a, b) => b[1] - a[1]);
for (const [k, v] of rows) console.log(k.padEnd(12), GEAR[k] ? 'gear  ' : 'thing2', v.toFixed(2), '#'.repeat(Math.max(0, Math.round((v - 0.8) * 25))));
import fs from 'fs';
if (skill === 'decent') fs.writeFileSync(new URL('./power.json', import.meta.url), JSON.stringify(out, null, 1));
