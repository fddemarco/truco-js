/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/house/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The others think", ms: 600, kinds: [] },
  play: { what: "A card played", ms: 900, kinds: ["discard", "take", "add"] },
  steal: { what: "A steal, and the end of the hand", ms: 1400, kinds: ["steal"] },
  deal: { what: "The deal", ms: 700, kinds: ["deal"] },
} satisfies GameTimes;
