// What a photograph can be asked to show. Each kind of request looks at the outlines in the picture
// (see Walk.frame) and names the things that answer it, or says no.
//   test(q, v, S)  the outlines that answer the request, or null
//   wants(q)       what has to turn up for it, so that the lake can be kind
//   gap(q, v, S)   two things that should meet but don't yet: { a, b } as points in the picture

import { SEAT, HOLE, HEAD } from './walk.js';

const is = (o, q) => (!q.kind || o.kind === q.kind) && (!q.color || o.color === q.color);
/** properly in the picture: most of it inside, most of it not hidden */
const whole = (o, k = 0.72) => o.in >= k && (o.clear ?? o.open) > 0.55;
const toys = (v) => v.filter((o) => !o.prop);
const some = (v, q) => v.filter((o) => is(o, q));
const near = (a, b, r) => Math.abs(a - b) <= r;
const over = (o, lo, hi, p, b, e) => { const w = Math.min(o.x1, p.x1 - p.w * 0.12) - Math.max(o.x0, p.x0 + p.w * 0.12), h = Math.min(hi, e) - Math.max(lo, b); return w > 0 && h > 0 ? Math.min(1, w * h / Math.max(1e-6, o.w * 2 * (hi - lo))) * 0.92 : 0; };
/** how much of it can be seen past whatever stands nearer, not counting the one it is meant to sit on */
const free = (o, v, but) => { let k = o.open; for (const p of v) if (p !== o && p !== but && p.d < o.d - 0.2 && !HOLE[p.kind]) k -= o.open * over(o, o.b, o.e, p, p.b, p.e - p.h * 0.06); return k; };
/** the same for its mirror image */
const wet = (o, v) => { let k = o.open; for (const p of v) if (p !== o && p.d < o.d - 0.2 && !HOLE[p.kind]) k -= o.open * Math.max(over(o, o.m0, o.m1, p, p.b, p.e), over(o, o.m0, o.m1, p, p.m0, p.m1)); return k; };
/** everything of a kind that can be made out in the picture */
const seen = (v, q) => toys(v).filter((o) => is(o, q) && o.in > 0.14 && (o.clear ?? o.open) > 0.22);
const groups = (v) => { const by = {}; for (const o of seen(v, {})) (by[o.kind + o.color] ||= []).push(o); return Object.values(by); };
/** sizes on the screen are compared in units of the frame's width, whatever the shape of the window */
const tall = (o, S) => o.h * S.ty / S.tx;

export const ASKS = {
  /** n of a kind, of a colour, or of anything */
  count: {
    // three means three: one that is only half in the picture is one too many as well
    test(q, v) { const a = seen(v, q); return a.length === (q.n || 1) && a.every((o) => whole(o)) ? a : null; },
    have: (q, v) => seen(v, q).length,
    wants: (q) => (q.kind || q.color ? [{ kind: q.kind, color: q.color }] : []),
  },
  /** close enough to fill the picture */
  close: {
    test(q, v) { const a = toys(v).filter((o) => is(o, q) && Math.max(o.h, o.w) >= (q.size || 0.5) && o.in > 0.62 && o.open > 0.7 && Math.abs(o.X) < 0.5); return a.length ? [a[0]] : null; },
    wants: (q) => [{ kind: q.kind, color: q.color }],
  },
  /** far things that seem to sit in, stand on, or hang above near ones */
  on: {
    test(q, v, S) {
      for (const b of some(v, { kind: q.b })) {
        if (!SEAT[b.kind] || b.in < 0.7 || free(b, v) < 0.55 || (SEAT[b.kind].back && Math.abs(S.facing(v.cam, b.t)) > 0.7)) continue;      // the back of a chair would be in the way
        const s = S.seat(v.cam, b.t);
        for (const a of some(q.a ? v : toys(v), { kind: q.a })) if (a !== b && a.in > (a.kind === 'tree' ? 0.5 : 0.75) && free(a, v, b) > 0.6 && fit(a, b, s, S, q.ease) && shows(a, b, s, q.show)) return [a, b];
      }
      return null;
    },
    gap(q, v, S) {
      let best = null;
      for (const b of some(v, { kind: q.b })) for (const a of some(q.a ? v : toys(v), { kind: q.a })) {
        if (a === b || a.in < 0.4 || b.in < 0.4 || !SEAT[b.kind] || (!q.b && a.t.y < 0.4 && !S.low(b.t))) continue;
        const s = S.seat(v.cam, b.t), d = Math.hypot(a.foot[0] - s.X, a.foot[1] - s.Y);
        if (a.d > b.d && (!best || d < best.d)) best = { d, a: [a.foot[0], a.foot[1]], b: [s.X, s.Y] };
      }
      return best;
    },
    wants: (q) => (q.a ? [{ kind: q.a }] : []),
  },
  /** the sun where a lamp, a ball or a flame would be */
  sun: {
    test(q, v, S) {
      const s = S.sunAt(v.cam);
      if (!s || Math.abs(s.X) + s.w > 1 || Math.abs(s.Y) + s.h > 1) return null;
      for (const b of some(v, { kind: q.b })) {
        if (b.in < 0.6 || free(b, v) < 0.55) continue;
        if (q.through) {
          const h = S.hole(v.cam, b.t);
          if (h && s.X - s.w * 0.9 > h.x0 && s.X + s.w * 0.9 < h.x1 && s.Y - s.h * 0.9 > h.b && s.Y + s.h * 0.9 < h.e) return [b, disc(s)];
          continue;
        }
        const p = S.seat(v.cam, b.t), y = q.flame ? s.Y : s.Y - s.h;
        if (!near(s.X, p.X, s.w * (q.flame ? 0.42 : 0.6)) || b.w > s.w * (q.flame ? 3.4 : 2.5)) continue;      // close up, the hand would swallow the sun
        if (q.flame ? near(y, p.Y, s.h * 0.7) : y - p.Y > -s.h * 0.2 && y - p.Y < s.h * 0.45) return [b, disc(s)];
      }
      return null;
    },
    gap(q, v, S) {
      const s = S.sunAt(v.cam);
      if (!s) return null;
      let best = null;
      for (const b of some(v, { kind: q.b })) {
        if (b.in < 0.4) continue;
        const h = q.through && S.hole(v.cam, b.t), p = h ? { X: (h.x0 + h.x1) / 2, Y: clamp(s.Y, h.b + s.h, h.e - s.h) } : q.through ? null : S.seat(v.cam, b.t);
        if (!p) continue;
        const a = [s.X, q.flame || q.through ? s.Y : s.Y - s.h], d = Math.hypot(a[0] - p.X, a[1] - p.Y);
        if (!best || d < best.d) best = { d, a, b: [p.X, p.Y] };
      }
      return best;
    },
  },
  /** seen through a picture frame */
  framed: {
    test(q, v, S) {
      for (const b of some(v, { kind: q.b || 'frame' })) {
        const h = S.hole(v.cam, b.t);
        if (!h || b.in < 0.6) continue;
        const inside = (kind) => toys(v).find((o) => is(o, { kind, color: q.color }) && o.d > b.d + 0.6 && o.open > 0.6 && o.x0 > h.x0 - o.w * 0.12 && o.x1 < h.x1 + o.w * 0.12 && o.e < h.e + o.h * 0.1 && o.b > h.b - o.h * 0.3 && o.h > (h.e - h.b) / 2 * (q.fill || 0.36));
        const a = inside(q.a);
        if (!a || (q.clear && !whole(a))) continue;
        if (!q.also) return [a, b];
        const other = inside(q.also);
        if (other && whole(a) && whole(other)) return [a, other, b];
      }
      return null;
    },
    wants: (q) => q.also ? [{ kind: q.a }, { kind: q.also }] : [{ kind: q.a, color: q.color }],
  },
  /** colours or kinds in this order; with nothing in between, unless it's loose */
  row: {
    test(q, v) {
      if (q.loose) { const p = []; for (const o of toys(v)) if (whole(o, 0.64) && (o.color === q.of[p.length] || o.kind === q.of[p.length])) p.push(o); return p.length === q.of.length ? p : null; }
      const a = toys(v).filter((o) => o.in > 0.3 && o.open > 0.35), n = q.of.length;
      for (let i = 0; i + n <= a.length; i++) { const p = a.slice(i, i + n); if (p.every((o, k) => whole(o, 0.64) && (o.color === q.of[k] || (o.kind === q.of[k] && o.face > 0.45)))) return p; }
      return null;
    },
    // what the last photograph already holds needn't turn up again
    wants(q, S) { const all = q.of.map((k) => (['red', 'yellow', 'blue', 'white'].includes(k) ? { color: k } : { kind: k })), left = [...all]; for (const s of S.spots) if (s.t?.pinned) { const i = left.findIndex((w) => is(s.t, w)); if (i >= 0) left.splice(i, 1); } return left.length ? left : all; },
  },
  /** n that are exactly alike */
  alike: {
    test(q, v) {
      return groups(v).find((a) => a.length === q.n && a.every((o) => whole(o))) || null;
    },
    have: (q, v) => Math.max(0, ...groups(v).map((a) => a.length)),
    wants(q, S) { const n = {}; for (const { t } of S.spots) if (t && (t.pinned || t.visible)) n[t.kind + ',' + t.color] = (n[t.kind + ',' + t.color] || 0) + (t.pinned ? 1.5 : 1); const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return k ? [{ kind: k.split(',')[0], color: k.split(',')[1] }] : []; },
  },
  /** standing between two columns */
  between: {
    test(q, v) {
      const w = v.filter((o) => o.kind === (q.b || 'column') && o.open > 0.3 && o.x1 > -1 && o.x0 < 1);
      for (const a of toys(v)) {
        if (!is(a, { kind: q.a }) || !whole(a, 0.85) || a.open < 0.95) continue;
        const l = w.filter((o) => o.X < a.X).pop(), r = w.find((o) => o.X > a.X);
        if (l && r && a.x0 > l.x1 - a.w * 0.1 && a.x1 < r.x0 + a.w * 0.1) return [l, a, r];
      }
      return null;
    },
    wants: (q) => [{ kind: q.a }],
  },
  /** a picture with none of something in it, or with nothing at all; maybe with one thing that has to be there */
  none: {
    test(q, v) {
      const b = q.with ? v.find((o) => o.kind === q.with && whole(o, 0.8) && free(o, v) > (o.kind === 'house' ? 0.55 : 0.7)) : null;
      return (q.with && !b) || v.some((o) => !o.prop && is(o, q) && (o.in > 0.02 || o.mirror > 0.05)) ? null : b ? [b] : [];
    },
  },
  /** in the air, and maybe over something */
  air: {
    test(q, v) {
      const a = toys(v).filter((o) => o.kind === q.kind && o.t.air && o.t.jump > 0.16 && o.t.jump < 0.84 && whole(o, 0.8));
      if (!q.over) return (q.n > 1 ? a.length === q.n : a.length) ? a : null;
      for (const b of some(v, { kind: q.over })) for (const o of a) if (b.in > 0.55 && near(o.X, b.X, b.w * 0.85) && o.b > b.e - b.h * 0.35 && o.b < b.e + b.h * 2.4) return [o, b];
      return null;
    },
    have: (q, v) => toys(v).filter((o) => o.kind === q.kind && o.t.air && o.in > 0.5).length,
    wants: (q) => [{ kind: q.kind }],
  },
  /** only its mirror image */
  mirror: {
    test(q, v) { const a = (q.prop ? v : toys(v)).filter((o) => is(o, q) && o.in < (q.dry || (q.prop ? 0.38 : q.n > 1 ? 0.3 : 0.2)) && o.mirror > 0.6 && wet(o, v) > (q.prop ? 0.8 : 0.6) && (!q.far || o.d < q.far) && Math.max((o.m1 - o.m0) / 2, o.w) > (q.n > 1 ? 0.09 : 0.15)); return (q.n > 1 ? a.length === q.n : a.length) ? a : null; },
    have: (q, v) => toys(v).filter((o) => is(o, q) && o.in < 0.3 && o.mirror > 0.5 && o.open > 0.5).length,
    wants: (q) => [{ kind: q.kind }],
  },
  /** the thing and its mirror image, both complete */
  both: {
    test(q, v) { const a = toys(v).find((o) => is(o, q) && o.in > (q.ease || 0.97) && o.mirror > (q.ease || 0.97) && free(o, v) > 0.7 && wet(o, v) > 0.6 && Math.max(o.h, o.w) > (q.size || 0.13)); return a ? [a] : null; },
    wants: (q) => [{ kind: q.kind }],
  },
  /** Two people on the shore and the two children the water remembers. */
  portrait: {
    test(q, v) {
      const pair = q.of.map((kind) => v.find((o) => o.kind === kind && o.t.twin && whole(o, 0.9)
        && o.mirror > 0.88 && wet(o, v) > 0.65 && o.h > 0.10));
      return pair.every(Boolean) ? pair : null;
    },
  },
  /** as big as each other, by standing in the right place */
  even: {
    test(q, v, S) {
      for (const a of some(toys(v), { kind: q.a })) for (const b of some(toys(v), { kind: q.b })) {
        if (a === b || !whole(a, 0.9) || !whole(b, 0.9)) continue;
        const r = tall(a, S) / tall(b, S);
        if (r > (q.more || 0.9) && r < (q.more ? 9 : 1.11)) return [a, b];
      }
      return null;
    },
    wants: (q) => [{ kind: q.a }, { kind: q.b }],
  },
  /** one looks bigger or smaller than the other: a / b */
  size: {
    test(q, v, S) {
      for (const a of some(v, { kind: q.a })) for (const b of some(v, { kind: q.b })) {
        if (a === b || a.in < 0.85 || b.in < 0.85 || free(a, v) < 0.72 || free(b, v) < 0.72) continue;
        const r = tall(a, S) / tall(b, S);
        if (r >= (q.lo || 0) && r <= (q.hi || 99)) return [a, b];
      }
      return null;
    },
    wants: (q) => [{ kind: q.a }, { kind: q.b }],
  },
  /** something round in front of somebody's face */
  face: {
    test(q, v, S) {
      for (const b of some(v, { kind: q.b })) {
        const h = S.head(v.cam, b.t);
        if (b.in < 0.7 || !h.front) continue;
        for (const a of some(v, { kind: q.a, color: q.color })) { const m = HEAD[a.kind] ? S.head(v.cam, a.t) : a; if (a !== b && a.d < b.d - 0.25 && a.in > 0.9 && free(a, v) > 0.8 && b.open > 0.7 && near(m.X, h.X, Math.max(h.w * 0.5, m.w * 0.36)) && near(m.Y, h.Y, Math.max(h.h * 0.6, m.h * 0.42)) && m.w > h.w * 0.78 && m.w < h.w * 2.9) return [a, b]; }
      }
      return null;
    },
    gap(q, v, S) {
      let best = null;
      for (const b of some(v, { kind: q.b })) for (const a of some(v, { kind: q.a })) {
        const h = S.head(v.cam, b.t), m = HEAD[a.kind] ? S.head(v.cam, a.t) : a, d = Math.hypot(m.X - h.X, m.Y - h.Y);
        if (a.in > 0.4 && b.in > 0.4 && a.d < b.d && (!q.color || a.color === q.color) && (!best || d < best.d)) best = { d, a: [m.X, m.Y], b: [h.X, h.Y] };
      }
      return best;
    },
    wants: (q) => [{ kind: q.a, color: q.color }],
  },
  /** the mirror image of something at the end of a fishing line */
  hook: {
    test(q, v, S) {
      for (const b of some(v, { kind: q.b })) {
        const p = S.hook(v.cam, b.t);
        if (b.in < 0.6 || p[2] < 0.1 || Math.abs(p[0]) > 0.97 || p[1] < -0.97) continue;
        for (const a of some(v, { kind: q.a })) if (a.mirror > 0.75 && wet(a, v.filter((o) => o !== b)) > 0.65 && near(a.X, p[0], a.w * 0.85) && p[1] > a.m0 - (a.m1 - a.m0) * 0.22 && p[1] < a.m1 + (a.m1 - a.m0) * 0.22) return [a, b];
      }
      return null;
    },
    gap(q, v, S) {
      let best = null;
      for (const b of some(v, { kind: q.b })) for (const a of some(v, { kind: q.a })) {
        const p = S.hook(v.cam, b.t), y = (a.m0 + a.m1) / 2, d = Math.hypot(a.X - p[0], y - p[1]);
        if (a.mirror > 0.3 && b.in > 0.4 && p[2] > 0.1 && (!best || d < best.d)) best = { d, a: [a.X, y], b: [p[0], p[1]] };
      }
      return best;
    },
    wants: (q) => [{ kind: q.a }],
  },
  /** something that stays, and exactly n things that don't */
  with: {
    test(q, v) { const b = v.find((o) => o.kind === q.b && whole(o, 0.8)), a = seen(v, {}); return b && a.length === q.n && a.every((o) => whole(o)) ? [...a, b] : null; },
    have: (q, v) => (v.some((o) => o.kind === q.b && o.in > 0.5) ? seen(v, {}).length : 0),
  },
  /** as many of one as of the other */
  each: {
    test(q, v) { const a = seen(v, { kind: q.a }), b = v.filter((o) => o.kind === q.b && o.in > 0.14 && o.open > 0.3); return b.length >= (q.least || 2) && a.length === b.length && a.every((o) => whole(o)) && b.every((o) => o.in > 0.75 && free(o, v) > 0.4) ? [...a, ...b] : null; },
  },
  /** the only one left anywhere */
  last: {
    test(q, v, S) { const a = seen(v, { kind: q.kind }); return a.length === 1 && whole(a[0]) && S.phase === 'leave' && S.spots.filter((s) => s.t?.kind === q.kind).length === 1 ? a : null; },
  },
  /** anything in the picture will do, if it is all there: her, a door */
  shown: {
    test(q, v) { const a = v.find((o) => is(o, q) && whole(o, q.in || 0.86) && free(o, v) > 0.72 && Math.max(o.h, o.w) >= (q.size || 0.1)); return a ? [a] : null; },
  },
  wish: {
    test(q, v, S) { return S.candles === 1 ? ASKS.shown.test({ kind: 'cake', size: 0.19 }, v) : null; },
  },
  share: {
    test(q, v) {
      const who = q.of.map((kind) => v.find((o) => o.kind === kind && whole(o, 0.82) && free(o, v) > 0.65));
      return who.every(Boolean) ? who : null;
    },
  },
  // Seen edge-on, the window joining two childhoods is just a pencil line.
  profile: {
    test(q, v, S) {
      const pair = ASKS.share.test(q, v), frame = v.find((o) => o.kind === 'frame');
      if (!pair || !frame || frame.in < 0.8) return null;
      const h = S.hole(v.cam, frame.t);
      if (!h || h.x1 - h.x0 > (h.e - h.b) * S.ty / S.tx * 0.23) return null;
      const [left, right] = pair.sort((a, b) => a.X - b.X);
      return left.x1 < h.x0 && right.x0 > h.x1 ? [left, frame, right] : null;
    },
  },
  pack: {
    test(q, v, S) {
      const pick = toys(v).filter((o) => whole(o, 0.8) && Math.abs(o.X) < 0.26 && Math.abs(o.Y) < 0.64
        && !S.packed?.some(([kind]) => kind === o.kind)).sort((a, b) => Math.abs(a.X) - Math.abs(b.X));
      return pick.length ? [pick[0]] : null;
    },
  },
  smile: {
    test(q, v, S) { return S.pose >= 3 ? [] : null; },
  },
  /** one of several answers, and none of the others */
  answer: {
    test(q, v) {
      const got = Object.entries(q.of).map(([k, kinds]) => [k, v.filter((o) => kinds.includes(o.kind) && o.in > 0.12 && o.open > 0.3)]).filter(([, a]) => a.length);
      if (got.length !== 1 || !got[0][1].some((o) => o.in > 0.7 && free(o, v) > 0.66 && Math.max(o.h, o.w) > 0.16)) return null;
      const who = got[0][1];
      who.answer = got[0][0];
      return who;
    },
  },
  /* for the sayings (core/sayings.js) ---------------------------------------------------- */
  /** the sun, with a hand in front of it */
  shade: {
    test(q, v, S) {
      const s = S.sunAt(v.cam);
      if (!s || Math.abs(s.X) > 0.96 || Math.abs(s.Y) > 0.96) return null;
      for (const a of some(v, { kind: q.a })) { const h = S.head(v.cam, a.t); if (a.in > 0.62 && h.front && free(a, v) > 0.8 && near(s.X, h.X, h.w * 0.62) && near(s.Y, h.Y, h.h * 0.62) && s.w < h.w * 0.98) return [a]; }
      return null;
    },
    gap(q, v, S) {
      const s = S.sunAt(v.cam);
      let best = null;
      if (s) for (const a of some(v, { kind: q.a })) { const h = S.head(v.cam, a.t), d = Math.hypot(s.X - h.X, s.Y - h.Y); if (a.in > 0.3 && (!best || d < best.d)) best = { d, a: [s.X, s.Y], b: [h.X, h.Y] }; }
      return best;
    },
    wants: (q) => [{ kind: q.a }],
  },
  /** one that stands taller than everybody around it */
  crowd: {
    test(q, v) {
      const all = v.filter((o) => o.kind === q.b && o.in > 0.3 && o.open > 0.4), b = all.filter((o) => o.in > 0.8), a = some(v, { kind: q.a });
      if (b.length < q.n || a.length !== 1 || a[0].in < 0.94 || free(a[0], v) < 0.5) return null;
      const o = a[0], top = Math.max(...all.map((p) => p.e)), tallest = Math.max(...all.map((p) => p.h));
      for (const p of b) p.quiet = true;                                       // in the picture, but no need to point at them
      return o.e > top + o.h * 0.12 && o.h > tallest * 1.05 && all.some((p) => p.X < o.X) && all.some((p) => p.X > o.X) ? [o, ...b] : null;
    },
    wants: (q) => [{ kind: q.a }],
  },
  /** something, and exactly nobody around it; or at least n */
  nobody: {
    test(q, v) {
      const b = v.find((o) => o.kind === q.with && o.in > 0.9 && free(o, v) > 0.72 && Math.max(o.w, o.h) > 0.16), who = v.filter((o) => PEOPLE.has(o.kind) && (q.n ? whole(o, 0.8) : o.in > 0.02 || o.mirror > 0.05) && o.open > 0.1);
      return b && (q.n ? who.length >= q.n : !who.length) ? [b, ...who] : null;
    },
  },
  /** it stands on the paper of your last photograph */
  paper: {
    test(q, v) { const a = toys(v).find((o) => is(o, q) && o.t.pinned && whole(o, 0.95) && free(o, v) > 0.7 && Math.max(o.w, o.h) > 0.12); return a ? [a] : null; },
    wants: (q) => (q.kind ? [{ kind: q.kind }] : []),
  },
  /** n things that seem to sit in the same boat */
  aboard: {
    test(q, v, S) { const r = crew(q, v, S); return r && r.who.length >= q.n ? [...r.who, r.b] : null; },
  },
  /** sun and moon in one picture, neither much bigger than the other */
  sunmoon: {
    test(q, v, S) {
      const s = S.sunAt(v.cam);
      if (!s || Math.abs(s.X) + s.w > 1 || Math.abs(s.Y) + s.h > 1) return null;
      if (v.some((o) => near(o.X, s.X, o.w + s.w * 0.2) && s.Y > o.b && s.Y < o.e && !HOLE[o.kind])) return null;      // nothing in front of it
      const a = some(v, { kind: q.kind }).find((o) => o.in > 0.95 && free(o, v) > 0.8 && o.h > s.h * (q.lo || 0.72) && o.h < s.h * (q.hi || 1.45));
      return a ? [a, disc(s)] : null;
    },
    wants: (q) => [{ kind: q.kind }],
  },
  /** something shy, from close by */
  spook: {
    test(q, v) { const a = toys(v).find((o) => is(o, q) && o.in > 0.86 && (o.clear ?? o.open) > 0.7 && Math.max(o.h, o.w) > (q.size || 0.3)); return a ? [a] : null; },
    wants: (q) => [{ kind: q.kind }],
  },
  /** what comes if you do nothing */
  waited: {
    test(q, v) { const a = toys(v).find((o) => is(o, q) && !o.t.run && whole(o, 0.9)), b = v.find((o) => o.kind === q.b && o.in > 0.45 && o.open > 0.5); return a && b ? [a, b] : null; },
  },
  /** somebody, their mirror image, and the moon */
  trio: {
    test(q, v) { const b = v.find((o) => o.kind === q.b && o.in > 0.95 && o.mirror > 0.9 && free(o, v) > 0.7 && wet(o, v) > 0.6 && o.h > 0.1), a = some(v, { kind: q.kind }).find((o) => o.in > 0.92 && free(o, v) > 0.7); return a && b ? [a, b] : null; },
    wants: (q) => [{ kind: q.kind }],
  },
  /** kept in the picture for a while, although it doesn't want to */
  stare: {
    test(q, v) { const a = v.find((o) => o.t.actor && o.kind === q.kind && o.t.held >= q.secs && o.in > 0.8); return a ? [a] : null; },
  },
  /** what came out of something else while you watched */
  born: {
    test(q, v) { const a = toys(v).find((o) => is(o, q) && o.t.hatched && whole(o, 0.9)); return a ? [a] : null; },
    wants: (q) => [{ kind: q.of }],
  },
  /** somebody else on the lake: seen, looking at you, or looking at something */
  someone: {
    test(q, v, S) {
      const a = v.find((o) => o.t.actor && whole(o, 0.8));
      if (!a) return null;
      if (q.you) return a.t.aims && a.t.target === 'you' ? [a] : null;
      if (q.kind) { const b = v.find((o) => o.t === a.t.target && o.kind === q.kind && whole(o)); return b && a.t.aims ? [a, b] : null; }
      return [a];
    },
    wants: (q) => (q.kind ? [{ kind: q.kind }] : []),
  },
};

/** people, as far as photographs are concerned */
export const PEOPLE = new Set(['grandpa', 'granny', 'sitter', 'girl', 'boy', 'kid', 'soldier', 'angler', 'photographer']);
/** who seems to be aboard? */
export function crew(q, v, S) {
  let best = null;
  for (const b of some(v, { kind: q.b })) { if (b.in < 0.8 || free(b, v) < 0.55) continue; const s = S.seat(v.cam, b.t), who = toys(v).filter((a) => a.in > 0.8 && free(a, v, b) > 0.45 && fit(a, b, s, S, q.ease) && shows(a, b, s, q.show)); if (!best || who.length > best.who.length) best = { b, who }; }
  return best;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const disc = (s) => ({ sun: true, x0: s.X - s.w, x1: s.X + s.w, b: s.Y - s.h, e: s.Y + s.h, X: s.X, Y: s.Y, w: s.w, h: s.h });

/** does enough of it look out over the edge? */
const shows = (a, b, s, k = 0) => !k || !s.into || a.e - s.Y > b.h * k;
/** some things stand on less than they are wide */
const STEM = { tree: 0.17 };

/** does a, far away, look as if it stood on b (or sat in it)? */
function fit(a, b, s, S, ease = 1) {
  const w = STEM[a.kind] ? a.w * STEM[a.kind] : a.w;
  if (a.t.y > 0.4) return near(a.X, s.X, Math.max(s.w, 0.02) * 0.9 * ease) && near(a.foot[1], s.Y, a.h * (b.kind === 'boy' ? 0.42 : 0.28) * ease) && a.d > b.d * 1.05 && a.w > b.w * (b.kind === 'stairs' ? 0.10 : b.kind === 'chair' || b.kind === 'boy' ? 0.4 : 0.24) && a.w < b.w * 3.4;      // floating things settle on roofs
  if (a.d < b.d * 1.12 || !near(a.foot[0], s.X, s.w * (s.into ? 0.62 : 0.72) * ease) || w > s.w * (s.into ? 1.12 : 2.6) * ease) return false;
  const y = a.foot[1], up = S.roll ? -1 : 1, lo = Math.min(s.near, s.far), hi = Math.max(s.near, s.far);
  if (s.into) return up * (s.Y - y) > -b.h * 0.10 && up * (y - b.foot[1]) > -b.h * 0.12 && a.h * 2 > (up * (s.Y - y)) * 2.1;
  return y > lo - Math.max(a.h * 0.10, 0.012) * ease && y < hi + Math.max(a.h * 0.12, 0.014) * ease;
}
