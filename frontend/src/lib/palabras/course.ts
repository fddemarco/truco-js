/**
 * The word game's course: three short levels (putting words down, the points, the comodín and
 * the end), each ending in a practice game against a bot. Every answer a rule decides is
 * worked out by `board.ts`, so a lesson can't contradict the game (`course.test.ts` checks each
 * one). The words are ones Spanish and English share, spelled with tiles worth the same in
 * both, so a lesson reads right in either language.
 */
import { i18n } from "$lib/i18n.svelte";
import { answer, l, type Course, type Figure as Drawing, type Practice } from "$lib/learn/course";
import { CENTRE, count, EMPTY, FULL_RACK, SIZE, valueOf, type Placed } from "./board";
import Figure from "./Figure.svelte";
import { NAME, type PalabrasCreate } from "./types";

/** The learner against a fácil bot, with hints, in the app's language. */
const practice: Practice = {
  path: "/api/palabras",
  body: ({ name, character }): PalabrasCreate => ({
    lengua: i18n.locale,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

type Window = [number, number, number, number];

/** Letters in a line from a square; a lower-case one is a comodín, a space is skipped. */
export function word(text: string, row: number, col: number, down = false): Placed[] {
  return text.split("").flatMap((x, i) =>
    x === " "
      ? []
      : {
          row: row + (down ? i : 0),
          col: col + (down ? 0 : i),
          letter: x.toUpperCase(),
          comodin: x !== x.toUpperCase(),
        },
  );
}

/** A board with these words on it. */
export function board(...words: Placed[][]): string[] {
  const rows = Array.from({ length: SIZE }, () => EMPTY.repeat(SIZE).split(""));
  for (const p of words.flat()) rows[p.row][p.col] = p.comodin ? p.letter.toLowerCase() : p.letter;
  return rows.map((r) => r.join(""));
}

const draw = (props: Record<string, unknown>): Drawing => ({ component: Figure, props });
const play = (rows: string[], placed: Placed[], window: Window, small = false) =>
  draw({ rows, placed, window, small });

const legal = (rows: string[]) => (placed: Placed[]) => count(rows, placed, "es")!.ok;
function points(rows: string[], placed: Placed[]): number {
  const made = count(rows, placed, "es");
  if (!made?.ok) throw new Error("not a play");
  return made.points;
}

const C = CENTRE;
const LETTERS = [l("Jugada A", "Play A"), l("Jugada B", "Play B"), l("Jugada C", "Play C")];
const options = (rows: string[], plays: Placed[][], window: Window) =>
  plays.map((p, i) => ({ text: LETTERS[i], figure: play(rows, p, window, true) }));

// --- level 1: putting words down ---------------------------------------------------------------

const empty = board();
const middle: Window = [C - 3, C - 3, 7, 7];
const firsts = [word("SOL", C - 1, C - 1), word("SOL", C, C - 1), word("SO L", C, C - 2)];
const solar = board(word("SOLAR", C, C - 2));
const seconds = [
  word("IDEA", C + 2, C - 2), // touches nothing
  word("T A", C - 3, C + 2, true), // a gap
  word("T RO", C - 1, C - 1, true), // TORO, down through the O
];

// --- level 2: the points -------------------------------------------------------------------------

const sol = word("SOL", C, C - 1);
const costa = word("CO TA", C - 2, C - 2, true); // down through the S of SOLAR
const solo = board(word("SOLO", C, C - 2));
const sale = word("SALE", C, C + 2, true); // SOLO grows to SOLOS
const seven = word("CENTRAL", C, C - 3);

// --- level 3: the comodín, changing tiles and the end -----------------------------------------------

const wild = word("SoL", C, C - 1);
const bag = 3;
const left = "DAC";
const leftOver = left.split("").reduce((sum, x) => sum + valueOf("es", x), 0);

export const PALABRAS_COURSE: Course = {
  game: "palabras",
  base: "/palabras",
  name: NAME,
  intro: l(
    "Tres niveles cortos: poner palabras, contar puntos y los finales. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: putting words down, counting points and the end. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "palabras",
      title: l("Poner palabras", "Putting words down"),
      summary: l(
        "El sol, por dónde se sigue y qué dice el diccionario.",
        "The sun, where to go on from and what the dictionary says.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Siete fichas", "Seven tiles"),
          body: l(
            "Tenés **siete fichas** en el atril. En tu turno ponés algunas en el tablero para formar una palabra, y sacás otras tantas de la bolsa. Gana quien suma más puntos.",
            "You have **seven tiles** on your rack. On your turn you put some on the board to make a word, and draw as many from the bag. The most points win.",
          ),
          figure: draw({ tiles: "SOLARDE" }),
        },
        {
          kind: "choice",
          prompt: l(
            "La primera palabra pasa por **el sol**, en una línea y sin huecos. ¿Cuál vale?",
            "The first word crosses **the sun**, in one line with no gaps. Which one is allowed?",
          ),
          options: options(empty, firsts, middle),
          answer: answer(firsts, legal(empty)),
          explain: l(
            "La B pasa por el sol. La A no lo toca, y la C deja un hueco.",
            "B crosses the sun. A misses it, and C leaves a gap.",
          ),
        },
        {
          kind: "info",
          title: l("Después, tocando", "After that, touching"),
          body: l(
            "Las demás palabras tienen que **tocar** alguna ficha del tablero. Podés cruzar una palabra y usar sus letras, alargarla o ponerte al lado. Todo lo que se lea de corrido, a lo ancho o a lo alto, tiene que ser una palabra.",
            "Every later word has to **touch** a tile on the board. You can cross a word and use its letters, make it longer, or go beside it. Everything that reads in a row, across or down, has to be a word.",
          ),
          figure: play(solar, seconds[2], middle),
        },
        {
          kind: "choice",
          prompt: l(
            "En el tablero está SOLAR. ¿Qué jugada vale?",
            "SOLAR is on the board. Which play is allowed?",
          ),
          options: options(solar, seconds, middle),
          answer: answer(seconds, legal(solar)),
          explain: l(
            "La C usa la O de SOLAR para formar TORO. La A no toca nada, y la B deja un hueco.",
            "C uses the O of SOLAR to make TORO. A touches nothing, and B leaves a gap.",
          ),
        },
        {
          kind: "info",
          title: l("El diccionario", "The dictionary"),
          body: l(
            "La app busca cada palabra. Si no la encuentra, las fichas **vuelven al atril** y seguís jugando: probar no cuesta nada. No valen los nombres propios ni las siglas. Los acentos no cuentan, y la Ñ es otra letra que la N.",
            "The app looks every word up. If it can't find one, the tiles **come back to your rack** and you go on: trying costs nothing. Names and acronyms don't count. Accents don't matter, and Ñ is a different letter from N.",
          ),
        },
      ],
    },
    {
      id: "puntos",
      title: l("Los puntos", "The points"),
      summary: l(
        "Letras, casillas que multiplican, palabras cruzadas y las siete fichas.",
        "Letters, squares that multiply, crossing words and all seven tiles.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Lo que valen", "What they are worth"),
          body: l(
            "Cada ficha dice cuánto vale: las letras más comunes, 1. Las casillas de color multiplican lo que se les pone encima: **el círculo, la letra; el rombo, la palabra entera**. El vacío, por dos; el lleno, por tres. El sol también duplica la palabra.",
            "Each tile says what it is worth: the most common letters, 1. The coloured squares multiply what is put on them: **the circle, the letter; the diamond, the whole word**. An empty one doubles, a full one triples. The sun doubles the word too.",
          ),
          figure: draw({ tiles: "SOLD", legend: true }),
        },
        {
          kind: "number",
          prompt: l(
            "Abrís con SOL, que pasa por el sol. ¿Cuántos puntos?",
            "You open with SOL, across the sun. How many points?",
          ),
          figure: play(empty, sol, middle),
          answer: points(empty, sol),
          explain: l(
            "Tres letras de 1 suman 3, y el sol duplica la palabra: 6.",
            "Three letters worth 1 make 3, and the sun doubles the word: 6.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Cruzás SOLAR con COSTA. La O cae en un círculo ×2. ¿Cuántos puntos?",
            "You cross SOLAR with COSTA. The O lands on a ×2 circle. How many points?",
          ),
          figure: play(solar, costa, middle),
          answer: points(solar, costa),
          explain: l(
            "C 2, la O 1 × 2 = 2, y S, T y A 1 cada una: 7. La S ya estaba, pero cuenta en la palabra nueva.",
            "C 2, the O 1 × 2 = 2, and S, T and A 1 each: 7. The S was already there, but it counts in the new word.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Con SALE hacia abajo, SOLO se vuelve SOLOS. La A cae en un ×2. ¿Cuántos puntos?",
            "SALE going down turns SOLO into SOLOS. The A lands on a ×2. How many points?",
          ),
          figure: play(solo, sale, [C - 2, C - 3, 7, 7]),
          answer: points(solo, sale),
          explain: l(
            "Cobrás las dos: SALE vale 5, con la A duplicada, y SOLOS otros 5. La S cuenta en ambas.",
            "You score both: SALE is worth 5, with the A doubled, and SOLOS another 5. The S counts in each.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Poner **las siete fichas** suma ${FULL_RACK} más. Abrís con CENTRAL sobre el sol. ¿Cuántos puntos?`,
            `Putting down **all seven tiles** adds ${FULL_RACK}. You open with CENTRAL across the sun. How many points?`,
          ),
          figure: play(empty, seven, middle),
          answer: points(empty, seven),
          explain: l(
            "Las letras suman 8, el sol las duplica a 16, y con los 40 de premio son 56.",
            "The letters make 8, the sun doubles them to 16, and the 40 on top make 56.",
          ),
        },
      ],
    },
    {
      id: "final",
      title: l("Comodines y final", "Comodines and the end"),
      summary: l(
        "La ficha que es cualquier letra, cambiar fichas y cómo termina.",
        "The tile that is any letter, changing tiles and how it ends.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("El comodín", "The comodín"),
          body: l(
            "Hay dos **comodines**. Al ponerlo decís qué letra es, y lo sigue siendo toda la partida. Vale 0 puntos. En español es la única manera de poner una K o una W.",
            "There are two **comodines** (blanks). When you put one down you say which letter it is, and it stays that letter for the whole partida. It is worth 0. In Spanish it is the only way to put down a K or a W.",
          ),
          figure: draw({ tiles: "?" }),
        },
        {
          kind: "number",
          prompt: l(
            "Abrís con SOL, y la O es un comodín. ¿Cuántos puntos?",
            "You open with SOL, and the O is a comodín. How many points?",
          ),
          figure: play(empty, wild, middle),
          answer: points(empty, wild),
          explain: l(
            "S y L valen 1, el comodín 0, y el sol duplica la palabra: 4.",
            "S and L are worth 1, the comodín 0, and the sun doubles the word: 4.",
          ),
        },
        {
          kind: "info",
          title: l("Cambiar o pasar", "Change or pass"),
          body: l(
            "Si no te sale nada, podés **cambiar** las fichas que quieras por otras de la bolsa. Usa tu turno. También podés pasar.",
            "If nothing comes up, you can **change** any of your tiles for others from the bag. It takes your turn. You can pass, too.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `En la bolsa quedan ${bag} fichas. ¿Cuántas podés cambiar como mucho?`,
            `There are ${bag} tiles left in the bag. How many can you change at most?`,
          ),
          answer: bag,
          explain: l(
            "Tantas como queden en la bolsa. Con la bolsa vacía ya no se cambia.",
            "As many as there are in the bag. Once it is empty you can't change any more.",
          ),
        },
        {
          kind: "info",
          title: l("El final", "The end"),
          body: l(
            "Termina cuando la bolsa está vacía y alguien **se queda sin fichas**, o tras dos vueltas sin ninguna palabra. Cada uno resta lo que valen las fichas que le quedaron, y quien se quedó sin ninguna suma lo de los demás.",
            "It ends when the bag is empty and someone **runs out of tiles**, or after two rounds without a word. Everyone loses what the tiles they are left with are worth, and whoever ran out gains it.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Te quedaste sin fichas y a tu rival le quedaron estas. ¿Cuántos puntos sumás?",
            "You ran out of tiles and your rival is left with these. How many points do you gain?",
          ),
          figure: draw({ tiles: left }),
          answer: leftOver,
          explain: l(
            "D 2, A 1 y C 2: 5 para vos, y 5 menos para tu rival.",
            "D 2, A 1 and C 2: 5 for you, and 5 less for your rival.",
          ),
        },
      ],
    },
  ],
};
