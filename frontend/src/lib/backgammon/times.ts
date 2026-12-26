/** How long each thing is shown at the table ($lib/times). The server waits about these times before the next deal: see SHOW_MS in the
 * backend's `app/games/backgammon/session.py`. */
import type { GameTimes } from "$lib/times.svelte";

export default {
  think: { what: "Piensa el rival", ms: 350, kinds: [] },
  look: { what: "Sus dados, antes de mover", ms: 600, kinds: ["tirar"] },
  startLook: { what: "Quién empieza, y por qué", ms: 1600, kinds: ["reparto"] },
  settle: { what: "Después de su última ficha", ms: 350, kinds: ["mover"] },
  end: { what: "La última ficha afuera", ms: 1200, kinds: ["fin"] },
  say: { what: "Un pase, y el cubo", ms: 1500, kinds: ["pasar", "doblar", "aceptar"] },
} satisfies GameTimes;
