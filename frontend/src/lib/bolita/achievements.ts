/** Dónde está la bolita's achievements: what they are, and what a finished game adds to each. */
import { done, makers } from "../achievements/make.ts";
import type { GameAchievements } from "../achievements/levels";
import { GLYPHS } from "./medals.ts";
import type { Game } from "./game";

const { counted, hazana } = makers(GLYPHS);
const MOST_CUPS = 7;
const WITH_ALL = 10;
const LYNX = 25;

export default {
  small: true,
  hazanas: {
    es: "Una sola vez, y sin Modo Fiesta: casi nunca pasan sin buscarlas.",
    en: "Just once, and without Modo Fiesta: they hardly ever happen unless you try.",
  },
  list: [
    counted(
      "encontradas",
      { es: "Cazabolitas", en: "Ball hunter" },
      { es: "Bolitas encontradas", en: "Balls found" },
      [25, 100, 500],
    ),
    counted(
      "racha",
      { es: "Sin pestañear", en: "Without blinking" },
      { es: "Bolitas seguidas sin errarle", en: "Balls in a row without a miss" },
      [5, 10, 15],
    ),
    counted(
      "partidas",
      { es: "Otra vuelta", en: "Another round" },
      { es: "Partidas de la bolita jugadas", en: "Games of the cups played" },
      [5, 25, 100],
    ),
    hazana(
      "siete_vasos",
      { es: "Siete vasos a mil", en: "Seven cups at full speed" },
      {
        es: "Encontrá 10 bolitas con siete vasos a velocidad relámpago",
        en: "Find 10 balls with seven cups at lightning speed",
      },
    ),
    hazana(
      "ojo_de_lince",
      { es: "Ojo de lince", en: "Eagle eye" },
      { es: "Encontrá 25 bolitas seguidas", en: "Find 25 balls in a row" },
    ),
  ],
  deeds: ({ found, bestRun, options }) =>
    done(
      { id: "encontradas", add: found },
      { id: "racha", reach: bestRun },
      { id: "partidas", add: 1 },
      !options.party &&
        options.cups === MOST_CUPS &&
        options.speed === "relampago" &&
        found >= WITH_ALL && { id: "siete_vasos", reach: 1 },
      !options.party && bestRun >= LYNX && { id: "ojo_de_lince", reach: 1 },
    ),
} satisfies GameAchievements<Game>;
