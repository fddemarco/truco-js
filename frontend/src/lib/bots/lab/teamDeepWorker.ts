/** A thread of a `TeamDeepTrainer` (`teamDeep.ts`): answers each job in turn. */

import { parentPort } from "node:worker_threads";
import { TeamHand, type TeamJob } from "./teamDeep.ts";
import { useSimd } from "./netSimd.ts";

useSimd();
const hand = new TeamHand();
parentPort!.on("message", (job: TeamJob) => {
  parentPort!.postMessage(hand.handle(job));
});
