// Just enough vector maths.

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** wrap an angle to -PI..PI */
export const wrap = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
/** frame-rate independent approach */
export const damp = (a, b, k, dt) => lerp(b, a, Math.exp(-k * dt));
export const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export const easeOut = (t) => 1 - (1 - t) ** 3;
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const backOut = (t, s = 1.70158) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
export function spring(t, freq = 3.2, decay = 5) { return 1 - Math.exp(-decay * t) * Math.cos(freq * TAU * t * 0.5); }

export function perspective(out, fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  out.fill(0);
  out[0] = f / aspect; out[5] = f;
  out[10] = (far + near) / (near - far); out[11] = -1;
  out[14] = (2 * far * near) / (near - far);
  return out;
}

export function multiply(out, a, b) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b0 + a[r + 4] * b1 + a[r + 8] * b2 + a[r + 12] * b3;
  }
  return out;
}

/** view matrix for a camera at eye looking along yaw (0 = -z, positive = right), pitch (up) and roll */
export function viewMatrix(out, eye, yaw, pitch, roll = 0) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const f = [sy * cp, sp, -cy * cp];
  let r = [cy, 0, sy];
  let u = [-sy * sp, cp, cy * sp];
  if (roll) {
    const c = Math.cos(roll), s = Math.sin(roll);
    const r2 = r.map((x, i) => x * c + u[i] * s), u2 = u.map((x, i) => x * c - r[i] * s);
    r = r2; u = u2;
  }
  out[0] = r[0]; out[4] = r[1]; out[8] = r[2]; out[12] = -(r[0] * eye[0] + r[1] * eye[1] + r[2] * eye[2]);
  out[1] = u[0]; out[5] = u[1]; out[9] = u[2]; out[13] = -(u[0] * eye[0] + u[1] * eye[1] + u[2] * eye[2]);
  out[2] = -f[0]; out[6] = -f[1]; out[10] = -f[2]; out[14] = f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2];
  out[3] = 0; out[7] = 0; out[11] = 0; out[15] = 1;
  return { f, r, u };
}

/** write a 3x4 row-major affine (12 floats) that rotates by angle about axis through pivot, then scales and moves */
export function boneMatrix(out, o, pivot, axis, angle, sx = 1, sy = 1, sz = 1, dx = 0, dy = 0, dz = 0) {
  const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c, [x, y, z] = axis;
  const m = [
    (t * x * x + c) * sx, (t * x * y - s * z) * sy, (t * x * z + s * y) * sz,
    (t * x * y + s * z) * sx, (t * y * y + c) * sy, (t * y * z - s * x) * sz,
    (t * x * z - s * y) * sx, (t * y * z + s * x) * sy, (t * z * z + c) * sz,
  ];
  const d = [dx, dy, dz];
  for (let r = 0; r < 3; r++) {
    out[o + r * 4] = m[r * 3]; out[o + r * 4 + 1] = m[r * 3 + 1]; out[o + r * 4 + 2] = m[r * 3 + 2];
    out[o + r * 4 + 3] = pivot[r] + d[r] - (m[r * 3] * pivot[0] + m[r * 3 + 1] * pivot[1] + m[r * 3 + 2] * pivot[2]);
  }
}

export function hex(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}
/** sRGB hex to linear rgb */
export const lin = (h) => hex(h).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
