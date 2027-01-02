/** Dónde está la ball in the hub and in its own section ($lib/games). */
import type { GameEntry } from "$lib/games";

export default {
  id: "ball",
  name: { es: "¿Dónde está la bolita?", en: "Where's the ball?" },
  group: "solitaires",
  order: 15,
  hint: "hub.ball",
  players: [1, 1],
  lessons: false,
  paced: false,
  art: ["/ball/cups.svg"],
} satisfies GameEntry;
