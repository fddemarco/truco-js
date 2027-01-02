/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/domino/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think", ms: 600, kinds: [] },
  play: { what: "A tile played", ms: 600, kinds: ["play"] },
  draw: { what: "A tile drawn", ms: 450, kinds: ["draw"] },
  pass: { what: "A pass", ms: 900, kinds: ["pass"] },
  deal: { what: "The deal", ms: 700, kinds: ["deal"] },
  end: { what: "The last tile, before counting", ms: 1500, kinds: ["hand_end"] },
} satisfies GameTimes;
