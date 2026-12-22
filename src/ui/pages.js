// The screens of the album: how it begins, the leaf before a page, the page when it is full, and the last one.
import { el, fill } from './dom.js';
import { T, lang } from './i18n.js';
import { tale } from './tale.js';
import { STORY } from '../core/story.js';
import { save } from '../save.js';
import { saveCanvas } from '../album.js';
import { drawPage, drawBook } from '../book.js';

const said = (line) => line || '……';

/** four sentences and an old photograph */
export function before(go) {
  const g = this.g, t = tale(), up = innerWidth < innerHeight;
  const k = g.go();
  g.lidsTo = 1; g.lidSpeed = 3;
  let n = 0, timer = 0, over = false;
  const lines = t.before.map((x) => el('p.hand', { text: x })), box = el('div.lines', lines), pic = el('div.want.portrait', el('div.pic', el('img', { alt: '' })));
  const end = () => { if (over || k !== g.token) return; over = true; clearTimeout(timer); go(); };
  const next = () => { clearTimeout(timer); if (k !== g.token) return; if (n >= lines.length) { end(); return; } lines[n++].classList.add('on'); if (n === 1) pic.classList.add('on'); g.sound.note?.('felt', 62 + [0, 4, 2, -3][n - 1], { gain: 0.26, wet: 0.7 }); timer = setTimeout(next, n < lines.length ? 3400 : 5200); };
  const s = this.hud.screen(el('div.screen.dawn.before', { onclick: () => next() }, pic, box));
  g.whole().then(() => { if (over) return; const c = g.story.portrait(up ? 760 : 900, up ? 620 : 700); pic.querySelector('img').src = c.toDataURL('image/jpeg', 0.88); timer = setTimeout(next, 500); });
  g.state = 'card';
  return s;
}

/** the leaf before a page */
export function page(walker, onGo) {
  const g = this.g, t = tale(), P = t.pages[walker.level.id], u = T().ui;
  return this.hud.screen(el('div.screen.dawn.place.leaf', { onclick: () => onGo() },
    el('p.num', { text: t.pageN(walker.i + 1) }), el('h2', { text: P.name }), el('p.hand', { text: P.cover }), el('p.go', { text: g.look.touch ? u.wakeTouch : u.openEyes })));
}

/** a photograph glued to black card */
const glued = (src, line, onclick, i = 0) => el(`button.glued${src ? '' : '.none'}`, { onclick, style: { animationDelay: `${0.15 + i * 0.16}s` } }, el('div.pic', el('b'), src ? el('img', { src, alt: '' }) : null), el('span.hand', { text: src ? said(line) : tale().blank }));

export function pageEnd(r) {
  const g = this.g, t = tale(), u = T().ui, P = t.pages[r.level.id], next = STORY[r.i + 1];
  return this.hud.screen(el('div.screen.placeend.book', el('div.wrap',
    el('p.num', { text: t.pageN(r.i + 1) }), el('h2.hand', { text: P.name }),
    el('div.leaf3', r.photos.map((p, i) => glued(p?.thumb, r.lines[i], () => p && this.big(p, p.words), i))),
    el('div.row', el('button.btn.main', { onclick: () => g.story.page(r.i + 1) }, r.i + 2 === STORY.length ? t.last : t.next)),
    el('div.row', el('button.btn.light', { onclick: async () => { const k = await saveCanvas(await drawPage(r.i, g.address()), `lake-believe-page-${r.i + 1}.jpg`); this.hud.toast(k === 'no' ? u.cantSave : u.saved); } }, t.savePage), el('button.btn.ghost', { onclick: () => g.story.page(r.i) }, t.again), el('button.btn.ghost', { onclick: () => g.toTitle() }, u.quit)))));
}

/** one sentence. Then everything she remembered */
export function ending(r) {
  const g = this.g, t = tale(), k = g.token;
  const s = this.hud.screen(el('div.screen.dawn.ready', el('p.hand', { text: t.ready })));
  g.sound.quiet?.(1); setTimeout(() => k === g.token && g.sound.lullaby?.(), 900);
  const go = () => { if (k !== g.token || !s.isConnected) return; this.book(r); };
  const timer = setTimeout(go, 6800);
  setTimeout(() => s.addEventListener('click', () => { clearTimeout(timer); go(); }), 2600);
  return s;
}

/** the whole album, one page under the other */
export function book(r) {
  const g = this.g, t = tale(), u = T().ui, D = save.story.done;
  // An older album can already have its ending, with the two new pages still empty.
  const missing = STORY.findIndex((l) => (l.id === 'letter' || l.id === 'portrait') && !D[l.id]);
  const resume = !r && missing >= 0 && el('div.row', el('button.btn.main', { onclick: () => g.story.page(missing) }, t.goOn(missing + 1, t.pages[STORY[missing].id].name)));
  const leaf = (L, i) => { const d = D[L.id], P = t.pages[L.id]; return el('section', el('header', el('b', { text: i + 1 }), el('h3.hand', { text: P.name })), el('div.leaf3', L.asks.map((a, k) => glued(d?.pics[k], d?.lines[k], () => {}, 0)))); };
  const s = this.hud.screen(el('div.screen.placeend.book.whole', el('div.wrap', el('h2.hand', { text: t.album }), resume, STORY.map(leaf),
    el('footer', el('p.hand', { text: save.story.both ? t.both : t.alone }), el('p.hand.end', { text: t.end }), el('p.credit', { text: u.credit }),
      el('div.row', el('button.btn.main', { onclick: async () => { const c = await drawBook(g.address()), k = await saveCanvas(c, 'lake-believe-album.jpg'); this.hud.toast(k === 'no' ? u.cantSave : u.saved); } }, t.saveAll), el('button.btn', { onclick: () => g.toTitle() }, u.quit))))));
  if (r) g.sound.play('swish', { gain: 0.2 });
  return s;
}
