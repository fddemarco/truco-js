/** A thread of a `Crew` (`crew.ts`): answers each job in turn. */

import { parentPort } from "node:worker_threads";
import { Hand } from "./crew.ts";

const hand = new Hand();
parentPort!.on("message", (job: Parameters<Hand["handle"]>[0]) => {
  parentPort!.postMessage(hand.handle(job));
});
