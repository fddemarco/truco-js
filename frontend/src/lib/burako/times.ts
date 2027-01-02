/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/burako/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think, before drawing", ms: 400, kinds: [] },
  pot: { what: "Someone takes the pot", ms: 1500 },
  take: { what: "Someone takes the pile", ms: 1300 },
  canasta: { what: "A canasta", ms: 1300 },
  lay: { what: "A meld laid down", ms: 1000 },
  discard: { what: "A tile to the pile", ms: 600 },
  swap: { what: "Swapping the first tile", ms: 900 },
  draw: { what: "A tile drawn", ms: 650 },
  deal: { what: "The deal", ms: 700, kinds: ["deal"] },
  end: { what: "The close, before counting", ms: 1800, kinds: ["hand_end"] },
} satisfies GameTimes;
