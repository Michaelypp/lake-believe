// Whole weeks played by bots: how far does each skill get?   node week.mjs [n] [--free]
import fs from 'fs';
import { Week, DAYS, TARGETS } from '../../src/core/week.js';
import { Rng } from '../../src/core/rng.js';
import { playDay, shopper } from './bots.mjs';
const N = +(process.argv[2] || 200), free = process.argv.includes('--free'), camera = (process.argv.find((a) => a.startsWith('--camera=')) || '--camera=simple').slice(9);
let power = {};
try { power = JSON.parse(fs.readFileSync(new URL('./power.json', import.meta.url))); } catch { /* first run */ }
const pct = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] ?? 0;
for (const skill of ['novice', 'decent', 'expert']) {
  const reach = new Array(DAYS + 2).fill(0), totals = Array.from({ length: DAYS + 1 }, () => []), light = Array.from({ length: DAYS + 1 }, () => []), left = Array.from({ length: DAYS + 1 }, () => []);
  let wins = 0, gear = 0, deck = 0, end = 0, letters = 0, days = 0;
  for (let i = 0; i < N; i++) {
    const w = new Week({ seed: 5000 + i * 31, camera }), rng = new Rng(i * 77 + 1);
    let alive = true;
    for (let d = 1; d <= DAYS && alive; d++) {
      const L = w.startDay();
      reach[d]++;
      if (free) w.target = Infinity;
      playDay(w, L, skill, rng);
      totals[d].push(L.total);
      if (free) { w.target = 0; L.left = Math.max(L.left, 14); }
      if (L.total < w.target) { alive = false; end += d; break; }
      left[d].push(L.left);
      const pay = w.endDay();
      light[d].push(pay.total);
      if (d < DAYS) shopper(w, rng, power, skill);
    }
    letters += w.answered || 0; days += Math.max(0, w.day - 1);
    if (alive) { wins++; gear += w.gear.size; deck += w.deck.length; }
  }
  console.log(`\n${skill}: wins ${(wins / N * 100).toFixed(0)}%  gear at end ${(gear / Math.max(1, wins)).toFixed(1)}  deck ${(deck / Math.max(1, wins)).toFixed(0)}  letters answered ${(letters / Math.max(1, days) * 100).toFixed(0)}%`);
  for (let d = 1; d <= DAYS; d++) console.log(`  day ${d}  target ${String(TARGETS[d]).padStart(6)}  reached ${(reach[d] / N * 100).toFixed(0).padStart(3)}%  total p20/p50/p80 ${[.2, .5, .8].map((p) => Math.round(pct(totals[d], p))).join(' / ')}  light +${Math.round(pct(light[d], .5))}  sun left ${Math.round(pct(left[d], .5))}s`);
}
