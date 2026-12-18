/**
 * Evaluation: a candidate (and optionally a baseline, the bot to beat) against a fixed pool,
 * on duplicate units with the same seeds, so the two are paired. The run climbs a ladder of
 * unit counts and stops at the first step where the paired difference is clear of 0, or so
 * precise that whatever is left is smaller than `minEffect`.
 */

import type { LabGame, Spec } from "./game.ts";
import type { Pool } from "./pool.ts";
import type { Result, Task } from "./runner.ts";
import { clear, diff, estimate, meanOf, percentile, type Estimate } from "./stats.ts";

export type EvalOptions = {
  cand: Spec;
  base?: Spec;
  pool: Spec[];
  metric: string;
  seed: number;
  target: number;
  ladder: number[];
  minEffect: number;
};

export type Side = { values: Float64Array[]; total: number; count: number; samples: number[] };
export type Row = { opp: string; cand: Estimate; base?: Estimate; diff?: Estimate };
export type Report = {
  options: EvalOptions;
  units: number;
  rows: Row[];
  overall: Row;
  ms: { cand: Timing; base?: Timing };
  seconds: number;
  stopped: "clear" | "precise" | "ladder";
};
type Timing = { mean: number; p50: number; p95: number };

export const DEFAULT_LADDER = [2_000, 10_000, 50_000, 200_000];

export async function evaluate(
  o: EvalOptions,
  pool: Pool,
  onStep?: (r: Report) => void,
): Promise<Report> {
  if (!(o.metric in pool.game.metrics)) throw new Error(`no metric ${o.metric}`);
  const start = performance.now();
  const sides = [o.cand, ...(o.base ? [o.base] : [])];
  const acc: Side[] = sides.map(() => ({
    values: o.pool.map(() => new Float64Array(0)),
    total: 0,
    count: 0,
    samples: [],
  }));
  let done = 0;
  let report: Report | undefined;
  for (const units of o.ladder) {
    if (units <= done) continue;
    const tasks: Task[] = [];
    const where: [side: number, opp: number][] = [];
    const chunk = Math.max(50, Math.ceil((units - done) / (pool.size * 4)));
    for (let s = 0; s < sides.length; s++) {
      for (let p = 0; p < o.pool.length; p++) {
        for (let from = done; from < units; from += chunk) {
          tasks.push({
            metric: o.metric,
            seed: o.seed,
            from,
            to: Math.min(units, from + chunk),
            target: o.target,
            me: sides[s],
            opp: o.pool[p],
          });
          where.push([s, p]);
        }
      }
    }
    const results = await pool.run(tasks);
    merge(acc, results, where);
    done = units;
    report = summarize(pool.game, o, acc, done, (performance.now() - start) / 1000);
    const key = report.overall.diff ?? report.overall.cand;
    if (clear(key)) report.stopped = "clear";
    else if (key.ci < o.minEffect) report.stopped = "precise";
    onStep?.(report);
    if (report.stopped !== "ladder") break;
  }
  return report!;
}

function merge(acc: Side[], results: Result[], where: [number, number][]): void {
  for (let i = 0; i < results.length; i++) {
    const [s, p] = where[i];
    const r = results[i];
    const old = acc[s].values[p];
    const grown = new Float64Array(old.length + r.values.length);
    grown.set(old);
    grown.set(r.values, old.length);
    acc[s].values[p] = grown;
    acc[s].total += r.total;
    acc[s].count += r.count;
    for (const x of r.samples) acc[s].samples.push(x);
  }
}

function summarize(
  game: LabGame,
  o: EvalOptions,
  acc: Side[],
  units: number,
  seconds: number,
): Report {
  const [c, b] = acc;
  const rows: Row[] = o.pool.map((opp, p) => row(game.name(opp), c.values[p], b?.values[p]));
  const overall = row("pool", meanOf(c.values), b && meanOf(b.values));
  rows.sort((x, y) => x.cand.mean - y.cand.mean); // weakest matchup first
  return {
    options: o,
    units,
    rows,
    overall,
    ms: { cand: timing(c), base: b && timing(b) },
    seconds,
    stopped: "ladder",
  };
}

function row(opp: string, cand: Float64Array, base?: Float64Array): Row {
  return {
    opp,
    cand: estimate(cand),
    base: base && estimate(base),
    diff: base && estimate(diff(cand, base)),
  };
}

function timing(s: Side): Timing {
  return {
    mean: s.count ? s.total / s.count : 0,
    p50: percentile(s.samples, 0.5),
    p95: percentile(s.samples, 0.95),
  };
}

/** The report as markdown: the verdict line, then every opponent, weakest first. */
export function format(r: Report, game: LabGame): string {
  const o = r.options;
  const info = game.metrics[o.metric];
  const partido = info.kind === "win";
  // Win values are +1 a win, -1 a loss: show a win rate. Points are shown as they are.
  const show = (e: Estimate | undefined, signed = false) => {
    if (!e) return "";
    const [m, ci] = partido
      ? [signed ? e.mean * 50 : (e.mean + 1) * 50, e.ci * 50]
      : [e.mean, e.ci];
    const sign = signed && m > 0 ? "+" : "";
    return partido
      ? `${sign}${m.toFixed(1)}% +/- ${ci.toFixed(1)}`
      : `${sign}${m.toFixed(3)} +/- ${ci.toFixed(3)}`;
  };
  const unit = info.label;
  const cand = game.name(o.cand);
  const base = o.base && game.name(o.base);
  const lines: string[] = [];
  const head = r.overall.diff ?? r.overall.cand;
  const verdict = clear(head)
    ? head.mean > 0
      ? "better"
      : "worse"
    : r.stopped === "precise"
      ? `no difference larger than ${o.minEffect}`
      : "inconclusive";
  lines.push(
    base
      ? `**${cand} vs ${base}: ${show(r.overall.diff, true)} (${verdict})**, ${unit}, paired over the pool`
      : `**${cand}: ${show(r.overall.cand)} ${unit} against the pool (${verdict})**`,
  );
  lines.push("");
  lines.push(
    `${r.units.toLocaleString("en")} duplicate ${o.metric} ${game.rotations === 2 ? "pairs" : "units"} per opponent, seed ${o.seed}, ` +
      `target ${o.target}, ${r.seconds.toFixed(1)} s. ` +
      `ms per decision: ${cand} ${ms(r.ms.cand)}` +
      (r.ms.base ? `; ${base} ${ms(r.ms.base)}` : "") +
      ".",
  );
  lines.push("");
  lines.push(base ? `| Opponent | ${cand} | ${base} | Difference |` : `| Opponent | ${cand} |`);
  lines.push(base ? "| --- | --- | --- | --- |" : "| --- | --- |");
  for (const x of [...r.rows, r.overall]) {
    lines.push(
      base
        ? `| ${x.opp} | ${show(x.cand)} | ${show(x.base)} | ${show(x.diff, true)} |`
        : `| ${x.opp} | ${show(x.cand)} |`,
    );
  }
  return lines.join("\n");
}

function ms(t: Timing): string {
  return `mean ${t.mean.toFixed(4)}, p50 ${t.p50.toFixed(4)}, p95 ${t.p95.toFixed(4)}`;
}
