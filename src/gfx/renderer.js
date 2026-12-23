// Draws the lake: sky, mirrored world, water, things, links, particles, then the lens.
import { createGL, Program, Target, texture } from './gl.js';
import { loadFirst, loadMore, pose } from './meshes.js';
import * as S from './shaders.js';
import { perspective, viewMatrix, multiply, boneMatrix, wrap, TAU, clamp } from './math.js';

export const EYE = [0, 1.62, 0];
const NEUTRAL = {
  uZen: [0.35, 0.60, 0.85], uMid: [0.62, 0.78, 0.88], uHor: [0.93, 0.87, 0.78], uSunCol: [1.04, 0.96, 0.84], uSunDir: [-0.46, 0.60, 0.65],
  uAmbTop: [0.52, 0.57, 0.64], uAmbLow: [0.48, 0.43, 0.40], uCloudLit: [1, 1, 1], uCloudDark: [0.6, 0.65, 0.75], uShallow: [0.8, 0.8, 0.8], uDeep: [0.5, 0.6, 0.7],
  uSunSize: 0.06, uStars: 0, uLowSun: 0, uHaze: 0, uEclipse: 0, uNight: 0, uCloudAmt: 0, azimuth: 0, uMist: [5, 19], uFront: 0,
};

function noiseTexture(gl, n = 256) {
  // tileable fractal value noise
  const out = new Uint8Array(n * n * 4), f = new Float32Array(n * n);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  let amp = 0.5;
  for (let per = 8; per <= 64; per *= 2, amp *= 0.5) {
    const g = Float32Array.from({ length: per * per }, rnd), k = per / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x * k, v = y * k, i = u | 0, j = v | 0;
      let a = u - i, b = v - j;
      a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
      const i1 = (i + 1) % per, j1 = (j + 1) % per;
      f[y * n + x] += amp * ((g[j * per + i] * (1 - a) + g[j * per + i1] * a) * (1 - b) + (g[j1 * per + i] * (1 - a) + g[j1 * per + i1] * a) * b);
    }
  }
  for (let i = 0; i < n * n; i++) out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = clamp(f[i], 0, 1) * 255;
  return texture(gl, n, n, { data: out, wrap: gl.REPEAT, mip: true });
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = createGL(canvas);
    if (!gl) throw new Error('webgl2');
    this.sky = new Program(gl, S.SCREEN_VS, S.SKY_FS, 'sky');
    this.water = new Program(gl, S.WATER_VS, S.WATER_FS, 'water');
    this.thing = new Program(gl, S.THING_VS, S.THING_FS, 'thing');
    this.line = new Program(gl, S.LINE_VS, S.LINE_FS, 'line');
    this.dot = new Program(gl, S.DOT_VS, S.DOT_FS, 'dot');
    this.down = new Program(gl, S.SCREEN_VS, S.DOWN_FS, 'down');
    this.up = new Program(gl, S.SCREEN_VS, S.UP_FS, 'up');
    this.post = new Program(gl, S.SCREEN_VS, S.POST_FS, 'post');
    this.empty = gl.createVertexArray();
    this.noise = noiseTexture(gl);
    this.black = texture(gl, 1, 1, { data: new Uint8Array([0, 0, 0, 0]) });
    this.clouds = [this.black, this.black];
    this.P = new Float32Array(16); this.V = new Float32Array(16); this.VP = new Float32Array(16); this.VPM = new Float32Array(16); this.MV = new Float32Array(16);
    this.bones = new Float32Array(64); this.model = new Float32Array(12);
    this.ripples = new Float32Array(48); this.bases = new Float32Array(48);
    this.lineBuf = this.dynamic([[0, 4], [1, 4]], 8);
    this.dotBuf = this.dynamic([[0, 4], [1, 4]], 8);
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.quality = 1;
    this.w = this.h = 0;
  }

  dynamic(attrs, stride) {
    const gl = this.gl, vao = gl.createVertexArray(), vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    let o = 0;
    for (const [loc, n] of attrs) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride * 4, o * 4); o += n; }
    gl.bindVertexArray(null);
    return { vao, vbo };
  }

  /** a picture of clouds that wraps once around the sky */
  async cloud(url, i) {
    const gl = this.gl;
    let im;
    try {                                   // through fetch, so a sandboxed page may still hand it to WebGL
      im = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    } catch {
      im = await new Promise((r) => { const n = new Image(); n.crossOrigin = 'anonymous'; n.onload = () => r(n); n.onerror = () => r(null); n.src = url; });
    }
    if (!im) return;
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (im.width > max) { const c = document.createElement('canvas'); c.width = max; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0, max, im.height); im = c; }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); } catch { gl.deleteTexture(t); return; }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.clouds[i] = t;
  }

  /** what the title needs; the rest arrives while it is already up */
  async load() { [this.meshes] = await Promise.all([loadFirst(this.gl), this.cloud('assets/clouds-a.webp', 0)]); }
  async more() { await Promise.all([loadMore(this.gl, this.meshes), this.cloud('assets/clouds-b.webp', 1)]); this.whole = true; }

  resize(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.canvas.width = w; this.canvas.height = h;
    for (const t of this.targets || []) t.free();
    this.main = null;
    this.targets = this.makeTargets(w, h);
  }

  makeTargets(w, h) {
    const gl = this.gl;
    const main = new Target(gl, w, h, { depth: true, samples: this.samples });
    const refl = new Target(gl, Math.ceil(w / 2), Math.ceil(h / 2), { depth: true });
    const list = [main, refl];
    let bw = w, bh = h;
    for (let i = 0; i < 5; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); list.push(new Target(gl, bw, bh)); }
    return list;
  }

  /** a picture without depth */
  plain(w, h) { return new Target(this.gl, w, h); }

  /** camera: { yaw, pitch, roll, hfov, bob } */
  setCamera(cam, aspect) {
    const tx = Math.tan(cam.hfov / 2), ty = tx / aspect;
    const eye = cam.eye || [EYE[0], EYE[1] + (cam.bob || 0), EYE[2]];
    perspective(this.P, 2 * Math.atan(ty), aspect, 0.12, 900);
    this.axes = viewMatrix(this.V, eye, cam.yaw, cam.pitch, cam.roll || 0);
    multiply(this.VP, this.P, this.V);
    // mirrored in the water: y -> -y before the view
    this.MV.set(this.V);
    this.MV[4] = -this.V[4]; this.MV[5] = -this.V[5]; this.MV[6] = -this.V[6];
    multiply(this.VPM, this.P, this.MV);
    this.eye = eye; this.tan = [tx, ty]; this.cam = cam; this.aspect = aspect;
  }

  common(scene) {
    const s = scene.sky;
    return Object.assign({}, s, {
      uTime: scene.time, uCloudTex: [0, this.clouds[scene.cloudSet || 0] === this.black ? this.clouds[0] : this.clouds[scene.cloudSet || 0]],
      uCloudRot: -(s.azimuth / TAU) + (scene.cloudDrift || 0), uMist: scene.mist || [5, 19], uFront: scene.front ? 1 : 0,
    });
  }

  drawSky(common, flip) {
    const gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    this.sky.use().set(common).set({ uRight: this.axes.r, uUp: this.axes.u, uFwd: this.axes.f, uTan: this.tan, uFlip: flip });
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  }

  drawThings(scene, common, mirrored) {
    const gl = this.gl, p = this.thing;
    p.use().set(common).set({ uVP: mirrored ? this.VPM : this.VP, uEye: this.eye, uClip: 1, uFlash: 0, uGray: scene.wash || 0, uDark: 0, uRainbow: 0, uGold: 0, uGhost: 0, uHot: 0, uFar: 0, uFade: 1, uSignal: 2, uAlpha: 0 });
    gl.frontFace(mirrored ? gl.CW : gl.CCW);
    gl.enable(gl.CULL_FACE);
    const half = this.cam.hfov / 2 + 0.35, [ex, , ez] = this.eye;
    for (const t of scene.things) {
      if (!t.mesh || t.hide || (t.only && t.only !== (mirrored ? 'mirror' : 'world'))) continue;      // what stands on the water and what it shows needn't be the same
      if (!scene.free && Math.abs(wrap(Math.atan2(t.x - ex, ez - t.z) - this.cam.yaw)) > half + (t.wide || 0.2)) continue;
      pose(this.bones, t.mesh, scene.time, t.phase || 0, t.excite || 0, t.extra);
      const c = Math.cos(t.yaw), s = Math.sin(t.yaw), k = t.scale, sx = t.flip ? -k : k;
      const m = this.model, ct = Math.cos(t.tilt || 0), st = Math.sin(t.tilt || 0);
      // yaw * tilt(z) * scale
      m[0] = c * ct * sx; m[1] = -c * st * k; m[2] = s * k; m[3] = t.x;
      m[4] = st * sx; m[5] = ct * k; m[6] = 0; m[7] = t.y || 0;
      m[8] = -s * ct * sx; m[9] = s * st * k; m[10] = c * k; m[11] = t.z;
      if (t.nod) { const a = Math.cos(t.nod), b = Math.sin(t.nod); for (let i = 0; i < 12; i += 4) { const y = m[i + 1], z = m[i + 2]; m[i + 1] = y * a + z * b; m[i + 2] = z * a - y * b; } }
      if (t.flip) gl.frontFace(mirrored ? gl.CCW : gl.CW);
      p.set({
        uScale: t.mesh.scale, uBone: this.bones, uModel: m, uColor: t.color, uFade: t.fade ?? 1,
        uJelly: [t.jelly || 0, scene.time * 17 + (t.phase || 0), t.squash || 1, t.melt || 0],
        uDark: t.dark ? 1 : 0, uRainbow: t.rainbow ? 1 : 0, uGold: t.gold || 0, uGhost: t.ghost ? 1 : 0, uHot: t.hot || 0, uFar: t.far || 0,
        uFlash: t.flash || 0, uSignal: t.signal ?? 2, uCandles: t.candles ?? 3,
      });
      gl.bindVertexArray(t.mesh.vao);
      gl.drawElements(gl.TRIANGLES, t.mesh.count, gl.UNSIGNED_SHORT, 0);
      if (t.flip) gl.frontFace(mirrored ? gl.CW : gl.CCW);
    }
    gl.disable(gl.CULL_FACE);
    gl.frontFace(gl.CCW);
  }

  drawDots(scene, mirrored) {
    if (!scene.dots?.length) return; const smoke = scene.dots.filter((d) => d.smoke); this.puffs(smoke.length ? scene.dots.filter((d) => !d.smoke) : scene.dots, mirrored); this.puffs(smoke, mirrored, true);
  }
  /** lights add to what is behind them; smoke covers it */
  puffs(dots, mirrored, smoke = false) {
    if (!dots.length) return;
    const gl = this.gl, a = new Float32Array(dots.length * 8);
    dots.forEach((d, i) => a.set([d.x, d.y, d.z, d.size, d.color[0], d.color[1], d.color[2], d.alpha ?? 1], i * 8));
    gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);
    if (smoke) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    this.dot.use().set({ uVP: mirrored ? this.VPM : this.VP, uPx: this.targetH / this.tan[1], uSoft: smoke ? 1 : 0.6, uBody: smoke ? 1 : 0.22 });
    gl.bindVertexArray(this.dotBuf.vao);
    gl.drawArrays(gl.POINTS, 0, dots.length);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  /** links: [{ pts: [[x,y] in clip space], width (px), color, alpha }] */
  drawLinks(links, w, h) {
    if (!links || !links.length) return;
    const gl = this.gl, out = [];
    for (const l of links) {
      const n = l.pts.length;
      let prev = null;
      for (let i = 0; i < n; i++) {
        const p = l.pts[i], a = l.pts[Math.max(0, i - 1)], b = l.pts[Math.min(n - 1, i + 1)];
        let dx = (b[0] - a[0]) * w, dy = (b[1] - a[1]) * h;
        const q = Math.hypot(dx, dy) || 1;
        dx /= q; dy /= q;
        const wd = l.width * (p[2] ?? 1), nx = -dy * wd / w * 2, ny = dx * wd / h * 2, al = (l.alpha ?? 1) * (p[3] ?? 1), c = l.color;
        const L = [p[0] + nx, p[1] + ny, -1, i / n, c[0], c[1], c[2], al], R = [p[0] - nx, p[1] - ny, 1, i / n, c[0], c[1], c[2], al];
        if (prev) out.push(...prev[0], ...prev[1], ...L, ...prev[1], ...R, ...L);
        prev = [L, R];
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.line.use();
    gl.bindVertexArray(this.lineBuf.vao);
    gl.drawArrays(gl.TRIANGLES, 0, out.length / 8);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
  }

  world(scene, targets) {
    const gl = this.gl, [main, refl] = targets, common = this.common(scene);
    this.ripples.fill(0); this.bases.fill(0);
    (scene.ripples || []).slice(-12).forEach((r, i) => this.ripples.set([r.x, r.z, r.age, r.k], i * 4));
    let nb = 0;
    const half = this.cam.hfov / 2 + 0.3, [ex, , ez] = this.eye;
    for (const t of scene.things) {
      if (nb >= 12 || t.hide || !(t.base > 0)) continue;
      if (!scene.free && Math.abs(wrap(Math.atan2(t.x - ex, ez - t.z) - this.cam.yaw)) > half + (t.near || 0)) continue;
      this.bases.set([t.x, t.z, t.base, (t.fade ?? 1) * clamp(1 - (t.y || 0) * 1.4)], nb++ * 4);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    // 1. the mirrored world, only below the horizon
    refl.bind();
    this.targetH = refl.h;
    const roll = Math.abs(this.cam.roll || 0) > 0.01;
    const horizon = roll ? 1 : clamp(0.5 - Math.tan(this.cam.pitch) / this.tan[1] * 0.5 + 0.03);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, refl.w, Math.ceil(refl.h * horizon));
    gl.clear(gl.DEPTH_BUFFER_BIT);
    this.drawSky(common, -1);
    this.drawThings(scene, common, true);
    this.drawDots(scene, true);
    gl.disable(gl.SCISSOR_TEST);
    // 2. the world
    main.bind();
    this.targetH = main.h;
    gl.clear(gl.DEPTH_BUFFER_BIT);
    if (!roll) { gl.enable(gl.SCISSOR_TEST); const y = Math.floor(main.h * clamp(horizon - 0.08)); gl.scissor(0, y, main.w, main.h - y); }
    this.drawSky(common, 1);
    gl.disable(gl.SCISSOR_TEST);
    this.water.use().set(common).set({
      uVP: this.VP, uEye: this.eye, uRefl: [1, refl.tex], uNoise: [2, this.noise], uRipple: this.ripples, uBase: this.bases,
      uRain: scene.rain || 0, uWind: scene.wind || 0, uGlass: scene.glass || 0,
    });
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 96 * 5 * 3);
    this.drawThings(scene, common, false);
    this.drawDots(scene, false);
  }

  /** draw one frame to the canvas */
  render(scene, cam) {
    const gl = this.gl, T = this.targets;
    this.setCamera(cam, this.w / this.h);
    this.world(scene, T);
    this.drawLinks(scene.links, this.w, this.h);
    T[0].resolve();
    this.finish(scene, T, null, this.w, this.h);
  }

  finish(scene, T, out, w, h) {
    const gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.empty);
    const bloom = T.slice(2), n = this.quality < 0.5 ? 3 : bloom.length;
    let src = T[0];
    for (let i = 0; i < n; i++) {
      bloom[i].bind();
      this.down.use().set({ uTex: [0, src.tex], uPix: [0.5 / src.w * 2, 0.5 / src.h * 2], uFirst: i === 0 ? 1 : 0 });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      src = bloom[i];
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = n - 1; i > 0; i--) {
      bloom[i - 1].bind();
      this.up.use().set({ uTex: [0, bloom[i].tex], uPix: [0.5 / bloom[i].w, 0.5 / bloom[i].h], uGain: 0.85 });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    if (out) out.bind(); else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); }
    const L = scene.lens || {};
    this.post.use().set({
      uTex: [0, T[0].tex], uBloom: [1, bloom[0].tex], uNoise: [2, this.noise], uRes: [w, h], uTime: scene.time % 100, uBloomAmt: L.bloom ?? 0.42,
      uEdge: L.edge ?? 1, uGrain: L.grain ?? 0.035, uVig: L.vignette ?? 0.16, uGray: L.gray || 0, uFish: L.fish || 0, uBlur: L.blur || 0, uFlash: L.flash || 0,
      uBlink: L.blink || 0, uDim: L.dim ?? 1, uWarm: L.warm || 0, uRain: scene.rain || 0,
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  }

  /** take a picture of exactly what the camera sees, as a 2D canvas */
  capture(scene, cam, w, h) {
    const gl = this.gl;
    if (!this.shot || this.shot.w !== w || this.shot.h !== h) {
      if (this.shot) { this.shot.T.forEach((t) => t.free()); this.shot.out.free(); }
      this.shot = { w, h, T: this.makeTargets(w, h), out: new Target(gl, w, h) };
    }
    const { T, out } = this.shot;
    this.setCamera(cam, w / h);
    const s = Object.assign({}, scene, { links: null, lens: Object.assign({}, scene.lens, { edge: 0, flash: 0, blink: 0, dim: 1, grain: 0.05, vignette: 0.26 }) });
    this.world(s, T);
    T[0].resolve();
    this.finish(s, T, out, w, h);
    return this.read(out, w, h, false);
  }

  read(target, w, h, alpha) {
    const gl = this.gl, px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) {
      let s = (h - 1 - y) * w * 4, o = y * w * 4;
      for (let x = 0; x < w; x++, s += 4, o += 4) {
        const a = alpha ? px[s + 3] : 255, k = alpha && a ? 255 / a : 1;
        d[o] = px[s] * k; d[o + 1] = px[s + 1] * k; d[o + 2] = px[s + 2] * k; d[o + 3] = a;
      }
    }
    ctx.putImageData(im, 0, 0);
    return cv;
  }

  /** a small cut-out picture of one thing, for cards and lists */
  icon(name, color, { size = 220, rainbow = false, dark = false, ghost = false, night = 0 } = {}) {
    const gl = this.gl, m = this.meshes[name];
    if (!this.iconT || this.iconT.w !== size) { if (this.iconT) this.iconT.free(); this.iconT = new Target(gl, size, size, { depth: true, samples: this.samples }); }
    const T = this.iconT;
    T.bind();
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const hh = Math.max(m.hi[1] - Math.max(0, m.lo[1]), (m.hi[0] - m.lo[0]) * 0.98) * 0.5, mid = [(m.lo[0] + m.hi[0]) / 2, (m.hi[1] + Math.max(0, m.lo[1])) / 2, 0];
    const d = 8, up = 1.0, eye = [mid[0], mid[1] + up, d];
    this.tan = [hh * 1.12 / d, hh * 1.12 / d];
    perspective(this.P, 2 * Math.atan(this.tan[1]), 1, 1, 30);
    this.axes = viewMatrix(this.V, eye, 0, -Math.atan2(up, d));
    multiply(this.VP, this.P, this.V);
    pose(this.bones, m, 1.4, 0);
    boneMatrix(this.model, 0, [0, 0, 0], [0, 1, 0], 0);
    this.thing.use().set(NEUTRAL).set({
      uVP: this.VP, uEye: eye, uScale: m.scale, uBone: this.bones, uModel: this.model, uJelly: [0, 0, 1, 0], uColor: color, uFade: 1, uSignal: 2, uCandles: 3, uClip: 0, uFlash: 0, uGold: 0, uHot: 0, uFar: 0, uGray: 0,
      uRainbow: rainbow ? 1 : 0, uDark: dark ? 1 : 0, uGhost: ghost ? 1 : 0, uNight: night, uCloudTex: [0, this.black], uTime: 1.2, uAlpha: 1,
    });
    gl.bindVertexArray(m.vao);
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    this.thing.set({ uAlpha: 0 });
    T.resolve();
    return this.read(T, size, size, true);
  }

  /** clip-space position of a world point (last camera used) */
  project(x, y, z) {
    const m = this.VP, w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w];
  }
}
