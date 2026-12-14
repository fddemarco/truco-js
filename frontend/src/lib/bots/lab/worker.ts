/** A lab worker thread: plays a range of duplicate units and posts the values back. */

import { parentPort } from "node:worker_threads";
import { build } from "../bots/index.ts";
import "../bots/cfr.ts";
import { Table, type Metric } from "./play.ts";
import type { BotSpec } from "../bots/bot.ts";

export type Task = {
  metric: Metric;
  seed: number;
  from: number;
  to: number;
  target: number;
  me: BotSpec;
  opp: BotSpec;
};
export type Result = { values: Float64Array; total: number; count: number; samples: number[] };

export function runTask(t: Task): Result {
  const table = new Table(t.target);
  const me = build(t.me);
  const opp = build(t.opp);
  const values = new Float64Array(t.to - t.from);
  for (let u = t.from; u < t.to; u++) values[u - t.from] = table.unit(t.metric, t.seed, u, me, opp);
  const c = table.clock;
  return { values, total: c.total, count: c.count, samples: c.samples };
}

parentPort?.on("message", (t: Task) => {
  const r = runTask(t);
  parentPort!.postMessage(r, [r.values.buffer as ArrayBuffer]);
});
