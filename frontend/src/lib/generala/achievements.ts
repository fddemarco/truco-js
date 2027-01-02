/** Generala's achievements: what they are, and what a finished match adds to each, all of it read
 * from the sheets. */
import { done, makers } from "../achievements/make.ts";
import type { GameAchievements } from "../achievements/levels";
import { GLYPHS } from "./medals.ts";
import type { GeneralaView } from "./types";

const { counted, feat } = makers(GLYPHS);

export default {
  small: true,
  list: [
    counted(
      "winner",
      { es: "General", en: "General" },
      { es: "Partidas de generala ganadas", en: "Matches of generala won" },
      [5, 25, 100],
    ),
    counted(
      "generalas",
      { es: "Cinco iguales", en: "Five of a kind" },
      { es: "Generalas anotadas", en: "Generalas written" },
      [1, 10, 50],
    ),
    counted(
      "best_score",
      { es: "Planilla de lujo", en: "A fine sheet" },
      { es: "Puntos en una sola partida", en: "Points in a single match" },
      [150, 200, 250],
    ),
    feat(
      "served",
      { es: "Generala servida", en: "Served generala" },
      { es: "Sacá cinco iguales en el primer tiro", en: "Roll five of a kind on the first roll" },
    ),
    feat(
      "double",
      { es: "Doble generala", en: "Double generala" },
      { es: "Anotá dos generalas en la misma partida", en: "Write two generalas in one match" },
    ),
  ],
  deeds(view, { seats }) {
    if (view.assisted) return []; // a lesson
    const mine = view.seats.filter((s) => seats.includes(s.seat));
    const winners = view.winners ?? [];
    const made = (box: "generala" | "double") => mine.filter((s) => s.sheet[box]).length;
    return done(
      winners.length === 1 && seats.includes(winners[0]) && { id: "winner", add: 1 },
      { id: "generalas", add: made("generala") + made("double") },
      { id: "best_score", reach: Math.max(...mine.map((s) => s.total)) },
      seats.includes(view.served ?? -1) && { id: "served", reach: 1 },
      made("double") > 0 && { id: "double", reach: 1 },
    );
  },
} satisfies GameAchievements<GeneralaView>;
