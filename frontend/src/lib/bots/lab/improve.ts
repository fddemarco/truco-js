/**
 * The self-improving loop: `pnpm lab improve`. Each cycle
 *
 * 1. finds the champion's costliest decisions (`leaks.ts`);
 * 2. trains a candidate from the champion's weights, rewarding each decision by what it is
 *    worth (`replay` in `rl.ts`), always at those situations, against the pool, the champion
 *    and the hunters of earlier cycles;
 * 3. evaluates it against the champion on deals neither has seen (a seed per cycle), over the
 *    pool without the hunters;
 * 4. if it wins, trains hunters against it and against the champion, alike, and promotes the
 *    candidate only if its best hunter wins no more. One hunter can miss a hole another finds
 *    (notes 0071, 0090), so there are several, and every earlier hunter is tried too. Whatever happens, the hunters join the pool,
 *    so the next candidate has met whoever beats this one best.
 *
 * Every cycle is a note in the notebook, with its hypothesis written before the run.
 */

import { evaluate, type Report } from "@juegos/lab/eval";
import type { Pool } from "@juegos/lab/pool";
import type { BotSpec } from "../bots/bot.ts";
import { Net } from "../bots/rl.ts";
import { nameOf } from "./catalog.ts";
import { findLeaks, type Leaks } from "./leaks.ts";
import { partidoChances, Trainer } from "./rl.ts";

export type ImproveOptions = {
  /** Trained and evaluated against, but for the `slow` ones: a bot that takes milliseconds a move
   * holds up every partido of the training. */
  pool: BotSpec[];
  slow: string[];
  /** Updates of `batch` partidos for the candidate and for each hunter. */
  updates: number;
  hunterUpdates: number;
  batch: number;
  /** Manos to find the leaks in, and to measure the chances of the partido. */
  leakManos: number;
  chanceManos: number;
  /** Duplicate partido pairs per opponent, growing until the difference is clear. */
  ladder: number[];
  hunterPairs: number;
  /** Hunters trained against each of the two, each from its own seed. */
  huntersEach: number;
  /** Leaks to focus on, costliest first. */
  focus: number;
  seed: number;
};

export type Cycle = {
  leaks: Leaks;
  candidate: BotSpec;
  report: Report;
  /** Win rates (0-1) of the hunters against the candidate and against the champion. */
  hunted: { candidate: number; champion: number; margin: number } | null;
  hunters: BotSpec[];
  promote: boolean;
  why: string;
};

function trainFrom(spec: BotSpec, seed: number, o: Partial<Trainer["o"]>): Trainer {
  const hidden = Number(spec.params?.hidden ?? 32);
  const net = Net.parse(hidden, String(spec.params?.weights));
  return new Trainer(
    {
      hidden,
      batch: 400,
      updates: 1,
      lr: 0.005,
      entropy: 0.01,
      seed,
      pool: [],
      selfShare: 0.1,
      leagueShare: 0,
      partidos: true,
      memory: true,
      pfsp: 3,
      ema: 0.98,
      ...o,
    },
    net,
  );
}

/** Hunters: nets trained against `target` alone. */
function trainHunters(target: BotSpec, name: string, o: ImproveOptions, seed: number): BotSpec[] {
  return Array.from({ length: o.huntersEach }, (_, i) => {
    const t = trainFrom(target, seed + i, {
      pool: [target],
      batch: o.batch,
      lr: 0.003,
      selfShare: 0,
      pfsp: 0,
    });
    for (let u = 0; u < o.hunterUpdates; u++) t.update();
    return t.spec(`${name}-${i + 1}`);
  });
}

/** The win rate against `target` of the hunter that beats it most. */
async function worst(
  target: BotSpec,
  hunters: BotSpec[],
  o: ImproveOptions,
  seed: number,
  workers: Pool,
): Promise<{ rate: number; ci: number }> {
  let found = { rate: 0, ci: 0 };
  for (const cand of hunters) {
    const r = await evaluate(
      {
        cand,
        pool: [target],
        metric: "partido",
        seed,
        target: 30,
        ladder: [o.hunterPairs],
        minEffect: 0,
      },
      workers,
    );
    const { mean, ci } = r.overall.cand;
    if ((mean + 1) / 2 > found.rate) found = { rate: (mean + 1) / 2, ci: ci / 2 };
  }
  return found;
}

/** One cycle from `champion` (an rl bot), with the earlier cycles' hunters in the pool. */
export async function cycle(
  champion: BotSpec,
  hunters: BotSpec[],
  o: ImproveOptions,
  name: string,
  workers: Pool,
  log: (line: string) => void = () => {},
): Promise<Cycle> {
  const pool = [...o.pool, ...hunters].filter(
    (b) => nameOf(b) !== nameOf(champion) && !o.slow.includes(nameOf(b)),
  );
  // The chances against each rival: a favourite shouldn't bet like an equal.
  const versus = pool.map((b) => partidoChances(champion, o.chanceManos, o.seed, b));
  const leaks = findLeaks(champion, pool, versus, { manos: o.leakManos, seed: o.seed + 1 });
  const costly = leaks.leaks.filter((l) => l.loss > 0).slice(0, o.focus);
  log(`leaks: ${costly.length} situations to focus on`);

  const t = trainFrom(champion, o.seed + 2, {
    pool: [...pool, champion],
    batch: o.batch,
    magnet: 0.5,
    credit: 0.5,
    replay: 4,
    replayShare: 0.5,
    focus: new Set(costly.map((l) => l.key)),
  });
  t.W = partidoChances(champion, o.chanceManos, o.seed);
  t.poolW = versus;
  for (let u = 1; u <= o.updates; u++) {
    // The chances against each rival change as it learns to beat it.
    if (u > 1 && u % 150 === 1)
      t.poolW = pool.map((b) => partidoChances(t.spec(name), o.chanceManos, o.seed, b));
    t.update();
    if (u % 100 === 0) log(`trained ${u} of ${o.updates} updates`);
  }
  // The candidate keeps the champion's own switches (clutch).
  const trained = t.spec(name);
  const candidate = { ...trained, params: { ...champion.params, ...trained.params } };
  const report = await evaluate(
    {
      cand: candidate,
      base: champion,
      // Not the hunters it just trained against: beating those would hide a loss to the rest
      // (note 0096). They count in the exploitability check below.
      pool: pool.filter((b) => !hunters.includes(b)),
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
    return { ...done, hunted: null, hunters: [], promote: false, why: `not better: ${gain}` };

  // Every hunter is tried on both, whichever it was trained against, and the earlier ones too.
  const fresh = [
    ...trainHunters(candidate, `${name}-hunter`, o, o.seed + 10),
    ...trainHunters(champion, `${name}-champion-hunter`, o, o.seed + 10),
  ];
  const all = [...hunters, ...fresh];
  const a = await worst(candidate, all, o, o.seed + 4, workers);
  const b = await worst(champion, all, o, o.seed + 4, workers);
  const margin = Math.hypot(a.ci, b.ci);
  const safe = a.rate <= b.rate + margin;
  const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
  const hunting = `the best hunter wins ${pct(a.rate)} against it, ${pct(b.rate)} against the champion`;
  log(hunting);
  return {
    ...done,
    hunted: { candidate: a.rate, champion: b.rate, margin },
    hunters: fresh,
    promote: safe,
    why: `${safe ? "better and no easier to exploit" : "better but easier to exploit"}: ${gain}; ${hunting}`,
  };
}
