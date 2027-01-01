/**
 * Roca's classes: a few quick questions for each league, about what is new in it. Each is told on
 * the way there, inside the comic of the trip (`teaches`, `comics/`), or before the league where no
 * comic is drawn, and can be had again from any league's page
 * (docs/ui-decisions/2026-12-30-a-class-for-each-league.md). The questions of the first are the
 * ones of the partido where he teaches (`lesson/`).
 */
import type { MessageKey } from "$lib/i18n.svelte";
import { ALL_LINES } from "./lesson/lines";
import { isOpen } from "./story.svelte";
import type { Line, Quiz } from "./talk.svelte";
import { TIER_IDS, type TierId } from "./tiers";

const asks = (options: Quiz["options"], right: number): Quiz => ({ options, right });

/** Each class's questions; their words are `truco.class.<league>.<n>`. */
const QUIZZES: Record<Exclude<TierId, "barrial">, readonly Quiz[]> = {
  provincial: [
    asks(3, 1), // when the buenas start (1.4)
    asks(3, 0), // the falta envido in malas (11.9)
    asks(3, 1), // what a retruco is worth (12.2)
    asks(3, 0), // who can raise (12.1)
  ],
  // What each rival's version changes (docs/truco-variants.md)
  nacional: [asks(["7e 5b 3e", "2c 6c 11c"], 1), asks(3, 2), asks(3, 0), asks(2, 1)],
  // Not rules but how to play against somebody good
  mundial: [asks(2, 1), asks(2, 0), asks(2, 0)],
};

/** A league's class, or only some of its questions (`asks`, `comics/`). */
export function classOf(league: TierId, only?: readonly number[]): Line[] {
  if (league === "barrial") return ALL_LINES.filter(({ quiz }) => quiz);
  return QUIZZES[league]
    .map((quiz, n): Line => ({
      who: "roca",
      key: `truco.class.${league}.${n}` as MessageKey,
      quiz,
    }))
    .filter((_, n) => !only || only.includes(n));
}

/** The classes that can be had again: a league brings its own as it opens. */
export const openClasses = (): TierId[] => TIER_IDS.filter(isOpen);
