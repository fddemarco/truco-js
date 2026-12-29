// The passes of a `DeepNet` (`bots/deep.ts`) for the lab, in WASM SIMD. See `netSimd.ts`.
//
// Every sum is worked out as JavaScript does: in doubles, in the same order, and rounded to a
// float where the TypeScript stores one. So the results are the same to the last bit.

#include <wasm_simd128.h>

typedef float f;
typedef double d;
#define INLINE static inline __attribute__((always_inline))
#define EXPORT(name) __attribute__((export_name(name)))

// Two floats as doubles, and back.
INLINE v128_t up(const f *p) { return wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(p)); }
INLINE v128_t four(v128_t lo, v128_t hi) {
  return wasm_i64x2_shuffle(wasm_f32x4_demote_f64x2_zero(lo), wasm_f32x4_demote_f64x2_zero(hi), 0, 2);
}
INLINE v128_t splat(f x) { return wasm_f64x2_splat((d)x); }
#define MUL wasm_f64x2_mul
#define ADD wasm_f64x2_add

static int rows[4096];
static f values[4096];

// out += the first n `rows` of w times `values`, four at a time as `addScaled`.
INLINE void add_scaled(const f *w, int n, f *out, int width) {
  int k = 0;
  for (; k + 3 < n; k += 4) {
    const f *a = w + rows[k], *b = w + rows[k + 1], *c = w + rows[k + 2], *e = w + rows[k + 3];
    v128_t x = splat(values[k]), y = splat(values[k + 1]), z = splat(values[k + 2]), v = splat(values[k + 3]);
    int j = 0;
#define PAIR(o) \
  ADD(up(out + j + o), ADD(ADD(ADD(MUL(up(a + j + o), x), MUL(up(b + j + o), y)), MUL(up(c + j + o), z)), MUL(up(e + j + o), v)))
    for (; j + 3 < width; j += 4) wasm_v128_store(out + j, four(PAIR(0), PAIR(2)));
    for (; j < width; j++)
      out[j] = (f)((d)out[j] + ((((d)a[j] * values[k] + (d)b[j] * values[k + 1]) + (d)c[j] * values[k + 2]) + (d)e[j] * values[k + 3]));
  }
  for (; k < n; k++) {
    const f *a = w + rows[k];
    v128_t x = splat(values[k]);
    int j = 0;
    for (; j + 3 < width; j += 4)
      wasm_v128_store(out + j, four(ADD(up(out + j), MUL(up(a + j), x)), ADD(up(out + j + 2), MUL(up(a + j + 2), x))));
    for (; j < width; j++) out[j] = (f)((d)out[j] + (d)a[j] * values[k]);
  }
}

INLINE void add_rows(const f *w, int o, const f *x, int n, f *out, int width) {
  int m = 0;
  for (int i = 0; i < n; i++) {
    if (x[i] == 0) continue;
    rows[m] = o + i * width;
    values[m++] = x[i];
  }
  add_scaled(w, m, out, width);
}

// g += v * d, for one row.
INLINE void add_row(f *g, const f *dout, f v, int width) {
  v128_t x = splat(v);
  int j = 0;
  for (; j + 3 < width; j += 4)
    wasm_v128_store(g + j, four(ADD(up(g + j), MUL(up(dout + j), x)), ADD(up(g + j + 2), MUL(up(dout + j + 2), x))));
  for (; j < width; j++) g[j] = (f)((d)g[j] + (d)dout[j] * v);
}

// Two rows of w times d. Each sum goes in order, as in JavaScript; the rows go side by side.
INLINE v128_t dots(const f *a, const f *b, const f *x, int width) {
  v128_t s = wasm_f64x2_splat(0);
  for (int j = 0; j < width; j++) {
    v128_t both = wasm_v128_load32_lane(b + j, wasm_v128_load32_zero(a + j), 1);
    s = ADD(s, MUL(wasm_f64x2_promote_low_f32x4(both), splat(x[j])));
  }
  return s;
}

INLINE void forward_h(const f *w, const int *at, const f *value, int n, const int *o, f *s, int H, int M) {
  f *h1 = s, *a2 = s + H, *h2 = s + 2 * H, *logits = s + 3 * H;
  for (int j = 0; j < H; j++) h1[j] = w[o[1] + j];
  for (int k = 0; k < n; k++) {
    rows[k] = o[0] + at[k] * H;
    values[k] = value[k];
  }
  add_scaled(w, n, h1, H);
  for (int j = 0; j < H; j++)
    if (h1[j] < 0) h1[j] = 0;
  for (int j = 0; j < H; j++) a2[j] = w[o[3] + j];
  add_rows(w, o[2], h1, H, a2, H);
  for (int j = 0; j < H; j++) h2[j] = (f)((d)h1[j] + (d)(a2[j] > 0 ? a2[j] : 0));
  for (int a = 0; a < M; a++) logits[a] = w[o[5] + a];
  add_rows(w, o[4], h2, H, logits, M);
}

INLINE void backward_h(const f *w, f *g, const int *at, const f *value, int n, const int *o, f *s, int H, int M) {
  f *h1 = s, *a2 = s + H, *h2 = s + 2 * H, *dl = s + 3 * H + M, *d1 = dl + M, *d2 = d1 + H;
  for (int a = 0; a < M; a++) g[o[5] + a] = (f)((d)g[o[5] + a] + dl[a]);
  for (int i = 0; i < H; i++)
    if (h2[i] != 0) add_row(g + o[4] + i * M, dl, h2[i], M);
  for (int i = 0; i < H; i += 2)
    wasm_v128_store64_lane(d2 + i, wasm_f32x4_demote_f64x2_zero(dots(w + o[4] + i * M, w + o[4] + (i + 1) * M, dl, M)), 0);
  for (int j = 0; j < H; j++) {
    d1[j] = d2[j]; // the skip from h1 to h2
    if (a2[j] <= 0) d2[j] = 0;
    g[o[3] + j] = (f)((d)g[o[3] + j] + d2[j]);
  }
  for (int i = 0; i < H; i += 2) {
    const f *row = w + o[2] + i * H;
    v128_t sum = h1[i] > 0 || h1[i + 1] > 0 ? dots(row, row + H, d2, H) : wasm_f64x2_splat(0);
    d lanes[2] = {wasm_f64x2_extract_lane(sum, 0), wasm_f64x2_extract_lane(sum, 1)};
    for (int k = 0; k < 2; k++) {
      if (h1[i + k] <= 0) {
        d1[i + k] = 0;
        continue;
      }
      add_row(g + o[2] + (i + k) * H, d2, h1[i + k], H);
      d1[i + k] = (f)((d)d1[i + k] + lanes[k]);
    }
  }
  for (int j = 0; j < H; j++) g[o[1] + j] = (f)((d)g[o[1] + j] + d1[j]);
  for (int k = 0; k < n; k++) add_row(g + o[0] + at[k] * H, d1, value[k], H);
}

// o: where w1, b1, w2, b2, wp and bp start. s: h1, a2, h2, logits, dlogits, d1, d2.
// 32 is the team nets' width: written out so that its loops unroll.
EXPORT("forward")
void forward(const f *w, const int *at, const f *value, int n, const int *o, f *s, int H, int M) {
  if (H == 32 && M == 10) forward_h(w, at, value, n, o, s, 32, 10);
  else forward_h(w, at, value, n, o, s, H, M);
}

EXPORT("backward")
void backward(const f *w, f *g, const int *at, const f *value, int n, const int *o, f *s, int H, int M) {
  if (H == 32 && M == 10) backward_h(w, g, at, value, n, o, s, 32, 10);
  else backward_h(w, g, at, value, n, o, s, H, M);
}
