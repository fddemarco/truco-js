/** Solitaire in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "solitaire",
  name: { es: "Solitario", en: "Solitaire" },
  group: "solitaires",
  order: 13,
  hint: "hub.solitaire",
  players: [1, 1],
  cards: [
    [12, "coin"],
    [11, "cup"],
    [10, "sword"],
    [7, "club"],
  ],
  paint: ["#3f7a3d", "#276152", "#142f2b"],
} satisfies GameEntry;
