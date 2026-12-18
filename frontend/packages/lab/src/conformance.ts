/**
 * The checks every game adapter must pass (call it from the game's tests): the lab's numbers
 * mean something only if units are reproducible, paired and in range. Throws on the first
 * broken rule, with what broke.
 */

import type { LabGame, Spec } from "./game.ts";
import { runTask, type Task } from "./runner.ts";

export function checkGame(
  game: LabGame,
  me: Spec,
  opp: Spec,
  { target, units = 50 }: { target: number; units?: number },
): void {
  if (!(game.rotations >= 1 && Number.isInteger(game.rotations))) {
    throw new Error(`${game.id}: rotations must be a whole number from 1`);
  }
  if (!new URL(game.module).protocol.startsWith("file")) {
    throw new Error(`${game.id}: module must be the adapter's import.meta.url`);
  }
  for (const [metric, info] of Object.entries(game.metrics)) {
    const task: Task = { metric, seed: 11, from: 0, to: units, target, me, opp };
    const a = runTask(game, task).values;
    const again = runTask(game, task).values;
    const renamed = runTask(game, { ...task, me: { ...me, name: "renamed copy" } }).values;
    const at = (xs: Float64Array) => (u: number) => `${metric} unit ${u}: ${xs[u]}`;
    for (let u = 0; u < units; u++) {
      if (!Number.isFinite(a[u])) throw new Error(`${game.id}: ${at(a)(u)} is not a number`);
      if (info.kind === "win" && Math.abs(a[u]) > 1) {
        throw new Error(`${game.id}: ${at(a)(u)} is outside -1..1`);
      }
      if (again[u] !== a[u]) {
        throw new Error(`${game.id}: ${at(a)(u)} then ${again[u]} on the same seed`);
      }
      if (renamed[u] !== a[u]) {
        throw new Error(`${game.id}: ${at(a)(u)} changed with the bot's name: ${renamed[u]}`);
      }
    }
    // A later range must match the same units in a longer run (units keyed by number).
    const tail = runTask(game, { ...task, from: units >> 1 }).values;
    for (let u = units >> 1; u < units; u++) {
      if (tail[u - (units >> 1)] !== a[u]) {
        throw new Error(`${game.id}: ${at(a)(u)} depends on where its task starts`);
      }
    }
  }
}
