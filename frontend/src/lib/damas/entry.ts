/** Damas in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "damas",
  name: "Damas",
  group: "mesa",
  hint: "hub.damas",
  players: [2, 2],
  art: ["/damas/tablero.svg"],
} satisfies GameEntry;
