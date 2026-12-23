// Unpacks the sculpted models into GPU buffers and animates their moving parts.
import { HEAD, MORE, DATA } from '../../assets/things.js';
import { DEG, TAU, boneMatrix } from './math.js';

async function gunzip(b64) {
  const bin = atob(b64), n = bin.length, bytes = new Uint8Array(n);
  for (let i = 0; i < n; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

export const MESH_INFO = Object.fromEntries([...HEAD, ...MORE].map((h) => [h.name, h]));

/** Reads a pack from bake.py mesh by mesh. Each one is a walk over a surface: every triangle hangs on an edge of a
    triangle before it, and a new corner is told as the difference from where it would be expected. */
export function* unpack(buf, heads) {
  const [steps, olds, corners] = new Uint32Array(buf, 0, 3);
  if (corners !== heads.reduce((n, h) => n + h.nv, 0)) throw new Error('these models belong to another version');
  let at = 12, i = 0, j = 0, k = 0;
  const take = (n) => new Uint8Array(buf, (at += n) - n, n);
  const ops = take(steps), refLo = take(olds), refHi = take(olds), px = take(corners), pX = take(corners), py = take(corners), pY = take(corners), pz = take(corners), pZ = take(corners);
  const n0 = take(corners), n1 = take(corners), ao = take(corners), meta = take(corners);
  for (const h of heads) {
    const vb = new ArrayBuffer(h.nv * 12), v = new Int16Array(vb), i8 = new Int8Array(vb), u8 = new Uint8Array(vb), idx = new Uint16Array(h.ni), edges = [];
    let n = 0, t = 0;
    /** the corner that makes a triangle with the edge a-b, seen from the corner o across it */
    const corner = (op, a, b, o) => {
      if (op === 2) { const c = n - (refLo[j] | refHi[j] << 8); j++; return c; }
      const w = n * 6, A = a * 6, B = b * 6, O = o * 6, m = n * 12;
      const go = (d, z) => { v[w + d] = ((n ? ((v[A + d] + v[B + d]) * 3 - v[O + d] * 2) >> 6 : 0) + ((z >> 1) ^ -(z & 1))) << 4; };
      go(0, px[k] | pX[k] << 8); go(1, py[k] | pY[k] << 8); go(2, pz[k] | pZ[k] << 8);
      i8[m + 8] = (n ? (i8[a * 12 + 8] + i8[b * 12 + 8]) >> 1 : 0) + n0[k];
      i8[m + 9] = (n ? (i8[a * 12 + 9] + i8[b * 12 + 9]) >> 1 : 0) + n1[k];
      const s = ((n ? ((u8[a * 12 + 10] >> 3) + (u8[b * 12 + 10] >> 3)) >> 1 : 0) + ao[k]) & 31, p = a * 12, r = (n ? (u8[p + 6] & 15) | u8[p + 7] << 4 | u8[p + 6] >> 4 << 6 : 0) ^ meta[k];
      u8[m + 10] = s << 3 | s >> 2; u8[m + 6] = (r & 15) | r >> 6 << 4; u8[m + 7] = r >> 4 & 3;
      k++;
      return n++;
    };
    const tri = (a, b, c) => { idx[t++] = a; idx[t++] = b; idx[t++] = c; };
    while (t < h.ni || edges.length) {
      if (!edges.length) {                                     // a new piece starts next to the last corner
        const x = corner(ops[i++], n - 1, n - 1, n - 1), y = corner(ops[i++], n - 1, n - 1, n - 1), z = corner(ops[i++], n - 1, n - 1, n - 1);
        tri(x, y, z);
        edges.push(z, x, y, y, z, x, x, y, z);
      }
      const o = edges.pop(), b = edges.pop(), a = edges.pop(), op = ops[i++];
      if (!op) continue;
      const c = corner(op, a, b, o);
      tri(b, a, c);
      edges.push(c, b, a, a, c, b);
    }
    yield { h, vb, idx };
  }
}

/** builds the models of one pack; between them the page gets time to draw */
export async function build(gl, out, data, heads) {
  let t = performance.now();
  for (const { h, vb, idx } of unpack(await gunzip(data), heads)) {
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
    if (performance.now() - t > 5) { await new Promise((r) => setTimeout(r)); t = performance.now(); }
  }
  return out;
}

/** the letters, the photographer and a few toys: enough for the title */
export const loadFirst = (gl) => build(gl, {}, DATA, HEAD);
/** everything else, while the title is already up; a weak connection gets a few more tries */
export async function loadMore(gl, meshes) {
  for (let n = 0; ; n++) {
    try { return await build(gl, meshes, (await import(`../../assets/more.js${n ? '?' + n : ''}`)).DATA, MORE); } catch (e) { if (n > 5) throw e; }
    await new Promise((r) => setTimeout(r, 700 * 2 ** n));
  }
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
