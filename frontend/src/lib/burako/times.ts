/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/burako/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás, antes de robar", ms: 400, kinds: [] },
  muerto: { what: "Alguien toma el muerto", ms: 1500 },
  levantar: { what: "Alguien levanta el pozo", ms: 1300 },
  canasta: { what: "Una canasta", ms: 1300 },
  bajar: { what: "Un juego bajado", ms: 1000 },
  tirar: { what: "Una ficha al pozo", ms: 600 },
  cambiar: { what: "El cambio de la primera ficha", ms: 900 },
  robar: { what: "Una ficha robada", ms: 650 },
  deal: { what: "El reparto", ms: 700, kinds: ["reparto"] },
  end: { what: "El cierre, antes de contar", ms: 1800, kinds: ["fin_mano"] },
} satisfies GameTimes;
