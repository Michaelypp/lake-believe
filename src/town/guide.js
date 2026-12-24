// Where there are many people it has to be clear which way to go, whom this is about, and whose turn it is to talk. The
// sentence on the note has a place, and something points there until you are close. In the finder, corners stand round
// what counts, as soon as it does. And whoever has been looking about in the right place for a while is told a bit more
// without having to ask: where it was, then when, then who.
import { words } from './words.js';
import { save } from '../save.js';
import { at } from './paths.js';
import { clamp, wrap } from '../gfx/math.js';

/** metres: from here on it is "somewhere round here". Seconds spent there, until she says a bit more */
export const AREA = 13, LATER = [45, 95, 150];
/** hints that explain something. They can wait; the others say which button to press now */
export const TELLS = new Set(['list', 'pose', 'posed', 'book', 'keep', 'give', 'lead', 'lead2', 'lost', 'stuck']);
const far = (a, b, c, d) => Math.hypot(a - c, b - d);
/** some of them have to be seen from higher up, and this is how high */
export const UP = { fish: 3.66, nose: 5.7, jar: 2.4, far: 11.6, ship: 13.98 };

export class Guide {
  constructor(v) { this.v = v; this.spent = {}; this.close = this.at = null; }
  get on() { return save.set.guide !== false; }
  /** how much she has said about this one: 1 where it was, 2 when it was, 3 whom to look for */
  level(a) { return (a && save.village.hints[a.id]) || 0; }
  /** where the sentence on the note leads. exact: she has told you when, so she may as well tell you where to stand */
  goal() {
    const v = this.v, S = v.S, m = v.marker, a = S.asks[v.ask]; if (v.fin.on || v.quest) return m ? { ...m, exact: true } : null;
    if (!a || a.done || a.shut) return null; if (m && m.id === a.id) return { ...m, exact: true };
    return this.on && !(a.id === 'seek' && S.know.seek) ? { x: a.stand[0], z: a.stand[1], id: a.id } : null;
  }
  /** the canal is in between, and the bridge isn't there: the way leads to where it was. The bridge is the only way across */
  over(m) { const S = this.v.S, has = (h) => h.id === 'bridge'; return !m || S.z * m.z > 0 || Math.abs(S.z) < 2.6 || S.held.some(has) || S.kept.some(has) ? m : { x: 0.3, z: Math.sign(S.z) * 9, id: 'over', near: 5.5, hours: m.hours, then: m.then }; }
  /** the marker out there, or the word that you have arrived */
  point() {
    const v = this.v, S = v.S, H = v.hud, m = this.over(this.goal()); H.band(m?.hours || null); if (!m) { this.close = this.at = null; H.here(''); H.goal(null); return; }
    if (m.then && S.first) H.band(S.first.tau >= at(m.hours[0]) && S.first.tau < at(m.hours[1]) + 1 ? m.then : m.hours);
    const dx = m.x - S.x, dz = m.z - S.z, d = Math.hypot(dx, dz), id = m.id ?? 'home', key = id + !!m.exact + m.x; if (this.at?.key !== key) { const y = S.now.floor(m.x, m.z, (UP[id] ?? 3.6) + 0.4); this.at = { key, x: m.x, z: m.z, y: y > -5 ? y : S.y, exact: !!m.exact }; }
    const low = m.exact && UP[id] && S.y < UP[id] - 1.5; this.close = d < (m.exact ? 1.6 : (m.near ?? AREA) + (this.close === id ? 3 : 0)) && !low ? id : null;
    H.here(this.close ? words().here_[m.id === 'over' ? 3 : m.exact ? 1 : 0] : low && d < 6 ? words().here_[2] : ''); if (this.close || v.e > 0.02 || v.reading || v.pose.on) { H.goal(null); return; }
    // higher than anybody's head, so that it points at a place and not at whoever stands in front of it. Close by it comes down to the ground
    const a = wrap(Math.atan2(dx, -dz) - S.yaw), k = m.exact ? clamp((d - 3) / 10) : 1, y = Math.max(m.exact ? this.at.y + 0.8 : 0, (this.at.y + 0.8) * (1 - k) + (S.y + 1.55 + 0.17 * d) * k), p = Math.abs(a) < 1.2 ? v.spotOn(m.x, y, m.z) : null, on = p && p.x > 7 && p.x < 93;
    H.goal({ x: on ? p.x : a < 0 ? 0 : 100, y: on ? clamp(p.y, 12, 80) : 46, side: on ? 0 : Math.sign(a), n: Math.round(d / 0.7) });
  }
  /** four corners on the ground: stand here */
  draw(kit, lift) { const m = this.at, S = this.v.S; if (m?.exact && Math.hypot(m.x - S.x, m.z - S.z) < 45) kit.push({ mesh: this.v.stock.mark, x: m.x, y: Math.max(lift, m.y) + 0.012, z: m.z, yaw: 0, scale: 1 + 0.06 * Math.sin(this.v.t * 4), age: 0, lit: 0.8 }); }
  /** in the right place for some time, and nothing yet: she thinks of something */
  tick(dt) {
    const v = this.v, S = v.S, a = S.asks[v.ask]; if (!this.on || v.fin.on || v.quest || !a || a.done || a.shut || a.id === 'seek' || v.reading || v.pose.on) return;
    if (far(S.x, S.z, a.stand[0], a.stand[1]) < AREA + 4) this.spent[a.id] = (this.spent[a.id] || 0) + dt;
    const n = this.level(a); if (n < LATER.length && this.spent[a.id] > LATER[n] && !v.tipped && v.quiet()) { this.spent[a.id] = LATER[n]; v.askHer(true); }
  }
}
