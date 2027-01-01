/** Generala's achievements: what they are, and what a finished partida adds to each, all of it read
 * from the sheets. */
import { done, makers } from "../achievements/make.ts";
import type { GameAchievements } from "../achievements/levels";
import { GLYPHS } from "./medals.ts";
import type { GeneralaView } from "./types";

const { counted, hazana } = makers(GLYPHS);

export default {
  small: true,
  list: [
    counted(
      "ganador",
      { es: "General", en: "General" },
      { es: "Partidas de generala ganadas", en: "Partidas of generala won" },
      [5, 25, 100],
    ),
    counted(
      "generalas",
      { es: "Cinco iguales", en: "Five of a kind" },
      { es: "Generalas anotadas", en: "Generalas written" },
      [1, 10, 50],
    ),
    counted(
      "puntaje",
      { es: "Planilla de lujo", en: "A fine sheet" },
      { es: "Puntos en una sola partida", en: "Points in a single partida" },
      [150, 200, 250],
    ),
    hazana(
      "servida",
      { es: "Generala servida", en: "Served generala" },
      { es: "Sacá cinco iguales en el primer tiro", en: "Roll five of a kind on the first roll" },
    ),
    hazana(
      "doble",
      { es: "Doble generala", en: "Doble generala" },
      { es: "Anotá dos generalas en la misma partida", en: "Write two generalas in one partida" },
    ),
  ],
  deeds(view, { seats }) {
    if (view.assisted) return []; // a lesson
    const mine = view.seats.filter((s) => seats.includes(s.seat));
    const winners = view.winners ?? [];
    const made = (box: "generala" | "doble") => mine.filter((s) => s.sheet[box]).length;
    return done(
      winners.length === 1 && seats.includes(winners[0]) && { id: "ganador", add: 1 },
      { id: "generalas", add: made("generala") + made("doble") },
      { id: "puntaje", reach: Math.max(...mine.map((s) => s.total)) },
      seats.includes(view.servida ?? -1) && { id: "servida", reach: 1 },
      made("doble") > 0 && { id: "doble", reach: 1 },
    );
  },
} satisfies GameAchievements<GeneralaView>;
