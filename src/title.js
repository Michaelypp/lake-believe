// The title is part of the lake: its letters stand in the water, and they change when you look away.
import { KINDS, COLORS } from './core/kinds.js';
import { wrap, smooth, lerp } from './gfx/math.js';
import { lang, englishTitleRows, TITLE_COLORS } from './ui/i18n.js';
import { MESH_INFO } from './gfx/meshes.js';

const TOYS = Object.keys(KINDS).filter((k) => !KINDS[k].dark && k !== 'dino');
// rows of letters: mesh and colour. Upright and wide screens stack them differently
const R = 'red', Y = 'yellow', B = 'blue', W = 'white';
function englishLetters(tall) {
  return englishTitleRows(tall).map((words) => words.flatMap((word, j) =>
    [...word.toUpperCase()].map((ch, i) => ['en' + ch, TITLE_COLORS[word][i], j && !i ? 0.4 : 0])));
}
const NAME = {
  zh: { wide: [[['zh0', R], ['zh1', Y], ['zh0', B], ['zh2', W]]], tall: [[['zh0', R], ['zh1', Y]], [['zh0', B], ['zh2', W]]] },
  en: { wide: englishLetters(false), tall: englishLetters(true) },
};
let uid = 1e6;

export class TitleLake {
  static upright(aspect) { return aspect < 1.1; }

  /** ready: which models have arrived yet */
  constructor(ready = () => true, her = false) { this.ready = ready; this.her = her; this.yaw = 0; this.fov = 1.2; this.drift = 0; this.build(1.7); }

  toy() { const all = TOYS.filter(this.ready); return all[Math.floor(Math.random() * all.length)]; }

  /** hfov: how wide the window sees; the letters and the photographer share that width. tallest: room above the words, in metres */
  build(aspect, hfov = 1.3, tallest = 99) {
    const tall = TitleLake.upright(aspect), zh = lang.id === 'zh', half = 9 * Math.tan(hfov / 2);
    this.aspect = aspect; this.tallest = tallest;
    this.gap = Math.PI * 2 / 26;
    this.slots = [];
    const put = (o) => this.slots.push({ uid: uid++, phase: Math.random() * 20, points: 1, visible: true, seen: 0, memo: 0, light: 'green', slot: 0, ...o });
    // letters stand on a flat line facing you, laid out by their real widths
    const D = tall ? 9.5 : 9, wide = ([m]) => MESH_INFO[m].hi[0] - MESH_INFO[m].lo[0], rows = NAME[zh ? 'zh' : 'en'][tall ? 'tall' : 'wide'];
    const left = -half * lerp(0.86, 0.89, smooth(1.3, 1.8, aspect)), right = half * (this.her ? 0.45 : 0.63), room = tall ? 2 * D * Math.tan(0.30) : right - left, air = zh ? 0.12 : 0.07, high = zh ? 2.3 : 1;
    this.letters = [];
    const sum = (r) => r.reduce((x, l) => x + wide(l) + air + (l[2] || 0), -air), cap = zh ? 1.05 : tall ? 1.75 : 1.8;
    let y = 0, n = 0;
    const size = rows.map((r) => Math.min(room / sum(r), cap)), all = size.reduce((h, s) => h + high * s * 1.06, 0), squeeze = Math.min(1, tallest / all);
    for (const r of [...rows].reverse()) {
      const s = size[rows.indexOf(r)] * squeeze;
      let x = -sum(r) * s / 2 + (tall ? 0 : (left + right) / 2);
      for (const [name, color, space = 0] of r) {
        x += space * s;
        const w = wide([name]) * s, cx = x + w / 2, a = Math.atan2(cx, D);
        this.letters.push({ a, y, d: Math.hypot(cx, D), s, toy: s * high / 2.2, name, color, i: n++, turn: a });
        x += w + air * s;
      }
      y += high * s * 1.06;
    }
    this.foot = D; this.tall = tall;                     // how far away the letters stand
    this.letters.forEach((l) => put({ letter: l, kind: l.name, color: l.color, at: l }));
    // the photographer, seen from behind
    put({ kind: 'photographer', color: 'yellow', at: tall ? { a: 0.17, y: 0, d: 4.5, s: 0.47, turn: Math.PI + 0.1 } : { a: hfov * 0.42, y: 0, d: 5.4, s: 0.80, turn: Math.PI + 0.42 }, fixed: true });
    this.person = this.slots[this.slots.length - 1];
    this.person.back = this.person.at.turn;
    // and once the album is full, somebody next to them
    if (this.her && this.ready('granny')) { const q = this.person.at, x = Math.sin(q.a) * q.d, z = Math.cos(q.a) * q.d, k = q.s * 0.86, dx = tall ? 0.46 : -0.80; put({ kind: 'granny', color: 'blue', at: { a: Math.atan2(x + dx, z + 0.1), y: 0, d: Math.hypot(x + dx, z + 0.1), s: k, turn: Math.PI + (tall ? -0.1 : 0.2) }, fixed: true, own: true }); }
    // and the rest of the world, all the way round
    const free = tall ? 0.42 : 0.72;
    for (let i = 0; i < 26; i++) { const a = wrap(i * this.gap); if (Math.abs(a) < free) continue; put({ kind: this.toy(), color: COLORS[Math.floor(Math.random() * 4)], at: { a, y: 0, d: i % 2 ? 11 : 7.4, s: i % 2 ? 1.3 : 1 }, toy: true }); }
  }

  angle(a) { return wrap(a - this.yaw); }

  /** something else takes its place */
  change(t) {
    if (t.letter) {                                           // letters swap colours, or turn into something else for a while
      t.away = (t.away || 0) + 1;
      t.kind = t.away % 2 === 1 && Math.random() < 0.6 ? this.toy() : t.letter.name;
      t.color = COLORS[(COLORS.indexOf(t.color) + 1 + Math.floor(Math.random() * 3)) % 4];
    } else { t.kind = this.toy(); t.color = COLORS[Math.floor(Math.random() * 4)]; }
    t.uid = uid++;
  }
  /** the player was in another tab */
  absent() { for (const t of this.slots) if (!t.fixed) this.change(t); this.person.at.turn = 0.12; }

  step(dt, dyaw) {
    this.yaw = wrap(this.yaw + dyaw);
    const half = this.fov / 2, ev = [];
    for (const t of this.slots) {
      if (t.own) continue;
      if (t.fixed) {                                        // leave the photographer alone and they turn round to photograph you
        const out = Math.abs(this.angle(t.at.a)) > half + 0.25;
        if (out && !t.gone) t.at.turn = t.at.turn === t.back ? 0.12 : t.back;
        t.gone = out;
        continue;
      }
      const a = Math.abs(this.angle(t.at.a)), wide = t.letter ? 0.16 : 0.14;
      if (t.visible && a > half + wide) {
        t.visible = false;
        this.change(t);
      } else if (!t.visible && a < half + wide * 0.9) { t.visible = true; ev.push({ type: 'enter', t }); }
      if (t.visible) t.seen += dt;
    }
    return ev;
  }
}

/** a photograph someone sent, rebuilt as a place you can stand in */
export class PhotoLake {
  constructor(p) {
    this.yaw = 0; this.fov = 1.2; this.p = p; this.drift = 0;
    this.gap = 0.24;
    this.slots = p.list.map((t, i) => ({ uid: uid++, phase: i * 1.7, points: t.points, visible: true, seen: 2, memo: 0, light: 'green', slot: i, kind: t.kind, color: t.color, air: t.air, jump: 0.5, ang: t.angle }));
  }
  layout(fov, near, far) { this.fov = fov; this.slots.forEach((t, i) => { const r = i % 2 ? far : near; t.at = { a: t.ang * fov, y: 0, d: r.d, s: r.s }; }); }
  angle() { return 0; }
}
