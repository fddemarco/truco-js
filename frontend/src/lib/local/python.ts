/**
 * The worker with the engines that are still in Python. A build whose table games all have theirs in
 * TypeScript has nothing of it: `off/python.ts` takes this file's place (scripts/left-out.ts).
 */
export const pythonWorker: (() => Worker) | null = () =>
  new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
