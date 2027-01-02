/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think", ms: 500, kinds: [] },
  word: { what: "The others' word", ms: 1300, kinds: ["play"] },
  quiet: { what: "Swapping tiles, or a pass", ms: 900, kinds: ["swap", "pass"] },
  deal: { what: "The deal", ms: 500, kinds: ["deal"] },
} satisfies GameTimes;
