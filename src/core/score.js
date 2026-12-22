// How a photograph is worth something.
//   total = (sum of points) x (1 + number of links + bonuses) x multipliers
// Two things are linked when they share a colour or a kind. That is the whole idea.
import { KINDS, GEAR, GROW, COLORS } from './kinds.js';

export function basePoints(t, ctx) {
  const k = KINDS[t.kind];
  let p = k.pts + (t.memo || 0) * ((ctx.grow ?? GROW) + (k.grow || 0));
  if (t.kind === 'candle') p += Math.min(k.cap, k.rate * (t.seen || 0));
  if (t.kind === 'snowman') p = Math.max(0, p - k.rate * (t.seen || 0));
  if (t.kind === 'elephant') p += k.joy * Math.min(k.cap, t.away || 0);
  if (t.kind === 'moon') p += (k.late - k.pts) * Math.pow(Math.min(1, Math.max(0, ctx.sunk || 0)), 1.6);
  if (ctx.gear.has('fish')) p = Math.max(1, p - GEAR.fish.less);
  return p;
}

/** list: things in the picture, left to right. Each: { kind, color, memo, seen, air, light, points, centre } */
export function scorePhoto(list, ctx) {
  const G = ctx.gear, n = list.length;
  const nodes = list.map((t, i) => ({ i, kind: t.kind, color: t.color, pts: 0, base: basePoints(t, ctx), notes: [], eaten: false }));
  const adds = [], muls = [];

  // looking glasses take the shape of whatever stands opposite
  for (const a of nodes) {
    if (a.kind !== 'mirror') continue;
    const b = nodes[n - 1 - a.i];
    if (b === a) continue;
    if (list[b.i].kind === 'mirror') { if (a.i < b.i) adds.push({ src: 'infinity', i: a.i, n: 15 }); continue; }
    a.kind = list[b.i].kind; a.color = list[b.i].color; a.base = Math.max(a.base, b.base); a.copied = b.i;
    a.notes.push('mirror');
  }
  // points
  let mid = -1, best = 9;
  list.forEach((t, i) => { const d = Math.abs(t.centre ?? 1); if (d < best) { best = d; mid = i; } });
  for (const a of nodes) {
    let p = a.base;
    const t = list[a.i];
    if (a.kind === 'whale' && (t.air || (a.copied !== undefined && list[a.copied].air))) { p *= KINDS.whale.x; a.notes.push('air'); }
    if (G.has('macro') && a.i === mid) { p *= GEAR.macro.x; a.notes.push('macro'); }
    a.pts = p;
  }
  nodes.forEach((a) => {
    if (list[a.i].kind !== 'hand') return;
    const b = nodes[a.i + (list[a.i].points || 1)];
    if (b) { b.pts *= KINDS.hand.x; b.notes.push('hand'); }
  });
  nodes.forEach((a) => {
    if (list[a.i].kind !== 'streetlamp') return;
    const b = nodes[a.i + 1];
    if (b) { b.pts *= 2; b.notes.push('streetlamp'); }
  });
  nodes.forEach((a) => {
    if (list[a.i].kind !== 'fridge') return;
    for (const d of [-1, 1]) { const b = nodes[a.i + d]; if (b) { b.pts *= KINDS.fridge.x; b.notes.push('fridge'); } }
  });
  nodes.forEach((a) => {
    if (list[a.i].kind !== 'blackhole') return;
    for (const d of [-1, 1]) {
      const b = nodes[a.i + d];
      if (!b || b.eaten || list[b.i].kind === 'blackhole') continue;
      b.eaten = true; b.by = a.i;
      a.pts += b.pts * KINDS.blackhole.x;
    }
    a.notes.push('blackhole');
  });
  const live = nodes.filter((a) => !a.eaten);

  // links
  const links = [];
  const colorless = ctx.colorless, mono = G.has('mono') && !colorless;
  for (let x = 0; x < live.length; x++) for (let y = x + 1; y < live.length; y++) {
    const a = live[x], b = live[y], near = y === x + 1 && G.has('yarn') ? 2 : 1;
    const wildC = a.kind === 'chameleon' || b.kind === 'chameleon', wildK = a.kind === 'octopus' || b.kind === 'octopus';
    if (!colorless && (a.color === b.color || wildC || mono)) {
      const color = wildC ? (a.kind === 'chameleon' ? b.color : a.color) : a.color === b.color ? a.color : 'gray';
      let w = a.color === b.color || wildC ? 1 : GEAR.mono.k;
      if (mono) w = GEAR.mono.k;
      if (G.has(color + 'f')) w += 1;
      links.push({ a: a.i, b: b.i, type: 'color', color, n: w * near });
    }
    if (a.kind === b.kind || wildK) links.push({ a: a.i, b: b.i, type: 'kind', color: 'kind', n: (G.has('twins') ? GEAR.twins.n : 1) * near });
  }
  for (const s of live) {
    if (list[s.i].kind !== 'spider') continue;
    for (let x = 0; x + 1 < live.length; x++) links.push({ a: live[x].i, b: live[x + 1].i, type: 'web', color: 'web', n: 1 });
  }
  if (G.has('loner')) {
    for (const a of live) if (!links.some((l) => l.a === a.i || l.b === a.i)) { a.pts += GEAR.loner.pts; a.notes.push('loner'); }
  }

  // bonuses to the multiplier
  if (live.length) {
    for (const e of new Set([live[0], live[live.length - 1]])) if (e.kind === 'flamingo') adds.push({ src: 'flamingo', i: e.i, n: KINDS.flamingo.add });
  }
  for (const a of live) {
    const t = list[a.i];
    if (t.kind === 'signal' && t.light === 'green') adds.push({ src: 'signal', i: a.i, n: KINDS.signal.add });
    if (a.kind === 'cake' && ctx.filmsLeft === 1) adds.push({ src: 'cake', i: a.i, n: KINDS.cake.add });
  }
  if (G.has('first') && ctx.shot === 0) adds.push({ src: 'first', n: GEAR.first.add });
  if (G.has('long')) { const v = Math.floor(Math.min(GEAR.long.cap, GEAR.long.rate * (ctx.waited || 0)) * 2) / 2; if (v > 0) adds.push({ src: 'long', n: v }); }
  if (G.has('shaky') && (ctx.spin || 0) > GEAR.shaky.speed) adds.push({ src: 'shaky', n: GEAR.shaky.add });
  if (G.has('tripod') && (ctx.still || 0) >= GEAR.tripod.secs) adds.push({ src: 'tripod', n: GEAR.tripod.add });
  if (G.has('sym') && live.length > 2) {
    const a = live[0].i, b = live[live.length - 1].i;
    if (links.some((l) => l.a === a && l.b === b)) adds.push({ src: 'sym', n: GEAR.sym.add });
  }
  if (G.has('four')) { const c = new Set(live.map((a) => a.color)); if (COLORS.every((x) => c.has(x)) || (live.some((a) => a.kind === 'chameleon') && COLORS.filter((x) => c.has(x)).length >= 3)) adds.push({ src: 'four', n: GEAR.four.add }); }
  if (G.has('album')) { const v = Math.floor((ctx.photos || 0) / GEAR.album.every); if (v) adds.push({ src: 'album', n: v }); }
  if (G.has('tidy')) { const v = GEAR.tidy.base - ctx.deckSize; if (v > 0) adds.push({ src: 'tidy', n: v * GEAR.tidy.k }); }
  if (G.has('hoard')) { const v = Math.floor(ctx.deckSize / GEAR.hoard.every); if (v) adds.push({ src: 'hoard', n: v }); }

  // multipliers
  if (ctx.camX) muls.push({ src: 'pinhole', x: ctx.camX });
  if (G.has('tele')) muls.push({ src: 'tele', x: GEAR.tele.x });
  if (G.has('still')) muls.push({ src: 'still', x: GEAR.still.x });
  if (G.has('golden') && ctx.left <= GEAR.golden.secs) muls.push({ src: 'golden', x: GEAR.golden.x });
  if (G.has('last') && ctx.filmsLeft === 1) muls.push({ src: 'last', x: GEAR.last.x });
  if (G.has('crowd') && live.length >= GEAR.crowd.n) muls.push({ src: 'crowd', x: GEAR.crowd.x });
  for (const a of live) if (list[a.i].kind === 'photographer' && list[a.i].flash) muls.push({ src: 'both', i: a.i, x: KINDS.photographer.x });
  for (const a of live) if (a.kind === 'shadow') muls.push({ src: 'shadow', i: a.i, x: KINDS.shadow.x });

  const pts = Math.round(live.reduce((s, a) => s + a.pts, 0));
  const lines = links.reduce((s, l) => s + l.n, 0);
  let mult = 1 + lines + adds.reduce((s, a) => s + a.n, 0);
  const plain = mult;
  for (const m of muls) mult *= m.x;
  mult = Math.round(mult * 10) / 10;
  return { nodes, links, adds, muls, pts, lines, plain, mult, total: n ? Math.max(0, Math.round(pts * mult)) : 0 };
}
