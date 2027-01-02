/** How great generala's plays are, for the words over the table ($lib/cheers). */
import type { GameCheers } from "$lib/cheers/grade";
import { byPercentile } from "$lib/cheers/percentile";
import table from "./scores.json";
import type { GeneralaBeat } from "./session.svelte";

/** A generala served wins the match (G5.2): worth the most a box can be. */
const SERVED = 100;

/** A box, by the points written in it. */
export default {
  level({ events }, ours) {
    if (events.some((e) => e.kind === "served" && ours(e.seat))) return byPercentile(SERVED, table);
    const written = events.find((e) => e.kind === "write" && ours(e.seat));
    return byPercentile(written?.points?.[0] ?? 0, table);
  },
  // The dice have to land first.
  late: ({ kind }) => kind === "roll",
} satisfies GameCheers<GeneralaBeat>;
