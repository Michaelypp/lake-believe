// Players made of code, used to balance the game. They look, wait, turn and shoot at human speed.
import { Rng } from '../../src/core/rng.js';
import { KINDS } from '../../src/core/kinds.js';
import { scorePhoto } from '../../src/core/score.js';
import { meets } from '../../src/core/requests.js';

const DEG = Math.PI / 180;

export const SKILL = {
  novice: { speed: 95, think: 0.62, smart: 0.35, greed: 0.45, timing: 0.25, dreams: 3 },
  decent: { speed: 125, think: 0.42, smart: 0.75, greed: 0.85, timing: 0.65, dreams: 6 },
  expert: { speed: 160, think: 0.27, smart: 0.97, greed: 1.15, timing: 0.95, dreams: 12 },
};

/** play one day; returns nothing, the lake holds the outcome */
export function playDay(week, lake, skillName, rng) {
  const s = SKILL[skillName], dt = 1 / 20;
  let yaw = lake.yaw, since = 0;
  const shots = [];
  const target = week.target ?? Infinity;
  const step = (y) => { yaw = y; lake.step(dt, yaw); yaw = lake.yaw; since += dt; };
  const wait = (t) => { for (let k = 0; k < t / dt && !lake.over; k++) step(yaw); };
  const turn = (ang) => { let left = Math.abs(ang); const d = Math.sign(ang), v = s.speed * DEG * dt; while (left > 0 && !lake.over) { const k = Math.min(v, left); step(yaw + d * k); left -= k; } };
  // what an ordinary good look is worth right now, learned while playing
  let avg = 0, seenN = 0;
  while (!lake.over && lake.total < target) {
    wait(s.think * (0.8 + rng.next() * 0.4));
    if (lake.over) break;
    const v = lake.inView(), p = lake.preview();
    seenN++; avg += (p.total - avg) / Math.min(seenN, 14);
    const filmsLeft = week.roll ? week.share : lake.films - lake.shot, budget = lake.left / filmsLeft;
    const need = (target - lake.total) / filmsLeft;
    const patience = Math.max(0, 1 - since / Math.max(3, (since + budget) * 0.72));
    const early = week.gear.has('golden') && lake.left > 15 && filmsLeft < 4 && rng.chance(s.smart) ? 1.8 : 1;
    const goal = early * Math.max(avg * (1.05 + 1.35 * s.greed * patience ** 0.7), Math.min(need, avg * 2.6) * patience);
    // worth waiting for something about to happen?
    const slow = v.find((t) => (t.kind === 'whale' && !t.air) || (t.kind === 'signal' && t.light !== 'green'));
    const hold = v.find((t) => (t.kind === 'egg' && !t.hatched) || (t.kind === 'candle' && t.seen < 9) || (t.kind === 'goldfish' && !t.fish && t.seen > 1));
    const asked = meets(week.request, v, p, lake);                       // a letter is worth settling for a little less
    if (p.total >= goal * (asked ? 1 - 0.45 * s.smart : 1) || patience <= 0.02) {
      if (slow && rng.chance(s.timing)) { for (let k = 0; k < 70 && !lake.over; k++) { step(yaw); if (lake.inView().some((t) => (t.kind === 'whale' && t.air) || (t.kind === 'signal' && t.light === 'green'))) break; } }
      if (week.gear.has('tripod') && rng.chance(s.smart)) wait(2.6);
      if (week.gear.has('shaky') && rng.chance(s.timing)) turn(11 * DEG * (rng.chance(0.5) ? 1 : -1));
      if (lake.over) break;
      if (meets(week.request, lake.inView(), lake.preview(), lake)) { week.answer(); week.answered = (week.answered || 0) + 1; }
      const q = lake.photograph();
      shots.push(q.result.total);
      if (week.onPhoto) week.onPhoto(q);
      if (week.bonusLight !== undefined) week.bonusLight += q.gains.light; else week.bonusLight = q.gains.light;
      lake.flash();
      since = 0;
      continue;
    }
    if (hold && rng.chance(s.smart * 0.8) && budget > 7) { wait(1.2); continue; }
    // rabbits: look away, look back
    const fam = v.filter((t) => t.kind === 'rabbit').length;
    if (fam && fam < 5 && budget > 5 && rng.chance(s.smart)) { const d = rng.chance(0.5) ? 1 : -1; turn(d * lake.fov * 1.25); turn(-d * lake.fov * 1.25); continue; }
    // which way to turn: imagine what might come in on the other side, keep the group with the best future
    let dir = rng.chance(0.5) ? 1 : -1, amount = lake.gap * (2 + rng.next() * 2);
    if (v.length > 1 && rng.chance(s.smart)) {
      const ctx = lake.context(), pool = week.deck.filter((c) => !lake.out.has(c.id));
      let best = -1;
      for (const d of [-1, 1]) for (let k = 1; k < v.length; k++) {
        const kept = d > 0 ? v.slice(k) : v.slice(0, v.length - k);
        let sum = 0;
        for (let m = 0; m < s.dreams; m++) {
          const fill = [];
          for (let j = 0; j < k && pool.length; j++) { const c = pool[rng.int(pool.length)]; fill.push({ kind: c.kind, color: c.color, memo: c.memo, seen: 0, points: 1, centre: 0.8 }); }
          sum += scorePhoto(d > 0 ? [...kept, ...fill] : [...fill, ...kept], ctx).total ** 1.5;
        }
        const worth = sum / s.dreams;
        if (worth > best) { best = worth; dir = d; amount = lake.gap * k; }
      }
    }
    turn(dir * amount * (0.95 + rng.next() * 0.1));
  }
  return shots;
}

/** how much a shopper likes an offer; filled in from the measured power tables */
export function shopper(week, rng, power, skillName) {
  const smart = SKILL[skillName].smart;
  for (let round = 0; round < 4; round++) {
    const opts = week.shop.offers.filter((o) => week.canBuy(o)).map((o) => {
      const key = o.type === 'gear' ? o.id : o.kind;
      let v = (power[key] ?? 1) - 1;
      v = v / o.price * 20 + rng.next() * (1.2 - smart) * 0.6;
      return [o, v];
    }).sort((a, b) => b[1] - a[1]);
    if (opts.length && opts[0][1] > 0.02) { week.buy(opts[0][0]); continue; }
    if (week.light > week.rerollPrice + 18 && week.gear.size < 5) { week.reroll(); continue; }
    break;
  }
  if (week.light > week.forgetPrice + 14) { const plain = week.deck.filter((c) => KINDS[c.kind].tier === 0 && !c.memo); if (plain.length > 10) week.forget(rng.pick(plain)); }
}
