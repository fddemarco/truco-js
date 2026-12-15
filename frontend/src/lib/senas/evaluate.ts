/**
 * Measure detectors on recorded traces (experiment, `/lab/senas`; `pnpm senas eval` in Node).
 *
 * Each gesture in a trace is a candidate for its seña. A candidate is replayed with the señas
 * the camera reads well (RELIABLE) plus itself, as the table would run it, and measured by
 * events, like a player feels it:
 * - recall: the share of its prompts where it was read (held past HOLD_MS) while prompted;
 * - latency: from the prompt to the moment it counted;
 * - stolen: prompts read as another seña instead;
 * - false alarms: reads of it anywhere else (neutral faces, confounders, other gestures), per
 *   minute of those;
 * - AUC: how well its activation alone tells its frames from all others (1 perfect, 0.5 chance),
 *   whatever the threshold.
 *
 * Calibrated detectors are fitted on one repetition of the script and tested on the others, in
 * turn (with a single repetition, on itself, which flatters them: `inSample`).
 *
 * Pure: no camera, no DOM.
 */
import { fit, Pipeline, type DetectorKind, type DetectorState, type Made } from "./detectors.ts";
import { features, type Features } from "./features.ts";
import { GESTURES, isGesture, OFFICIAL, RELIABLE, type Binding, type Gesture } from "./gestures.ts";
import { isSena } from "./gestures.ts";
import { labelAt, type Segment, type Trace } from "./trace.ts";

export interface EvalOptions {
  kind: DetectorKind;
  /** Fit to the trace (cross-repetition) or use the defaults with a rolling baseline. */
  calibrated: boolean;
  smooth?: number;
  holdMs?: number;
  /** Only these candidates (default: every gesture in the traces). */
  candidates?: Gesture[];
}

export interface GestureResult {
  gesture: Gesture;
  prompts: number;
  hits: number;
  stolen: number;
  falseAlarms: number;
  /** Minutes of trace outside this gesture's prompts, over which false alarms are counted. */
  otherMinutes: number;
  latencies: number[];
  /** Where the false alarms happened: target -> count. */
  alarmsIn: Record<string, number>;
  /** Activations on its own frames and on everyone else's, for the AUC. */
  auc: number;
}

export interface EvalResult {
  options: EvalOptions;
  traces: number;
  inSample: boolean;
  results: GestureResult[];
}

/** The binding a candidate is tested in: the reliable señas plus itself. */
export function testBinding(g: Gesture): Binding {
  const binding: Binding = {};
  for (const s of RELIABLE) binding[s] = OFFICIAL[s];
  // An official gesture takes its own seña; an alternative stands for nose (any free one works:
  // results are kept by gesture).
  binding[isSena(g) ? g : "sena_12"] = g;
  return binding;
}

/** Area under the ROC curve: the chance a random positive scores above a random negative. */
export function auc(pos: number[], neg: number[]): number {
  if (!pos.length || !neg.length) return NaN;
  const all = [...pos.map((v) => ({ v, p: 1 })), ...neg.map((v) => ({ v, p: 0 }))].sort(
    (a, b) => a.v - b.v,
  );
  // Rank sum with ties averaged.
  let rankSum = 0;
  for (let i = 0; i < all.length;) {
    let j = i;
    while (j < all.length && all[j].v === all[i].v) j++;
    const rank = (i + j + 1) / 2;
    for (let k = i; k < j; k++) if (all[k].p) rankSum += rank;
    i = j;
  }
  return (rankSum - (pos.length * (pos.length + 1)) / 2) / (pos.length * neg.length);
}

interface Prepared {
  trace: Trace;
  feats: { t: number; f: Features | null; seg: Segment | null }[];
  reps: number[];
}

function prepare(trace: Trace): Prepared {
  const feats = trace.frames.map((fr) => ({
    t: fr.t,
    f: features(fr, trace.view, trace.mirror),
    seg: labelAt(trace, fr.t),
  }));
  const reps = [...new Set(trace.segments.map((s) => s.rep))].sort();
  return { trace, feats, reps };
}

/** Slack after a prompt ends during which a read still counts for it. */
const LATE_MS = 400;

/** The prompt a read started in (or just after), if any. */
function promptOf(segments: Segment[], m: Made): Segment | null {
  for (const s of segments) if (m.from >= s.from && m.from < s.to + LATE_MS) return s;
  return null;
}

/** Evaluate one detector on some traces, every candidate gesture. */
export function evaluate(traces: Trace[], options: EvalOptions): EvalResult {
  const prepared = traces.map(prepare);
  const inTraces = new Set(
    traces
      .flatMap((t) => t.segments.map((s) => s.target))
      .filter((x): x is Gesture => isGesture(x)),
  );
  const candidates = GESTURES.filter(
    (g) => inTraces.has(g) && (!options.candidates || options.candidates.includes(g)),
  );
  const acc = new Map<Gesture, GestureResult & { pos: number[]; neg: number[] }>();
  for (const g of candidates)
    acc.set(g, {
      gesture: g,
      prompts: 0,
      hits: 0,
      stolen: 0,
      falseAlarms: 0,
      otherMinutes: 0,
      latencies: [],
      alarmsIn: {},
      auc: NaN,
      pos: [],
      neg: [],
    });
  let inSample = false;

  for (const p of prepared) {
    // Folds: fit on one repetition, test on the rest. Uncalibrated: one fold, everything.
    const folds: { train: number | null; test: number[] }[] = !options.calibrated
      ? [{ train: null, test: p.reps }]
      : p.reps.length > 1
        ? p.reps.map((r) => ({ train: r, test: p.reps.filter((x) => x !== r) }))
        : [{ train: p.reps[0], test: p.reps }];
    if (options.calibrated && p.reps.length <= 1) inSample = true;

    for (const fold of folds) {
      let state: DetectorState = { kind: options.kind };
      if (fold.train !== null) {
        const frames = p.feats
          .filter((x) => x.f && x.seg && x.seg.rep === fold.train)
          .map((x) => ({ f: x.f!, label: x.seg!.target }));
        const gestures = [...inTraces];
        state = fit(options.kind, frames, gestures);
      }
      const testSegs = p.trace.segments.filter((s) => fold.test.includes(s.rep));
      const span = (s: Segment) => s.to - s.from;
      for (const g of candidates) {
        const r = acc.get(g)!;
        const pipe = new Pipeline(state, {
          binding: testBinding(g),
          view: p.trace.view,
          mirror: p.trace.mirror,
          smooth: options.smooth,
          holdMs: options.holdMs,
        });
        const made: Made[] = [];
        for (const x of p.feats) {
          const inTest = testSegs.some((s) => x.t >= s.from && x.t < s.to);
          if (!inTest) continue;
          const step = pipe.pushFeatures(x.t, x.f);
          if (step.made) made.push(step.made);
          if (x.seg && fold.test.includes(x.seg.rep) && step.act) {
            const a = step.act[g] ?? 0;
            if (x.seg.target === g) r.pos.push(a);
            else r.neg.push(a);
          }
        }
        const last = pipe.pushFeatures(Infinity, null).made;
        if (last) made.push({ ...last, to: last.from + last.durationMs });

        const mine = testSegs.filter((s) => s.target === g);
        r.prompts += mine.length;
        r.otherMinutes +=
          testSegs.filter((s) => s.target !== g).reduce((sum, s) => sum + span(s), 0) / 60000;
        for (const s of mine) {
          const reads = made.filter((m) => promptOf([s], m));
          const hit = reads.find((m) => m.gesture === g);
          if (hit) {
            r.hits++;
            r.latencies.push(hit.from - s.from);
          } else if (reads.length) r.stolen++;
        }
        for (const m of made) {
          if (m.gesture !== g) continue;
          const s = promptOf(testSegs, m);
          if (s && s.target === g) continue;
          r.falseAlarms++;
          const where = s?.target ?? "between";
          r.alarmsIn[where] = (r.alarmsIn[where] ?? 0) + 1;
        }
      }
    }
  }
  const results = candidates.map((g) => {
    const { pos, neg, ...r } = acc.get(g)!;
    return { ...r, auc: auc(pos, neg) };
  });
  return { options, traces: traces.length, inSample, results };
}

const pct = (x: number) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : "–");
const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[s.length >> 1];
};

/** A result as a Markdown table (the notebook's and the CLI's format). */
export function resultTable(r: EvalResult): string {
  const head =
    "| gesture | recall | stolen | false alarms/min | median latency | AUC | alarms in |";
  const rule = "|---|---|---|---|---|---|---|";
  const rows = r.results.map((g) => {
    const fam = g.otherMinutes > 0 ? (g.falseAlarms / g.otherMinutes).toFixed(2) : "–";
    const lat = median(g.latencies);
    const top = Object.entries(g.alarmsIn)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, n]) => `${k} ${n}`)
      .join(", ");
    return `| ${g.gesture} | ${g.hits}/${g.prompts} (${pct(g.prompts ? g.hits / g.prompts : NaN)}) | ${g.stolen} | ${fam} | ${Number.isFinite(lat) ? `${Math.round(lat)} ms` : "–"} | ${Number.isFinite(g.auc) ? g.auc.toFixed(3) : "–"} | ${top || "–"} |`;
  });
  return [head, rule, ...rows].join("\n");
}

/** A one-line name for a result's options. */
export function optionsLabel(o: EvalOptions): string {
  return `${o.kind}, ${o.calibrated ? "calibrated" : "uncalibrated"}, smooth ${o.smooth ?? 0}, hold ${o.holdMs ?? 250} ms`;
}
