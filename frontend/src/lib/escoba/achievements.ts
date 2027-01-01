/** Escoba's achievements: what they are, and what a finished partida adds to each. The numbers come
 * from the view's `player_stats` and `full_hands` (backend/app/games/escoba/session.py). */
import { done, makers } from "../achievements/make.ts";
import type { GameAchievements } from "../achievements/levels";
import { GLYPHS } from "./medals.ts";
import type { EscobaView } from "./types";

const { counted, hazana } = makers(GLYPHS);
const MANY_ESCOBAS = 4;

export default {
  small: true,
  list: [
    counted(
      "ganador",
      { es: "Escobero", en: "Escoba winner" },
      { es: "Partidas de escoba ganadas", en: "Partidas of escoba won" },
      [5, 25, 100],
    ),
    counted(
      "barrendero",
      { es: "Barrendero", en: "Sweeper" },
      { es: "Escobas hechas", en: "Escobas made" },
      [10, 100, 500],
    ),
    counted(
      "siete_de_oro",
      { es: "El siete de oro", en: "The siete de oro" },
      { es: "Veces que te llevaste el siete de oro", en: "Times you took the siete de oro" },
      [10, 50, 200],
    ),
    hazana(
      "cuatro_escobas",
      { es: "Casa limpia", en: "Clean house" },
      { es: "Hacé cuatro escobas en una sola mano", en: "Make four escobas in a single hand" },
    ),
    hazana(
      "la_cuenta_entera",
      { es: "La cuenta entera", en: "The whole count" },
      {
        es: "Llevate las cartas y los oros y el siete de oro y la setenta en una misma mano",
        en: "Take the cards and the oros and the siete de oro and the setenta in one hand",
      },
    ),
  ],
  deeds(view, { seats }) {
    if (view.assisted) return []; // a lesson
    const mine = view.player_stats.filter((s) => seats.includes(s.seat));
    const team = view.seats[seats[0]].team;
    const sum = (of: (s: (typeof mine)[number]) => number) => mine.reduce((n, s) => n + of(s), 0);
    return done(
      view.winner === team && { id: "ganador", add: 1 },
      { id: "barrendero", add: sum((s) => s.escobas) },
      { id: "siete_de_oro", add: sum((s) => s.sietes) },
      !view.party &&
        mine.some((s) => s.best_escobas >= MANY_ESCOBAS) && { id: "cuatro_escobas", reach: 1 },
      !view.party && !!view.full_hands[team] && { id: "la_cuenta_entera", reach: 1 },
    );
  },
} satisfies GameAchievements<EscobaView>;
