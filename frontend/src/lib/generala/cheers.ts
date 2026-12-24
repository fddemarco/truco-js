/** How great generala's plays are, for the words over the table ($lib/cheers). */
import type { GameCheers } from "$lib/cheers/grade";
import { byPercentile } from "$lib/cheers/percentile";
import table from "./scores.json";
import type { GeneralaBeat } from "./session.svelte";

/** A generala servida wins the partida (G5.2): worth the most a box can be. */
const SERVIDA = 100;

/** A box, by the points written in it. */
export default {
  level({ events }, ours) {
    if (events.some((e) => e.kind === "servida" && ours(e.seat)))
      return byPercentile(SERVIDA, table);
    const written = events.find((e) => e.kind === "anotar" && ours(e.seat));
    return byPercentile(written?.points?.[0] ?? 0, table);
  },
  // The dice have to land first.
  late: ({ kind }) => kind === "tirar",
} satisfies GameCheers<GeneralaBeat>;
