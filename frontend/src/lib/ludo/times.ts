/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think", ms: 250, kinds: [] },
  look: { what: "The number, before moving", ms: 250, kinds: ["roll"] },
  news: { what: "A lost turn: why", ms: 900, kinds: [] },
  start: { what: "The start", ms: 700, kinds: ["deal"] },
} satisfies GameTimes;
