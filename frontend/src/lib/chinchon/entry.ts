/** Chinchón in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "chinchon",
  name: { es: "Chinchón", en: "Chinchón" },
  group: "cards",
  order: 3,
  hint: "hub.chinchon",
  players: [2, 4],
  cards: [
    [5, "cup"],
    [6, "cup"],
    [7, "cup"],
  ],
  paint: ["#8f5a1e", "#7a3f26", "#33201f"],
} satisfies GameEntry;
