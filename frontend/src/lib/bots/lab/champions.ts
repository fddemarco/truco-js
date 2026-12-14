/**
 * The champion per format and the hall of fame (past champions), in `champions.json`. The
 * champion is the bot to beat and the one the app plays; past champions stay in every pool so
 * the loop can't drift back to beating only itself.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { BotSpec } from "../bots/bot.ts";

export const CHAMPIONS = fileURLToPath(new URL("../champions.json", import.meta.url));
export type Champions = { pica_pica: BotSpec; hall_of_fame: BotSpec[] };

export function read(): Champions {
  return JSON.parse(readFileSync(CHAMPIONS, "utf8"));
}

/** Makes `spec` the champion; the old one joins the hall of fame (the last 5 are kept). */
export function promote(spec: BotSpec): Champions {
  const c = read();
  const next = {
    pica_pica: spec,
    hall_of_fame: [c.pica_pica, ...c.hall_of_fame].slice(0, 5),
  };
  writeFileSync(CHAMPIONS, JSON.stringify(next, null, 2) + "\n");
  return next;
}
