/** Mahjong solitaire in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "mahjong",
  name: { es: "Mahjong solitario", en: "Mahjong solitaire" },
  group: "solitaires",
  order: 14,
  hint: "hub.mahjong",
  players: [1, 1],
  art: ["/mahjong/fan-b1.svg", "/mahjong/fan-dr.svg", "/mahjong/fan-d1.svg"],
} satisfies GameEntry;
