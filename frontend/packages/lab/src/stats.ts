/** The only statistics the lab uses: a mean with +/- 1.96 standard errors. */

export type Estimate = { mean: number; ci: number; n: number };

export function estimate(xs: ArrayLike<number>): Estimate {
  const n = xs.length;
  if (n === 0) return { mean: 0, ci: 0, n };
  let sum = 0;
  for (let i = 0; i < n; i++) sum += xs[i];
  const mean = sum / n;
  let ss = 0;
  for (let i = 0; i < n; i++) ss += (xs[i] - mean) ** 2;
  const sd = n > 1 ? Math.sqrt(ss / (n - 1)) : 0;
  return { mean, ci: (1.96 * sd) / Math.sqrt(n), n };
}

/** Element-wise a - b. */
export function diff(a: ArrayLike<number>, b: ArrayLike<number>): Float64Array {
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] - b[i];
  return out;
}

/** Element-wise mean of equally long series. */
export function meanOf(series: ArrayLike<number>[]): Float64Array {
  const out = new Float64Array(series[0]?.length ?? 0);
  for (const s of series) for (let i = 0; i < out.length; i++) out[i] += s[i] / series.length;
  return out;
}

/** CI excludes 0. */
export function clear(e: Estimate): boolean {
  return Math.abs(e.mean) > e.ci;
}

export function percentile(xs: number[], p: number): number {
  if (xs.length === 0) return 0;
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}
