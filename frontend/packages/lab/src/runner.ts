/** Plays tasks: a range of duplicate units of one candidate against one opponent. */

import { Clock, type LabGame, type LabTable, type Spec } from "./game.ts";

export type Task = {
  metric: string;
  seed: number;
  /** Units [from, to). */
  from: number;
  to: number;
  target: number;
  me: Spec;
  opp: Spec;
};

/** The candidate's value per unit, and its decision times. */
export type Result = { values: Float64Array; total: number; count: number; samples: number[] };

export function runTask<A>(game: LabGame<A>, t: Task): Result {
  if (!(t.metric in game.metrics)) {
    throw new Error(`${game.id} has no metric ${t.metric}: ${Object.keys(game.metrics)}`);
  }
  const table = game.table(t.target);
  const me = game.build(t.me);
  const opp = game.build(t.opp);
  const clock = new Clock();
  const values = new Float64Array(t.to - t.from);
  for (let u = t.from; u < t.to; u++) {
    values[u - t.from] = unit(game, table, t.metric, t.seed, u, me, opp, clock);
  }
  return { values, total: clock.total, count: clock.count, samples: clock.samples };
}

/** One duplicate unit: the mean of the candidate's values over the rotations. */
export function unit<A>(
  game: LabGame<A>,
  table: LabTable<A>,
  metric: string,
  seed: number,
  unit: number,
  me: A,
  opp: A,
  clock = new Clock(),
): number {
  let value = 0;
  for (let r = 0; r < game.rotations; r++) {
    value += table.play(metric, seed, unit, r, me, opp, clock);
  }
  return value / game.rotations;
}
