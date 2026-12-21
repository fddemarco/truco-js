/**
 * The self-improving loop: `pnpm lab improve`. Each cycle
 *
 * 1. finds the champion's costliest decisions (`leaks.ts`);
 * 2. trains a candidate from the champion's weights, rewarding each decision by what it is
 *    worth (`replay` in `rl.ts`), always at those situations, against the pool and the champion;
 * 3. evaluates it against the champion on deals neither has seen (a seed per cycle), over the
 *    same pool;
 * 4. if it wins, plays both against the saved exploiters (bots trained only to beat an earlier
 *    champion) and promotes the candidate only if the one that beats it most wins no more than
 *    the one that beats the champion most. Nothing trains against them: a candidate that did
 *    beat those four and lost to nearly everyone else (note 0096).
 *
 * No exploiter is trained here: that was most of a cycle's time (ADR 0009). A hole of the
 * candidate's own goes unseen (note 0097), so an exploiter trained by hand joins `EXPLOITERS`.
 *
 * Every cycle is a note in the notebook, with its hypothesis written before the run.
 */

import { evaluate, type Report, type Row } from "@juegos/lab/eval";
import type { Pool } from "@juegos/lab/pool";
import type { BotSpec } from "../bots/bot.ts";
import { Net } from "../bots/rl.ts";
import { nameOf } from "./catalog.ts";
import type { Leaks } from "./leaks.ts";
import { CrewTrainer, type Crew } from "./crew.ts";

export type ImproveOptions = {
  /** Trained and evaluated against, but for the `slow` ones: a bot that takes milliseconds a move
   * holds up every partido of the training. */
  pool: BotSpec[];
  slow: string[];
  /** Never trained against, only tested. */
  exploiters: BotSpec[];
  /** Updates of `batch` partidos. */
  updates: number;
  batch: number;
  /** Manos to find the leaks in, and to measure the chances of the partido. */
  leakManos: number;
  chanceManos: number;
  /** Duplicate partido pairs per opponent, growing until the difference is clear. */
  ladder: number[];
  exploiterPairs: number;
  /** Leaks to focus on, costliest first. */
  focus: number;
  seed: number;
};

export type Cycle = {
  leaks: Leaks;
  candidate: BotSpec;
  report: Report;
  /** The best exploiter's win rate (0-1) against the candidate and against the champion. */
  exploited: { candidate: number; champion: number; margin: number } | null;
  promote: boolean;
  why: string;
};

/** The win rate of the opponent that beats this side of a report most. */
function worst(rows: Row[], side: "cand" | "base"): { rate: number; ci: number } {
  let found = { rate: 0, ci: 0 };
  for (const row of rows) {
    const { mean, ci } = row[side]!;
    const rate = (1 - mean) / 2;
    if (rate > found.rate) found = { rate, ci: ci / 2 };
  }
  return found;
}

/** One cycle from `champion` (an rl bot). */
export async function cycle(
  champion: BotSpec,
  o: ImproveOptions,
  name: string,
  workers: Pool,
  crew: Crew,
  log: (line: string) => void = () => {},
): Promise<Cycle> {
  const pool = o.pool.filter((b) => nameOf(b) !== nameOf(champion) && !o.slow.includes(nameOf(b)));
  // The chances against each rival: a favourite shouldn't bet like an equal.
  const [W, ...versus] = await crew.chances(champion, [undefined, ...pool], o.chanceManos, o.seed);
  const leaks = await crew.leaks(champion, pool, versus, { manos: o.leakManos, seed: o.seed + 1 });
  const costly = leaks.leaks.filter((l) => l.loss > 0).slice(0, o.focus);
  log(`leaks: ${costly.length} situations to focus on`);

  const hidden = Number(champion.params?.hidden ?? 32);
  const t = await CrewTrainer.start(
    {
      hidden,
      batch: o.batch,
      updates: 1,
      lr: 0.005,
      entropy: 0.01,
      seed: o.seed + 2,
      pool: [...pool, champion],
      selfShare: 0.1,
      leagueShare: 0,
      partidos: true,
      memory: true,
      pfsp: 3,
      ema: 0.98,
      magnet: 0.5,
      credit: 0.5,
      replay: 4,
      replayShare: 0.5,
      focus: new Set(costly.map((l) => l.key)),
    },
    crew,
    Net.parse(hidden, String(champion.params?.weights)),
  );
  await t.rivals(W, versus);
  for (let u = 1; u <= o.updates; u++) {
    // The chances against each rival change as it learns to beat it.
    if (u > 1 && u % 150 === 1)
      await t.rivals(W, await crew.chances(t.spec(name), pool, o.chanceManos, o.seed));
    await t.update();
    if (u % 100 === 0) log(`trained ${u} of ${o.updates} updates`);
  }
  // The candidate keeps the champion's own switches (clutch).
  const trained = t.spec(name);
  const candidate = { ...trained, params: { ...champion.params, ...trained.params } };
  const report = await evaluate(
    {
      cand: candidate,
      base: champion,
      pool,
      metric: "partido",
      seed: o.seed + 3,
      target: 30,
      ladder: o.ladder,
      minEffect: 0.004,
    },
    workers,
  );
  const diff = report.overall.diff!;
  const gain = `${(diff.mean * 50).toFixed(1)}% +/- ${(diff.ci * 50).toFixed(1)} over the pool`;
  log(`candidate: ${gain}`);
  const done = { leaks, candidate, report };
  if (diff.mean - diff.ci <= 0)
    return { ...done, exploited: null, promote: false, why: `not better: ${gain}` };

  const { rows } = await evaluate(
    {
      cand: candidate,
      base: champion,
      pool: o.exploiters,
      metric: "partido",
      seed: o.seed + 4,
      target: 30,
      ladder: [o.exploiterPairs],
      minEffect: 0,
    },
    workers,
  );
  const a = worst(rows, "cand");
  const b = worst(rows, "base");
  const margin = Math.hypot(a.ci, b.ci);
  const safe = a.rate <= b.rate + margin;
  const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
  const tested = `the best saved exploiter wins ${pct(a.rate)} against it, ${pct(b.rate)} against the champion`;
  log(tested);
  return {
    ...done,
    exploited: { candidate: a.rate, champion: b.rate, margin },
    promote: safe,
    why: `${safe ? "better and no easier to exploit" : "better but easier to exploit"}: ${gain}; ${tested}`,
  };
}
