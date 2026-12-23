// The screens of the album: how it begins, the leaf before a page, the page when it is full, and the last one.
import { el, fill } from './dom.js';
import { T, lang } from './i18n.js';
import { tale, lastLetter } from './tale.js';
import { STORY, ROLL, PAGES, PHOTOS, pageIndex } from '../core/story.js';
import { albumGaps } from '../core/keepsakes.js';
import { save, storageFull } from '../save.js';
import { albumTools } from './keepsakes.js';
import { albumName, saveCanvas, save as saveFile } from '../album.js';
import { drawPage, drawBook, drawLetter } from '../book.js';

const said = (line) => line || '……';
const pageNumber = (i) => i < STORY.length ? tale().pageN(i + 1) : tale().rollN(i + 1 - STORY.length);
const covers = { broadcast: ['radio', 'blue'], ferry: ['moon', 'yellow'], window: ['frame', 'red'] };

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
  if (walker.level.rollPage) {
    const id = walker.level.id;
    return this.hud.screen(el('div.screen.dawn.place.leaf.extra.' + id, { onclick: onGo },
      el('div.filmstub', el('div', el('img', { src: g.icon(...covers[id]), alt: '' }))),
      el('div.invite', el('p.num', t.rollTitle + '　·　' + pageNumber(walker.i)),
        el('h2', P.name), el('p.hand', P.cover), el('p.guidetip', g.look.touch ? t.tapHint : t.quickHint),
        el('p.go', g.look.touch ? u.wakeTouch : u.openEyes))));
  }
  return this.hud.screen(el('div.screen.dawn.place.leaf', { onclick: () => onGo() },
    el('p.num', { text: pageNumber(walker.i) }), el('h2', { text: P.name }), el('p.hand', { text: P.cover }), el('p.go', { text: g.look.touch ? u.wakeTouch : u.openEyes })));
}

/** a photograph glued to black card */
const glued = (src, line, onclick, i = 0) => el(`button.glued${src ? '' : '.none'}`, { onclick, disabled: !src, style: { animationDelay: `${0.15 + i * 0.16}s` } }, el('div.pic', el('b'), src ? el('img', { src, alt: '' }) : null), el('span.hand', { text: src ? said(line) : tale().blank }));

function printsOn(level, page, photos = []) {
  const d = save.story.done[level.id];
  return level.asks.map((_, i) => d?.pics[i] && ({
    src: photos[i]?.url || d.pics[i], thumb: d.pics[i], line: d.lines[i], after: d.after?.[i], page, i,
  }));
}

function viewPrint(screens, list, first) {
  if (!first) return;
  const t = tale(), u = T().ui, prints = list.filter(Boolean), origin = document.activeElement;
  let index = prints.indexOf(first), touch = null, swiped = false;
  const turn = () => {
    const back = paper.classList.toggle('turned');
    flip.textContent = back ? t.front : t.flip;
    paper.setAttribute('aria-label', flip.textContent);
    paper.querySelector('.face').setAttribute('aria-hidden', String(back));
    paper.querySelector('.ink').setAttribute('aria-hidden', String(!back));
    screens.g.sound.play('swish', { gain: 0.2 });
  };
  const image = el('img', { draggable: 'false' }), ink = el('span'), label = el('p.hand'), number = el('span', { role: 'status' });
  const paper = el('button.paper.hand', {
    'aria-label': t.flip,
    onclick: () => { if (!swiped) turn(); swiped = false; },
    onpointerdown: (e) => { swiped = false; touch = [e.clientX, e.clientY]; paper.setPointerCapture(e.pointerId); },
    onpointercancel: () => { touch = null; },
    onpointerup: (e) => {
      if (!touch) return;
      const dx = e.clientX - touch[0], dy = e.clientY - touch[1];
      touch = null;
      if (prints.length > 1 && Math.abs(dx) > Math.max(36, Math.abs(dy) * 1.4)) {
        swiped = true; move(dx < 0 ? 1 : -1);
      }
    },
  }, el('span.face', image), el('span.ink', { 'aria-hidden': 'true' }, el('small', t.ink), ink));
  const move = (delta) => {
    index = (index + delta + prints.length) % prints.length;
    const entry = prints[index];
    image.src = entry.src; image.alt = label.textContent = said(entry.line);
    ink.textContent = entry.after || t.unwritten;
    number.textContent = t.pages[PAGES[entry.page].id].name + '　' + (index + 1) + ' / ' + prints.length;
    if (delta) screens.g.sound.play('swish', { gain: 0.17 });
  };
  const key = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    move(e.key === 'ArrowLeft' ? -1 : 1);
  };
  const flip = el('button.btn.main', { onclick: turn }, t.flip);
  const arrow = (n, title) => prints.length > 1 && el('button', { 'aria-label': title, onclick: () => move(n) }, n < 0 ? '‹' : '›');
  const close = screens.sheet(el('div.printview',
    el('div.filmnav', arrow(-1, t.previousPrint), number, arrow(1, t.nextPrint)), paper, label,
    el('div.row', flip, el('button.btn.light', { onclick: async () => {
      const p = prints[index];
      const result = await saveFile(await (await fetch(p.src)).blob(), `${albumName}-${p.page + 1}-${p.i + 1}.jpg`);
      if (result !== 'cancel') screens.hud.toast(result === 'no' ? u.cantSave : u.saved);
    } }, u.savePhoto), el('button.btn.ghost', { onclick: () => close() }, u.close))),
    () => { removeEventListener('keydown', key, true); origin?.focus({ preventScroll: true }); });
  move(0);
  addEventListener('keydown', key, true);
  flip.focus();
}

export function pageEnd(r) {
  const g = this.g, t = tale(), u = T().ui, P = t.pages[r.level.id];
  const prints = printsOn(r.level, r.i, r.photos);
  const restored = prints.some((p, i) => p && !r.photos[i]);
  const bonus = r.level.rollPage, end = r.i === PAGES.length - 1;
  const next = bonus ? (end ? t.rollEnd : t.rollNext) : (r.i + 2 === STORY.length ? t.last : t.next);
  return this.hud.screen(el('div.screen.placeend.book', el('div.wrap',
    el('p.num', { text: pageNumber(r.i) }), el('h2.hand', { text: P.name }),
    el('div.leaf3', prints.map((p, i) => glued(p?.thumb, p?.line, () => viewPrint(this, prints, p), i))),
    prints.some(Boolean) && el('p.printnote', restored ? t.repaired : t.note),
    storageFull && albumTools(g, () => g.openBook()),
    el('div.row', el('button.btn.main', { onclick: () => end ? g.openBook() : g.story.page(r.i + 1) }, next),
      !end && el('button.btn.ghost', { onclick: () => g.openBook() }, t.rollBack)),
    el('div.row', el('button.btn.light', { onclick: async () => { const k = await saveCanvas(await drawPage(r.i, g.address()), `${albumName}-page-${r.i + 1}.jpg`); this.hud.toast(k === 'no' ? u.cantSave : u.saved); } }, t.savePage), el('button.btn.ghost', { onclick: () => g.story.page(r.i) }, t.again), el('button.btn.ghost', { onclick: () => g.toTitle() }, u.quit)))));
}

/** one sentence. Then everything she remembered */
export function ending(r) {
  const g = this.g, t = tale(), k = g.token;
  const [title, line] = t.endings[save.story.ending] || [t.ready, t.end];
  const s = this.hud.screen(el('div.screen.dawn.ready', el('h2.hand', title), el('p.hand', line)));
  g.sound.quiet?.(1); setTimeout(() => k === g.token && g.sound.lullaby?.(), 900);
  const go = () => { if (k !== g.token || !s.isConnected) return; this.book(r); };
  const timer = setTimeout(go, 6800);
  setTimeout(() => s.addEventListener('click', () => { clearTimeout(timer); go(); }), 2600);
  return s;
}

/** The three extra strips have their own numbering and never advance the main story. */
function lostRoll(screens, st) {
  if (!st.through && !ROLL.some(({ id }) => st.done[id])) return null;
  const g = screens.g, t = tale(), u = T().ui;
  const prints = ROLL.map((l, j) => printsOn(l, j + STORY.length));
  const list = prints.flat(), all = list.filter(Boolean);
  const frames = ROLL.map((l, j) => {
    const pic = prints[j].filter(Boolean).at(-1);
    return el('button.negative', { onclick: () => g.story.page(STORY.length + j), title: t.pages[l.id].cover },
      el('div', el('img' + (pic ? '.developed' : ''), { src: pic?.thumb || g.icon(...covers[l.id]), alt: '' }),
        el('b', prints[j].filter(Boolean).length + ' / ' + l.asks.length)),
      el('span.hand', t.pages[l.id].name));
  });
  return el('div.lostroll', el('h3.hand', t.rollTitle), el('p', t.rollIntro), el('div.negatives', frames),
    all.length === list.length && el('p.hand.pencil', t.rollNote),
    all.length > 0 && el('div.row',
      el('button.retake', { onclick: () => viewPrint(screens, all, all[0]) }, t.rollOpen),
      el('button.retake', { onclick: async () => {
        const k = await saveCanvas(await drawBook(g.address(), true), `${albumName}-extra.jpg`);
        if (k !== 'cancel') screens.hud.toast(k === 'no' ? u.cantSave : u.saved);
      } }, t.rollSave)));
}

/** the whole album, one page under the other */
export function book(r) {
  const g = this.g, t = tale(), u = T().ui, st = save.story, D = st.done;
  // Earlier albums can already have an ending, with the new pages still empty.
  const missing = STORY.findIndex((l, i) => i >= pageIndex('letter') && (!D[l.id] || (l.id === 'shore' && !D.herturn && st.at === i)));
  const gaps = albumGaps(st);
  const next = st.through ? (missing >= 0 ? missing : gaps[0]?.page ?? -1) : st.at;
  const found = Object.keys(t.endings).filter((id) => st.endings[id]);
  const current = t.endings[st.ending], pages = STORY.map((level, i) => printsOn(level, i));
  const all = pages.flat().filter(Boolean);
  const resume = !r && next >= 0 && el('div.row', el('button.btn.main', { onclick: () => st.told ? g.story.page(next) : g.story.open() },
    !st.told ? t.start : (st.through && D[STORY[next].id] ? t.fillPage : t.goOn)(next + 1, t.pages[STORY[next].id].name)));
  const leaf = (L, i) => {
    const gap = gaps.find(({ page }) => page === i);
    if (!D[L.id] && !gap) return null;
    return el(gap ? 'section.gap' : 'section', el('header', el('b', { text: i + 1 }), el('h3.hand', { text: t.pages[L.id].name }),
      gap && el('small', t.blanks(gap.count)),
      el('button.retake', { onclick: () => g.story.page(i) }, D[L.id] ? t.retake : t.continueBook)),
      el('div.leaf3', pages[i].map((p, k) => glued(p?.thumb, p?.line, () => viewPrint(this, all, p), k))));
  };
  const leaves = STORY.map(leaf).filter(Boolean);
  const filter = gaps.length && leaves.length > gaps.length ? el('button.retake.filter', { 'aria-pressed': 'false', onclick: () => {
    const only = filter.getAttribute('aria-pressed') !== 'true';
    filter.setAttribute('aria-pressed', String(only));
    filter.textContent = only ? t.showAll : t.findBlanks;
    for (const page of leaves) page.hidden = only && !page.classList.contains('gap');
  } }, t.findBlanks) : null;
  const letter = lastLetter(st);
  const envelope = letter && el('details.letter', el('summary.hand', t.postscript.title),
    el('div.hand', letter.map((line) => el('p', { text: line }))),
    el('button.btn', { onclick: async () => {
      const c = await drawLetter(g.address()), k = await saveCanvas(c, `${albumName}-letter.jpg`);
      if (k !== 'cancel') this.hud.toast(k === 'no' ? u.cantSave : u.saved);
    } }, t.postscript.save));
  const exits = st.through && el('div.endings',
    el('h3', t.endingsLabel + '　' + found.length + ' / ' + Object.keys(t.endings).length),
    Object.entries(t.endings).map(([id, [title, line]]) => el('details', { open: id === st.ending },
      el('summary.hand', st.endings[id] ? title : '···'), el('p.hand', st.endings[id] ? line : t.clues[id]))));
  const home = () => g.toTitle();
  const s = this.hud.screen(el('div.screen.placeend.book.whole', el('div.wrap',
    el('h2.hand', { text: t.album }), el('button.bookexit', { onclick: home, 'aria-label': u.quit }, '×'), resume,
    lostRoll(this, st),
    el('div.albumcount', el('p.printnote', t.savedPrints(all.length, PHOTOS) + '　' + t.note), filter), leaves,
    el('footer', current && el('p.hand.end', { text: t.ready }), envelope, exits,
      st.through && el('div.row', ['moving', 'shore'].map((id) => el('button.btn.ghost', { onclick: () => g.story.page(pageIndex(id)) }, t.goOn(pageIndex(id) + 1, t.pages[id].name)))),
      el('p.credit', { text: u.credit }),
      el('div.row', st.through && el('button.btn.main', { onclick: async () => {
        const c = await drawBook(g.address()), k = await saveCanvas(c, `${albumName}-album.jpg`);
        if (k !== 'cancel') this.hud.toast(k === 'no' ? u.cantSave : u.saved);
      } }, t.saveAll), el('button.btn', { onclick: home }, u.quit)),
      albumTools(g, () => this.book())))));
  if (r) g.sound.play('swish', { gain: 0.2 });
  return s;
}
