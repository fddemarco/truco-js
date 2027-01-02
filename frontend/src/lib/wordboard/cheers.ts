/** How great Wordboard's plays are, for the words over the table ($lib/cheers). */
import type { GameCheers } from "$lib/cheers/grade";
import { byPercentile } from "$lib/cheers/percentile";
import table from "./scores.json";
import type { WordboardBeat } from "./session.svelte";

/** A play, by its own points. */
export default {
  level: ({ events }, ours) =>
    byPercentile(events.find((e) => e.kind === "play" && ours(e.seat))?.points?.[0] ?? 0, table),
} satisfies GameCheers<WordboardBeat>;
