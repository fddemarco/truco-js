/** Ludo in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "ludo",
  name: { es: "Ludo", en: "Ludo" },
  group: "table",
  hint: "hub.ludo",
  players: [2, 4],
  art: ["/ludo/board.svg"],
} satisfies GameEntry;
