/** A lab worker thread: imports the game's adapter (`workerData.module`), then plays the
 * tasks it is sent and posts the values back. */

import { parentPort, workerData } from "node:worker_threads";
import type { LabGame } from "./game.ts";
import { runTask, type Task } from "./runner.ts";

const game: LabGame = (await import(workerData.module)).default;

parentPort!.on("message", (t: Task) => {
  const r = runTask(game, t);
  parentPort!.postMessage(r, [r.values.buffer as ArrayBuffer]);
});
