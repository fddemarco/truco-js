/** Canasta in the hub and in its own section ($lib/games). */
import { englishCardSrc, jokerSrc } from "$lib/englishCards";
import type { GameEntry } from "$lib/games";

export default {
  id: "canasta",
  name: { es: "Canasta", en: "Canasta" },
  group: "cards",
  order: 7,
  hint: "hub.canasta",
  players: [2, 4],
  art: [englishCardSrc(13, "heart"), englishCardSrc(13, "spade"), jokerSrc("red")],
  paint: ["#3a5ba6", "#4b368a", "#1b1a3d"],
} satisfies GameEntry;
