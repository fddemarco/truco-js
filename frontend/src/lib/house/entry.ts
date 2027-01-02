/** Steal the house in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "house",
  name: { es: "Casita robada", en: "Steal the House" },
  group: "cards",
  order: 6,
  hint: "hub.house",
  players: [2, 4],
  cards: [
    [12, "coin"],
    [12, "cup"],
    [6, "sword"],
  ],
  paint: ["#336fa5", "#2b4c89", "#182441"],
} satisfies GameEntry;
