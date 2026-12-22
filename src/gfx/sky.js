// Seven skies, one for each day of the week. Each runs from morning (t = 0) to the last
// light (t = 1) and on into night (t = 1.3). Colours are written as sRGB hex, used as linear.
import { lin, mix3, lerp, norm3, clamp, smooth } from './math.js';

//            zenith     middle     horizon    sunlight              cloud lit  cloud dark  elevation  low sun  stars
const NIGHT = ['#0b1236', '#1d2a63', '#46549a', [0.20, 0.24, 0.42], '#5d6aa8', '#1c2552', -0.10, 1, 1];

const THEMES = {
  mon: [
    [0.00, '#69b4ea', '#bfe4f3', '#fff4e2', [1.04, 0.96, 0.84], '#ffffff', '#a9c0dc', 0.92, 0.00, 0],
    [0.45, '#5ea7e6', '#bcdff2', '#fff0d4', [1.08, 0.95, 0.76], '#fffdf6', '#a6b6d6', 0.62, 0.15, 0],
    [0.70, '#6b9fe0', '#f4cdb8', '#ffdc9a', [1.22, 0.86, 0.50], '#fff0d2', '#b89fc0', 0.32, 0.65, 0],
    [0.86, '#5f74c8', '#f3a598', '#ffb158', [1.26, 0.66, 0.32], '#ffcf9c', '#8a6ba6', 0.12, 1.00, 0],
    [1.00, '#2c3580', '#94549a', '#f2676c', [0.86, 0.34, 0.26], '#e58a92', '#4a3f86', -0.02, 1.00, 0.35],
  ],
  tue: [
    [0.00, '#8fb6ee', '#f4cddb', '#fff0dd', [1.04, 0.93, 0.86], '#fffafa', '#c9b2d6', 0.90, 0.05, 0],
    [0.45, '#88a9ea', '#f6c4d2', '#ffe8c8', [1.10, 0.92, 0.78], '#fff6f0', '#c0a2cc', 0.60, 0.20, 0],
    [0.70, '#8290e0', '#f7b0b8', '#ffcf94', [1.22, 0.80, 0.52], '#ffe6d0', '#a985bd', 0.30, 0.70, 0],
    [0.86, '#6a62c2', '#f28aa2', '#ffa25e', [1.25, 0.60, 0.36], '#ffc1a4', '#7d5aa4', 0.11, 1.00, 0],
    [1.00, '#33307e', '#a34a92', '#f35b74', [0.86, 0.32, 0.30], '#e47f9a', '#4a357e', -0.02, 1.00, 0.35],
  ],
  wed: [
    [0.00, '#52bcc6', '#bdebe0', '#fffbe4', [1.02, 0.98, 0.84], '#ffffff', '#9cc6cc', 0.92, 0.00, 0],
    [0.45, '#4cadc4', '#c0e6d8', '#fff4cc', [1.08, 0.98, 0.72], '#fffff0', '#98b8c6', 0.62, 0.15, 0],
    [0.70, '#5a9cc6', '#f2dcb0', '#ffe08c', [1.22, 0.92, 0.46], '#fff2c8', '#a59cb4', 0.32, 0.65, 0],
    [0.86, '#4f72b4', '#eeb58a', '#ffbe52', [1.28, 0.72, 0.28], '#ffd894', '#7a6c9c', 0.12, 1.00, 0],
    [1.00, '#22417e', '#7e5c94', '#f07a58', [0.88, 0.38, 0.22], '#e69a80', '#3f427c', -0.02, 1.00, 0.35],
  ],
  thu: [
    [0.00, '#8b92e6', '#d6cdf4', '#fdeef0', [1.00, 0.94, 0.92], '#ffffff', '#b4b0de', 0.88, 0.05, 0],
    [0.45, '#8088e0', '#d8c8f0', '#fde6e4', [1.06, 0.92, 0.84], '#fffaff', '#aaa2d6', 0.58, 0.20, 0],
    [0.70, '#7a78d4', '#eab8dc', '#ffd0a8', [1.18, 0.80, 0.58], '#ffe8e2', '#9a86c6', 0.30, 0.70, 0],
    [0.86, '#5a54b8', '#d886c0', '#ffa276', [1.20, 0.60, 0.42], '#ffc0b4', '#6e58a8', 0.11, 1.00, 0],
    [1.00, '#26276e', '#7c4aa0', '#ee6088', [0.80, 0.34, 0.38], '#cf86b4', '#3d3680', -0.02, 1.00, 0.4],
  ],
  fri: [
    [0.00, '#72acdf', '#f8dcbd', '#fff3d8', [1.06, 0.95, 0.78], '#fffef6', '#c4b8c4', 0.86, 0.10, 0],
    [0.45, '#6a9fd8', '#fad2a8', '#ffecc0', [1.14, 0.92, 0.64], '#fff8e4', '#bca8b8', 0.56, 0.30, 0],
    [0.70, '#668ed0', '#fbbf8c', '#ffd47c', [1.26, 0.82, 0.42], '#ffeabc', '#a88aa4', 0.29, 0.75, 0],
    [0.86, '#5464b4', '#f2906a', '#ffa640', [1.30, 0.62, 0.24], '#ffc880', '#805c8c', 0.11, 1.00, 0],
    [1.00, '#2a2c74', '#a04c74', '#f8603c', [0.92, 0.32, 0.16], '#ec8668', '#4c3872', -0.02, 1.00, 0.35],
  ],
  sat: [
    [0.00, '#2f88e2', '#8fd0f5', '#f2faf2', [1.06, 1.00, 0.88], '#ffffff', '#8fb2de', 1.00, 0.00, 0],
    [0.45, '#2c80da', '#92ccf0', '#f6f4e0', [1.12, 0.99, 0.80], '#ffffff', '#8eaad6', 0.68, 0.10, 0],
    [0.70, '#3f7cd2', '#c8cfe0', '#ffe2a0', [1.24, 0.90, 0.50], '#fff4d8', '#9a9cc8', 0.33, 0.65, 0],
    [0.86, '#3f5cb8', '#e8a0a0', '#ffb04c', [1.30, 0.66, 0.28], '#ffd090', '#6f66a6', 0.12, 1.00, 0],
    [1.00, '#1c2f7c', '#8a5098', '#f86a50', [0.90, 0.36, 0.20], '#ea8f80', '#3c3c84', -0.02, 1.00, 0.4],
  ],
  sun: [
    [0.00, '#1d1638', '#4c2a55', '#f08a54', [1.10, 0.62, 0.36], '#d08a72', '#2c1f45', 0.40, 0.50, 0.5],
    [0.45, '#1b1436', '#54294f', '#f47d48', [1.12, 0.58, 0.30], '#d48468', '#2b1d43', 0.33, 0.70, 0.5],
    [0.70, '#1a1234', '#5c2748', '#f86e3c', [1.14, 0.52, 0.24], '#d87a5c', '#2a1a40', 0.24, 0.85, 0.6],
    [0.86, '#180f30', '#60233f', '#f85c30', [1.10, 0.42, 0.18], '#d46a4c', '#28173a', 0.14, 1.00, 0.7],
    [1.00, '#120b26', '#4a1a34', '#d8402a', [0.90, 0.28, 0.12], '#b04c3c', '#1e1030', 0.02, 1.00, 0.9],
  ],
  // a war far away: smoke in front of a sun that never quite gets through
  ash: [
    [0.00, '#6d7288', '#b9a7a4', '#f0d2b6', [1.00, 0.82, 0.66], '#e4d6cc', '#837a88', 0.52, 0.30, 0],
    [0.45, '#5d6078', '#b0958f', '#f3bf98', [1.06, 0.74, 0.50], '#dfc4b2', '#746a7c', 0.38, 0.55, 0],
    [0.70, '#4c4d68', '#a47e7c', '#f3a478', [1.12, 0.62, 0.38], '#d9a890', '#645a72', 0.24, 0.85, 0],
    [0.86, '#3d3c5a', '#8f6468', '#ee8658', [1.10, 0.50, 0.28], '#cd8c78', '#544a66', 0.12, 1.00, 0.1],
    [1.00, '#25243f', '#63435a', '#c9563f', [0.80, 0.30, 0.20], '#9c5f60', '#352f4e', -0.02, 1.00, 0.35],
  ],
};
THEMES.fog = THEMES.mon.map((k) => [...k]);

const cache = {};
function keys(name) {
  if (cache[name]) return cache[name];
  const list = THEMES[name].map((k) => ({ t: k[0], zen: lin(k[1]), mid: lin(k[2]), hor: lin(k[3]), sun: k[4], lit: lin(k[5]), dark: lin(k[6]), el: k[7], low: k[8], stars: k[9] }));
  list.push({ t: 1.3, zen: lin(NIGHT[0]), mid: lin(NIGHT[1]), hor: lin(NIGHT[2]), sun: NIGHT[3], lit: lin(NIGHT[4]), dark: lin(NIGHT[5]), el: NIGHT[6], low: NIGHT[7], stars: NIGHT[8] });
  return (cache[name] = list);
}

export const THEME_NAMES = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** everything the shaders need to know about the light at time t */
export function skyAt(name, t, { azimuth = 0.6, haze = 0, eclipse = 0, gray = 0 } = {}) {
  const ks = keys(name);
  t = clamp(t, 0, 1.3);
  let i = 0;
  while (i < ks.length - 2 && ks[i + 1].t < t) i++;
  const a = ks[i], b = ks[i + 1], f = smooth(0, 1, clamp((t - a.t) / (b.t - a.t)));
  const m3 = (k) => mix3(a[k], b[k], f), m1 = (k) => lerp(a[k], b[k], f);
  let zen = m3('zen'), mid = m3('mid'), hor = m3('hor'), sun = m3('sun'), lit = m3('lit'), dark = m3('dark');
  const el = m1('el');
  if (gray > 0) {
    const g = (c, k = gray) => { const l = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1; return mix3(c, [l * 0.98, l, l * 1.06], k); };
    zen = g(zen).map((x) => x * 0.86); mid = g(mid).map((x) => x * 0.88); hor = g(hor).map((x) => x * 0.92); lit = g(lit).map((x) => x * 0.8); dark = g(dark).map((x) => x * 0.8); sun = g(sun).map((x) => x * (1 - gray * 0.45));
  }
  const night = smooth(0.80, 1.12, t);
  const ambTop = mix3(mix3(zen, mid, 0.55), [0.75, 0.75, 0.78], 0.25 * (1 - night)).map((x) => x * 0.82);
  const ambLow = mix3(hor, mid, 0.4).map((x) => x * 0.60);
  const shallow = mix3(mix3(hor, mid, 0.45), [0.92, 0.93, 0.94], 0.22 * (1 - night)).map((x) => x * 0.86);
  const deep = mix3(mid, zen, 0.45).map((x) => x * 0.80);
  return {
    uZen: zen, uMid: mid, uHor: hor, uSunCol: sun, uCloudLit: lit, uCloudDark: dark, uAmbTop: ambTop, uAmbLow: ambLow,
    uShallow: shallow, uDeep: deep,
    uSunDir: norm3([Math.sin(azimuth) * Math.cos(el), Math.sin(el), -Math.cos(azimuth) * Math.cos(el)]),
    uSunSize: lerp(0.050, 0.085, smooth(0.9, 0.05, el)) * (eclipse ? 1.5 : 1),
    uStars: m1('stars') * (1 - gray), uLowSun: m1('low'), uHaze: haze, uEclipse: eclipse, uNight: night,
    uCloudAmt: 1 - haze * 0.6, azimuth,
  };
}
