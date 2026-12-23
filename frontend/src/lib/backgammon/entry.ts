/** Backgammon in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "backgammon",
  name: "Backgammon",
  group: "mesa",
  hint: "hub.backgammon",
  players: [2, 2],
  art: ["/backgammon/tablero.svg"],
} satisfies GameEntry;
