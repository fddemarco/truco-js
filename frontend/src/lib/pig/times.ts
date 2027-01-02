/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  deal: { what: "The deal", ms: 600, kinds: ["deal"] },
  pass: { what: "The cards going round", ms: 380, kinds: ["pass"] },
  hand: { what: "A hand on the table", ms: 120, kinds: ["pig", "hand"] },
  round: {
    what: "The end of the round: who was last",
    ms: 700,
    kinds: ["letter", "false_call"],
  },
} satisfies GameTimes;
