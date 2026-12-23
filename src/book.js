// The album as pictures to keep: one page, or the whole book. Black card, white ink, photo corners.
import { STORY, ROLL, PAGES } from './core/story.js';
import { T, lang } from './ui/i18n.js';
import { tale, lastLetter } from './ui/tale.js';
import { save } from './save.js';
import { paintTitle } from './album.js';

const HAND = 'Hand, "Kaiti SC", KaiTi, serif', ROUND = 'Round, "PingFang SC", sans-serif', INK = '#f4efe6', DIM = '#a89fae';
const load = (src) => new Promise((r) => { if (!src) { r(null); return; } const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

/** card with a little tooth, darker towards the edges */
function card(x, W, H) {
  x.fillStyle = '#201c23'; x.fillRect(0, 0, W, H);
  const n = document.createElement('canvas'), y = n.getContext('2d'); n.width = n.height = 160;
  const d = y.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 11; } y.putImageData(d, 0, 0);
  x.fillStyle = x.createPattern(n, 'repeat'); x.fillRect(0, 0, W, H);
}
/** breaks a line where the language allows it */
function lines(x, text, w) {
  const bits = lang.id === 'zh' ? [...text] : text.split(/(?<= )/), out = [''];
  for (const b of bits) { const l = out[out.length - 1]; if (l && x.measureText(l + b.trimEnd()).width > w && !/^[，。、？！…]/.test(b)) out.push(b); else out[out.length - 1] = l + b; }
  return out.map((l) => l.trim());
}
/** … into lines of about the same length */
function wrap(x, text, w) {
  const n = lines(x, text, w).length;
  let lo = w * 0.4, hi = w;
  if (n > 1) for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (lines(x, text, m).length > n) lo = m; else hi = m; }
  return lines(x, text, hi);
}
function print(x, im, text, cx, y, w, h, { rot = 0, size = 26, gap = 20 } = {}) {
  const b = Math.max(8, w * 0.026), c = w * 0.085;
  x.save(); x.translate(cx, y + h / 2); x.rotate(rot);
  x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 16; x.shadowOffsetY = 6;
  x.fillStyle = im ? '#f8f7f4' : '#3a3540'; x.fillRect(-w / 2 - b, -h / 2 - b, w + b * 2, h + b * 2); x.shadowColor = 'transparent';
  if (im) { const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -w / 2, -h / 2, w, h); } else { x.fillStyle = '#2b2730'; x.fillRect(-w / 2, -h / 2, w, h); }
  x.fillStyle = '#100d12';
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = sx * (w / 2 + b + 3), Y = sy * (h / 2 + b + 3); x.beginPath(); x.moveTo(X, Y); x.lineTo(X - sx * c, Y); x.lineTo(X, Y - sy * c); x.fill(); }
  x.restore();
  x.font = `500 ${size}px ${HAND}`; x.fillStyle = im ? INK : DIM; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  wrap(x, text, w + b).slice(0, 4).forEach((l, i) => x.fillText(l, cx, y + h + b + gap + size * (0.85 + i * 1.28)));
}
const caption = (d, k) => (d?.pics[k] ? d.lines[k] || '……' : tale().blank);
async function letters(extra = '') {
  const t = tale(), D = save.story.done, all = PAGES.map((l) => t.pages[l.id].name + (D[l.id]?.lines || []).join('')).join('') + t.album + t.rollTitle + t.blank + Object.values(t.endings).flat().join('') + t.end + t.pageN(123456789);
  try { await Promise.all([document.fonts.load('500 30px Hand', all + extra), document.fonts.load('900 40px Round', T().title + all)]); } catch { /* system fonts then */ }
}
function canvas(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }

/** one page: 1080 x 1440 */
export async function drawPage(i, foot) {
  const W = 1080, H = 1440, [c, x] = canvas(W, H), t = tale(), L = PAGES[i], d = save.story.done[L.id], n = L.asks.length, ims = await Promise.all((d?.pics || []).map(load));
  await letters(); card(x, W, H);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffcb2b'; x.font = `900 30px ${ROUND}`; x.fillText(i < STORY.length ? t.pageN(i + 1) : t.rollN(i + 1 - STORY.length), W / 2, 88);
  x.fillStyle = INK; x.font = `500 66px ${HAND}`; x.fillText(t.pages[L.id].name, W / 2, 166);
  const big = n > 2 || L.id === 'herturn' ? n - 1 : 0, y = 958;
  print(x, ims[big], caption(d, big), W / 2, 218, 720, 580, { rot: -0.008, size: 38, gap: 26 });
  if (n > 2) { print(x, ims[0], caption(d, 0), W * 0.27, y, 400, 322, { rot: 0.012, size: 27 }); print(x, ims[1], caption(d, 1), W * 0.73, y, 400, 322, { rot: -0.014, size: 27 }); } else print(x, ims[1 - big], caption(d, 1 - big), W / 2, y, 400, 322, { rot: 0.01, size: 27 });
  x.fillStyle = DIM; x.font = `600 21px ${ROUND}`; x.fillText(`${T().title}　${foot}`.replace('　', lang.id === 'zh' ? '　' : '   '), W / 2, H - 26);
  return c;
}

// Measure the actual handwriting before allocating the long canvas.
function stationery(x, letter) {
  const W = x.canvas.width;
  x.font = `500 33px ${HAND}`;
  const paragraphs = letter?.map((p) => wrap(x, p, W - 256));
  const height = paragraphs ? 116 + paragraphs.flat().length * 48 : 0;
  const draw = (top) => {
    if (!paragraphs) return;
    x.save();
    x.fillStyle = '#faf1d9'; x.fillRect(76, top, W - 152, height);
    x.fillStyle = '#e2b346cc'; x.fillRect(W / 2 - 76, top - 14, 152, 32);
    x.fillStyle = '#473839'; x.font = `500 33px ${HAND}`; x.textBaseline = 'middle';
    let at = top + 64;
    for (const [i, block] of paragraphs.entries()) {
      const signature = i === paragraphs.length - 1;
      x.textAlign = signature ? 'right' : 'left';
      for (const line of block) { x.fillText(line, signature ? W - 128 : 128, at); at += 48; }
      at += 18;
    }
    x.restore();
  };
  return { height, draw };
}

/** A keepsake with the last surviving picture, even if the last page was skipped. */
export async function drawLetter(foot) {
  const t = tale(), story = save.story, letter = lastLetter(story);
  const src = STORY.flatMap(({ id }) => story.done[id]?.pics || []).filter(Boolean).at(-1);
  const [im] = await Promise.all([load(src), letters(letter.join(''))]);
  const [c, x] = canvas(1080, 1440), paper = stationery(x, letter);
  card(x, c.width, c.height);
  const top = c.height - paper.height - 110;
  paintTitle(x, T().title.split(' '), 540, 108, 72, { face: ROUND });
  const h = Math.min(612, top - 304);
  const title = t.endings[story.ending][0];
  if (im) print(x, im, title, 540, (top + 64 - h) / 2, h * 1.24, h, { rot: -0.018, size: 38, gap: 24 });
  else {
    x.fillStyle = INK; x.font = `500 64px ${HAND}`; x.textAlign = 'center';
    x.fillText(title, 540, top / 2 + 60);
  }
  paper.draw(top);
  x.textAlign = 'center'; x.fillStyle = DIM; x.font = `600 23px ${ROUND}`; x.fillText(foot, 540, 1402);
  return c;
}

/** the whole album, one long picture */
export async function drawBook(foot, bonus = false) {
  const W = 1080, row = lang.id === 'zh' ? 446 : 486, top = 330, t = tale(), D = save.story.done;
  const pages = bonus ? ROLL : STORY;
  const complete = bonus && ROLL.every((l) => l.asks.every((_, i) => D[l.id]?.pics[i]));
  const letter = bonus ? (complete ? [t.rollNote, t.postscript.sign] : null) : lastLetter(save.story);
  await letters(letter?.join(''));
  const [c, x] = canvas(W, 1);
  const paper = stationery(x, letter), extra = paper.height;
  const H = top + row * pages.length + 250 + extra;
  c.height = H;
  card(x, W, H);
  paintTitle(x, T().title.split(' '), W / 2, 158, 104, { face: ROUND });
  x.textAlign = 'center'; x.fillStyle = INK; x.font = `500 52px ${HAND}`; x.fillText(bonus ? t.rollTitle : t.album, W / 2, 248);
  for (const [i, L] of pages.entries()) {
    const d = D[L.id], y = top + i * row, ims = await Promise.all((d?.pics || []).map(load)), n = L.asks.length;
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffcb2b'; x.font = `900 27px ${ROUND}`; x.fillText(String(i + 1), 48, y);
    x.fillStyle = INK; x.font = `500 34px ${HAND}`; x.fillText(t.pages[L.id].name, i >= 9 ? 96 : 78, y + 1);
    for (let k = 0; k < n; k++) print(x, ims[k], caption(d, k), n > 2 ? 200 + k * 340 : 370 + k * 340, y + 30, 296, 239, { rot: [0.006, -0.008, 0.007][k], size: 24, gap: 14 });
  }
  const y = top + row * pages.length;
  x.textAlign = 'center'; x.fillStyle = INK; x.font = `500 34px ${HAND}`;
  if (!bonus) x.fillText(t.endings[save.story.ending]?.[0] || t.ready, W / 2, y + 40);
  paper.draw(y + 82);
  x.textAlign = 'center'; x.fillStyle = DIM; x.font = `600 24px ${ROUND}`; x.fillText(foot, W / 2, y + 150 + extra);
  return c;
}
