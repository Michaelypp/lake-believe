// What is one look worth, and what does patience buy?   node single.mjs [day]
import { Week } from '../../src/core/week.js';
import { Rng } from '../../src/core/rng.js';
import { playDay } from './bots.mjs';
const day = +(process.argv[2] || 1), N = 400;
const q = (a) => { a.sort((x, y) => x - y); return [.1, .25, .5, .75, .9, .98].map((p) => Math.round(a[Math.floor(a.length * p)])).join(' '); };
const looks = [], by = { novice: [], decent: [], expert: [] };
for (let i = 0; i < N; i++) {
  const w = new Week({ seed: 900 + i * 13 }); w.day = day - 1; w.plan = {};
  const L = w.startDay(); const r = new Rng(i);
  for (let k = 0; k < 6; k++) { for (let j = 0; j < 20; j++) L.step(1 / 20, L.yaw + 0.13); looks.push(L.preview().total); }
}
console.log('one random look  p10 25 50 75 90 98:', q(looks));
for (const s in by) { for (let i = 0; i < N; i++) { const w = new Week({ seed: 900 + i * 13 }); w.day = day - 1; w.plan = {}; const L = w.startDay(); w.target = Infinity; by[s].push(...playDay(w, L, s, new Rng(i + 5))); } console.log(s.padEnd(8), 'photo           :', q(by[s])); }
