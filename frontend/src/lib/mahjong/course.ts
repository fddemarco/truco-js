/**
 * Mahjong solitaire's course: two short levels (which tiles are free, which pair to take).
 * The answers come from the game's own rules (board.ts, tiles.ts) over small boards, so a
 * lesson can't contradict the table (`course.test.ts` checks each one).
 */
import { answer, l, type Course, type Figure, type Option } from "$lib/learn/course";
import { freePairs, freeTiles, isFree, shapeOf, type Pair } from "./board";
import Board from "./Board.svelte";
import type { Place } from "./layouts";
import { faceName, matches, type Face } from "./tiles";

/** A small board: each tile as [face, x, y, z], in half tiles. */
type Tile = readonly [face: Face, x: number, y: number, z: number];

export function smallBoard(tiles: readonly Tile[]) {
  const places: Place[] = tiles.map(([, x, y, z]) => ({ x, y, z }));
  const faces = tiles.map(([face]) => face);
  const present = new Uint8Array(tiles.length).fill(1);
  return { places, faces, present, shape: shapeOf(places) };
}
type SmallBoard = ReturnType<typeof smallBoard>;

const UNIT = "clamp(0.85rem, 3cqw + 0.4rem, 1.5rem)";
const drawn = (board: SmallBoard, hint?: Pair): Figure => ({
  component: Board,
  props: { ...board, hint, unit: UNIT },
});
const tile = (face: Face): Figure => drawn(smallBoard([[face, 0, 0, 0]]));
const named = (face: Face): Option => ({
  text: l(faceName(face, "es"), faceName(face, "en")),
  figure: tile(face),
});
const pairOf = (a: Face, b: Face): Option => ({
  text: l(
    `${faceName(a, "es")} y ${faceName(b, "es")}`,
    `${faceName(a, "en")} and ${faceName(b, "en")}`,
  ),
  figure: drawn(
    smallBoard([
      [a, 0, 0, 0],
      [b, 2.4, 0, 0],
    ]),
  ),
});

// --- level 1: las fichas libres ----------------------------------------------------------

const row = smallBoard([
  ["d5", 0, 0, 0],
  ["b3", 2, 0, 0],
  ["dr", 4, 0, 0],
]);
const stack = smallBoard([
  ["c4", 0, 0, 0],
  ["d2", 2, 0, 0],
  ["we", 4, 0, 0],
  ["b6", 3, 0, 1],
]);
const two = smallBoard([
  ["d3", 0, 0, 0],
  ["b2", 2, 0, 0],
  ["c7", 4, 0, 0],
  ["dg", 6, 0, 0],
  ["wn", 2, 0, 1],
  ["d8", 4, 0, 1],
]);

const indexes = (board: SmallBoard) => board.faces.map((_, i) => i);
const free = (board: SmallBoard) => (i: number) => isFree(board.shape, board.present, i);

// --- level 2: qué par sacar --------------------------------------------------------------

const pairs: [Face, Face][] = [
  ["f1", "f3"],
  ["b2", "b3"],
  ["dr", "dg"],
];
const pairs2: [Face, Face][] = [
  ["s1", "f1"],
  ["s2", "s4"],
  ["c1", "d1"],
];

/** Three dragons are free: one covers a pair's tile, one closes nothing in. */
const choice = smallBoard([
  ["dr", 0, 0, 0],
  ["d4", 3, 0, 0],
  ["b7", 5, 0, 0],
  ["dr", 3, 0, 1],
  ["dr", 9, 0, 0],
  ["d4", 12, 0, 0],
]);
/** How many pairs can be taken after this one. */
export const opens = (board: SmallBoard, [a, b]: Pair): number => {
  const present = board.present.slice();
  present[a] = present[b] = 0;
  return freePairs(board.shape, present, board.faces).length;
};
const choices: Pair[] = [
  [0, 4],
  [0, 3],
];

const practice = { href: "/mahjong/play" };

export const MAHJONG_COURSE: Course = {
  game: "mahjong",
  base: "/mahjong",
  name: "Mahjong solitario",
  intro: l(
    "Dos niveles cortos: qué fichas podés sacar y cuáles conviene sacar primero.",
    "Two short levels: which tiles you can take, and which to take first.",
  ),
  levels: [
    {
      id: "fichas-libres",
      title: l("Las fichas libres", "Free tiles"),
      summary: l(
        "Cuándo una ficha se puede sacar y cuándo está trabada.",
        "When a tile can be taken and when it is blocked.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("El objetivo", "The goal"),
          body: l(
            "Hay una pila de fichas y la tenés que desarmar entera, sacando **dos iguales por vez**. Solo se pueden sacar las que están **libres**.",
            "There is a stack of tiles, and you have to take all of it apart, **two matching ones at a time**. You can only take tiles that are **free**.",
          ),
          figure: drawn(
            smallBoard([
              ["b1", 0, 0, 0],
              ["d1", 2.4, 0, 0],
              ["c1", 4.8, 0, 0],
              ["dr", 7.2, 0, 0],
            ]),
          ),
        },
        {
          kind: "info",
          title: l("Libre", "Free"),
          body: l(
            "Una ficha está libre si **no tiene nada encima** y tiene **abierto el lado izquierdo o el derecho**. Con un lado alcanza.",
            "A tile is free when it has **nothing on top** and its **left or right side is open**. One side is enough.",
          ),
          figure: drawn(row),
        },
        {
          kind: "choice",
          prompt: l(
            "¿Cuál de estas tres está **trabada**?",
            "Which of these three is **blocked**?",
          ),
          figure: drawn(row),
          options: row.faces.map(named),
          answer: answer(indexes(row), (i) => !free(row)(i)),
          explain: l(
            "La del medio tiene una ficha de cada lado. Las de las puntas tienen un lado abierto.",
            "The middle one has a tile on each side. The ones at the ends have an open side.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Ahora hay una encima. De las cuatro, ¿cuál de estas podés sacar?",
            "Now there is one on top. Of the four, which of these can you take?",
          ),
          figure: drawn(stack),
          options: [1, 2, 3].map((i) => named(stack.faces[i])),
          answer: answer([1, 2, 3], free(stack)),
          explain: l(
            "La de arriba está libre. Las dos que pisa están trabadas, aunque las tape a medias.",
            "The one on top is free. The two it lies on are blocked, even though it covers only part of each.",
          ),
        },
        {
          kind: "number",
          prompt: l("¿Cuántas fichas libres hay acá?", "How many free tiles are there here?"),
          figure: drawn(two),
          answer: freeTiles(two.shape, two.present).length,
          explain: l(
            "Las dos de arriba, que tienen un lado abierto cada una, y las dos de las puntas de abajo.",
            "The two on top, each with an open side, and the two at the ends below.",
          ),
        },
      ],
    },
    {
      id: "que-par-sacar",
      title: l("Qué par sacar", "Which pair to take"),
      summary: l(
        "Las flores, las estaciones y cómo no trabarse.",
        "Flowers, seasons and how not to get stuck.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Flores y estaciones", "Flowers and seasons"),
          body: l(
            "Casi todas las fichas hacen par solo con una igual. Hay dos excepciones: **cualquier flor hace par con cualquier flor**, y **cualquier estación con cualquier estación**. Las flores tienen la letra roja; las estaciones, un paisaje redondo.",
            "Almost every tile only matches one just like it. There are two exceptions: **any flower matches any flower**, and **any season matches any season**. Flowers have a red character; seasons have a round landscape.",
          ),
          figure: drawn(
            smallBoard(
              ["f1", "f2", "f3", "f4", "s1", "s2", "s3", "s4"].map(
                (face, i) => [face, (i % 4) * 2.4, i < 4 ? 0 : 2.4, 0] as const,
              ),
            ),
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Cuáles hacen par?", "Which ones match?"),
          options: pairs.map(([a, b]) => pairOf(a, b)),
          answer: answer(pairs, ([a, b]) => matches(a, b)),
          explain: l(
            "Son dos flores distintas, y las flores hacen par entre sí. Las otras tienen que ser iguales: ni el 2 con el 3 ni dos dragones de otro color.",
            "They are two different flowers, and flowers match each other. The others have to be the same: not a 2 with a 3, nor two dragons of different colours.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Y acá?", "And here?"),
          options: pairs2.map(([a, b]) => pairOf(a, b)),
          answer: answer(pairs2, ([a, b]) => matches(a, b)),
          explain: l(
            "Dos estaciones hacen par. Una estación con una flor, no.",
            "Two seasons match. A season and a flower don't.",
          ),
        },
        {
          kind: "info",
          title: l("Mirá qué destapa", "Look at what it uncovers"),
          body: l(
            "Todos los repartos se pueden ganar, pero no por cualquier camino. Cuando podés elegir, sacá el par que **destapa o abre más fichas**: primero las pilas altas y las filas largas. Si las cuatro iguales están libres, sacalas todas: ya no te sirven para nada más.",
            "Every deal can be won, but not by every path. When you have a choice, take the pair that **uncovers or opens the most tiles**: tall stacks and long rows first. If all four of a kind are free, take them all: they are of no more use.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Los tres dragones rojos están libres. ¿Qué dos sacás para poder seguir?",
            "The three red dragons are free. Which two do you take so you can go on?",
          ),
          figure: drawn(choice),
          options: [
            { text: l("Los dos que están en la mesa", "The two on the table") },
            { text: l("El de arriba y uno de los otros", "The one on top and one of the others") },
          ],
          answer: answer(choices, (pair) => opens(choice, pair) > 0),
          explain: l(
            "El de arriba tapa el 4 de círculos. Al sacarlo queda libre, y hace par con el otro 4. Con los otros dos dragones no se abre nada.",
            "The one on top covers the 4 of dots. Taking it frees that tile, which matches the other 4. The other two dragons open nothing.",
          ),
        },
        {
          kind: "info",
          title: l("Si te trabás", "If you get stuck"),
          body: l(
            "Podés **deshacer** los pares que quieras, pedir una **pista** o **mezclar** las fichas que quedan. Las pistas y las mezclas no cuentan para tu mejor tiempo; deshacer, sí se puede.",
            "You can **undo** as many pairs as you like, ask for a **hint** or **shuffle** the tiles left. A game with hints or shuffles doesn't count for your best time; one with undos does.",
          ),
        },
      ],
    },
  ],
};
