/** Runs one game's tasks over worker threads, one per core by default. */

import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import type { LabGame } from "./game.ts";
import type { Result, Task } from "./runner.ts";

export class Pool {
  /** The game every task plays: workers import its adapter module. */
  readonly game: LabGame;
  private readonly workers: Worker[];

  constructor(game: LabGame, size = availableParallelism()) {
    this.game = game;
    this.workers = Array.from(
      { length: Math.max(1, size) },
      () =>
        new Worker(new URL("./worker.ts", import.meta.url), {
          workerData: { module: game.module },
        }),
    );
  }

  get size(): number {
    return this.workers.length;
  }

  /** Results in the order of `tasks`. */
  run(tasks: Task[]): Promise<Result[]> {
    const results: Result[] = new Array(tasks.length);
    let next = 0;
    const drive = (w: Worker): Promise<void> =>
      new Promise((resolve, reject) => {
        const step = () => {
          if (next >= tasks.length) {
            w.off("message", onMessage);
            w.off("error", reject);
            resolve();
            return;
          }
          const i = next++;
          current = i;
          w.postMessage(tasks[i]);
        };
        let current = -1;
        const onMessage = (r: Result) => {
          results[current] = r;
          step();
        };
        w.on("message", onMessage);
        w.on("error", reject);
        step();
      });
    return Promise.all(this.workers.map(drive)).then(() => results);
  }

  close(): Promise<number[]> {
    return Promise.all(this.workers.map((w) => w.terminate()));
  }
}
