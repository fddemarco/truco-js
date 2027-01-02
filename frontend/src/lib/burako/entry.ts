/** Burako in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "burako",
  name: { es: "Burako", en: "Burako" },
  group: "table",
  hint: "hub.burako",
  players: [2, 4],
  art: ["/burako/6-red.svg", "/burako/joker.svg", "/burako/8-red.svg"],
} satisfies GameEntry;
