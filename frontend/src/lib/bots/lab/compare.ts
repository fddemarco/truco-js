/**
 * Several candidates on the same fresh deals, against the pool they trained on and against
 * bots held out of it (`pnpm lab compare a,b,c`): the pool says who is stronger, the held-out
 * bots say whether that carries over to rivals never met.
 */

import { evaluate } from "@games/lab/eval";
import type { Pool } from "@games/lab/pool";
import type { BotSpec } from "../bots/bot.ts";
import { nameOf } from "./catalog.ts";

/** Saved bots no `deep` run trains against: hunters of past champions, past policies. */
export const HELD_OUT = [
  "hunter-falta-lover-clutch-1",
  "hunter-falta-lover-clutch-2",
  "hunter-improve-1",
  "hunter-improve-2",
  "hunter-versus",
  "hunter-straight",
  "threshold-tuned-1",
  "smart-tuned-1",
  "trap-champ",
  "rl-a2c-ft",
  "rl-pfsp",
  "es-pfsp",
  "rl-versus-10-clutch",
  "rl-league",
];

const pct = (x: number) => (x * 50).toFixed(1);

export async function compare(
  cands: BotSpec[],
  base: BotSpec,
  pool: BotSpec[],
  heldOut: BotSpec[],
  units: number,
  seed: number,
  workers: Pool,
  log: (row: string) => void = () => {},
): Promise<string> {
  const lines = [
    `${units.toLocaleString("en")} duplicate match pairs per opponent, seed ${seed}. Pool: ${pool.length} bots; held out: ${heldOut.map(nameOf).join(", ")}.`,
    "",
    `| Bot | Pool | vs ${nameOf(base)} | Held out | vs ${nameOf(base)} | Worst held out | Against ${nameOf(base)} | p95 ms |`,
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  const o = { metric: "match", seed, target: 30, ladder: [units], minEffect: 0 };
  for (const cand of cands) {
    const others = (from: BotSpec[]) => from.filter((b) => nameOf(b) !== nameOf(cand));
    const a = await evaluate({ ...o, cand, base, pool: others(pool) }, workers);
    const b = await evaluate({ ...o, cand, base, pool: others(heldOut) }, workers);
    const h = await evaluate({ ...o, cand, pool: [base] }, workers);
    const worst = b.rows.reduce((x, y) => (y.cand.mean < x.cand.mean ? y : x));
    const diff = (r: typeof a) =>
      `${r.overall.diff!.mean >= 0 ? "+" : ""}${pct(r.overall.diff!.mean)}% +/- ${pct(r.overall.diff!.ci)}`;
    const rate = (mean: number) => `${pct(mean + 1)}%`;
    const row = `| ${nameOf(cand)} | ${rate(a.overall.cand.mean)} | ${diff(a)} | ${rate(b.overall.cand.mean)} | ${diff(b)} | ${worst.opp} ${rate(worst.cand.mean)} | ${rate(h.overall.cand.mean)} | ${a.ms.cand.p95.toFixed(3)} |`;
    lines.push(row);
    log(row);
  }
  return lines.join("\n");
}
