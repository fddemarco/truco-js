/** Escoba's achievements: what they are, and what a finished match adds to each. The numbers come
 * from the view's `player_stats` and `full_hands` (backend/app/games/escoba/session.py). */
import { done, makers } from "../achievements/make.ts";
import type { GameAchievements } from "../achievements/levels";
import { GLYPHS } from "./medals.ts";
import type { EscobaView } from "./types";

const { counted, feat } = makers(GLYPHS);
const MANY_ESCOBAS = 4;

export default {
  small: true,
  list: [
    counted(
      "winner",
      { es: "Escobero", en: "Escoba winner" },
      { es: "Partidas de escoba ganadas", en: "Matches of escoba won" },
      [5, 25, 100],
    ),
    counted(
      "street_sweeper",
      { es: "Barrendero", en: "Sweeper" },
      { es: "Escobas hechas", en: "Escobas made" },
      [10, 100, 500],
    ),
    counted(
      "seven_of_coins",
      { es: "El siete de oro", en: "The seven of coins" },
      { es: "Veces que te llevaste el siete de oro", en: "Times you took the seven of coins" },
      [10, 50, 200],
    ),
    feat(
      "four_escobas",
      { es: "Casa limpia", en: "Clean house" },
      { es: "Hacé cuatro escobas en una sola mano", en: "Make four escobas in a single hand" },
    ),
    feat(
      "full_count",
      { es: "La cuenta entera", en: "The whole count" },
      {
        es: "Llevate las cartas y los oros y el siete de oro y la setenta en una misma mano",
        en: "Take the cards and the coins and the seven of coins and the seventy in one hand",
      },
    ),
  ],
  deeds(view, { seats }) {
    if (view.assisted) return []; // a lesson
    const mine = view.player_stats.filter((s) => seats.includes(s.seat));
    const team = view.seats[seats[0]].team;
    const sum = (of: (s: (typeof mine)[number]) => number) => mine.reduce((n, s) => n + of(s), 0);
    return done(
      view.winner === team && { id: "winner", add: 1 },
      { id: "street_sweeper", add: sum((s) => s.escobas) },
      { id: "seven_of_coins", add: sum((s) => s.sevens) },
      mine.some((s) => s.best_escobas >= MANY_ESCOBAS) && { id: "four_escobas", reach: 1 },
      !!view.full_hands[team] && { id: "full_count", reach: 1 },
    );
  },
} satisfies GameAchievements<EscobaView>;
