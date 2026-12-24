// The picture that goes to a friend after "Nobody leaves": all of them in rows with you in the middle, how many there are,
// the film they came on, and a square their phone can read.
import { drawQr } from '../qr.js';
import { lang } from '../ui/i18n.js';

const W = 1080, H = 1440, INK = '#2f2a38', RED = '#d9482f', DIM = '#857d92', ROUND = 'Round, "PingFang SC", "Microsoft YaHei", sans-serif', HAND = 'Hand, "Kaiti SC", KaiTi, serif';
const load = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };

/** { pic, title, line, n, shots: [{ src, n }], game, scan, by, url } */
export async function groupcard(o) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), zh = lang.id === 'zh', all = [o.title, o.line, o.scan, o.game].join('');
  await Promise.all([document.fonts?.load('400 60px Hand', all), document.fonts?.load('900 60px Round', `${all}0123456789+`)]).catch(() => {}); const film = await Promise.all(o.shots.map((s) => load(s.src)));
  const text = (t, X, Y, size, { col = INK, face = HAND, bold = 400, al = 'left', max = 0 } = {}) => { if (!t) return size; do { x.font = `${bold} ${size}px ${face}`; } while (max && x.measureText(t).width > max && (size -= 1) > 12); x.fillStyle = col; x.textAlign = al; x.fillText(t, X, Y); return size; };
  x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(80,120,170,.20)'; x.lineWidth = 2; for (let y = 196; y < H - 60; y += 52) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); } x.imageSmoothingQuality = 'high'; x.lineCap = x.lineJoin = 'round'; x.textBaseline = 'alphabetic';
  const name = zh ? 220 : 0; text(o.title, 48, 118, zh ? 96 : 84, { max: W - 96 - name }); if (name) [...o.game].slice(0, 4).forEach((q, i) => text(q, W - 142 + (i % 2) * 54, 86 + (i >> 1) * 56, 54, { face: ROUND, bold: 900, col: ['#ee4b33', '#f0ad1e', '#4c56d8', '#9d95ab'][i], al: 'center' }));

  // the print, a little askew
  const w = 984, h = Math.round(w * o.pic.height / o.pic.width), y0 = 176; x.save(); x.translate(W / 2, y0 + h / 2 + 18); x.rotate(-0.012); x.shadowColor = 'rgba(40,24,50,.34)'; x.shadowBlur = 28; x.shadowOffsetY = 11; x.fillStyle = '#fff'; x.fillRect(-w / 2 - 18, -h / 2 - 18, w + 36, h + 36); x.shadowColor = 'transparent'; x.drawImage(o.pic, -w / 2, -h / 2, w, h); x.restore();
  const y1 = y0 + h + 36;

  // how many, the way a teacher writes it
  const nx = 188, ny = y1 + 168; x.save(); x.translate(nx, ny); x.rotate(-0.08); text(String(o.n), 0, 0, 176, { col: RED, al: 'center' }); const wide = x.measureText(String(o.n)).width; x.strokeStyle = RED; x.lineWidth = 7; x.beginPath(); for (let i = 0; i <= 44; i++) { const a = -2.2 + i / 44 * 6.9, k = 1 + i / 44 * 0.09; x.lineTo(Math.cos(a) * (wide * 0.5 + 40) * k, -58 + Math.sin(a) * 106 * k); } x.stroke(); x.restore();
  const q = 236, QX = W - q - 48, QY = H - q - 104; text(o.line, 386, y1 + 112, 50, { max: W - 386 - 48 });

  // the film
  const s = 124, gap = 12, per = 5; film.forEach((im, i) => { const X = 60 + (i % per) * (s + gap), Y = y1 + 268 + Math.floor(i / per) * (s + gap + 6); x.fillStyle = '#17131f'; x.fillRect(X - 6, Y - 12, s + 12, s + 24); for (let k = 0; k < 6; k++) { x.fillStyle = '#f6f1e4'; x.fillRect(X + 4 + k * 21, Y - 9, 10, 5); x.fillRect(X + 4 + k * 21, Y + s + 4, 10, 5); } x.drawImage(im, X, Y, s, s); x.fillStyle = 'rgba(23,19,31,.78)'; x.fillRect(X, Y + s - 38, s, 38); text(`+${o.shots[i].n}`, X + s / 2, Y + s - 9, 30, { face: ROUND, bold: 900, col: '#ffcb2b', al: 'center' }); });
  if (drawQr(x, o.url, QX, QY, q, INK)) text(o.scan, QX + q / 2, QY + q + 38, 26, { al: 'center', max: q + 70 });
  text(o.by, 52, H - 30, 24, { face: ROUND, bold: 800, col: DIM }); return c;
}
