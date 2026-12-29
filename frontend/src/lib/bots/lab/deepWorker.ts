/** A thread of a `DeepTrainer` (`deep.ts`): answers each job in turn. */

import { parentPort } from "node:worker_threads";
import { DeepHand, type DeepJob } from "./deep.ts";
import { useSimd } from "./netSimd.ts";

useSimd();
const hand = new DeepHand();
parentPort!.on("message", (job: DeepJob) => {
  parentPort!.postMessage(hand.handle(job));
});
