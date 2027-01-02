/** How long each thing is shown at the table ($lib/times), at the slowest-looking speed, ×1: the
 * one it comes with is ×2. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think", ms: 700, kinds: [], paced: true },
  look: { what: "The others' dice", ms: 1100, kinds: ["roll"], paced: true },
  write: { what: "What the others write down", ms: 2200, kinds: ["write"], paced: true },
  start: { what: "The start", ms: 1400, kinds: ["deal"], paced: true },
  served: { what: "Extra for a served generala", ms: 3600, kinds: ["served"], paced: true },
} satisfies GameTimes;
