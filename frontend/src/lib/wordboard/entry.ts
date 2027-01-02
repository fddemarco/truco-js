/** Wordboard in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "wordboard",
  name: { es: "Letrero", en: "Wordboard" },
  group: "table",
  order: 10,
  hint: "hub.wordboard",
  players: [2, 4],
  art: ["/wordboard/board.svg"],
} satisfies GameEntry;
