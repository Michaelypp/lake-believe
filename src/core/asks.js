// What a photograph can be asked to show. Each kind of request looks at the outlines in the picture
// (see Walk.frame) and names the things that answer it, or says no.
//   test(q, v, S)  the outlines that answer the request, or null
//   wants(q)       what has to turn up for it, so that the lake can be kind
//   gap(q, v, S)   two things that should meet but don't yet: { a, b } as points in the picture

const is = (o, q) => (!q.kind || o.kind === q.kind) && (!q.color || o.color === q.color);
/** properly in the picture: most of it inside, most of it not hidden */
const whole = (o, k = 0.72) => o.in >= k && (o.clear ?? o.open) > 0.55;
const toys = (v) => v.filter((o) => !o.prop);
const some = (v, q) => v.filter((o) => is(o, q));
const near = (a, b, r) => Math.abs(a - b) <= r;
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
        if (b.in < 0.7 || b.open < 0.6) continue;
        const s = S.seat(v.cam, b.t);
        for (const a of some(v, { kind: q.a })) if (a !== b && a.in > 0.75 && a.open > 0.6 && fit(a, b, s, S)) return [a, b];
      }
      return null;
    },
    gap(q, v, S) {
      let best = null;
      for (const b of some(v, { kind: q.b })) for (const a of some(v, { kind: q.a })) {
        if (a === b || a.in < 0.4 || b.in < 0.4) continue;
        const s = S.seat(v.cam, b.t), d = Math.hypot(a.foot[0] - s.X, a.foot[1] - s.Y);
        if (a.d > b.d && (!best || d < best.d)) best = { d, a: [a.foot[0], a.foot[1]], b: [s.X, s.Y] };
      }
      return best;
    },
    wants: (q) => [{ kind: q.a }],
  },
  /** the sun where a lamp, a ball or a flame would be */
  sun: {
    test(q, v, S) {
      const s = S.sunAt(v.cam);
      if (!s || Math.abs(s.X) + s.w > 1 || Math.abs(s.Y) + s.h > 1) return null;
      for (const b of some(v, { kind: q.b })) {
        if (b.in < 0.6) continue;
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
        const a = toys(v).find((o) => is(o, { kind: q.a, color: q.color }) && o.d > b.d + 0.6 && o.open > 0.6 && o.x0 > h.x0 - o.w * 0.12 && o.x1 < h.x1 + o.w * 0.12 && o.e < h.e + o.h * 0.1 && o.b > h.b - o.h * 0.3 && o.h > (h.e - h.b) / 2 * (q.fill || 0.36));
        if (a) return [a, b];
      }
      return null;
    },
    wants: (q) => [{ kind: q.a, color: q.color }],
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
      const b = q.with ? v.find((o) => o.kind === q.with && whole(o, 0.8) && o.open > 0.9) : null;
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
    test(q, v) { const a = toys(v).filter((o) => is(o, q) && o.in < (q.n > 1 ? 0.3 : 0.2) && o.mirror > 0.6 && o.open > 0.6 && Math.max((o.m1 - o.m0) / 2, o.w) > (q.n > 1 ? 0.09 : 0.15)); return (q.n > 1 ? a.length === q.n : a.length) ? a : null; },
    have: (q, v) => toys(v).filter((o) => is(o, q) && o.in < 0.3 && o.mirror > 0.5 && o.open > 0.5).length,
    wants: (q) => [{ kind: q.kind }],
  },
  /** the thing and its mirror image, both complete */
  both: {
    test(q, v) { const a = toys(v).find((o) => is(o, q) && o.in > 0.97 && o.mirror > 0.97 && o.open > 0.8 && Math.max(o.h, o.w) > 0.13); return a ? [a] : null; },
    wants: (q) => [{ kind: q.kind }],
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

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const disc = (s) => ({ sun: true, x0: s.X - s.w, x1: s.X + s.w, b: s.Y - s.h, e: s.Y + s.h, X: s.X, Y: s.Y, w: s.w, h: s.h });

/** does a, far away, look as if it stood on b (or sat in it)? */
function fit(a, b, s, S) {
  if (a.t.y > 0.4) return near(a.X, s.X, Math.max(s.w, 0.02) * 0.9) && near(a.foot[1], s.Y, a.h * 0.28) && a.d > b.d * 1.05 && a.w > b.w * 0.24;      // floating things settle on roofs
  if (a.d < b.d * 1.12 || !near(a.foot[0], s.X, s.w * (s.into ? 0.62 : 0.72)) || a.w > s.w * (s.into ? 1.12 : 2.6)) return false;
  const y = a.foot[1], up = S.roll ? -1 : 1, lo = Math.min(s.near, s.far), hi = Math.max(s.near, s.far);
  if (s.into) return up * (s.Y - y) > -b.h * 0.10 && up * (y - b.foot[1]) > -b.h * 0.12 && a.h * 2 > (up * (s.Y - y)) * 2.1;
  return y > lo - Math.max(a.h * 0.10, 0.012) && y < hi + Math.max(a.h * 0.12, 0.014);
}
