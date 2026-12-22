// Unpacks assets/things.js (delta-coded, gzipped) into GPU buffers and animates the moving parts.
import { HEAD, DATA } from '../../assets/things.js';
import { DEG, TAU, boneMatrix } from './math.js';

async function gunzip(b64) {
  const bin = atob(b64), n = bin.length, bytes = new Uint8Array(n);
  for (let i = 0; i < n; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

export const MESH_INFO = Object.fromEntries(HEAD.map((h) => [h.name, h]));

export async function loadMeshes(gl) {
  const buf = await gunzip(DATA);
  const out = {};
  for (const h of HEAD) {
    const n = h.nv;
    const p = new Int16Array(buf, h.p, n * 3), nr = new Int8Array(buf, h.n, n * 2);
    const ao = new Uint8Array(buf, h.a, n), meta = new Uint8Array(buf, h.m, n), di = new Int16Array(buf, h.i, h.ni);
    const vb = new ArrayBuffer(n * 12), i16 = new Int16Array(vb), i8 = new Int8Array(vb), u8 = new Uint8Array(vb);
    let x = 0, y = 0, z = 0, a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      x += p[i]; y += p[n + i]; z += p[2 * n + i];
      a = (a + nr[i]) << 24 >> 24; b = (b + nr[n + i]) << 24 >> 24;
      i16[i * 6] = x; i16[i * 6 + 1] = y; i16[i * 6 + 2] = z;
      x = i16[i * 6]; y = i16[i * 6 + 1]; z = i16[i * 6 + 2];
      u8[i * 12 + 6] = meta[i] & 15; u8[i * 12 + 7] = meta[i] >> 4;
      i8[i * 12 + 8] = a; i8[i * 12 + 9] = b; u8[i * 12 + 10] = ao[i];
    }
    const idx = new Uint16Array(h.ni);
    let k = 0;
    for (let i = 0; i < h.ni; i++) idx[i] = k += di[i];
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, vb, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, false, 12, 6);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.BYTE, true, 12, 8);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, true, 12, 10);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    out[h.name] = { name: h.name, vao, count: h.ni, scale: h.scale, lo: h.lo, hi: h.hi, groups: h.g || null };
  }
  return out;
}

const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const ONE = [0, 1, 0];

/** pose the moving parts at time t; ex = 0..1 excitement (just looked at, just photographed) */
export function pose(out, mesh, t, phase = 0, ex = 0, extra = null) {
  for (let i = 0; i < 4; i++) out.set(IDENT, i * 12);
  const gs = mesh.groups;
  if (!gs) return out;
  for (const id in gs) {
    const g = gs[id], o = id * 12, w = g.speed, A = g.amp * DEG, q = t + phase;
    let a = 0, sx = 1, sy = 1, sz = 1, dx = 0, dy = 0, dz = 0;
    switch (g.kind) {
      case 'sway': a = A * Math.sin(q * w) * (1 + ex); break;
      case 'flap': a = A * Math.sin(q * w * (1 + ex)); break;
      case 'spin': a = q * w + ex * 3; break;
      case 'tick': a = Math.floor(q) * A + A * Math.min(1, (q % 1) * 9) - A; break;
      case 'ring': { const on = Math.max(ex, q % 5 < 0.5 ? 1 : 0); a = A * Math.sin(q * w) * on; dy = 0.03 * on * Math.abs(Math.sin(q * w)); break; }
      case 'hop': { const h = Math.abs(Math.sin(q * w * 0.5)); a = A * Math.sin(q * w); dy = 0.10 * h + ex * 0.2; break; }
      case 'twitch': { const c = (q * w) % 4; a = c < 0.8 ? A * Math.sin(c * TAU * 2.5) * (1 - c / 0.8) : 0; a *= 1 + ex; break; }
      case 'flame': { const n = Math.sin(q * w * 3.1) * 0.5 + Math.sin(q * w * 7.3) * 0.3; a = A * n; sy = 1 + 0.14 * n + ex * 0.4; sx = sz = 1 - 0.06 * n + ex * 0.15; break; }
      case 'look': { const c = Math.sin(q * w) + 0.35 * Math.sin(q * w * 2.7); a = A * Math.max(-1, Math.min(1, Math.round(c * 1.4) * 0.5 + c * 0.35)); break; }
      case 'flip': { const c = (q * w) % 1; a = c < 0.12 ? Math.PI * (c / 0.12) ** 2 * (3 - 2 * c / 0.12) : 0; break; }
      case 'scan': dx = g.amp * (0.5 - 0.5 * Math.cos(q * w)); break;
      default:
    }
    if (extra && extra[id]) { a += extra[id]; }
    boneMatrix(out, o, g.pivot, g.axis || ONE, a, sx, sy, sz, dx, dy, dz);
  }
  return out;
}
