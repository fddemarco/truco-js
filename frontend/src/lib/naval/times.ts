/** How long each thing is shown at the table ($lib/times). */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The rival thinks", ms: 500, kinds: [] },
  look: { what: "What their shot did", ms: 500, kinds: ["fire"] },
  ownLook: { what: "What your shot did", ms: 150, kinds: [] },
  pass: { what: "Before passing the phone", ms: 1200, kinds: [] },
  start: { what: "Who starts", ms: 1100, kinds: ["starts"] },
  end: { what: "Extra at the end", ms: 900, kinds: ["result"] },
} satisfies GameTimes;
