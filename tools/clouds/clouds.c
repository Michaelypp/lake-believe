// Bakes one 360 degree panorama of volumetric cumulus clouds.
// r = cover, g = light with the sun high, b = light with the sun low. The sun stands at u = 0.
//   gcc -O3 -march=native -ffast-math -fopenmp clouds.c -o clouds -lm && ./clouds out.ppm 4096 680 7
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float x, y, z; } V;
typedef struct { V c; float r; } Puff;
typedef struct { V mid; float rad, base, R; int n; Puff p[120]; float dens; V seed; } Cloud;

static unsigned long long S;
static float rnd(void) { S = S * 6364136223846793005ULL + 1442695040888963407ULL; return (float)((S >> 33) & 0xffffff) / 16777216.f; }
static float rr(float a, float b) { return a + (b - a) * rnd(); }

#define N 96
static float A[N][N][N];                      // tileable billows

static unsigned h3(int x, int y, int z, int s) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u + s * 1274126177u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
static float worley(float x, float y, float z, int per, int s) {
  int ix = floorf(x), iy = floorf(y), iz = floorf(z);
  float best = 9;
  for (int k = -1; k < 2; k++) for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
    int cx = ((ix + i) % per + per) % per, cy = ((iy + j) % per + per) % per, cz = ((iz + k) % per + per) % per;
    unsigned h = h3(cx, cy, cz, s);
    float px = ix + i + (h & 1023) / 1023.f, py = iy + j + ((h >> 10) & 1023) / 1023.f, pz = iz + k + ((h >> 20) & 1023) / 1023.f;
    float dx = px - x, dy = py - y, dz = pz - z, d = dx * dx + dy * dy + dz * dz;
    if (d < best) best = d;
  }
  return 1.f - fminf(1.f, sqrtf(best));
}
static float samp(float x, float y, float z) {
  x *= N; y *= N; z *= N;
  float fx = floorf(x), fy = floorf(y), fz = floorf(z);
  int i = ((int)fx % N + N) % N, j = ((int)fy % N + N) % N, k = ((int)fz % N + N) % N;
  int i1 = i + 1 == N ? 0 : i + 1, j1 = j + 1 == N ? 0 : j + 1, k1 = k + 1 == N ? 0 : k + 1;
  float a = x - fx, b = y - fy, c = z - fz;
  float c00 = A[k][j][i] * (1 - a) + A[k][j][i1] * a, c10 = A[k][j1][i] * (1 - a) + A[k][j1][i1] * a;
  float c01 = A[k1][j][i] * (1 - a) + A[k1][j][i1] * a, c11 = A[k1][j1][i] * (1 - a) + A[k1][j1][i1] * a;
  return (c00 * (1 - b) + c10 * b) * (1 - c) + (c01 * (1 - b) + c11 * b) * c;
}

#define MAXC 90
static Cloud C[MAXC];
static int nC;

static void grow(float az, float dist, float R, float H, float base, float dens) {
  Cloud *c = &C[nC++];
  float cx = sinf(az) * dist, cz = -cosf(az) * dist;
  c->R = R; c->base = base; c->dens = dens;
  c->seed = (V){rnd() * 7, rnd() * 7, rnd() * 7};
  int towers = 2 + (int)(rnd() * 3.5f);
  float tx[6], tz[6], th[6], tr[6];
  for (int i = 0; i < towers; i++) { float a = rnd() * 6.283f, d = R * .62f * sqrtf(rnd()); tx[i] = cosf(a) * d * 1.25f; tz[i] = sinf(a) * d; th[i] = H * rr(.45f, 1.f); tr[i] = R * rr(.34f, .55f); }
  th[0] = H;
  int n = 0;
  for (int i = 0; i < 34; i++) {                   // the wide skirt
    float a = rnd() * 6.283f, d = R * sqrtf(rnd());
    float r = R * rr(.18f, .30f) * (1.15f - .55f * d / R);
    c->p[n++] = (Puff){{cx + cosf(a) * d * 1.3f, base + r * rr(.25f, .8f), cz + sinf(a) * d}, r};
  }
  for (int t = 0; t < towers && n < 112; t++) {    // cauliflower towers that lean and wander as they climb
    int m = 13 + (int)(rnd() * 7);
    float wx = 0, wz = 0, lx = rr(-.35f, .35f), lz = rr(-.35f, .35f);
    for (int i = 0; i < m && n < 118; i++) {
      float k = (i + rnd()) / m, w = tr[t] * (1.f - .62f * k) * rr(.75f, 1.25f);
      wx += (lx + rr(-.55f, .55f)) * R * .11f; wz += (lz + rr(-.55f, .55f)) * R * .11f;
      float a = rnd() * 6.283f, d = w * .8f * sqrtf(rnd());
      float r = R * rr(.17f, .40f) * (1.12f - .48f * k);
      c->p[n++] = (Puff){{cx + tx[t] + wx + cosf(a) * d, base + th[t] * k * .92f + r * .4f, cz + tz[t] + wz + sinf(a) * d}, r};
    }
  }
  c->n = n;
  V lo = {1e9, 1e9, 1e9}, hi = {-1e9, -1e9, -1e9};
  for (int i = 0; i < n; i++) { Puff *p = &c->p[i];
    lo.x = fminf(lo.x, p->c.x - p->r); lo.y = fminf(lo.y, p->c.y - p->r); lo.z = fminf(lo.z, p->c.z - p->r);
    hi.x = fmaxf(hi.x, p->c.x + p->r); hi.y = fmaxf(hi.y, p->c.y + p->r); hi.z = fmaxf(hi.z, p->c.z + p->r); }
  c->mid = (V){(lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2};
  float rad = 0;
  for (int i = 0; i < n; i++) { Puff *p = &c->p[i]; float dx = p->c.x - c->mid.x, dy = p->c.y - c->mid.y, dz = p->c.z - c->mid.z; float d = sqrtf(dx * dx + dy * dy + dz * dz) + p->r; if (d > rad) rad = d; }
  c->rad = rad;
}

static float density(const Cloud *c, float x, float y, float z, int fine) {
  if (y < c->base - .12f * c->R) return 0;
  float f = -1, sum = 0;
  for (int i = 0; i < c->n; i++) {
    const Puff *p = &c->p[i];
    float dx = x - p->c.x, dy = y - p->c.y, dz = z - p->c.z, d2 = dx * dx + dy * dy + dz * dz, r = p->r * 1.25f;
    if (d2 > r * r) continue;
    float v = 1.f - sqrtf(d2) / r;
    f = fmaxf(f, v) + .22f * fminf(f > 0 ? f : 0, v);
    sum += v;
  }
  if (f <= 0) return 0;
  float help = (sum - f) / .40f;               // a puff on its own evaporates
  help = help < 0 ? 0 : help > 1 ? 1 : help;
  f *= .50f + .50f * help * help * (3 - 2 * help);
  float s = 1.f / c->R;
  float n1 = samp(x * s * .42f + c->seed.x, y * s * .42f + c->seed.y, z * s * .42f + c->seed.z);
  float d = f - (1.f - n1) * .50f;
  if (d < -.1f) return 0;
  if (fine) {
    float n2 = samp(x * s * 1.35f + c->seed.y, y * s * 1.35f, z * s * 1.35f + c->seed.x);
    d -= (1.f - n2) * .26f;
    float n3 = samp(x * s * 4.1f, y * s * 4.1f + c->seed.z, z * s * 4.1f);
    d -= (1.f - n3) * .13f;
  } else d -= .17f;
  float flat = (y - c->base) / (.10f * c->R);
  flat = flat < 0 ? 0 : flat > 1 ? 1 : flat;
  d = d * 4.6f; d = d < 0 ? 0 : d > 1 ? 1 : d;
  return d * (.25f + .75f * flat) * c->dens;
}

static float sun_depth(const Cloud *c, V p, V l) {
  static const float st[7] = {.02f, .05f, .09f, .15f, .25f, .42f, .70f};
  float t = 0, tau = 0;
  for (int i = 0; i < 7; i++) { float h = st[i] * c->R; t += h * .5f; tau += density(c, p.x + l.x * t, p.y + l.y * t, p.z + l.z * t, i < 2) * h; t += h * .5f; }
  return tau;
}

int main(int argc, char **argv) {
  const char *out = argc > 1 ? argv[1] : "clouds.ppm";
  int W = argc > 2 ? atoi(argv[2]) : 2048, H = argc > 3 ? atoi(argv[3]) : 340;
  S = argc > 4 ? strtoull(argv[4], 0, 10) * 7919 + 13 : 101;
  for (int i = 0; i < 20; i++) rnd();
#pragma omp parallel for
  for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) {
    float x = (float)i / N, y = (float)j / N, z = (float)k / N;
    A[k][j][i] = worley(x * 4, y * 4, z * 4, 4, 1) * .56f + worley(x * 8, y * 8, z * 8, 8, 2) * .28f + worley(x * 16, y * 16, z * 16, 16, 3) * .16f;
  }
  // three giants far away, a ring of middling clouds, and small ones close by
  for (int i = 0; i < 4; i++) grow(i * 1.62f + rr(-.35f, .35f) + .55f, rr(30, 38), rr(7.5f, 9.5f), rr(11.f, 16.f), 1.2f, 3.6f);
  for (int i = 0; i < 15; i++) grow(i * .4189f + rr(-.16f, .16f), rr(20, 32), rr(3.4f, 5.4f), rr(3.2f, 6.4f), 1.15f, 4.6f);
  for (int i = 0; i < 16; i++) grow(i * .3927f + rr(-.17f, .17f) + .2f, rr(12, 19), rr(1.5f, 2.6f), rr(.9f, 1.8f), 1.5f, 6.5f);
  for (int i = 0; i < 9; i++) grow(i * .698f + rr(-.3f, .3f), rr(6.5f, 10.f), rr(.8f, 1.5f), rr(.25f, .6f), 2.9f, 6.f);

  V hi = {0, sinf(.80f), -cosf(.80f)}, lo = {0, sinf(.09f), -cosf(.09f)};
  unsigned char *img = calloc(W * H, 3);
#pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < H; y++) {
    float el = (1.f - (y + .5f) / H) * 1.0471976f;
    for (int x = 0; x < W; x++) {
      float az = (x + .5f) / W * 6.2831853f;
      V d = {sinf(az) * cosf(el), sinf(el), -cosf(az) * cosf(el)};
      // clouds hit by this ray, nearest first
      int id[24]; float t0[24], t1[24]; int m = 0;
      for (int i = 0; i < nC && m < 24; i++) {
        V o = C[i].mid; float b = d.x * o.x + d.y * o.y + d.z * o.z, c = o.x * o.x + o.y * o.y + o.z * o.z - C[i].rad * C[i].rad, q = b * b - c;
        if (q <= 0 || b < 0) continue;
        q = sqrtf(q); int k = m++;
        while (k > 0 && t0[k - 1] > b - q) { t0[k] = t0[k - 1]; t1[k] = t1[k - 1]; id[k] = id[k - 1]; k--; }
        t0[k] = b - q; t1[k] = b + q; id[k] = i;
      }
      float T = 1, g = 0, b_ = 0;
      unsigned hs = h3(x, y, 3, 9); float jit = (hs & 1023) / 1023.f;
      float ca = d.x * hi.x + d.y * hi.y + d.z * hi.z, cb = d.x * lo.x + d.y * lo.y + d.z * lo.z;
      for (int k = 0; k < m && T > .01f; k++) {
        const Cloud *c = &C[id[k]];
        float st = c->R * .016f, t = t0[k] + st * jit, haze = expf(-t0[k] / 95.f);
        (void)haze;
        while (t < t1[k] && T > .01f) {
          V p = {d.x * t, d.y * t, d.z * t};
          float q = density(c, p.x, p.y, p.z, 1);
          if (q <= .003f) { t += st * 1.6f; continue; }
          float dT = expf(-q * st * 2.6f);
          float ta = sun_depth(c, p, hi) * 2.6f, tb = sun_depth(c, p, lo) * 2.6f;
          float up = fminf(1.f, (p.y - c->base) / (c->R * 1.3f));
          // several bounces, each softer and less absorbed than the last
          float la = 0, lb = 0, am = 1, bm = 1;
          for (int o = 0; o < 4; o++) {
            la += bm * expf(-ta * am) * (1.f + .7f * am * ca * ca * (ca > 0));
            lb += bm * expf(-tb * am) * (1.f + .9f * am * cb * cb * (cb > 0));
            am *= .36f; bm *= .55f;
          }
          float pw = 1.f - .45f * expf(-q * st * 26.f);
          float amb = .10f + .30f * up;
          g += T * (1 - dT) * (la * .52f * pw + amb);
          b_ += T * (1 - dT) * (lb * .50f * pw + amb * .62f);
          T *= dT;
          t += st;
        }
      }
      float a = 1 - T;
      if (a > .985f) a = 1;
      float inv = a > .003f ? 1.f / (1 - T) : 0;
      float gg = g * inv, bb = b_ * inv;
      gg = powf(fminf(1.f, gg * .92f), 1.15f); bb = powf(fminf(1.f, bb * .92f), 1.1f);
      unsigned char *o = img + (y * W + x) * 3;
      o[0] = (unsigned char)(a * 255 + .5f); o[1] = (unsigned char)(gg * 255 + .5f); o[2] = (unsigned char)(bb * 255 + .5f);
    }
  }
  FILE *f = fopen(out, "wb");
  fprintf(f, "P6\n%d %d\n255\n", W, H);
  fwrite(img, 3, W * H, f);
  fclose(f);
  return 0;
}
