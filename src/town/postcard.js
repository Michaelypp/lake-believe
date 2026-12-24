// The picture that goes to a friend: the old photograph, how close somebody came, the way they walked to get there (it gives
// nothing away without the map), and a square their phone can read. A page out of her notebook.
import { drawQr } from '../qr.js';
import { lang } from '../ui/i18n.js';

const W = 1080, H = 1440, INK = '#2f2a38', RED = '#d9482f', BLUE = '#33507e', DIM = '#857d92', ROUND = 'Round, "PingFang SC", "Microsoft YaHei", sans-serif', HAND = 'Hand, "Kaiti SC", KaiTi, serif';
const load = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };

/** { title, sub, shots: [{ theirs, mine, p, line }], total: [points, 'of so many'], track, marks, facts, scan, by, url } */
export async function postcard(o) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), zh = lang.id === 'zh', all = [o.title, o.sub, o.facts, ...o.shots.map((s) => s.line)].join('');
  await Promise.all([document.fonts?.load(`400 60px Hand`, all), document.fonts?.load('900 60px Round', all + '0123456789')]).catch(() => {});
  const pics = await Promise.all(o.shots.map(async (s) => [await load(s.theirs), s.mine ? await load(s.mine) : null])), five = pics.length > 1, tried = !five && pics[0][1];
  x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(80,120,170,.20)'; x.lineWidth = 2; for (let y = 196; y < H - 60; y += 52) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  x.imageSmoothingQuality = 'high'; x.lineCap = x.lineJoin = 'round'; x.textBaseline = 'alphabetic';

  const text = (t, X, Y, size, { col = INK, face = HAND, bold = 400, al = 'left', max = 0 } = {}) => { if (!t) return size; do { x.font = `${bold} ${size}px ${face}`; } while (max && x.measureText(t).width > max && (size -= 1) > 12); x.fillStyle = col; x.textAlign = al; x.fillText(t, X, Y); return size; };
  /** a print lying on the page, a little askew */
  const print = (X, Y, side, tilt, draw, foot = Math.round(side * 0.13)) => { const b = Math.round(side * 0.05); x.save(); x.translate(X + side / 2 + b, Y + side / 2 + b); x.rotate(tilt); x.shadowColor = 'rgba(40,24,50,.34)'; x.shadowBlur = 26; x.shadowOffsetY = 10; x.fillStyle = '#fff'; x.fillRect(-side / 2 - b, -side / 2 - b, side + b * 2, side + b + foot); x.shadowColor = 'transparent'; draw(-side / 2, side); x.restore(); return side + b + foot; };
  /** points, the way a teacher writes them */
  const mark = (p, X, Y, size, of) => { x.save(); x.translate(X, Y); x.rotate(-0.09); const w = text(String(p), 0, 0, size, { col: RED, al: 'center' }) && x.measureText(String(p)).width; x.strokeStyle = RED; x.lineWidth = Math.max(4, size * 0.045); x.beginPath(); for (let i = 0; i <= 40; i++) { const a = -2.2 + i / 40 * 6.9, k = 1 + i / 40 * 0.09; x.lineTo(Math.cos(a) * (w * 0.5 + size * 0.36) * k, -size * 0.34 + Math.sin(a) * size * 0.72 * k); } x.stroke(); if (of) text(of, 0, size * 0.84, size * 0.27, { col: RED, al: 'center' }); x.restore(); };

  const name = zh ? 220 : 0; text(o.title, 48, 112, zh ? 82 : 70, { max: W - 96 - name }); text(o.sub, 52, 164, 30, { face: ROUND, bold: 800, col: DIM, max: W - 100 - name });
  if (name) [...o.game].forEach((q, i) => text(q, W - 142 + (i % 2) * 54, 86 + (i >> 1) * 56, 54, { face: ROUND, bold: 900, col: ['#ee4b33', '#f0ad1e', '#4c56d8', '#9d95ab'][i], al: 'center' }));
  let y = 200;
  if (five) {
    const s = 292, half = (im, X, side, from) => x.drawImage(im, im.width * from, 0, im.width / 2, im.height, X + side * from, -side / 2, side / 2, side);
    pics.forEach(([a, b], i) => {
      const X = 40 + (i % 3) * 346, Y = y + Math.floor(i / 3) * 404, p = o.shots[i]; print(X, Y, s, [-0.022, 0.016, -0.012, 0.02, -0.018][i], (at, side) => { if (b) { half(a, at, side, 0); half(b, at, side, 0.5); x.fillStyle = '#fff'; x.fillRect(-2.5, at, 5, side); } else { x.globalAlpha = 0.55; x.drawImage(a, at, at, side, side); x.globalAlpha = 1; } }, 58);
      if (p.p !== undefined) text(`${p.p}`, X + 26, Y + s + 57, 44, { col: RED }); const w = p.p === undefined ? 0 : x.measureText(`${p.p}`).width + 14; text(p.line, X + 26 + w, Y + s + 54, 24, { col: DIM, max: s - 14 - w });
    });
    mark(o.total[0], 40 + 2 * 346 + 156, y + 404 + 204, 128, o.total[1]); y += 2 * 404 + 8;
  } else if (tried) {
    const [a, b] = pics[0], p = o.shots[0]; print(40, y, 660, -0.02, (at, side) => x.drawImage(a, at, at, side, side)); print(610, y + 336, 384, 0.045, (at, side) => x.drawImage(b, at, at, side, side)); mark(p.p, 896, y + 176, 150, o.total?.[1]); text(p.line, 72, y + 742, 32, { col: DIM, max: 520 }); y += 822;
  } else { const p = o.shots[0]; print(100, y, 800, -0.014, (at, side) => x.drawImage(pics[0][0], at, at, side, side)); if (p.p !== undefined) mark(p.p, 806, y + 700, 150, o.total?.[1]); y += 990; }

  // the way somebody walked, from the ring to the last dot
  const q = 280, foot = H - 74, top = Math.max(y, foot - 330), T = o.track || [];
  if (T.length > 3) {
    const X = T.map((t) => t[0]), Z = T.map((t) => t[1]), x0 = Math.min(...X), z0 = Math.min(...Z), bw = 640, bh = foot - 62 - top - 34, k = Math.min(bw / Math.max(8, Math.max(...X) - x0), bh / Math.max(8, Math.max(...Z) - z0)), at = (a, b) => [84 + (a - x0) * k, top + 26 + (b - z0) * k];
    x.strokeStyle = BLUE; x.lineWidth = 5; x.beginPath(); T.forEach(([a, b], i) => { const [p, r] = at(a, b); if (!i) x.moveTo(p, r); else { const [p0, r0] = at(...T[i - 1]); x.quadraticCurveTo(p0, r0, (p0 + p) / 2, (r0 + r) / 2); if (i === T.length - 1) x.lineTo(p, r); } }); x.stroke();
    const [sx, sz] = at(...T[0]); x.fillStyle = '#f6f1e4'; x.lineWidth = 5; x.beginPath(); x.arc(sx, sz, 11, 0, 7); x.fill(); x.stroke();
    for (const m of o.marks || []) { const [p, r] = at(m.x, m.z); x.fillStyle = RED; x.beginPath(); x.arc(p, r, 19, 0, 7); x.fill(); text(String(m.n), p, r + 9, 26, { col: '#fff', face: ROUND, bold: 900, al: 'center' }); }
  }
  text(o.facts, 52, foot - 14, 32, { max: W - q - 150 });
  if (drawQr(x, o.url, W - q - 48, foot - q - 30, q, INK)) text(o.scan, W - 48 - q / 2, foot + 4, 26, { al: 'center', max: q + 60 });
  text(o.by, 52, H - 30, 24, { face: ROUND, bold: 800, col: DIM }); return c;
}
