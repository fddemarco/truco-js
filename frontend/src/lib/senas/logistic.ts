/**
 * A small softmax (multinomial logistic) regression, trained on one player's recording: the
 * learned seña detector. Plain arrays so a model is JSON (kept in localStorage).
 *
 * Pure: no camera, no DOM.
 */

export interface LogisticModel {
  /** Input names, in the order of `w`'s columns. */
  inputs: string[];
  /** Output classes, in the order of `w`'s rows. */
  classes: string[];
  /** Per input: subtracted, then divided by `scale`. */
  center: number[];
  scale: number[];
  w: number[][];
  b: number[];
}

export interface Example {
  x: Record<string, number>;
  y: string;
}

/** Inputs are clamped to this many standard deviations, so one wild frame can't dominate. */
const CLAMP = 6;

function vector(m: Pick<LogisticModel, "inputs" | "center" | "scale">, x: Record<string, number>) {
  return m.inputs.map((k, i) => {
    const v = ((x[k] ?? m.center[i]) - m.center[i]) / m.scale[i];
    return Math.max(-CLAMP, Math.min(CLAMP, v));
  });
}

function softmax(z: number[]): number[] {
  const max = Math.max(...z);
  const e = z.map((v) => Math.exp(v - max));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

/** Each class's probability for one input. */
export function predict(m: LogisticModel, x: Record<string, number>): Record<string, number> {
  const v = vector(m, x);
  const z = m.classes.map((_, c) => m.b[c] + m.w[c].reduce((s, wi, i) => s + wi * v[i], 0));
  const p = softmax(z);
  return Object.fromEntries(m.classes.map((c, i) => [c, p[i]]));
}

/**
 * Fit by full-batch gradient descent with an L2 penalty. Classes are weighted to count the same
 * (a recording has far more neutral frames than frames of one seña). `center` defaults to the
 * inputs' mean; pass the neutral face's medians to measure everything from the neutral face.
 */
export function train(
  examples: Example[],
  opts: {
    inputs?: string[];
    classes?: string[];
    center?: Record<string, number>;
    l2?: number;
    iterations?: number;
    rate?: number;
  } = {},
): LogisticModel {
  const inputs = opts.inputs ?? [...new Set(examples.flatMap((e) => Object.keys(e.x)))].sort();
  const classes = opts.classes ?? [...new Set(examples.map((e) => e.y))].sort();
  const n = examples.length;
  const mean = inputs.map((k) => examples.reduce((s, e) => s + (e.x[k] ?? 0), 0) / Math.max(1, n));
  const center = inputs.map((k, i) => opts.center?.[k] ?? mean[i]);
  const scale = inputs.map((k, i) => {
    const v =
      examples.reduce((s, e) => s + ((e.x[k] ?? mean[i]) - mean[i]) ** 2, 0) / Math.max(1, n);
    return Math.max(Math.sqrt(v), 1e-4);
  });
  const model: LogisticModel = {
    inputs,
    classes,
    center,
    scale,
    w: classes.map(() => inputs.map(() => 0)),
    b: classes.map(() => 0),
  };
  const xs = examples.map((e) => vector(model, e.x));
  const ys = examples.map((e) => classes.indexOf(e.y));
  const counts = classes.map((_, c) => ys.filter((y) => y === c).length);
  const weight = ys.map((y) => (y < 0 ? 0 : n / (classes.length * counts[y])));
  const l2 = opts.l2 ?? 1e-3;
  const rate = opts.rate ?? 0.5;
  const iterations = opts.iterations ?? 300;
  const d = inputs.length;
  for (let it = 0; it < iterations; it++) {
    const gw = classes.map(() => new Float64Array(d));
    const gb = new Float64Array(classes.length);
    for (let j = 0; j < n; j++) {
      if (!weight[j]) continue;
      const x = xs[j];
      const z = classes.map(
        (_, c) => model.b[c] + model.w[c].reduce((s, wi, i) => s + wi * x[i], 0),
      );
      const p = softmax(z);
      for (let c = 0; c < classes.length; c++) {
        const g = weight[j] * (p[c] - (ys[j] === c ? 1 : 0));
        gb[c] += g;
        const row = gw[c];
        for (let i = 0; i < d; i++) row[i] += g * x[i];
      }
    }
    for (let c = 0; c < classes.length; c++) {
      model.b[c] -= (rate * gb[c]) / n;
      for (let i = 0; i < d; i++) model.w[c][i] -= rate * (gw[c][i] / n + l2 * model.w[c][i]);
    }
  }
  return model;
}
