/** How great truco's plays are, for the words over the table ($lib/cheers). */
import type { Beat } from "$lib/animation";
import type { GameCheers } from "$lib/cheers/grade";
import { byPercentile, type ScoreTable } from "$lib/cheers/percentile";
import scores from "./scores.json";

/** A table per kind of hand and players at the table, "pica_pica-6". */
const TABLES: Record<string, ScoreTable | undefined> = scores;

/**
 * A hand, by the points the team wins it by: its envido, its flor and its truco, less the
 * rivals'. How rare that is depends on the hand: a pica-pica adds up a duel per pair, so it is
 * won by more the more players there are.
 */
export default {
  level({ event, view }, ours) {
    const team = view.seats.find((s) => ours(s.seat))?.team;
    const points = event.points;
    if (event.kind !== "hand_end" || team === undefined || !points) return 0;
    const table = TABLES[`${view.hand_kind}-${view.seats.length}`];
    return table ? byPercentile(points[team] - points[1 - team], table) : 0;
  },
} satisfies GameCheers<Beat>;
