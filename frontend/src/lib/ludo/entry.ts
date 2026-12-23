/** Ludo in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "ludo",
  name: "Ludo",
  group: "mesa",
  hint: "hub.ludo",
  players: [2, 4],
  art: ["/ludo/tablero.svg"],
} satisfies GameEntry;
