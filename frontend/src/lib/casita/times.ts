/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/casita/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás", ms: 600, kinds: [] },
  play: { what: "Una carta jugada", ms: 900, kinds: ["tirar", "levantar", "agregar"] },
  steal: { what: "Un robo, y el final de la mano", ms: 1400, kinds: ["robar"] },
  deal: { what: "El reparto", ms: 700, kinds: ["reparto"] },
} satisfies GameTimes;
