// All GLSL. Colours are linear inside shaders; every pass writes display-ready sRGB,
// with "how much this glows" in alpha for the bloom pass.

export const HEAD = `
precision highp float;
precision highp int;
`;

export const COMMON = `
uniform vec3 uZen, uMid, uHor, uSunCol, uSunDir, uCloudLit, uCloudDark, uAmbTop, uAmbLow;
uniform float uSunSize, uStars, uCloudAmt, uCloudRot, uTime, uHaze, uLowSun, uEclipse, uFront;
uniform vec2 uMist;                   // haze starts and is thick at these distances
uniform sampler2D uCloudTex;
const float PI = 3.14159265;

vec3 shoulder(vec3 c) {               // keep mid colours exact, roll off highlights softly
  vec3 x = max(c - .62, 0.);
  return min(c, .62) + .38 * (1. - exp(-x / .38));
}
vec3 srgb(vec3 c) { return mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec4 display(vec3 c, float glow) { return vec4(srgb(shoulder(c)), glow); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }

vec3 skyGradient(vec3 d) {
  float h = max(d.y, 0.);
  vec3 c = mix(uHor, uMid, smoothstep(0., .26, h));
  c = mix(c, uZen, smoothstep(.10, .78, h));
  float s = max(dot(d, uSunDir), 0.);
  float low = exp(-h * 7.);
  c += uSunCol * (pow(s, 5.) * .07 + pow(s, 40.) * .06) * (1. - uEclipse * .6);
  c += uSunCol * low * pow(s, 3.) * .16 * uLowSun;
  return c;
}
`;

export const SKY = `
vec4 sky(vec3 d) {                    // rgb + glow
  vec3 c = skyGradient(d);
  float glow = 0.;
  float a = acos(clamp(dot(d, uSunDir), -1., 1.));
  float r = uSunSize;
  // the sun: a big soft disc
  float disc = smoothstep(r, r * .955, a);
  vec3 sunFace = mix(mix(uSunCol * mix(1.0, .86, uLowSun), vec3(1.), .10), vec3(.004, .003, .008), uEclipse);
  float halo = exp(-max(a - r, 0.) * mix(15., 12., uEclipse));
  c += uSunCol * halo * mix(.09, .62, uEclipse);
  c = mix(c, sunFace, disc);
  if (uEclipse > 0.) {                // corona streamers
    vec3 e = normalize(cross(uSunDir, vec3(0., 1., 0.))), f = cross(e, uSunDir);
    float th = atan(dot(d, f), dot(d, e));
    float ray = .5 + .5 * sin(th * 9. + sin(th * 4. + uTime * .3) * 2.);
    c += uSunCol * uEclipse * (1. - disc) * exp(-max(a - r, 0.) * (18. + 22. * ray)) * 1.1;
  }
  glow = max(disc * .10 * (1. - uEclipse), halo * mix(.02, .26, uEclipse) * (1. - disc * uEclipse));
  // stars
  if (uStars > .001 && d.y > 0.) {
    vec3 q = d * 90.; vec3 id = floor(q); float h = hash3(id);
    vec3 o = vec3(hash3(id + 7.), hash3(id + 13.), hash3(id + 19.)) * .6 + .2;
    float tw = .6 + .4 * sin(uTime * (1. + 3. * hash3(id + 3.)) + h * 40.);
    float st = step(.955, h) * smoothstep(.16, .0, length(fract(q) - o)) * tw * smoothstep(0., .25, d.y);
    c += vec3(.95, .93, 1.) * st * uStars;
    glow = max(glow, st * uStars * .5);
  }
  // clouds: a baked panorama (r = cover, g = lit by a high sun, b = lit by a low sun)
  if (uCloudAmt > .001) {
    float az = atan(d.x, -d.z) / (2. * PI) + uCloudRot;
    float el = asin(clamp(d.y, 0., 1.)) / (PI / 3.);
    if (el < 1.) {
      vec3 k = texture(uCloudTex, vec2(az, 1. - el)).rgb;
      float cover = smoothstep(.02, .92, k.r) * uCloudAmt;
      float lit = mix(k.g, k.b, uLowSun);
      vec3 cc = mix(uCloudDark, uCloudLit, lit);
      cc += uSunCol * pow(max(dot(d, uSunDir), 0.), 8.) * (1. - k.r) * .5;     // silver lining
      cc = mix(cc, skyGradient(d), .55 * exp(-d.y * 13.) + uHaze * .5);        // sink into haze
      cover *= 1. - max(uEclipse, uFront) * smoothstep(r * mix(1.25, 1.9, uEclipse), r * .97, a);       // dream logic: this sun hangs in front
      c = mix(c, cc, cover);
      glow *= 1. - cover * .85;
    }
  }
  c = mix(c, uHor, uHaze * exp(-max(d.y, 0.) * 5.));
  return vec4(c, glow);
}
`;

export const SCREEN_VS = `
out vec2 vUV;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUV = p; gl_Position = vec4(p * 2. - 1., .99999, 1.); }
`;

// sky, drawn as a full-screen triangle behind everything ------------------------------
export const SKY_FS = HEAD + COMMON + SKY + `
in vec2 vUV; out vec4 o;
uniform vec3 uRight, uUp, uFwd; uniform vec2 uTan; uniform float uFlip;
void main() {
  vec2 p = vUV * 2. - 1.;
  vec3 d = normalize(uFwd + uRight * p.x * uTan.x + uUp * p.y * uTan.y);
  d.y *= uFlip;
  if (d.y < -.02) d.y = -d.y;
  vec4 s = sky(normalize(vec3(d.x, max(d.y, 0.), d.z)));
  o = display(s.rgb, s.a);
}
`;

// the lake ------------------------------------------------------------------------------
export const WATER_VS = HEAD + `
uniform mat4 uVP; uniform vec3 uEye;
out vec3 vW; out vec4 vClip;
void main() {
  // a fan reaching the horizon, denser near the camera
  int tri = gl_VertexID / 3, k = gl_VertexID % 3;
  int ring = tri / 96, seg = (tri % 96) / 2; bool up = (tri % 2) == 1;
  float r0 = ring == 0 ? 0. : pow(5., float(ring)) * .8, r1 = pow(5., float(ring + 1)) * .8;
  int s = seg + (k == 1 || (k == 2 && up) ? 1 : 0);
  float r = up ? (k == 0 ? r0 : r1) : (k == 2 ? r1 : r0);
  if (!up) { s = seg + (k == 1 ? 1 : 0); r = k == 2 ? r1 : r0; }
  else { s = seg + (k == 0 ? 1 : (k == 1 ? 1 : 0)); r = k == 0 ? r0 : r1; }
  float a = float(s) / 48. * 6.2831853;
  vW = vec3(uEye.x + sin(a) * r, 0., uEye.z + cos(a) * r);
  vClip = uVP * vec4(vW, 1.);
  gl_Position = vClip;
}
`;

export const WATER_FS = HEAD + COMMON + SKY + `
in vec3 vW; in vec4 vClip; out vec4 o;
uniform vec3 uEye, uShallow, uDeep;
uniform sampler2D uRefl, uNoise;
uniform vec4 uRipple[12];     // x, z, age, strength
uniform vec4 uBase[12];       // x, z, radius, strength: things standing in the water
uniform float uRain, uWind, uFlip, uGlass;

float n2(vec2 p) { return texture(uNoise, p).r; }
void main() {
  vec3 toEye = uEye - vW;
  float dist = length(toEye);
  vec3 v = toEye / dist;
  float fade = exp(-dist * .045);
  // slow long ripples from two scrolling noise layers
  vec2 q = vW.xz;
  float t = uTime;
  float e = .02;
  vec2 a1 = q * .11 + vec2(t * .010, t * .014) * (1. + uWind * 6.), a2 = q.yx * .23 + vec2(-t * .017, t * .008) * (1. + uWind * 6.);
  float h0 = n2(a1) + n2(a2) * .6;
  float hx = n2(a1 + vec2(e, 0.)) + n2(a2 + vec2(0., e)) * .6;
  float hz = n2(a1 + vec2(0., e)) + n2(a2 + vec2(e, 0.)) * .6;
  vec2 slope = vec2(hx - h0, hz - h0) * (.40 + uWind * 1.3) * mix(.30, 1., fade);
  float line = 0.;
  // rings that spread from things as they appear
  for (int i = 0; i < 12; i++) {
    vec4 r = uRipple[i];
    if (r.w <= 0.) continue;
    vec2 d = vW.xz - r.xy; float l = length(d) + 1e-4;
    float w = r.z * 1.5 + .25;
    float x = (l - w) * 5.;
    float env = exp(-x * x * .5) * r.w * exp(-r.z * 1.15);
    float x2 = (l - w * .62) * 6.;
    float env2 = exp(-x2 * x2 * .5) * r.w * exp(-r.z * 1.4) * .7;
    slope += d / l * (sin(x * 1.6) * env + sin(x2 * 1.6) * env2) * .42;
    line += env * .5 + env2 * .3;
  }
  if (uRain > .01) {                  // rain rings
    for (int k = 0; k < 3; k++) {
      vec2 c = q * (1.1 + float(k) * .37) + float(k) * 17.3; vec2 id = floor(c); vec2 f = fract(c) - .5;
      float r = hash(id + floor(t * 1.7 + hash(id) * 5.) * 3.1); float age = fract(t * 1.7 + hash(id) * 5.);
      vec2 d = f - (vec2(r, fract(r * 57.3)) - .5) * .5; float l = length(d) + 1e-4;
      float x = (l - age * .42) * 26.; float en = exp(-x * x * .5) * (1. - age) * step(.35, r);
      slope += d / l * en * .5 * uRain * fade; line += en * .25 * uRain * fade;
    }
  }
  vec3 n = normalize(vec3(-slope.x, 1., -slope.y));
  float ndv = max(dot(n, v), 0.);
  float fres = mix(.22 + .78 * pow(1. - ndv, 2.1), .94, uGlass);      // on some days the lake shows more than it should
  vec2 uv = vClip.xy / vClip.w * .5 + .5;
  vec2 off = slope * vec2(.55, 1.1) * (.10 + .9 * smoothstep(0., 14., dist)) * .35;
  off.y = off.y * 1.0;
  vec4 refl = texture(uRefl, clamp(vec2(uv.x + off.x, uv.y + abs(off.y) * -.6), .001, .999));
  vec3 rc = pow(refl.rgb, vec3(2.2));
  // the bed: pale salt just under the surface
  float grain = n2(q * .9) * .5 + n2(q * 2.7) * .5;
  vec3 bed = mix(uShallow, uDeep, smoothstep(.0, 1., 1. - ndv)) * (.93 + .14 * grain);
  vec3 c = mix(bed, rc, clamp(fres, 0., 1.));
  // contact shade around things
  float occ = 1.;
  for (int i = 0; i < 12; i++) {
    vec4 b = uBase[i];
    if (b.w <= 0.) continue;
    float l = length(vW.xz - b.xy) / b.z;
    occ *= 1. - .34 * b.w * exp(-l * l * 1.1);
    float edge = abs(l - 1.02 - .05 * sin(t * 1.3 + float(i)));
    line += .16 * b.w * smoothstep(.10, .0, edge) * smoothstep(26., 4., dist);
  }
  c *= mix(1., occ, 1. - fres * .75);
  c += line * mix(uHor, vec3(1.), .4) * .34;
  // sun glitter
  vec3 hv = normalize(v + uSunDir);
  float spark = pow(max(dot(normalize(vec3(-slope.x * 2.2, 1., -slope.y * 2.2)), hv), 0.), 420.);
  spark *= (1. - uHaze) * (1. - uRain * .9);                                  // no glitter without a sun
  c += uSunCol * spark * (.9 + .5 * uLowSun) * (1. - uEclipse);
  // melt into the sky at the horizon
  vec3 dir = normalize(vec3(-v.x, .004, -v.z));
  float hz2 = smoothstep(28., 240., dist);
  vec3 hs = skyGradient(dir);
  hs = mix(hs, uHor, uHaze);
  c = mix(c, hs, max(hz2, uHaze * smoothstep(uMist.x - 2., uMist.y + 3., dist)));
  o = display(c, max(refl.a * .7 * fres * (1. - hz2), spark * .35));
}
`;

// things ----------------------------------------------------------------------------------
export const THING_VS = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aMeta;
layout(location=2) in vec2 aNor;
layout(location=3) in float aAO;
uniform mat4 uVP;
uniform float uScale;
uniform vec4 uBone[16];
uniform vec4 uModel[3];
uniform vec4 uJelly;          // amount, phase, squash, melt
out vec3 vW; out vec3 vN; out vec3 vL; out float vAO; flat out int vRole;
vec3 oct(vec2 e) {
  vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y));
  if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.);
  return normalize(v);
}
void main() {
  vec4 p = vec4(aPos * uScale, 1.);
  int g = int(aMeta.y + .5) * 3;
  vec3 n = oct(aNor);
  vL = p.xyz;
  p.xyz = vec3(dot(uBone[g], p), dot(uBone[g + 1], p), dot(uBone[g + 2], p));
  n = normalize(vec3(dot(uBone[g].xyz, n), dot(uBone[g + 1].xyz, n), dot(uBone[g + 2].xyz, n)));
  // jelly wobble and squash
  p.x += uJelly.x * sin(p.y * 2.6 + uJelly.y) * p.y * .25;
  p.z += uJelly.x * cos(p.y * 2.1 + uJelly.y * 1.3) * p.y * .12;
  float sq = uJelly.z;
  p.y *= sq; p.xz *= 1. / sqrt(max(sq, .05));
  if (uJelly.w > 0.) {                  // melting: the lower part spreads
    float k = uJelly.w; p.y *= 1. - k * .72; p.xz *= 1. + k * .7 * exp(-p.y * 2.2);
  }
  vec3 w = vec3(dot(uModel[0], p), dot(uModel[1], p), dot(uModel[2], p));
  vN = normalize(vec3(dot(uModel[0].xyz, n), dot(uModel[1].xyz, n), dot(uModel[2].xyz, n)));
  vW = w; vAO = aAO; vRole = int(aMeta.x + .5);
  gl_Position = uVP * vec4(w, 1.);
}
`;

export const THING_FS = HEAD + COMMON + SKY + `
in vec3 vW; in vec3 vN; in vec3 vL; in float vAO; flat in int vRole;
uniform float uCandles;
out vec4 o;
uniform vec3 uEye, uColor;
uniform float uNight, uKind, uSignal, uFade, uClip, uFar, uFlash, uDark, uRainbow, uGold, uGhost, uGray, uHot, uAlpha;

vec3 hue(float h) { return clamp(abs(fract(h + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); }
void main() {
  if (vW.y < 0. && uClip > .5) discard;
  // Above the icing, the three separate sticks sit at x = -.21, 0, .21.
  if (vL.y > 1.37 && ((uCandles < 2.5 && vL.x > .1) || (uCandles < 1.5 && vL.x < -.1))) discard;
  if (uFade < 1.) {                    // dissolve
    float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
    if (n > uFade) discard;
  }
  vec3 base = uColor;
  if (uRainbow > .5) {                 // chameleon: colour travels along its body
    float h = fract(vL.x * .34 - vL.y * .12 + uTime * .09);
    base = pow(mix(vec3(.96), hue(h), .80), vec3(1.7));
  }
  float dark = uDark;
  vec3 main_ = base;
  float glow = 0., gloss = 1., emit = 0.;
  int r = vRole;
  if (r == 1) base = mix(main_, vec3(1.), dark > .5 ? .10 : .50);
  else if (r == 2) base = main_ * mix(vec3(.50), main_ + .30, .25) * .98;
  else if (r == 3) base = vec3(.93, .87, .76);
  else if (r == 4) { base = vec3(.022, .020, .030); gloss = 1.6; }
  else if (r == 5) { base = vec3(1., .80, .42); emit = .75 + uNight * .9; glow = .30 + .6 * uNight; }
  else if (r == 7 || r == 8 || r == 9) {
    float on = uSignal == float(r - 7) ? 1. : 0.;
    vec3 c = r == 7 ? vec3(1., .07, .05) : r == 8 ? vec3(1., .55, .04) : vec3(.05, .85, .30);
    base = c * mix(.16, 1., on); emit = on * 1.5; glow = on * .85;
  }
  else if (r == 10) base = dark > .5 ? vec3(.80, .03, .03) : mix(vec3(1., .38, .40), main_, .25);
  else if (r == 12) { emit = uNight * .85; glow = uNight * .35; }
  else if (r == 14) { base = mix(main_, vec3(1.), .55); emit = .9 + uNight * .5; glow = .45; }
  else if (r == 13) { base = mix(vec3(.66, .84, .90), main_, .12); gloss = 2.2; }
  else if (r == 29) { base = mix(main_, vec3(1.), .42); emit = .52 + uNight * .3; glow = .22; }      // the full moon: bright, but with a face
  else if (r >= 16) {                  // skin, hair and cloth that keep their own colour (tools/sculpt/family.py)
    vec3 own[13] = vec3[13](vec3(.905, .584, .392), vec3(.584, .571, .631), vec3(.030, .021, .020), vec3(.205, .212, .091), vec3(.040, .090, .270), vec3(.420, .180, .056), vec3(.740, .044, .036),
      vec3(.900, .860, .780), vec3(1., .558, .027), vec3(.900, .300, .300), vec3(.072, .323, .093), vec3(.300, .330, .380), vec3(.120, .062, .032));
    base = own[r - 16];
  }
  if (uGold > .01 && (r == 0 || r == 2)) { base = mix(base, vec3(1., .66, .16), uGold * .35); gloss += uGold; }
  if (uGray > 0.) { float g = dot(base, vec3(.3, .6, .1)); base = mix(base, vec3(g), uGray); }

  vec3 n = normalize(vN), v = normalize(uEye - vW);
  if (!gl_FrontFacing) n = -n;
  float ndv = clamp(dot(n, v), 0., 1.), ndl = dot(n, uSunDir);
  float wrapL = clamp((ndl + .30) / 1.30, 0., 1.); wrapL *= wrapL * .35 + .65;
  float ao = vAO * vAO * .35 + vAO * .65;
  // things keep their own colour in any light: most of the tint is taken out of the light, not its strength
  vec3 amb = mix(uAmbLow, uAmbTop, n.y * .5 + .5);
  float la = dot(amb, vec3(.33, .52, .15)); amb = mix(amb, vec3(max(la, .40) * vec3(1.02, 1., 1.03)), .62);
  vec3 sun = uSunCol * (1. - uEclipse * .75);
  float ls = dot(sun, vec3(.42, .46, .12)); sun = mix(sun, vec3(max(ls, .34)) * vec3(1.06, 1., .92), .58);
  vec3 lit = base * (sun * wrapL * mix(.45, 1., ao) * .95 + amb * ao);
  lit += base * base * (1. - wrapL) * amb * .35 * ao;                          // warm the shade with its own colour
  if (r < 3 || r == 12 || r >= 16) lit += base * (.05 + .20 * uLowSun) * mix(.6, 1., ao);           // a little light of their own at dusk
  vec3 hv = normalize(uSunDir + v);
  float nh = max(dot(n, hv), 0.);
  float spec = (pow(nh, 90.) * .55 + pow(nh, 18.) * .10) * step(0., ndl) * gloss;
  float fr = pow(1. - ndv, 4.);
  vec3 rd = reflect(-v, n);
  vec3 env = skyGradient(normalize(vec3(rd.x, abs(rd.y) + .02, rd.z)));
  lit += sun * spec * ao + env * (.035 + .42 * fr) * ao * min(gloss, 1.4);
  float back = pow(1. - ndv, 2.5) * max(dot(-v, uSunDir), 0.);
  lit += sun * back * .55 * ao;                                                // rim when the sun is behind
  if (r == 6) {                        // looking glass
    vec4 s = sky(normalize(vec3(rd.x, abs(rd.y) + .01, rd.z)));
    lit = s.rgb * .92 + sun * pow(nh, 200.); glow = s.a;
  }
  lit = mix(lit, base * 1.25, clamp(emit, 0., 1.)) + base * max(emit - 1., 0.) * .5;
  // eclipse: silhouettes, colour only close to the middle of the view
  lit *= 1. - uFar * .97;
  lit += env * fr * .25 * uFar;
  if (uGhost > .5 && r < 2) lit = mix(lit, env * 1.05, .34 + .4 * fr);
  lit += uHot * uColor * (.10 + .5 * fr); glow = max(glow, uHot * fr * .7);
  lit = mix(lit, vec3(1.15, 1.10, 1.02), uFlash);
  float dist = length(uEye - vW);
  vec3 dir = normalize(vec3(-v.x, .01, -v.z));
  vec3 fog = mix(skyGradient(dir), uHor, uHaze);
  lit = mix(lit, fog, clamp(1. - exp(-dist * .0055) + uHaze * smoothstep(uMist.x, uMist.y, dist) * .97, 0., 1.) * (1. - uFar * .6));
  o = display(lit, uAlpha > .5 ? 1. : clamp(glow, 0., 1.));
}
`;

// links between matching things, and other glowing lines and dots -----------------------------
export const LINE_VS = HEAD + `
layout(location=0) in vec4 aA;    // x, y (clip space), side, along
layout(location=1) in vec4 aCol;
out vec4 vCol; out vec2 vS;
void main() { gl_Position = vec4(aA.xy, 0., 1.); vCol = aCol; vS = aA.zw; }
`;
export const LINE_FS = HEAD + `
in vec4 vCol; in vec2 vS; out vec4 o;
void main() { float e = abs(vS.x); float core = smoothstep(.55, .25, e), halo = exp(-e * e * 5.5) * .42; float a = max(core, halo) * vCol.a; o = vec4(vCol.rgb * a, a * .34); }
`;

export const DOT_VS = HEAD + `
layout(location=0) in vec4 aP;    // world xyz, size
layout(location=1) in vec4 aCol;
uniform mat4 uVP; uniform float uPx;
out vec4 vCol;
void main() { gl_Position = uVP * vec4(aP.xyz, 1.); gl_PointSize = clamp(aP.w * uPx / gl_Position.w, 1., 90.); vCol = aCol; }
`;
export const DOT_FS = HEAD + `
in vec4 vCol; out vec4 o; uniform float uSoft, uBody;
void main() { vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1.) discard; float a = mix(smoothstep(1., .7, r), (1. - r) * (1. - r), uSoft) * vCol.a; o = vec4(vCol.rgb * a, a * uBody); }
`;

// post ------------------------------------------------------------------------------------------
export const DOWN_FS = HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uPix; uniform float uFirst;
void main() {
  vec4 s = vec4(0.);
  for (int i = 0; i < 4; i++) {
    vec4 c = texture(uTex, vUV + (vec2(i & 1, i >> 1) * 2. - 1.) * uPix);
    if (uFirst > .5) { float b = max(max(c.r, c.g), c.b); c = vec4(c.rgb * clamp(c.a + smoothstep(.93, 1.02, b) * .25, 0., 1.), 1.); }
    s += c;
  }
  o = s * .25;
}
`;
export const UP_FS = HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uPix; uniform float uGain;
void main() {
  vec4 s = texture(uTex, vUV) * 4.;
  for (int i = 0; i < 4; i++) { s += texture(uTex, vUV + vec2(i & 1, i >> 1) * 2. * uPix - uPix) * 2.; }
  s += texture(uTex, vUV + vec2(uPix.x * 1.5, 0.)) + texture(uTex, vUV - vec2(uPix.x * 1.5, 0.)) + texture(uTex, vUV + vec2(0., uPix.y * 1.5)) + texture(uTex, vUV - vec2(0., uPix.y * 1.5));
  o = s / 16. * uGain;
}
`;

export const POST_FS = HEAD + `
in vec2 vUV; out vec4 o;
uniform sampler2D uTex, uBloom, uNoise;
uniform vec2 uRes;
uniform float uTime, uBloomAmt, uEdge, uGrain, uVig, uGray, uFish, uBlur, uFlash, uBlink, uDim, uWarm, uRain, uSpeed;
vec3 tap(vec2 uv) { return texture(uTex, clamp(uv, .0005, .9995)).rgb; }
void main() {
  vec2 uv = vUV, p = uv * 2. - 1.;
  float asp = uRes.x / uRes.y;
  if (uFish > .001) {                  // fisheye
    vec2 q = p * vec2(asp, 1.); float r2 = dot(q, q) / (asp * asp + 1.);
    p *= mix(1., (.62 + .38 * r2) / 1.0, uFish); uv = p * .5 + .5;
  }
  // memory frays at the edge of sight
  float ex = abs(vUV.x * 2. - 1.);
  float fray = smoothstep(.935, 1.0, ex) * uEdge;
  float nz = texture(uNoise, vec2(vUV.x * .7, vUV.y * 1.3 + uTime * .05)).r - .5;
  uv.x += (nz * .05 + sin(vUV.y * 40. + uTime * 2.) * .0015) * fray;
  vec3 c;
  float bl = max(fray * .012, 0.) ;
  float mb = clamp(uBlur, -.06, .06);
  if (abs(mb) > .0012 || bl > .0004) {
    c = vec3(0.); float w = 0.;
    for (int i = 0; i < 9; i++) { float k = float(i) / 4. - 1.; float ww = 1. - abs(k) * .5; c += tap(uv + vec2(k * (mb * .5 + bl), 0.)) * ww; w += ww; }
    c /= w;
  } else {
    float ca = .0011 * dot(p, p);
    c = vec3(tap(uv + p * ca).r, tap(uv).g, tap(uv - p * ca).b);
  }
  c += texture(uBloom, uv).rgb * uBloomAmt;
  if (uGray > 0.) { float g = dot(c, vec3(.32, .56, .12)); g = pow(smoothstep(.03, 1.04, g), 1.35); c = mix(c, vec3(g * 1.01, g, g * .965), uGray); }
  c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.10); c = mix(c, c * c * (3. - 2. * c), .16);
  float vig = dot(p, p);
  c *= 1. - uVig * smoothstep(.35, 2.2, vig);
  c = mix(c, vec3(.97, .95, .93), fray * fray * .30);
  c = mix(c, c * vec3(1.05, .99, .90), uWarm);
  if (uRain > .01) {
    vec2 rp = vec2(vUV.x * asp * 38., vUV.y * 2.2 + uTime * 3.4); float col = floor(rp.x); float rr = fract(sin(col * 91.7) * 4375.5);
    rp.y += rr * 9.; float f = fract(rp.y * (.6 + rr)); float s = smoothstep(.72, 1., f) * smoothstep(.42, .0, abs(fract(rp.x) - .5)) * step(.45, fract(rr * 7.3 + floor(rp.y * (.6 + rr)) * .37));
    c += s * .10 * uRain;
  }
  float gr = fract(sin(dot(floor(vUV * uRes) + mod(uTime * 60., 97.), vec2(12.9898, 78.233))) * 43758.5453) - .5;
  c += gr * uGrain * (1. - .6 * dot(c, vec3(.333)));
  c = mix(c, vec3(1., .985, .95), uFlash);
  float lid = uBlink * 1.12;            // eyelids
  float shut = smoothstep(lid - .10, lid, abs(vUV.y * 2. - 1.) > 1. - lid ? lid : 0.);
  c *= 1. - smoothstep(1. - lid - .12, 1. - lid + .02, abs(vUV.y * 2. - 1.) + .06 * vig) * step(.001, uBlink);
  c *= uDim;
  o = vec4(c, 1.);
}
`;
