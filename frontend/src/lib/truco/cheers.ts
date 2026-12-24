/** How great truco's plays are, for the words over the table ($lib/cheers). */
import type { Beat } from "$lib/animation";
import type { GameCheers } from "$lib/cheers/grade";
import { byPercentile } from "$lib/cheers/percentile";
import table from "./scores.json";

/** A mano, by the points it pays the team: its envido, its flor and its truco. */
export default {
  level({ event, view }, ours) {
    const team = view.seats.find((s) => ours(s.seat))?.team;
    if (event.kind !== "fin_mano" || team === undefined) return 0;
    return byPercentile(event.points?.[team] ?? 0, table);
  },
} satisfies GameCheers<Beat>;
