/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/canasta/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think, before drawing", ms: 400, kinds: [] },
  take: { what: "Someone takes the pile", ms: 1300 },
  canasta: { what: "A canasta", ms: 1300 },
  lay: { what: "A meld laid down", ms: 800 },
  discard: { what: "A card to the pile", ms: 550 },
  draw: { what: "A card drawn", ms: 650 },
  ask: { what: "The question to the partner", ms: 900 },
  answer: { what: "The partner's answer", ms: 900 },
  deal: { what: "The deal", ms: 700, kinds: ["deal"] },
  end: { what: "The cut, before counting", ms: 1800, kinds: ["hand_end"] },
} satisfies GameTimes;
