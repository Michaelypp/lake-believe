// Thin WebGL2 helpers. No engine: the whole renderer is this file, shaders.js and renderer.js.

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', {
    antialias: false, alpha: false, depth: false, stencil: false,
    powerPreference: 'high-performance', preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  gl.getExtension('OES_texture_float_linear');
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  return gl;
}

export class Program {
  constructor(gl, vs, fs, name = '') {
    this.gl = gl;
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\n' + src);
      gl.compileShader(s);
      return s;
    };
    const v = make(gl.VERTEX_SHADER, vs), f = make(gl.FRAGMENT_SHADER, fs);
    const p = this.p = gl.createProgram();
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      const log = gl.getShaderInfoLog(v) || gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p);
      throw new Error(`shader ${name}: ${log}`);
    }
    gl.deleteShader(v);
    gl.deleteShader(f);
    this.u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i);
      this.u[a.name.replace('[0]', '')] = { loc: gl.getUniformLocation(p, a.name), type: a.type, size: a.size };
    }
  }

  use() { this.gl.useProgram(this.p); return this; }

  /** set uniforms by name; numbers, arrays and textures ([unit, tex]) all work, unknown names are ignored */
  set(vals) {
    const gl = this.gl;
    for (const k in vals) {
      const u = this.u[k];
      if (!u) continue;
      const v = vals[k];
      switch (u.type) {
        case gl.FLOAT: u.size > 1 || typeof v !== 'number' ? gl.uniform1fv(u.loc, v) : gl.uniform1f(u.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.loc, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.loc, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.loc, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.loc, false, v); break;
        case gl.INT: case gl.BOOL: gl.uniform1i(u.loc, v); break;
        case gl.SAMPLER_2D: case gl.SAMPLER_2D_SHADOW:
          gl.activeTexture(gl.TEXTURE0 + v[0]);
          gl.bindTexture(gl.TEXTURE_2D, v[1]);
          gl.uniform1i(u.loc, v[0]);
          break;
        default: throw new Error('uniform type for ' + k);
      }
    }
    return this;
  }
}

export function texture(gl, w, h, { data = null, linear = true, wrap = gl.CLAMP_TO_EDGE, wrapT = wrap, mip = false, internal = gl.RGBA8, format = gl.RGBA, type = gl.UNSIGNED_BYTE } = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : linear ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
  if (mip && data) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

/** a render target; samples > 0 adds a multisampled buffer that resolve() copies into the texture */
export class Target {
  constructor(gl, w, h, { depth = false, samples = 0, mip = false } = {}) {
    Object.assign(this, { gl, w, h, samples, mip });
    this.tex = texture(gl, w, h, { mip });
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    this.draw = this.fbo;
    if (samples) {
      this.draw = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.draw);
      this.crb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.crb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.crb);
    }
    if (depth) {
      this.drb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.drb);
      if (samples) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
      else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.drb);
    }
  }

  bind() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.draw);
    gl.viewport(0, 0, this.w, this.h);
  }

  resolve() {
    const gl = this.gl;
    if (this.samples) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.draw);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo);
      gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, this.drb ? [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT] : [gl.COLOR_ATTACHMENT0]);
    }
    if (this.mip) {
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
  }

  free() {
    const gl = this.gl;
    gl.deleteTexture(this.tex);
    gl.deleteFramebuffer(this.fbo);
    if (this.draw !== this.fbo) gl.deleteFramebuffer(this.draw);
    if (this.crb) gl.deleteRenderbuffer(this.crb);
    if (this.drb) gl.deleteRenderbuffer(this.drb);
  }
}
