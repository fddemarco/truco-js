/** Escoba de 15 in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "escoba",
  name: { es: "Escoba de 15", en: "Escoba" },
  group: "cards",
  order: 2,
  hint: "hub.escoba",
  players: [2, 4],
  cards: [
    [7, "coin"],
    [5, "cup"],
    [3, "club"],
  ],
  paint: ["#a8452f", "#7d3142", "#331a29"],
} satisfies GameEntry;
