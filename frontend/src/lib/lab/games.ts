/**
 * The card games the generic lab command line drives (`pnpm games-lab <game> ...`): each with
 * its `@juegos/lab` adapter, its baselines and where its saved bots, tuning spaces and ratings
 * live. Truco keeps its own, richer command line (`pnpm lab`). Plain Node TypeScript.
 */

import type { LabGame, Spec } from "@juegos/lab/game";
import { BASELINES as CHINCHON_BASELINES } from "../chinchon/bots/bots.ts";
import chinchon from "../chinchon/lab/play.ts";
import { BASELINES as ESCOBA_BASELINES } from "../escoba/bots/bots.ts";
import escoba from "../escoba/lab/play.ts";

export type LabEntry = {
  game: LabGame<unknown>;
  baselines: Record<string, Spec>;
  /** The default target (escoba's points, chinchón's limit). */
  target: number;
  /** The lab's folder: notebook/bots/<name>.json, spaces/<name>.json, ratings.md. */
  dir: URL;
  /** The rated bots the table offers. */
  roster: URL;
  /** Bots too slow for a full round robin, by family. */
  slow: string[];
};

export const LAB_GAMES: Record<string, LabEntry> = {
  escoba: {
    game: escoba as LabGame<unknown>,
    baselines: ESCOBA_BASELINES,
    target: 15,
    dir: new URL("../escoba/lab/", import.meta.url),
    roster: new URL("../escoba/bots/roster.json", import.meta.url),
    slow: ["pimc"],
  },
  chinchon: {
    game: chinchon as LabGame<unknown>,
    baselines: CHINCHON_BASELINES,
    target: 100,
    dir: new URL("../chinchon/lab/", import.meta.url),
    roster: new URL("../chinchon/bots/roster.json", import.meta.url),
    slow: [],
  },
};
