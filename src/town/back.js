// Whoever is in the picture stays. Who counts, what the past looks like without them, how their day goes on out here, and
// how they line up when the film is used up. No drawing in here: the game and the tests run the same thing.
import { DAY, at } from './paths.js';
import { clamp } from '../gfx/math.js';

export const FILM = 10, PACE = 0.55;                      // pieces of film; how fast sixty years ago goes by out here
const BEASTS = new Set(['elephant', 'goose', 'dog', 'cat', 'donkey']), TWO = { elope: 2, chess: 2 };
/** how many heads come with this one. A ladder comes along as well, but nobody counts it. The boy in the air is her brother */
export const heads = (m) => (!m.hold || m.id === 'flyer' || !m.person && !BEASTS.has(m.id) ? 0 : TWO[m.id] || 1);
/** up, a little too far, and back */
const spring = (u) => { const k = clamp(u); return 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2; };

export class Back {
  constructor(S, cast) { this.S = S; this.cast = cast; this.who = new Set(); this.n = 0; this.all = cast.reduce((n, m) => n + heads(m), 0); this.empty(); }
  /** from now on the past is without them */
  empty() { this.S.day = { ...this.S.day, cast: this.cast.filter((m) => !this.who.has(m.id)) }; }
  /** heads in a list of what the finder sees */
  count(list) { let n = 0; for (const o of list) n += o.id === 'flyer' ? 1 : heads(o.m); return n; }
  get missing() { return this.cast.filter((m) => heads(m) && !this.who.has(m.id)); }

  /** the shutter. Everybody in the picture comes along, and none of them is let go again. wait: when the first one turns up, step: and the next */
  shoot(t, wait = 0.42, long = 1.7) {
    const S = this.S, r = S.shoot(), boy = S.held.find((h) => h.id === 'flyer');
    if (boy) { const m = this.cast.find((c) => c.id === 'brother'), tau = at(13.74); S.held = S.held.filter((h) => h !== boy); S.held.push(S.bring(m, m.at(tau), tau)); }
    const list = S.held.slice(), far = (h) => Math.hypot(h.p.x - S.x, h.p.z - S.z); S.give(list); list.sort((a, b) => far(a) - far(b));
    const live = list.filter((h) => heads(h.m)), step = Math.min(0.14, long / Math.max(1, live.length)); let i = 0;
    for (const h of list) { h.clock = h.tau; h.due = t + wait + (heads(h.m) ? i++ * step : 0); h.show = 0; h.grow = 0; h.y = h.p.y || 0; this.who.add(h.id); if (h.id === 'brother') this.who.add('flyer'); }
    const n = live.reduce((a, h) => a + heads(h.m), 0); this.n += n; this.empty();
    return { r, list, live, n };
  }

  /** it is still that day for them, and each of them has a clock of their own: it says what it said when the picture was taken */
  go(dt, t) {
    const S = this.S;
    for (const h of S.kept) {
      if (h.clock === undefined || h.wait > t) continue; const u = t - h.due; if (u < 0) continue;
      h.grow = u < 0.5 ? spring(u / 0.5) : 1; if (!h.off && h.show < 1) h.show = Math.min(1, h.show + dt * 6); if (h.life || u < 0.5) continue;
      h.clock = (h.clock + dt * PACE) % DAY; const q = h.m.at(h.clock); if (q.hide) { if (h.p.walk) h.p = { ...h.p, walk: 0, roll: 0 }; continue; }      // indoors, for all anybody knew. Here they stay where they are
      // somewhere else altogether, because a day is over: gone here, and back there
      if (h.off || Math.hypot(q.x - h.p.x, q.z - h.p.z) > 2.4) { h.off = true; h.show = Math.max(0, h.show - dt * 4); if (h.show > 0) continue; h.off = false; this.put(h, q, 1); continue; }
      this.put(h, q, Math.min(1, dt * 12));
    }
  }
  /** where that is today: on top of the rubble, not in it, and not down on the steps the water has covered. air: how far above today's ground */
  put(h, q, k) {
    const S = this.S, y0 = h.m.floats ? S.water : h.m.person && !h.m.home && q.do !== 'nap' ? Math.max(q.y || 0, S.water - 0.08) : q.y || 0, f = h.solids.length ? -99 : S.now.floor(q.x, q.z, y0 + 0.1), y = Math.max(y0, f); h.y += (y - h.y) * (k === 1 || y < h.y ? 1 : k); h.air = f < -5 ? 0 : Math.max(0, y0 - f); S.shift(h, { ...q, y: h.y });
  }
}

/* one last picture ------------------------------------------------------------------------------------------------------ */
/** who sits, lies in bed or is in the tub; who is small; who holds something over their head */
const LOW = ['girl', 'tot', 'goose', 'dog', 'cat', 'bather', 'newmum', 'mahjb', 'mahja', 'mahjc', 'spinner', 'lanternman', 'brolly', 'chess'], SMALL = ['brother', 'boy1', 'boy2', 'sonny', 'herd', 'pila', 'pilb', 'zhen', 'miss'], TALL = ['elope', 'singer', 'acrobat', 'clown', 'strong', 'lamplighter', 'noodler'];
const WIDE = { chess: 2.5, bather: 1.45, newmum: 1.75, elope: 1.75, strong: 1.15, acrobat: 1.1, singer: 1.0, uncleB: 1.6, noodler: 1.1, thief: 0.95, elephant: 2.5, donkey: 1.2 };
export const STEP_UP = 0.5, STEP_BACK = 0.92;
/** rows for this many: [{ h, x, y, z }] around a middle, the front row first, y a step up for each. There is room for you in the middle of the first one, and the elephant stands beside them */
export function lineUp(list, room = 1.0) {
  const w = (h) => WIDE[h.id] ?? 0.74, rank = (h) => (LOW.includes(h.id) ? 0 : SMALL.includes(h.id) ? 1 : TALL.includes(h.id) ? 3 : 2), beside = list.filter((h) => h.id === 'elephant' || h.id === 'donkey'), l = list.filter((h) => !beside.includes(h)).sort((a, b) => rank(a) - rank(b) || (LOW.indexOf(a.id) - LOW.indexOf(b.id)) || (a.m.h || 1.7) - (b.m.h || 1.7));
  const sum = l.reduce((n, h) => n + w(h), room), rows = clamp(Math.round(Math.sqrt(sum / 2.1)), 1, 6), out = []; let i = 0, left = sum, wide = 0;
  for (let r = 0; r < rows; r++) {
    const want = left / (rows - r), row = []; let have = r ? 0 : room; while (i < l.length && (r === rows - 1 || have + w(l[i]) * 0.5 <= want)) { row.push(l[i]); have += w(l[i]); i++; } left -= have; wide = Math.max(wide, have);
    // the first ones in the middle, then one on either side in turn
    const a = [], b = []; row.forEach((h, k) => (k % 2 ? a : b).push(h)); const line = [...a.reverse(), ...(r ? [] : [null]), ...b]; let x = -have / 2;
    for (const h of line) { const q = h ? w(h) : room; if (h) out.push({ h, x: x + q / 2, y: r * STEP_UP, z: -r * STEP_BACK, r }); else out.you = { x: x + q / 2, y: 0, z: 0 }; x += q; }
  }
  for (const h of beside) { const s = h.id === 'elephant' ? 1 : -1; out.push({ h, x: s * (wide / 2 + w(h) / 2 + 0.1), y: 0, z: -Math.min(1.4, rows * 0.4), r: 0 }); }
  out.wide = wide; out.rows = rows; out.left = -wide / 2 - (beside.some((h) => h.id === 'donkey') ? 1.3 : 0); out.right = wide / 2 + (beside.some((h) => h.id === 'elephant') ? 2.6 : 0); return out;
}
