/** Checkers in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "checkers",
  name: { es: "Damas", en: "Checkers" },
  group: "table",
  hint: "hub.checkers",
  players: [2, 2],
  art: ["/checkers/board.svg"],
} satisfies GameEntry;
