/** Póker in the hub and in its own section ($lib/games). */
import { englishCardSrc } from "$lib/englishCards";
import type { GameEntry } from "$lib/games";

export default {
  id: "poker",
  name: "Póker",
  group: "cartas",
  order: 8,
  hint: "hub.poker",
  players: [2, 6],
  art: [englishCardSrc(1, "spade"), englishCardSrc(13, "heart")],
  paint: ["#a03636", "#63263f", "#281321"],
} satisfies GameEntry;
