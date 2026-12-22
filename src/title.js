// The title is part of the lake: four letters stand in the water, and they change when you look away.
import { KINDS, COLORS } from './core/kinds.js';
import { wrap, smooth } from './gfx/math.js';
import { lang } from './ui/i18n.js';
import { MESH_INFO } from './gfx/meshes.js';

const TOYS = Object.keys(KINDS).filter((k) => !KINDS[k].dark && k !== 'dino');
let uid = 1e6;

export class TitleLake {
  constructor() { this.yaw = 0; this.fov = 1.2; this.drift = 0; this.build(1.7); }

  /** hfov: how wide the window sees; the letters and the photographer share that width */
  build(aspect, hfov = 1.3) {
    const p = smooth(1.45, 0.75, aspect), zh = lang.id === 'zh', half = 9 * Math.tan(hfov / 2);
    this.aspect = aspect;
    this.gap = Math.PI * 2 / 26;
    this.slots = [];
    const put = (o) => this.slots.push({ uid: uid++, phase: Math.random() * 20, points: 1, visible: true, seen: 0, memo: 0, light: 'green', slot: 0, ...o });
    // letters stand on a flat line facing you, laid out by their real widths
    const D = p > 0.5 ? 9.5 : 9, id = zh ? 'zh' : 'en', wide = (i) => MESH_INFO[id + i].hi[0] - MESH_INFO[id + i].lo[0];
    const rows = p > 0.5 ? (zh ? [[0, 1], [2, 3]] : [[0], [1], [2], [3]]) : zh ? [[0, 1, 2, 3]] : [[0, 1], [2, 3]];
    const left = -half * 0.915, right = half * 0.63, room = p > 0.5 ? 2 * D * Math.tan(0.31) : right - left, air = zh ? 0.12 : 0.55;
    this.letters = [];
    const sum = (r) => r.reduce((x, i) => x + wide(i) + air, -air);
    const one = Math.min(...rows.map((r) => room / sum(r)), zh ? 1.05 : 1.5);
    let y = 0;
    for (const r of [...rows].reverse()) {
      const s = p > 0.5 && !zh ? Math.min(room / sum(r), 1.05) : one, h = zh ? 2.3 : 1;
      let x = -sum(r) * s / 2 + (p > 0.5 ? 0 : (left + right) / 2);
      for (const i of r) { const w = wide(i) * s, cx = x + w / 2; x += w + air * s; const a = Math.atan2(cx, D); this.letters.push({ a, y, d: Math.hypot(cx, D), s, name: id + i, i, turn: a }); }
      y += h * s * 1.05;
    }
    this.foot = D; this.tall = p > 0.5;                                          // how far away the letters stand
    this.letters.sort((l, m) => l.i - m.i);
    this.letters.forEach((l) => put({ letter: l, kind: l.name, color: COLORS[l.i], at: l }));
    // the photographer, seen from behind
    put({ kind: 'photographer', color: 'yellow', at: p > 0.5 ? { a: 0.17, y: 0, d: 5.4, s: 0.60, turn: Math.PI + 0.1 } : { a: hfov * 0.42, y: 0, d: 5.4, s: 0.80, turn: Math.PI + 0.42 }, fixed: true });
    this.person = this.slots[this.slots.length - 1];
    this.person.back = this.person.at.turn;
    // and the rest of the world, all the way round
    const free = p > 0.5 ? 0.42 : 0.72;
    for (let i = 0; i < 26; i++) { const a = wrap(i * this.gap); if (Math.abs(a) < free) continue; put({ kind: TOYS[Math.floor(Math.random() * TOYS.length)], color: COLORS[Math.floor(Math.random() * 4)], at: { a, y: 0, d: i % 2 ? 11 : 7.4, s: i % 2 ? 1.3 : 1 }, toy: true }); }
  }

  angle(a) { return wrap(a - this.yaw); }

  /** something else takes its place */
  change(t) {
    if (t.letter) {                                           // letters swap colours, or turn into something else for a while
      t.away = (t.away || 0) + 1;
      t.kind = t.away % 2 === 1 && Math.random() < 0.6 ? TOYS[Math.floor(Math.random() * TOYS.length)] : t.letter.name;
      t.color = COLORS[(COLORS.indexOf(t.color) + 1 + Math.floor(Math.random() * 3)) % 4];
    } else { t.kind = TOYS[Math.floor(Math.random() * TOYS.length)]; t.color = COLORS[Math.floor(Math.random() * 4)]; }
    t.uid = uid++;
  }
  /** the player was in another tab */
  absent() { for (const t of this.slots) if (!t.fixed) this.change(t); this.person.at.turn = 0.12; }

  step(dt, dyaw) {
    this.yaw = wrap(this.yaw + dyaw);
    const half = this.fov / 2, ev = [];
    for (const t of this.slots) {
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
