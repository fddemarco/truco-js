/** Naval battle in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "naval",
  name: { es: "Batalla naval", en: "Sea Battle" },
  group: "table",
  order: 12,
  hint: "hub.naval",
  players: [2, 2],
  art: ["/naval/sea.svg"],
} satisfies GameEntry;
