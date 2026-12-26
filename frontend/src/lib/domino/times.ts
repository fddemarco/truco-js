/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/domino/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás", ms: 600, kinds: [] },
  play: { what: "Una ficha jugada", ms: 600, kinds: ["jugar"] },
  draw: { what: "Una ficha robada", ms: 450, kinds: ["robar"] },
  pass: { what: "Un pase", ms: 900, kinds: ["pasar"] },
  deal: { what: "El reparto", ms: 700, kinds: ["reparto"] },
  end: { what: "La última ficha, antes de contar", ms: 1500, kinds: ["fin_mano"] },
} satisfies GameTimes;
