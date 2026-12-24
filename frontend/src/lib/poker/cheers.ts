/** How great poker's plays are, for the words over the table ($lib/cheers). */
import type { GameCheers } from "$lib/cheers/grade";
import { byPercentile } from "$lib/cheers/percentile";
import table from "./scores.json";
import type { PokerBeat } from "./session.svelte";

/** A pozo won, by the part of all the table's chips it holds, in hundredths. */
export default {
  level({ events, view }, ours) {
    const won = events.find((e) => e.kind === "pozo" && ours(e.seat));
    const chips = view.stack * view.seats.length;
    return byPercentile(Math.floor((100 * (won?.amount ?? 0)) / chips), table);
  },
} satisfies GameCheers<PokerBeat>;
