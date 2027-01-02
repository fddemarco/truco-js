/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/backgammon/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "The rival thinks", ms: 350, kinds: [] },
  look: { what: "Their dice, before moving", ms: 600, kinds: ["roll"] },
  startLook: { what: "Who starts, and why", ms: 1600, kinds: ["deal"] },
  settle: { what: "After its last piece", ms: 350, kinds: ["move"] },
  end: { what: "The last checker off", ms: 1200, kinds: ["fin"] },
  say: { what: "A pass, and the cube", ms: 1500, kinds: ["pass", "double", "accept"] },
} satisfies GameTimes;
