/**
 * How well a bot hedges (`pnpm lab hedge a,b,c`): not how much it wins on average but how
 * little it suffers against the rivals that suit it worst. Every bot plays the same deals
 * against the same rivals, and each rival has a best answer among them. Reported per bot:
 *
 * - worst quarter: its mean win rate over the quarter of the rivals it does worst against;
 * - regret: how far it stays behind the best answer to each rival, on average and at worst.
 *   A bandit's arms belong in the list: regret then says how far it is from having known
 *   which arm to play.
 */

import type { Pool } from "@juegos/lab/pool";
import { estimate, meanOf } from "@juegos/lab/stats";
import type { BotSpec } from "../bots/bot.ts";
import { nameOf } from "./catalog.ts";

export type Hedge = {
  name: string;
  mean: number;
  ci: number;
  worstQuarter: number;
  worst: { rival: string; rate: number };
  regret: number;
  worstRegret: { rival: string; regret: number };
};

const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;

/** The figures from each bot's win rate (0 to 1) against each rival. */
export function hedges(names: string[], rivals: string[], rates: number[][]): Omit<Hedge, "ci">[] {
  const best = rivals.map((_, j) => Math.max(...rates.map((r) => r[j])));
  return rates.map((row, i) => {
    const order = row.map((_, j) => j).sort((a, b) => row[a] - row[b]);
    const regret = row.map((x, j) => best[j] - x);
    const most = regret.indexOf(Math.max(...regret));
    return {
      name: names[i],
      mean: mean(row),
      worstQuarter: mean(order.slice(0, Math.ceil(row.length / 4)).map((j) => row[j])),
      worst: { rival: rivals[order[0]], rate: row[order[0]] },
      regret: mean(regret),
      worstRegret: { rival: rivals[most], regret: regret[most] },
    };
  });
}

/** Plays `bots` against `rivals`, `units` duplicate partido pairs each. */
export async function hedge(
  bots: BotSpec[],
  rivals: BotSpec[],
  units: number,
  seed: number,
  workers: Pool,
): Promise<{ rows: Hedge[]; rates: number[][] }> {
  const chunk = 100;
  const tasks = bots.flatMap((me) =>
    rivals.flatMap((opp) =>
      Array.from({ length: Math.ceil(units / chunk) }, (_, k) => ({
        metric: "partido",
        seed,
        from: k * chunk,
        to: Math.min(units, (k + 1) * chunk),
        target: 30,
        me,
        opp,
      })),
    ),
  );
  const results = await workers.run(tasks);
  const per = Math.ceil(units / chunk);
  // values[bot][rival]: +1 a win, -1 a loss, averaged over the pair.
  const values = bots.map((_, i) =>
    rivals.map((_, j) => {
      const at = (i * rivals.length + j) * per;
      return results.slice(at, at + per).flatMap((r) => [...r.values]);
    }),
  );
  const rates = values.map((row) => row.map((v) => (mean(v) + 1) / 2));
  const rows = hedges(bots.map(nameOf), rivals.map(nameOf), rates).map((h, i) => ({
    ...h,
    ci: estimate(meanOf(values[i])).ci / 2,
  }));
  return { rows, rates };
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;

export function format(rows: Hedge[]): string {
  return [
    "| Bot | Mean | Worst quarter | Worst rival | Regret | Worst regret |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows.map(
      (r) =>
        `| ${r.name} | ${pct(r.mean)} +/- ${(100 * r.ci).toFixed(1)} | ${pct(r.worstQuarter)} | ${r.worst.rival} ${pct(r.worst.rate)} | ${pct(r.regret)} | ${r.worstRegret.rival} ${pct(r.worstRegret.regret)} |`,
    ),
  ].join("\n");
}
