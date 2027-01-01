/** Chinchón's achievements: what they are, and what a finished partida adds to each. The numbers come
 * from the view's `player_stats` (backend/app/games/chinchon/session.py). Conga has none. */
import { done, makers } from "../achievements/make.ts";
import type { GameAchievements } from "../achievements/levels";
import { GLYPHS } from "./medals.ts";
import type { ChinchonView } from "./types";

const { counted, hazana } = makers(GLYPHS);

export default {
  small: true,
  list: [
    counted(
      "ganador",
      { es: "Chinchonero", en: "Chinchón winner" },
      { es: "Partidas de chinchón ganadas", en: "Partidas of chinchón won" },
      [5, 25, 100],
    ),
    counted(
      "cortador",
      { es: "Cortador", en: "Cutter" },
      { es: "Veces que cortaste", en: "Times you cut" },
      [10, 50, 250],
    ),
    counted(
      "menos_diez",
      { es: "Menos diez", en: "Menos diez" },
      { es: "Cortes con todo en juegos", en: "Cuts with every card in juegos" },
      [5, 25, 100],
    ),
    hazana(
      "chinchon",
      { es: "¡Chinchón!", en: "Chinchón!" },
      { es: "Hacé un chinchón", en: "Make a chinchón" },
    ),
    hazana(
      "reenganche",
      { es: "De vuelta en la mesa", en: "Back at the table" },
      { es: "Ganá una partida después de reengancharte", en: "Win a partida after rejoining it" },
    ),
  ],
  deeds(view, { seats }) {
    if (view.assisted) return []; // a lesson
    const mine = view.player_stats.filter((s) => seats.includes(s.seat));
    const sum = (of: (s: (typeof mine)[number]) => number) => mine.reduce((n, s) => n + of(s), 0);
    const won = seats.includes(view.winner ?? -1);
    return done(
      won && { id: "ganador", add: 1 },
      { id: "cortador", add: sum((s) => s.cuts) },
      { id: "menos_diez", add: sum((s) => s.menos_diez) },
      !view.party && sum((s) => s.chinchones) > 0 && { id: "chinchon", reach: 1 },
      !view.party && won && view.seats[view.winner!].rejoined && { id: "reenganche", reach: 1 },
    );
  },
} satisfies GameAchievements<ChinchonView>;
