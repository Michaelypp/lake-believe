// Draws the village twice: as it is, and, inside the finder, as it was. Stone and wood get their own light with real
// shadows; the lake lies on top of the ground like a sheet of glass, as deep as the ground is low.
import { Program, texture } from '../gfx/gl.js';
import { HEAD, COMMON, SKY, THING_VS, THING_FS, WATER_VS } from '../gfx/shaders.js';
import { multiply, clamp, lin } from '../gfx/math.js';

const SIZE = 144;                            // the village fits into a square of this many metres around the middle
const LOW = -4, SPAN = 14;                   // heights the picture of the ground can hold

/** the colours of kit.js, in its order */
const PAL = ['#f6f1e7', '#dcd5c8', '#56617a', '#8d5b3b', '#c4402c', '#c2bcb4', '#7f7b80', '#a9a39e', '#ffe6b4', '#ee4b34', '#ffcb2b', '#2b62ea', '#5e9d4e', '#b58f63', '#6d717d', '#ffd488',
  '#fcf9f3', '#e6c67e', '#bdb6ac', '#9aa860', '#7d9c9c', '#dba645', '#7d5c47', '#84935f', '#272330', '#f4a6b3', '#b9a35c', '#ad7a4c', '#f1c2a2', '#7fb4c8', '#f28c3e', '#3d2f29'].map(lin);

const LIGHT = `
uniform highp sampler2DShadow uShade; uniform mat4 uSun; uniform float uLift, uSoft;
float shadeAt(vec3 w, vec3 n) {                  // how much of the sun gets here
  vec4 q = uSun * vec4(w + n * (.05 + uSoft * .7) + vec3(0., uLift, 0.), 1.);
  vec3 p = q.xyz * .5 + .5;
  if (p.x < .002 || p.y < .002 || p.x > .998 || p.y > .998 || p.z > 1.) return 1.;
  p.z -= .0012;
  float s = 0., e = uSoft / ${SIZE.toFixed(1)};
  float a = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) * 6.2831853;
  vec2 r = vec2(cos(a), sin(a)) * e, t = vec2(-r.y, r.x);
  s += texture(uShade, vec3(p.xy + r, p.z)); s += texture(uShade, vec3(p.xy - r, p.z)); s += texture(uShade, vec3(p.xy + t * .7, p.z)); s += texture(uShade, vec3(p.xy - t * .7, p.z)); s += texture(uShade, p);
  return s * .2;
}
`;

const STONE_VS = HEAD + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aNor;
layout(location=2) in vec4 aMat;      // material, tint, shade, extra
uniform mat4 uVP; uniform vec4 uModel[3]; uniform float uLift, uFlat;
out vec3 vW; out vec3 vN; out vec3 vT; flat out int vM; out vec3 vL;
void main() {
  vec4 p = vec4(aPos, 1.);
  vec3 w = vec3(dot(uModel[0], p), dot(uModel[1], p) - uLift, dot(uModel[2], p));
  vN = vec3(dot(uModel[0].xyz, aNor.xyz), dot(uModel[1].xyz, aNor.xyz), dot(uModel[2].xyz, aNor.xyz));
  vW = w; vL = aPos; vM = int(aMat.x + .5); vT = vec3(aMat.y / 128., aMat.z / 255., aMat.w / 255.);
  gl_Position = uVP * vec4(w, 1.);
}
`;

const STONE_FS = HEAD + COMMON + SKY + LIGHT + `
in vec3 vW; in vec3 vN; in vec3 vT; flat in int vM; in vec3 vL;
out vec4 o;
uniform vec3 uEye, uPal[32], uPaint; uniform sampler2D uNoise;
uniform float uNight, uAge, uClip, uPass, uHeld, uFlash, uFade, uLamps, uMark; uniform vec4 uSpot[30];
float n2(vec2 p) { return texture(uNoise, p).r; }
void main() {
  if (vW.y < 0. && uClip > .5) discard;
  if (uFade < 1. && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > uFade) discard;
  if (vM == 12 && uPass < .5) { float d = length(uEye - vW); if (d < 3.6 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > smoothstep(1.5, 3.6, d)) discard; }      // leaves in front of the lens step aside
  vec3 n = normalize(vN), v = normalize(uEye - vW);
  if (!gl_FrontFacing && uPass < .5) n = -n;
  int m = vM;
  vec3 w = vW + vec3(0., uLift, 0.), base = (m == 9 || m == 15) && uPaint.r >= 0. ? uPaint : uPal[m];
  vec3 a = abs(n);
  vec2 q = a.y > .6 ? w.xz : a.x > a.z ? w.zy : w.xy;         // the plane this piece lies in
  float dist = length(uEye - vW), near = exp(-dist * .05);
  float g = n2(q * .21) - .5, f = n2(q * 1.7) - .5, tint = vT.x, glow = 0., emit = 0., gloss = .35;
  float age = uAge;
  if (uAge > 0. && uPass < .5) { float k = 0., e = n2(w.xz * .22) * 2.6 - 1.3; for (int i = 0; i < 30; i++) { vec4 p = uSpot[i]; if (p.w <= 0.) continue; float r = p.z * p.w; k = max(k, smoothstep(r + 1.2, r * .55, length(w.xz - p.xy) + e)); } age *= 1. - .90 * k; if (m == 1) { base = mix(base, uPal[0], .60 * k); tint *= 1. - .10 * k; } }      // where somebody has remembered
  if (m <= 1 || m == 16) {                                     // plaster: damp at the foot, streaked under the eaves
    tint *= 1. + g * .11 + f * .05;
    float run = n2(vec2(q.x * .9, q.y * .05)) - .5;
    tint *= 1. + run * .07;
    if (m == 1 && a.y < .6) {                                    // where the plaster has come off there are bricks
      float fl = n2(q * .13 + 3.1) * .62 + n2(q * .47 + .7) * .38 + .05 * smoothstep(2.4, .4, w.y), k = smoothstep(.575, .590, fl) * smoothstep(.25, .75, age), rim = smoothstep(.545, .578, fl) * (1. - k);
      float r = floor(q.y / .105), u = q.x / .30 + mod(r, 2.) * .5, c = floor(u); vec2 e = vec2(fract(u) * .30, fract(q.y / .105) * .105); float j = min(min(e.x, .30 - e.x), min(e.y, .105 - e.y));
      vec3 br = uPal[7] * mix(1., (.78 + .36 * hash(vec2(c, r))) * mix(.62, 1., smoothstep(.0, .016, j)), clamp(near * 1.5, 0., 1.)) * .92;
      base = mix(base * (1. + .10 * rim), br, k * (1. - .5 * step(18., w.y))); tint *= 1. - .10 * rim; run = 0.;
    }
  } else if (m == 2) { gloss = .8; tint *= 1. + g * .25; }
  else if (m == 3 || m == 27 || m == 4) { tint *= 1. + (n2(vec2(q.x * 2.3, q.y * .22)) - .5) * .30 * near + g * .10; gloss = m == 4 ? 1.1 : .5; }
  else if (m == 6) {                                            // cut stone, laid in courses
    float r = floor(q.y / .42), u = q.x / 1.02 + hash(vec2(r, 3.)) , c = floor(u);
    vec2 e = vec2(fract(u) * 1.02, fract(q.y / .42) * .42); float j = min(min(e.x, 1.02 - e.x), min(e.y, .42 - e.y));
    tint *= (.86 + .26 * hash(vec2(c, r))) * mix(.62, 1., smoothstep(.0, .045, j)) * (1. + g * .2);
  } else if (m == 7) {
    float r = floor(q.y / .105), u = q.x / .30 + mod(r, 2.) * .5, c = floor(u);
    vec2 e = vec2(fract(u) * .30, fract(q.y / .105) * .105); float j = min(min(e.x, .30 - e.x), min(e.y, .105 - e.y));
    tint *= mix(1., (.80 + .32 * hash(vec2(c, r))) * mix(.66, 1., smoothstep(.0, .016, j)), clamp(near * 1.4, 0., 1.));
  } else if (m == 18) {                                         // flagstones, worn in the middle
    vec2 k = vT.z > .5 ? q.yx : q; float r = floor(k.y / .74), wd = .95 + .5 * hash(vec2(r, 1.)), u = k.x / wd + hash(vec2(r, 7.)), c = floor(u);
    vec2 e = vec2(fract(u) * wd, fract(k.y / .74) * .74); float j = min(min(e.x, wd - e.x), min(e.y, .74 - e.y)), h = hash(vec2(c, r));
    tint *= mix(1., (.84 + .24 * h) * mix(.58, 1., smoothstep(.0, .05, j)), clamp(near * 1.7, 0., 1.)) * (1. + f * .10);
    n = normalize(n + vec3(hash(vec2(c, r + 4.)) - .5, 0., hash(vec2(c + 4., r)) - .5) * .06);
  } else if (m == 19 || m == 12 || m == 23) { tint *= 1. + g * .5 + f * .35; base = mix(base, base * vec3(1.35, 1.15, .7), clamp(g + .5, 0., 1.) * .5); gloss = .1; if (m == 12 && vT.z > .5) { float r = abs(fract((q.x * .94 + q.y * .34 + g * .5) / .46) - .5) * 2.; tint *= mix(1., .80 + .32 * smoothstep(.1, .8, r), clamp(near * 1.4, 0., 1.)); } }
  else if (m == 10 && vT.z > .5) { float s = n2(q * 2.3) * .6 + n2(q * 5.1) * .4, k = smoothstep(.36, .54, s); base = mix(uPal[12] * 1.05, uPal[10] * 1.04, mix(.86, k, near)); tint *= 1. + g * .25; gloss = .1; }      // mustard in flower
  else if (m == 17) { tint *= 1. + (n2(vec2(q.x * 3.1, q.y * .5)) - .5) * .42 * near + g * .12; gloss = .2; }
  else if (m == 13) { tint *= 1. + g * .35 + f * .2; gloss = .1; }
  else if (m == 8) { emit = vT.z * mix(.10, 1.5, uLamps) * .9; glow = vT.z * uLamps * .55; }
  else if (m == 15) { emit = mix(.25, 1.35, max(uLamps, vT.z)); glow = mix(.1, .75, max(uLamps, vT.z)); }
  else if (m == 14 || m == 21) gloss = 2.4;
  else if (m == 20) gloss = 0.;
  base *= tint;
  if (age > 0. && m != 20) {                                   // sixty years at the bottom of a lake
    float l = dot(base, vec3(.3, .6, .1)), y = w.y;
    base = mix(base, l * vec3(.95, 1.01, 1.), .46 * age);
    float ring = n2(vec2(q.x * .13, y * .8)) * .5;
    float mark = smoothstep(.10, .0, abs(fract(y * .9 + ring * .5) - .5) - .32);
    if (a.y < .6) base *= 1. - .10 * age * mark * smoothstep(6., 1.5, y);
    float slime = smoothstep(2.1, .7, y + (n2(q * .4) - .5) * 1.6);
    base = mix(base, base * vec3(.62, .74, .55), slime * .75 * age * (a.y < .6 ? 1. : .35));
    if (a.y > .6 && n.y > 0. && m != 18) base = mix(base, vec3(.25, .33, .16) * (.7 + .6 * n2(q * 2.)), clamp(n2(q * .33) * 1.8 - .75, 0., 1.) * age * .7);
    gloss *= mix(1., .6, age);
  }
  if (uPass > .5) { o = vec4(srgb(clamp(base, 0., 1.)), clamp((w.y - (${LOW.toFixed(1)})) / ${SPAN.toFixed(1)}, 0., 1.)); return; }

  float ndv = clamp(dot(n, v), 0., 1.), ndl = dot(n, uSunDir), ao = vT.y * vT.y * .4 + vT.y * .6;
  float s = m == 20 ? 1. : shadeAt(vW, n);
  float wrapL = clamp((ndl + .22) / 1.22, 0., 1.); wrapL *= wrapL * .35 + .65; wrapL *= mix(smoothstep(-.05, .25, ndl), 1., .25);
  vec3 amb = mix(uAmbLow * .92, uAmbTop, n.y * .5 + .5);
  float la = dot(amb, vec3(.33, .52, .15)); amb = mix(amb, vec3(max(la, .26) * vec3(1.00, 1., 1.05)), .46);
  vec3 sun = uSunCol; float ls = dot(sun, vec3(.42, .46, .12)); sun = mix(sun, vec3(max(ls, .20)) * vec3(1.06, 1., .92), .45);
  vec3 lit = base * (sun * wrapL * s * mix(.6, 1., ao) + amb * ao);
  lit += base * base * (1. - wrapL * s) * (amb + sun * .22) * .42 * ao;                    // light that has been on the ground first
  lit += base * vec3(1., .62, .28) * uLamps * .13 * ao * smoothstep(5.2, .6, w.y);         // the street lights its own walls at night
  vec3 hv = normalize(uSunDir + v); float nh = max(dot(n, hv), 0.);
  float fr = pow(1. - ndv, 4.);
  vec3 rd = reflect(-v, n), env = skyGradient(normalize(vec3(rd.x, abs(rd.y) + .02, rd.z)));
  lit += (sun * s * pow(nh, 34.) * .26 * step(0., ndl) + env * (.02 + .20 * fr)) * ao * gloss;
  lit += sun * s * pow(1. - ndv, 3.) * max(dot(-v, uSunDir), 0.) * .28 * ao;
  lit *= mix(vec3(1.), vec3(.30, .34, .74), uNight);
  lit = mix(lit, base * 1.25, clamp(emit, 0., 1.)) + base * max(emit - 1., 0.) * .6;
  if (uHeld > 0.) { lit = mix(lit, base * 1.02 + .02, .20 * uHeld); lit += vec3(1., .90, .72) * uHeld * (pow(1. - ndv, 2.4) * .30 + .03); glow = max(glow, uHeld * pow(1. - ndv, 3.) * .18); }
  lit += uMark * vec3(1., .8, .3) * (.12 + .5 * fr);
  lit = mix(lit, vec3(1.15, 1.10, 1.02), uFlash);
  vec3 dir = normalize(vec3(-v.x, .01, -v.z)), fog = mix(skyGradient(dir), uHor, uHaze);
  float far = m == 20 ? clamp(.42 + .5 * smoothstep(120., 420., dist) + uHaze * .25 - smoothstep(4., 70., vW.y) * .22, 0., 1.) : clamp(1. - exp(-dist * .0045) + uHaze * smoothstep(uMist.x, uMist.y, dist) * .92, 0., 1.);
  lit = mix(lit, fog, far);
  o = display(lit, clamp(glow, 0., 1.));
}
`;

const LAKE_FS = HEAD + COMMON + SKY + LIGHT + `
in vec3 vW; in vec4 vClip; out vec4 o;
uniform vec3 uEye, uShallow, uDeep; uniform sampler2D uRefl, uNoise, uBed; uniform vec4 uRipple[12], uBase[12]; uniform float uGlass, uMurk, uNight, uFlow, uStill;
float n2(vec2 p) { return texture(uNoise, p).r; }
void main() {
  vec3 toEye = uEye - vW; float dist = length(toEye); vec3 v = toEye / dist; float fade = exp(-dist * .045), t = uTime;
  vec2 q = vW.xz, a1 = q * .11 + vec2(t * .010 + uFlow * t * .03, t * .014), a2 = q.yx * .23 + vec2(-t * .017, t * .008 + uFlow * t * .05); float e = .02;
  float h0 = n2(a1) + n2(a2) * .6, hx = n2(a1 + vec2(e, 0.)) + n2(a2 + vec2(0., e)) * .6, hz = n2(a1 + vec2(0., e)) + n2(a2 + vec2(e, 0.)) * .6;
  vec4 bd = texture(uBed, q / ${SIZE.toFixed(1)} + .5);
  float in_ = smoothstep(${(SIZE / 2 - 0.5).toFixed(1)}, ${(SIZE / 2 - 9).toFixed(1)}, max(abs(q.x), abs(q.y)));
  float ground = mix(-3., bd.a * ${SPAN.toFixed(1)} + (${LOW.toFixed(1)}), in_), depth = max(uLift - ground, 0.);
  float calm = smoothstep(.0, .5, depth);
  vec2 slope = vec2(hx - h0, hz - h0) * .40 * mix(.30, 1., fade) * mix(.22, 1., calm) * (1. - uStill);
  float line = 0.;
  for (int i = 0; i < 12; i++) {
    vec4 r = uRipple[i]; if (r.w <= 0.) continue;
    vec2 d = q - r.xy; float l = length(d) + 1e-4, w = r.z * 1.5 + .25, x = (l - w) * 5., en = exp(-x * x * .5) * r.w * exp(-r.z * 1.15), x2 = (l - w * .62) * 6., en2 = exp(-x2 * x2 * .5) * r.w * exp(-r.z * 1.4) * .7;
    slope += d / l * (sin(x * 1.6) * en + sin(x2 * 1.6) * en2) * .42; line += en * .5 + en2 * .3;
  }
  vec3 n = normalize(vec3(-slope.x, 1., -slope.y)); float ndv = max(dot(n, v), 0.);
  float fres = mix(mix(.10, .24, calm) + .80 * pow(1. - ndv, 2.4), .94, uGlass);
  vec2 uv = vClip.xy / vClip.w * .5 + .5, off = slope * vec2(.55, 1.1) * (.10 + .9 * smoothstep(0., 14., dist)) * .35;
  vec4 refl = texture(uRefl, clamp(vec2(uv.x + off.x, uv.y + abs(off.y) * -.6), .001, .999));
  vec3 rc = pow(refl.rgb, vec3(2.2));
  float s = shadeAt(vW, vec3(0., 1., 0.));
  vec3 lightOn = uSunCol * max(uSunDir.y, 0.) * s * .95 + uAmbTop * .9;
  vec3 bed = pow(texture(uBed, (q + slope * depth * 1.6) / ${SIZE.toFixed(1)} + .5).rgb, vec3(2.2)) * lightOn;
  bed *= mix(1., .70, smoothstep(.0, .05, depth));                            // wet stone is darker
  float grain = n2(q * .9) * .5 + n2(q * 2.7) * .5;
  vec3 deep = mix(uShallow, uDeep, smoothstep(0., 1., 1. - ndv)) * (.52 + .10 * grain) * mix(vec3(.62, .80, .78), vec3(1.), uMurk);
  float sinks = 1. - exp(-depth * mix(1.7, 1.1, uMurk));
  vec3 c = mix(mix(bed, deep, mix(1., sinks, in_)), rc, clamp(fres, 0., 1.));
  float occ = 1.;
  for (int i = 0; i < 12; i++) { vec4 b = uBase[i]; if (b.w <= 0.) continue; float l = length(q - b.xy) / b.z; occ *= 1. - .30 * b.w * exp(-l * l * 1.1); float ed = abs(l - 1.02 - .05 * sin(t * 1.3 + float(i))); line += .14 * b.w * smoothstep(.10, .0, ed) * smoothstep(26., 4., dist); }
  c *= mix(1., occ, 1. - fres * .75);
  float shore = smoothstep(.035, .0, abs(depth - .012 - .006 * sin(t * .8 + q.x + q.y))) * in_ * step(.0005, depth);
  line += shore * .30 * fade;
  c += line * mix(uHor, vec3(1.), .4) * .30;
  vec3 hv = normalize(v + uSunDir); float spark = pow(max(dot(normalize(vec3(-slope.x * 2.2, 1., -slope.y * 2.2)), hv), 0.), 420.) * (1. - uHaze) * s;
  c += uSunCol * spark * (.9 + .5 * uLowSun);
  vec3 dir = normalize(vec3(-v.x, .004, -v.z)); float hz2 = smoothstep(90., 420., dist); vec3 hs = mix(skyGradient(dir), uHor, uHaze);
  c = mix(c, hs, max(hz2, uHaze * smoothstep(uMist.x, uMist.y * 1.6, dist)));
  o = display(c, max(refl.a * .7 * fres * (1. - hz2), spark * .35));
}
`;

/** gold characters on the boards of the shops */
const INK_VS = HEAD + `layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec3 aNor; uniform mat4 uVP; uniform float uLift; out vec2 vU; out vec3 vN; out vec3 vW; void main() { vU = aUv; vN = aNor; vW = aPos - vec3(0., uLift, 0.); gl_Position = uVP * vec4(vW, 1.); }`;
const INK_FS = HEAD + COMMON + SKY + `in vec2 vU; in vec3 vN; in vec3 vW; out vec4 o; uniform sampler2D uInk; uniform float uClip, uAge, uLamps; uniform vec3 uEye;
void main() { if (vW.y < 0. && uClip > .5) discard; float a = texture(uInk, vU).a; if (a < .04) discard; vec3 c = mix(vec3(.80, .52, .13), vec3(.40, .36, .27), uAge), l = uSunCol * clamp(dot(vN, uSunDir) * .5 + .5, 0., 1.) * .8 + uAmbTop * .8 + vec3(1., .7, .4) * uLamps * .3; float d = length(uEye - vW); vec3 f = mix(skyGradient(normalize(vec3(vW.x - uEye.x, .01, vW.z - uEye.z))), uHor, uHaze); o = vec4(mix(display(c * l, 0.).rgb, display(f, 0.).rgb, clamp(1. - exp(-d * .0045), 0., 1.)), a); }`;
const FLAT_FS = HEAD + `out vec4 o; void main() { o = vec4(1.); }`;
const FLAT_VS = HEAD + `layout(location=0) in vec3 aPos; uniform mat4 uVP; uniform vec4 uModel[3]; void main() { vec4 p = vec4(aPos, 1.); gl_Position = uVP * vec4(dot(uModel[0], p), dot(uModel[1], p), dot(uModel[2], p), 1.); }`;
const IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);

export class TownView {
  constructor(R, { shadow = 2048, bed = 2048 } = {}) {
    const gl = this.gl = R.gl;
    this.R = R;
    this.stone = new Program(gl, STONE_VS, STONE_FS, 'stone');
    this.lake = new Program(gl, WATER_VS, LAKE_FS, 'lake');
    this.flat = new Program(gl, FLAT_VS, FLAT_FS, 'flat');
    this.ink = new Program(gl, INK_VS, INK_FS, 'ink'); this.nowhere = new Float32Array(30 * 4); this.spots = new Float32Array(30 * 4);
    // the toys stand in the same light: their sun has to get past the houses, too
    this.toy = new Program(gl, THING_VS, THING_FS.replace('void main() {', `${LIGHT}\nvoid main() {`).replace('float ls = dot(sun', 'sun *= shadeAt(vW, n);\n  float ls = dot(sun').replace('vec3(max(ls, .34))', 'vec3(max(ls, .12))').replace('exp(-dist * .0055)', 'exp(-dist * .0045)'), 'toy');
    this.stone.use(); gl.uniform3fv(this.stone.u.uPal.loc, new Float32Array(PAL.flat()));
    this.shadowSize = Math.min(shadow, gl.getParameter(gl.MAX_TEXTURE_SIZE)); this.bedSize = Math.min(bed, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    this.layers = {}; this.model = new Float32Array(12); this.PV = new Float32Array(16); this.planes = [];
  }

  /** hands a mesh from kit.js to the graphics card */
  upload(m) {
    const gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.f.subarray(0, m.nv * 5), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 20, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, 20, 16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx.subarray(0, m.ni), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const c = m.lo.map((l, i) => (l + m.hi[i]) / 2);
    return { vao, count: m.ni, lo: m.lo, hi: m.hi, c, r: Math.hypot(m.hi[0] - c[0], m.hi[1] - c[1], m.hi[2] - c[2]) };
  }

  /** a time: its houses (meshes from kit.js), far: hills and such that throw no shadow */
  layer(name, meshes, far = [], signs = []) {
    const gl = this.gl, n = this.shadowSize, L = this.layers[name] = { chunks: meshes.filter((m) => m.ni).map((m) => this.upload(m)), far: far.map((m) => this.upload(m)), sun: new Float32Array(16), dir: null, ink: this.letters(signs) };
    L.shade = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, L.shade);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    L.shadeFB = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, L.shadeFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, L.shade, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    L.bed = this.ground(L);
    return L;
  }

  /** what is written over the shops: signs: [{ x, y, z, n: text, w, h, turn }], each with two sides */
  letters(signs) {
    if (!signs.length) return null; const gl = this.gl, S = 128, cols = 8, texts = [...new Set(signs.map((s) => s.n))], cv = this.inkCanvas ||= document.createElement('canvas'); cv.width = S * cols; cv.height = S * 4 * Math.ceil(texts.length / cols); const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    texts.forEach((t, i) => { const c = [...t], q = Math.min(S * 0.90, S * 4 / c.length * 0.92), X = (i % cols + 0.5) * S, Y = Math.floor(i / cols) * S * 4; x.font = `${q}px Hand, "Kaiti SC", STKaiti, KaiTi, serif`; c.forEach((ch, j) => { x.fillText(ch, X, Y + S * 2 + (j - (c.length - 1) / 2) * q * 1.04); x.strokeStyle = '#fff'; x.lineWidth = q * 0.035; x.strokeText(ch, X, Y + S * 2 + (j - (c.length - 1) / 2) * q * 1.04); }); });
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const d = [], H = cv.height; for (const s of signs) { const i = texts.indexOf(s.n), a = s.turn, c = Math.cos(a), n = Math.sin(a), u0 = (i % cols) / cols, u1 = u0 + 1 / cols, v0 = Math.floor(i / cols) * S * 4 / H, v1 = v0 + S * 4 / H, hh = s.h * 0.94, hw = Math.min(s.w * 0.90, hh / 4), HH = hw * 4; for (const f of [1, -1]) { const at = (p, q) => [s.x + p * c + 0.045 * f * n, s.y + q, s.z - p * n + 0.045 * f * c], N = [n * f, 0, c * f], q = [[-hw / 2 * f, -HH / 2, u0, v1], [hw / 2 * f, -HH / 2, u1, v1], [hw / 2 * f, HH / 2, u1, v0], [-hw / 2 * f, HH / 2, u0, v0]].map(([p, y, u, v]) => [...at(p, y), u, v, ...N]); d.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); } }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); for (const [l, n, o] of [[0, 3, 0], [1, 2, 12], [2, 3, 20]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); } gl.bindVertexArray(null);
    return { vao, tex: t, count: d.length / 8 };
  }

  /** the ground from straight above, for looking at it through the water: its colour, and how high it is */
  ground(L) {
    const gl = this.gl, n = this.bedSize, t = texture(gl, n, n, { mip: true }), fb = gl.createFramebuffer(), db = gl.createRenderbuffer(), h = SIZE / 2, top = 1.25;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, n, n); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
    gl.viewport(0, 0, n, n); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.clearColor(0.30, 0.42, 0.46, (-3 - LOW) / SPAN); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.clearColor(0, 0, 0, 0);
    const d = top - LOW, m = new Float32Array([1 / h, 0, 0, 0, 0, 0, -2 / d, 0, 0, 1 / h, 0, 0, 0, 0, 2 * top / d - 1, 1]);      // x, z on the page; higher is nearer; what is above the top is cut away
    this.stone.use().set({ uVP: m, uModel: IDENT, uLift: 0, uClip: 0, uPass: 1, uFade: 1, uAge: L === this.layers.now ? 1 : 0, uNoise: [2, this.R.noise], uShade: [3, L.shade], uCloudTex: [0, this.R.black], uPaint: [-1, 0, 0], uEye: [0, 40, 0], uHeld: 0, uMark: 0, uFlash: 0, uLamps: 0 });
    for (const c of L.chunks) { gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, 0); }
    this.stone.set({ uPass: 0 });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(db);
    gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  /** the village as the sun sees it. Only needed again when the sun has moved */
  shadows(L, dir, extra = []) {
    if (L.dir && !extra.length && !L.extra && Math.hypot(L.dir[0] - dir[0], L.dir[1] - dir[1], L.dir[2] - dir[2]) < 0.004) return;
    L.dir = [...dir]; L.extra = extra.length;
    const gl = this.gl, f = dir.map((x) => -x), up = Math.abs(f[1]) > 0.96 ? [0, 0, -1] : [0, 1, 0], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
    const r = norm(cross(f, up)), u = cross(r, f), h = SIZE / 2, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // the smallest box around the village, seen from there
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const x of [-h * 0.86, h * 0.86]) for (const y of [-1, 15]) for (const z of [-h * 0.86, h * 0.86]) [r, u, f].forEach((a, i) => { const k = dot(a, [x, y, z]); lo[i] = Math.min(lo[i], k); hi[i] = Math.max(hi[i], k); });
    const m = L.sun, S = [0, 1, 2].map((i) => 2 / (hi[i] - lo[i])), A = [r, u, f];
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[j * 4 + i] = A[i][j] * S[i]; m[12 + i] = -(hi[i] + lo[i]) / (hi[i] - lo[i]); m[i * 4 + 3] = 0; }
    m[15] = 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, L.shadeFB); gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    this.flat.use().set({ uVP: m, uModel: IDENT });
    for (const c of L.chunks) { gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, 0); }
    for (const t of extra) { this.flat.set({ uModel: this.place(t, 0) }); gl.bindVertexArray(t.mesh.vao); gl.drawElements(gl.TRIANGLES, t.mesh.count, gl.UNSIGNED_INT, 0); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** where a single thing stands. The lake level is taken off in the shader */
  place(t, lift) { const m = this.model, k = t.scale ?? 1, c = Math.cos(t.yaw || 0), s = Math.sin(t.yaw || 0), ct = Math.cos(t.tilt || 0), st = Math.sin(t.tilt || 0), cn = Math.cos(t.nod || 0), sn = Math.sin(t.nod || 0);
    // turned about the upright, then rolled (tilt, about its own z), then pitched (nod, about its own x)
    const a = [ct, -st * cn, st * sn, st, ct * cn, -ct * sn, 0, sn, cn];
    for (let i = 0; i < 3; i++) { m[i] = (c * a[i] + s * a[6 + i]) * k; m[4 + i] = a[3 + i] * k; m[8 + i] = (-s * a[i] + c * a[6 + i]) * k; }
    m[3] = t.x; m[7] = (t.y || 0) - lift; m[11] = t.z; return m; }

  frustum(vp) { const m = vp, p = this.planes; p.length = 0; for (const [i, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const a = [m[3] + s * m[i], m[7] + s * m[4 + i], m[11] + s * m[8 + i], m[15] + s * m[12 + i]], l = Math.hypot(a[0], a[1], a[2]); p.push(a.map((q) => q / l)); } }
  sees(x, y, z, r) { for (const p of this.planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; }

  houses(L, scene, common, mirrored, extra) {
    const gl = this.gl, R = this.R, vp = mirrored ? R.VPM : R.VP, lift = scene.lift, p = this.stone;
    this.frustum(vp);
    if (scene.spots) { this.spots.fill(0); scene.spots.slice(0, 30).forEach((q, i) => this.spots.set(q, i * 4)); }
    p.use().set(common).set(extra).set({ uSpot: scene.spots ? this.spots : this.nowhere, uNight: scene.night || 0, uVP: vp, uEye: R.eye, uModel: IDENT, uClip: 1, uPass: 0, uFade: 1, uAge: scene.age || 0, uNoise: [2, R.noise], uPaint: [-1, 0, 0], uHeld: 0, uMark: 0, uFlash: 0, uLamps: scene.lamps || 0 });
    gl.frontFace(mirrored ? gl.CW : gl.CCW); gl.enable(gl.CULL_FACE);
    const [ex, , ez] = R.eye;
    for (const c of L.chunks) {
      if (!this.sees(c.c[0], c.c[1] - lift, c.c[2], c.r) || (scene.reach && Math.hypot(c.c[0] - ex, c.c[2] - ez) - c.r > scene.reach)) continue;
      gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, 0);
    }
    for (const t of scene.kit || []) {
      if (t.hide || (t.only && t.only !== (mirrored ? 'mirror' : 'world'))) continue;
      const k = t.scale ?? 1, r = t.mesh.r * k + 0.3;
      if (!this.sees(t.x, (t.y || 0) - lift + t.mesh.c[1] * k, t.z, r + Math.hypot(t.mesh.c[0], t.mesh.c[2]) * k)) continue;
      p.set({ uModel: this.place(t, 0), uPaint: t.color || [-1, 0, 0], uHeld: t.held || 0, uFade: t.fade ?? 1, uMark: t.mark || 0, uFlash: t.flash || 0, uLamps: t.lit ?? scene.lamps ?? 0, uAge: t.age ?? scene.age ?? 0 });
      gl.bindVertexArray(t.mesh.vao); gl.drawElements(gl.TRIANGLES, t.mesh.count, gl.UNSIGNED_INT, 0);
    }
    if (L.far.length) { p.set({ uModel: IDENT, uHeld: 0, uFade: 1, uMark: 0, uFlash: 0, uAge: scene.age || 0 }); for (const c of L.far) { gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.count, gl.UNSIGNED_INT, 0); } }
    gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW);
    if (L.ink) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); this.ink.use().set(common).set({ uVP: vp, uLift: lift, uClip: 1, uEye: R.eye, uAge: scene.age || 0, uLamps: scene.lamps || 0, uInk: [1, L.ink.tex] }); gl.bindVertexArray(L.ink.vao); gl.drawArrays(gl.TRIANGLES, 0, L.ink.count); gl.depthMask(true); gl.disable(gl.BLEND); }
  }

  /** a village that is only there in the water: the lake, the hills, and in the mirror what used to stand here */
  dream(cam, scene, aspect, targets) {
    const gl = this.gl, R = this.R, L = this.layers.then, [main, refl] = targets, lift = scene.lift;
    this.shadows(L, scene.sky.uSunDir[1] > 0.03 ? scene.sky.uSunDir : [scene.sky.uSunDir[0], 0.45, scene.sky.uSunDir[2]].map((x, i, a) => x / Math.hypot(...a)));
    R.setCamera({ ...cam, eye: [cam.eye[0], cam.eye[1] - lift, cam.eye[2]] }, aspect);
    const common = R.common(scene), extra = { uShade: [3, L.shade], uSun: L.sun, uLift: lift, uSoft: 0.08 }, toys = R.thing, none = { ...L, chunks: [], ink: null };
    R.ripples.fill(0); R.bases.fill(0); (scene.ripples || []).slice(-12).forEach((r, i) => R.ripples.set([r.x, r.z, r.age, r.k], i * 4));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); R.thing = this.toy;
    refl.bind(); R.targetH = refl.h; gl.clear(gl.DEPTH_BUFFER_BIT);
    R.drawSky(common, -1); this.houses({ ...L, chunks: L.chunks.slice(1) }, scene, common, true, extra); R.drawThings({ ...scene, things: scene.things.filter((q) => q.only !== 'world') }, { ...common, ...extra }, true); R.drawDots({ ...scene, dots: [...(scene.dots || []), ...(scene.deep || [])] }, true);
    main.bind(); R.targetH = main.h; gl.clear(gl.DEPTH_BUFFER_BIT);
    R.drawSky(common, 1); this.houses(none, { ...scene, kit: (scene.kit || []).filter((q) => q.only !== 'mirror') }, common, false, extra); R.drawThings({ ...scene, things: scene.things.filter((q) => q.only !== 'mirror') }, { ...common, ...extra }, false);
    this.deepBed ||= (() => { const t = texture(gl, 1, 1, {}); gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 56, 66, 0])); return t; })();
    this.lake.use().set(common).set(extra).set({ uShade: [3, L.shade], uVP: R.VP, uEye: R.eye, uRefl: [1, refl.tex], uNoise: [2, R.noise], uBed: [4, this.deepBed], uRipple: R.ripples, uBase: R.bases, uStill: scene.still || 0, uGlass: scene.glass ?? 0.55, uMurk: 1, uFlow: 0.15 });
    gl.bindVertexArray(R.empty); gl.drawArrays(gl.TRIANGLES, 0, 96 * 5 * 3);
    R.drawDots(scene, false); R.thing = toys;
  }
  /** the same on the screen, or on paper */
  dreaming(cam, scene, lens, paper = null) {
    const R = this.R; if (!paper) { this.dream(cam, scene, R.w / R.h, R.targets); R.targets[0].resolve(); R.finish({ ...scene, lens }, R.targets, null, R.w, R.h); return null; }
    const [w, h] = paper, T = R.makeTargets(w, h), out = R.plain(w, h); this.dream(cam, scene, w / h, T); T[0].resolve(); R.finish({ ...scene, lens }, T, out, w, h); const c = R.read(out, w, h, false); T.forEach((t) => t.free()); out.free(); return c;
  }

  /** one time of the village into the given targets; rect: only this part of the picture, [x, y, w, h] from the lower left, 0 to 1 */
  pass(name, scene, cam, aspect, targets, rect = null) {
    const gl = this.gl, R = this.R, L = this.layers[name], [main, refl] = targets, lift = scene.lift;
    this.shadows(L, scene.sky.uSunDir[1] > 0.03 ? scene.sky.uSunDir : [scene.sky.uSunDir[0], 0.45, scene.sky.uSunDir[2]].map((x, i, a) => x / Math.hypot(...a)), scene.shade || []);
    R.setCamera({ ...cam, eye: [cam.eye[0], cam.eye[1] - lift, cam.eye[2]] }, aspect);
    const common = R.common(scene), extra = { uShade: [3, L.shade], uSun: L.sun, uLift: lift, uSoft: scene.soft ?? 0.055 };
    R.ripples.fill(0); R.bases.fill(0);
    (scene.ripples || []).slice(-12).forEach((r, i) => R.ripples.set([r.x, r.z, r.age, r.k], i * 4));
    let nb = 0;
    for (const t of scene.things) { if (nb >= 12 || t.hide || !(t.base > 0)) continue; R.bases.set([t.x, t.z, t.base, (t.fade ?? 1) * clamp(1 - Math.abs(t.y || 0) * 2)], nb++ * 4); }
    const cut = (T, y0 = 0, y1 = 1) => { const [x, y, w, h] = rect || [0, 0, 1, 1], a = Math.max(y, y0), b = Math.min(y + h, y1); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x * T.w), Math.floor(a * T.h), Math.ceil(w * T.w), Math.max(0, Math.ceil(b * T.h) - Math.floor(a * T.h))); return b > a; };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const toys = R.thing, horizon = clamp(0.5 - Math.tan(cam.pitch) / R.tan[1] * 0.5 + 0.03);
    R.thing = this.toy;
    refl.bind(); R.targetH = refl.h;
    if (cut(refl, 0, horizon) && !scene.dry) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      R.drawSky(common, -1);
      this.houses(L, { ...scene, reach: scene.near || 0 }, common, true, extra);
      R.drawThings(scene, { ...common, ...extra }, true);
      R.drawDots(scene, true);
    }
    main.bind(); R.targetH = main.h;
    cut(main); gl.clear(gl.DEPTH_BUFFER_BIT);
    if (cut(main, clamp(horizon - 0.08), 1)) R.drawSky(common, 1);
    cut(main);
    this.houses(L, scene, common, false, extra);
    R.drawThings(scene, { ...common, ...extra }, false);
    this.lake.use().set(common).set(extra).set({ uVP: R.VP, uEye: R.eye, uRefl: [1, refl.tex], uNoise: [2, R.noise], uBed: [4, L.bed], uRipple: R.ripples, uBase: R.bases, uStill: scene.still || 0, uGlass: scene.glass || 0, uMurk: scene.age || 0, uFlow: scene.flow || 0 });
    gl.bindVertexArray(R.empty); gl.drawArrays(gl.TRIANGLES, 0, 96 * 5 * 3);
    R.drawDots(scene, false);
    gl.disable(gl.SCISSOR_TEST);
    R.thing = toys;
  }

  /** a frame on the screen: today, and in the finder what was here */
  render(cam, now, then, rect, lens) {
    const R = this.R, a = R.w / R.h;
    this.pass('now', now, cam, a, R.targets);
    if (then) this.pass('then', then, cam, a, R.targets, rect);
    R.targets[0].resolve();
    R.finish({ ...now, lens }, R.targets, null, R.w, R.h);
  }

  /** the same on paper: what: 'now', 'then', or both with the finder's rectangle between them */
  picture(cam, now, then, rect, w, h, lens = {}) {
    const R = this.R;
    R.shots ||= {};
    if (!R.shot || R.shot.w !== w || R.shot.h !== h) { if (R.shot) { R.shot.T.forEach((t) => t.free()); R.shot.out.free(); } const T = R.makeTargets(w, h); R.shot = { w, h, T, out: R.plain(w, h) }; }
    const { T, out } = R.shot;
    if (now) this.pass('now', now, cam, w / h, T);
    if (then) this.pass('then', then, cam, w / h, T, now ? rect : null);
    T[0].resolve();
    R.finish({ ...(now || then), lens: { edge: 0, flash: 0, blink: 0, dim: 1, grain: 0.04, vignette: 0.2, ...lens } }, T, out, w, h);
    return R.read(out, w, h, false);
  }
}
export { SIZE };
