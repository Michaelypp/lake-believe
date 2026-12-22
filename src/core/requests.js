// Letters. From the second day on somebody asks for one particular picture. It is optional and paid in daylight.
// make() returns what is asked for, or null when the week can't offer it; met() looks at one photograph.
import { KINDS, COLORS } from './kinds.js';

const count = (list, f) => list.reduce((n, t) => n + (f(t) ? 1 : 0), 0);
const isColor = (t, c) => t.color === c || t.kind === 'chameleon';
const plain = (c) => c.kind !== 'chameleon';                         // a chameleon has no colour of its own to ask for
const hue = (w, kind) => (w.deck.find((c) => c.kind === kind && c.color !== 'white') || { color: 'blue' }).color;   // only for the little picture
const crowded = ['fog'];                                             // too little of the picture counts
const washed = ['rain'];                                             // colours can't be told apart

export const REQUESTS = {
  /** one particular thing */
  card: { pay: 6, weight: 5, not: washed, make: (w, r) => { const c = r.pick(w.deck.filter(plain)); return c && { kind: c.kind, color: c.color }; }, met: (q, v) => v.some((t) => t.kind === q.kind && t.color === q.color) },
  /** two kinds together */
  pair: {
    pay: 7, weight: 4,
    make: (w, r) => { const kinds = [...new Set(w.deck.map((c) => c.kind))], odd = kinds.filter((k) => KINDS[k].tier > 0), a = r.pick(odd.length ? odd : kinds), b = r.pick(kinds.filter((k) => k !== a)); return a && b ? { kinds: [a, b], hues: [hue(w, a), hue(w, b)] } : null; },
    met: (q, v) => q.kinds.every((k) => v.some((t) => t.kind === k)),
  },
  /** three of a kind */
  trio: { pay: 11, weight: 2, not: crowded, make: (w, r) => { const n = {}; for (const c of w.deck) n[c.kind] = (n[c.kind] || 0) + 1; const k = Object.keys(n).filter((x) => n[x] >= 4), kind = k.length && r.pick(k); return kind ? { kind, hues: [hue(w, kind)] } : null; }, met: (q, v) => count(v, (t) => t.kind === q.kind) >= 3 },
  /** four things of one colour */
  color: { pay: 9, weight: 3, not: [...crowded, ...washed], make: (w, r) => ({ color: r.pick(COLORS) }), met: (q, v) => count(v, (t) => isColor(t, q.color)) >= 4 },
  /** every colour at once */
  four: { pay: 5, weight: 2, not: [...crowded, ...washed], make: () => ({}), met: (q, v) => COLORS.every((c) => v.some((t) => isColor(t, c))) },
  /** the same thing at both ends */
  ends: { pay: 8, weight: 2, make: () => ({}), met: (q, v) => v.length > 2 && v[0].kind === v[v.length - 1].kind },
  /** none of a colour */
  without: { pay: 5, weight: 2, not: [...crowded, ...washed], make: (w, r) => ({ color: r.pick(COLORS) }), met: (q, v) => v.length >= 4 && !v.some((t) => isColor(t, q.color)) },
  /** a whale, mid-air */
  air: { pay: 6, weight: 2, make: (w) => (w.deck.some((c) => c.kind === 'whale') ? {} : null), met: (q, v) => v.some((t) => t.kind === 'whale' && t.air) },
  /** when the sun is nearly down */
  dusk: { pay: 9, weight: 1.5, secs: 12, not: ['meteor'], make: () => ({ secs: 12 }), met: (q, v, res, L) => v.length > 0 && L.left <= q.secs },
  /** one picture that is worth a lot by itself */
  big: { pay: 9, weight: 2, make: (w) => ({ pts: Math.round(w.target * 0.42 / 50) * 50 }), met: (q, v, res) => res.total >= q.pts },
  /** three living things */
  alive: { pay: 8, weight: 2, not: crowded, make: (w) => (count(w.deck, (c) => KINDS[c.kind].alive) >= 4 ? {} : null), met: (q, v) => count(v, (t) => KINDS[t.kind].alive) >= 3 },
};

/** today's letter, or null */
export function makeRequest(week, rng) {
  const sky = week.weather();
  for (let tries = 0; tries < 12; tries++) {
    const open = Object.keys(REQUESTS).filter((id) => id !== week.lastRequest && !(REQUESTS[id].not || []).includes(sky));
    const id = rng.weighted(open.map((k) => [k, REQUESTS[k].weight])), q = REQUESTS[id].make(week, rng);
    if (q) { week.lastRequest = id; return { id, ...q, pay: REQUESTS[id].pay + Math.floor(week.day / 3), voice: rng.int(6), done: false }; }
  }
  return null;
}

export const meets = (q, list, result, lake) => !!q && !q.done && REQUESTS[q.id].met(q, list, result, lake);
