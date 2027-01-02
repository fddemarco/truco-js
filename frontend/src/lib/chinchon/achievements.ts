/** Chinchón's achievements: what they are, and what a finished match adds to each. The numbers come
 * from the view's `player_stats` (backend/app/games/chinchon/session.py). Conga has none. */
import { done, makers } from "../achievements/make.ts";
import type { GameAchievements } from "../achievements/levels";
import { GLYPHS } from "./medals.ts";
import type { ChinchonView } from "./types";

const { counted, feat } = makers(GLYPHS);

export default {
  small: true,
  list: [
    counted(
      "winner",
      { es: "Chinchonero", en: "Chinchón winner" },
      { es: "Partidas de chinchón ganadas", en: "Matches of chinchón won" },
      [5, 25, 100],
    ),
    counted(
      "cutter",
      { es: "Cortador", en: "Cutter" },
      { es: "Veces que cortaste", en: "Times you cut" },
      [10, 50, 250],
    ),
    counted(
      "minus_ten",
      { es: "Menos diez", en: "Minus ten" },
      { es: "Cortes con todo en juegos", en: "Cuts with every card in melds" },
      [5, 25, 100],
    ),
    feat(
      "chinchon",
      { es: "¡Chinchón!", en: "Chinchón!" },
      { es: "Hacé un chinchón", en: "Make a chinchón" },
    ),
    feat(
      "rejoin",
      { es: "De vuelta en la mesa", en: "Back at the table" },
      { es: "Ganá una partida después de reengancharte", en: "Win a match after rejoining it" },
    ),
  ],
  deeds(view, { seats }) {
    if (view.assisted) return []; // a lesson
    const mine = view.player_stats.filter((s) => seats.includes(s.seat));
    const sum = (of: (s: (typeof mine)[number]) => number) => mine.reduce((n, s) => n + of(s), 0);
    const won = seats.includes(view.winner ?? -1);
    return done(
      won && { id: "winner", add: 1 },
      { id: "cutter", add: sum((s) => s.cuts) },
      { id: "minus_ten", add: sum((s) => s.minus_ten) },
      sum((s) => s.chinchones) > 0 && { id: "chinchon", reach: 1 },
      won && view.seats[view.winner!].rejoined && { id: "rejoin", reach: 1 },
    );
  },
} satisfies GameAchievements<ChinchonView>;
