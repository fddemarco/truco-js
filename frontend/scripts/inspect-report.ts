#!/usr/bin/env node
/**
 * Works out a game's state from a bug report (the table menu's "Report de debug"), for the games with
 * their engine in TypeScript. The ones in Python have `app.games.inspect`, which also prints the
 * report's log and the last view that it drew.
 *
 *   pnpm inspect-report report.json            the state, in words
 *   pnpm inspect-report report.json --view 0   what seat 0 sees, as the API's JSON
 */
import { existsSync, readFileSync } from "node:fs";
import { thaw } from "../src/lib/local/game/saved.ts";
import type { SharedView, TableGame } from "../src/lib/local/game/platform.ts";

const [file, flag, seat] = process.argv.slice(2);
if (!file) throw new Error("pnpm inspect-report <report.json> [--view <seat>]");
const { saved, saved_by } = JSON.parse(readFileSync(file, "utf8"));
const engine = new URL(`../src/lib/${saved_by}/offline.ts`, import.meta.url);
if (!saved || !/^[a-z]+$/.test(saved_by ?? "") || !existsSync(engine))
  throw new Error("no game saved by an engine in TypeScript: try `app.games.inspect`, in backend/");
await import(engine.href); // what a saved game is made of
const game = thaw(saved) as TableGame<SharedView, unknown>;
if (flag === "--view") {
  const { token } = game.seats[Number(seat)];
  console.log(JSON.stringify(game.view(token, null, null), null, 2));
} else console.log(game.describe());
