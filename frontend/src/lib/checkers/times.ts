/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The rival thinks", ms: 900, kinds: [], paced: true },
  leg: { what: "A piece, from cell to cell", ms: 520, kinds: ["play"], paced: true },
  look: { what: "The move made, before the next one", ms: 300, kinds: [], paced: true },
  huff: { what: "A piece huffed", ms: 1300, kinds: ["huff"], paced: true },
  start: { what: "Who has the white pieces", ms: 1500, kinds: ["deal"], paced: true },
  end: { what: "Extra at the end", ms: 900, kinds: ["result"], paced: true },
} satisfies GameTimes;
