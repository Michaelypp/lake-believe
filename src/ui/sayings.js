// The screens of the sayings: all of them, one that has just been photographed, and one that has to be guessed.
import { el, fill, restart } from './dom.js';
import { UI_ICON } from './icons.js';
import { T, lang } from './i18n.js';
import { wordsNow, phrase, tiles } from './words.js';
import { sayingsIn } from '../core/sayings.js';
import { albumName, saveCanvas, drawSaying } from '../album.js';

const zh = () => lang.id === 'zh';
/** the words as tiles, all of them lit */
const row = (id, cls = '') => el(`div.bits.on${zh() ? '.zh' : ''}${cls}`, wordsNow()[id][0].map(([text], i) => el('b.on', { style: { '--i': i } }, text)));
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** every saying: a photograph if you have one, the bare words if you don't */
export function sayings() {
  const g = this.g, w = wordsNow(), all = sayingsIn(lang.id), D = g.saying.done, n = all.filter((k) => D[k]).length, next = g.saying.next(null);
  const card = (id, i) => (D[id]
    ? el('button.said', { onclick: () => this.said({ id, photo: { url: D[id].pic, keep: D[id].pic, said: D[id].code }, old: true }) }, el('img', { src: D[id].pic, alt: '' }), el('span.hand', { text: phrase(id) }))
    : el(`button.unsaid${id === next ? '.next' : ''}`, { onclick: () => g.saying.play(id) }, el(`span${zh() ? '.zh' : ''}`, zh() ? [...phrase(id)].map((c) => el('i', c)) : phrase(id)))
  );
  return this.hud.screen(el('div.screen.sayings', el('div.wrap',
    el('header', el('button.home', { html: UI_ICON.left, 'aria-label': T().ui.quit, onclick: () => g.toTitle() }), el('div', el('h2', { text: w.name }), el('p', { text: n === all.length ? w.done : w.sub })), el('b.count', { text: w.count(n, all.length) })),
    next && el('button.btn.main', { onclick: () => g.saying.play(next) }, n ? w.goOn : w.start),
    el(`div.board${zh() ? '.zh' : ''}`, all.map(card)))));
}

/** one that is done: the picture, the words, and somebody to send it to */
export function said(r) {
  const g = this.g, w = wordsNow(), u = T().ui, next = g.saying.next(r.id);
  const keep = async () => { const c = await drawSaying({ photo: r.photo, id: r.id, hide: true, foot: g.address() }), k = await saveCanvas(c, `${albumName}-saying.jpg`); this.hud.toast(k === 'no' ? u.cantSave : u.saved); };
  return this.hud.screen(el('div.screen.placeend.saidend', el('div.wrap',
    el('div.want.hand.one', el('div.pic', el('img', { src: r.photo.show || r.photo.url, alt: phrase(r.id) }))),
    el('div.side', row(r.id), el('p.hand', { text: w[r.id][1] }),
      el('div.row', el('button.btn.main', { onclick: () => this.dare(r.photo.said, w.text) }, w.send), next ? el('button.btn.light', { onclick: () => g.saying.play(next) }, w.next) : null),
      el('div.row', el('button.btn.ghost', { onclick: keep }, w.keep), el('button.btn.ghost', { onclick: () => g.saying.play(r.id) }, w.again), el('button.btn.ghost', { onclick: () => g.saying.open() }, w.board), el('button.btn.ghost', { onclick: () => g.toTitle() }, u.quit))))));
}

/** somebody's photograph. What does it say? */
export function guess(d, photo) {
  const g = this.g, w = wordsNow(), u = T().ui, box = el('div.side'), say = el('p.say_', { role: 'status' });
  let tries = 0;
  const over = (won) => {
    const next = g.saying.next(d.id);
    fill(box, el('h2', { text: won ? w.right : w.it }), row(d.id, '.got'), el('p.hand', { text: w[d.id][1] }),
      el('div.row', el('button.btn.main', { onclick: () => g.saying.play(next || d.id) }, w.yours)), el('div.row', el('button.btn.ghost', { onclick: () => g.saying.play(d.id) }, w.again), el('button.btn.ghost', { onclick: () => g.saying.open() }, w.board), el('button.btn.ghost', { onclick: () => g.toTitle() }, u.quit)));
    if (won) [0, 1, 2, 4].forEach((n, i) => setTimeout(() => g.sound.bonus(n), 60 + i * 95));
  };
  const miss = () => { tries++; g.sound.play('no', { gain: 0.4 }); say.textContent = w.wrong; box.classList.toggle('lost', tries > 1); };
  const give = el('button.btn.ghost.give', { onclick: () => over(false) }, w.give);
  if (zh()) {                                                               // put the characters together
    const own = tiles(d.id), others = shuffle([...new Set(sayingsIn('zh').filter((k) => k !== d.id).flatMap((k) => tiles(k)))].filter((c) => !own.includes(c))).slice(0, Math.max(6, 12 - own.length));
    const at = own.map(() => null), slots = own.map((_, i) => el('button.slot', { 'aria-label': `${i + 1}`, onclick: () => { if (at[i]) { at[i].classList.remove('used'); at[i] = null; paint(); } } })), hand = shuffle([...own, ...others]).map((c) => { const b = el('button.tile', { onclick: () => { const i = at.indexOf(null); if (i < 0 || b.classList.contains('used')) return; at[i] = b; b.classList.add('used'); g.sound.play('wood', { gain: 0.35, rate: 1.2 }); paint(); if (!at.includes(null)) setTimeout(check, 180); } }, c); return b; });
    const paint = () => slots.forEach((s, i) => { s.textContent = at[i]?.textContent || ''; s.classList.toggle('full', !!at[i]); });
    const check = () => { if (at.map((b) => b?.textContent).join('') === own.join('')) { over(true); return; } miss(); restart(line, 'shake'); at.forEach((b, i) => { if (b.textContent !== own[i] || tries < 2) { b.classList.remove('used'); at[i] = null; } }); setTimeout(paint, 420); };      // from the second time on, what is right stays
    const line = el('div.slots', slots);
    fill(box, el('p.num', { text: w.from }), el('h2', { text: w.what }), line, el('div.tray', hand), say, give);
  } else {
    const own = phrase(d.id), all = shuffle([own, ...shuffle(sayingsIn('en').filter((k) => k !== d.id)).slice(0, 5).map((k) => phrase(k))]);
    fill(box, el('p.num', { text: w.from }), el('h2', { text: w.what }), el('div.choices', all.map((x) => el('button.tile', { onclick: (e) => { if (x === own) { over(true); return; } miss(); e.currentTarget.classList.add('used'); } }, x))), say, give);
  }
  return this.hud.screen(el('div.screen.placeend.saidend.guess', el('div.wrap', el('div.want.hand.one', el('div.pic', el('img', { src: photo.show, alt: '' }))), box)));
}
