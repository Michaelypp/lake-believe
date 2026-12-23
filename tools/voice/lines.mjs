// Everything Grandma says out loud in the village, in both languages.   node tools/voice/lines.mjs > lines.json
import { lang } from '../../src/ui/i18n.js';
import { words } from '../../src/town/words.js';
import { FOLK } from '../../src/town/folk.js';

export function herLines(id) {
  const was = lang.id; lang.id = id; const w = words(), out = new Set(); lang.id = was;
  const add = (...l) => { for (const t of l.flat(3)) if (t && /[\p{L}]/u.test(t)) out.add(t); }, f = w.fin;
  add(w.hello, w.open, w.stand, w.saw, w.you, w.waved, w.splash, w.lostAll);
  for (const k in w.asks) add(w.asks[k]);
  for (const o of [w.nudge, w.held]) add(Object.values(o));
  add(Object.values(w.hint), Object.values(w.lost).map((l) => l[1]), w.dog.who, w.dog.name, w.dog.two, FOLK.map((q) => w.folk[q.id]?.she));
  add(f.yard, f.hint, f.talk, f.water, f.notyet, f.keep, f.go, f.bridge, f.press, f.over, f.wait, f.pay, f.last);
  return [...out];
}
/** the name of a recording */
export const keyOf = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };

if (process.argv[1]?.endsWith('lines.mjs')) console.log(JSON.stringify(Object.fromEntries(['zh', 'en'].map((l) => [l, herLines(l).map((t) => [keyOf(t), t])])), null, 1));
