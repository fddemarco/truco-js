/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/canasta/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensan los demás, antes de robar", ms: 400, kinds: [] },
  levantar: { what: "Alguien levanta el pozo", ms: 1300 },
  canasta: { what: "Una canasta", ms: 1300 },
  bajar: { what: "Un juego bajado", ms: 800 },
  tirar: { what: "Una carta al pozo", ms: 550 },
  robar: { what: "Una carta robada", ms: 650 },
  preguntar: { what: "La pregunta al compañero", ms: 900 },
  responder: { what: "La respuesta del compañero", ms: 900 },
  deal: { what: "El reparto", ms: 700, kinds: ["reparto"] },
  end: { what: "El corte, antes de contar", ms: 1800, kinds: ["fin_mano"] },
} satisfies GameTimes;
