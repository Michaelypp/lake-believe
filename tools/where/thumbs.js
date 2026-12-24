// Draws the small pictures for the title: assets/where/<the eleven letters>.jpg. Run in the real game, with a page that is
// already in the village. A picture that hasn't changed to speak of stays as it is: ({ p, run }) as the test runner hands them over.
import fs from 'fs'; import { ALL } from '../../src/town/spots.js';
const DIR = new URL('../../assets/where/', import.meta.url).pathname, N = 200;
export default async ({ p, run }) => {
  await run(0.4); let fresh = 0; const codes = ALL.flat(); fs.mkdirSync(DIR, { recursive: true }); for (const f of fs.readdirSync(DIR)) if (!codes.includes(f.replace('.jpg', ''))) fs.unlinkSync(DIR + f);
  for (let i = 0; i < codes.length; i += 20) {
    const l = await p.evaluate(async (codes, N) => { const { unpack } = await import('/src/town/spot.js'), v = game.town, S = v.S; S.swap = null; v.notice = 0; const m = [S.x, S.y, S.z, S.yaw, S.pitch, S.tau], out = []; for (const c of codes) { const q = unpack(c); Object.assign(S, q); const im = v.V.picture({ eye: [q.x, q.y + 1.52, q.z], yaw: q.yaw, pitch: q.pitch, roll: 0, hfov: 2 * Math.atan(0.288), bob: 0 }, null, v.then(true), null, N * 2, N * 2), k = document.createElement('canvas'); k.width = k.height = N; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, N, N); let same = false; try { const o = new Image(); o.src = `/assets/where/${c}.jpg?${Math.random()}`; await o.decode(); const w = document.createElement('canvas'); w.width = w.height = N; const y = w.getContext('2d', { willReadFrequently: true }); y.drawImage(o, 0, 0, N, N); const a = y.getImageData(0, 0, N, N).data, b = x.getImageData(0, 0, N, N).data; let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); same = d / (N * N * 3) < 3.2; } catch { /* a new one */ } out.push(same ? null : k.toDataURL('image/jpeg', 0.76)); } [S.x, S.y, S.z, S.yaw, S.pitch, S.tau] = m; return out; }, codes.slice(i, i + 20), N); fresh += l.filter(Boolean).length;
    l.forEach((u, j) => u && fs.writeFileSync(`${DIR}${codes[i + j]}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  }
  console.log('# pictures', codes.length, 'new', fresh);
};
