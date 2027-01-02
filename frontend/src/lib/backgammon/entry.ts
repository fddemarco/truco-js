/** Backgammon in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "backgammon",
  name: { es: "Backgammon", en: "Backgammon" },
  group: "table",
  hint: "hub.backgammon",
  players: [2, 2],
  art: ["/backgammon/board.svg"],
} satisfies GameEntry;
