/** Dónde está la ball's achievements: what they are, and what a finished game adds to each. */
import { done, makers } from "../achievements/make.ts";
import type { GameAchievements } from "../achievements/levels";
import { GLYPHS } from "./medals.ts";
import type { Game } from "./game";

const { counted, feat } = makers(GLYPHS);
const MOST_CUPS = 7;
const WITH_ALL = 10;
const LYNX = 25;

export default {
  small: true,
  feats: {
    es: "Una sola vez, y sin Modo Fiesta: casi nunca pasan sin buscarlas.",
    en: "Just once, and without Party mode: they hardly ever happen unless you try.",
  },
  list: [
    counted(
      "finds",
      { es: "Cazabolitas", en: "Ball hunter" },
      { es: "Bolitas encontradas", en: "Balls found" },
      [25, 100, 500],
    ),
    counted(
      "streak",
      { es: "Sin pestañear", en: "Without blinking" },
      { es: "Bolitas seguidas sin errarle", en: "Balls in a row without a miss" },
      [5, 10, 15],
    ),
    counted(
      "matches",
      { es: "Otra vuelta", en: "Another round" },
      { es: "Partidas de la bolita jugadas", en: "Games of the cups played" },
      [5, 25, 100],
    ),
    feat(
      "seven_cups",
      { es: "Siete vasos a mil", en: "Seven cups at full speed" },
      {
        es: "Encontrá 10 bolitas con siete vasos a velocidad relámpago",
        en: "Find 10 balls with seven cups at lightning speed",
      },
    ),
    feat(
      "eagle_eye",
      { es: "Ojo de lince", en: "Eagle eye" },
      { es: "Encontrá 25 bolitas seguidas", en: "Find 25 balls in a row" },
    ),
  ],
  deeds: ({ found, bestRun, options }) =>
    done(
      { id: "finds", add: found },
      { id: "streak", reach: bestRun },
      { id: "matches", add: 1 },
      !options.party &&
        options.cups === MOST_CUPS &&
        options.speed === "lightning" &&
        found >= WITH_ALL && { id: "seven_cups", reach: 1 },
      !options.party && bestRun >= LYNX && { id: "eagle_eye", reach: 1 },
    ),
} satisfies GameAchievements<Game>;
