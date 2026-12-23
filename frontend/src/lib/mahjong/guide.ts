/** Mahjong solitaire for someone new: the controls and examples checked by board.ts. */
import { l, type Figure as Drawn, type Guide } from "$lib/guide/guide";
import { freePairs, isFree } from "./board";
import Board from "./Board.svelte";
import { smallBoard } from "./course";

type Small = ReturnType<typeof smallBoard>;
/** The blocked tiles are dimmed, as at the table. */
const draw = (board: Small): Drawn => ({
  component: Board,
  props: { ...board, assisted: true, unit: "1.15rem" },
});
const free = (board: Small) => board.faces.map((_, i) => isFree(board.shape, board.present, i));
function check(board: Small, expected: boolean[]): Small {
  if (free(board).join() !== expected.join()) throw new Error("bad example");
  return board;
}

const pair = smallBoard([
  ["b5", 0, 0, 0],
  ["b5", 2.6, 0, 0],
]);
const row = check(
  smallBoard([
    ["d5", 0, 0, 0],
    ["b3", 2, 0, 0],
    ["dr", 4, 0, 0],
  ]),
  [true, false, true],
);
const stack = check(
  smallBoard([
    ["d2", 0, 0, 0],
    ["we", 2, 0, 0],
    ["b6", 1, 0, 1],
  ]),
  [false, false, true],
);
const flowers = smallBoard([
  ["f1", 0, 0, 0],
  ["f3", 2.6, 0, 0],
  ["s1", 6.2, 0, 0],
  ["s4", 8.8, 0, 0],
]);
const table = smallBoard([
  ["d4", 0, 0, 0],
  ["b7", 2, 0, 0],
  ["dg", 4, 0, 0],
  ["d4", 6, 0, 0],
  ["b7", 3, 0, 1],
]);
for (const board of [pair, table])
  if (freePairs(board.shape, board.present, board.faces).length !== 1) throw new Error("bad pair");
if (freePairs(flowers.shape, flowers.present, flowers.faces).length !== 2)
  throw new Error("bad pairs");

export const MAHJONG_GUIDE: Guide = {
  controls: [
    l(
      "Tocá una ficha y después su par: las dos se van.",
      "Tap a tile and then its match: both go away.",
    ),
    l(
      "**Pista** marca un par, **Deshacer** lo devuelve y **Mezclar** cambia de lugar lo que queda.",
      "**Hint** marks a pair, **Undo** puts it back and **Shuffle** moves what is left around.",
    ),
    l(
      "**Libres** oscurece las fichas que no se pueden sacar.",
      "**Free** darkens the tiles that can't be taken.",
    ),
  ],
  keys: [
    { key: "H", does: l("Pista", "Hint") },
    { key: "Z", does: l("Deshacer", "Undo") },
  ],
  examples: [
    {
      title: l("Sacar pares", "Taking pairs"),
      body: l(
        "Sacás **dos fichas iguales** por vez. Ganás cuando no queda ninguna en la mesa.",
        "You take **two equal tiles** at a time. You win when there are none left on the table.",
      ),
      figure: draw(pair),
    },
    {
      title: l("Tiene que tener un lado libre", "One side has to be open"),
      body: l(
        "Una ficha se puede sacar si a su **izquierda o a su derecha** no hay otra. La del medio, oscurecida, está trabada.",
        "A tile can be taken if there is nothing on its **left or its right**. The one in the middle, darkened, is blocked.",
      ),
      figure: draw(row),
      result: l("Se pueden sacar las de las puntas", "The ones at the ends can be taken"),
    },
    {
      title: l("Y nada encima", "And nothing on top"),
      body: l(
        "Si otra ficha la tapa, aunque sea **a medias**, tampoco se puede sacar.",
        "If another tile covers it, even **halfway**, it can't be taken either.",
      ),
      figure: draw(stack),
      result: l("Primero hay que sacar la de arriba", "The one on top has to go first"),
    },
    {
      title: l("Las flores y las estaciones", "Flowers and seasons"),
      body: l(
        "Son la excepción: hacen par **aunque sean distintas**, flor con flor y estación con estación.",
        "They are the exception: they match **even when they differ**, a flower with a flower and a season with a season.",
      ),
      figure: draw(flowers),
    },
    {
      title: l("Qué par conviene", "Which pair to take"),
      body: l(
        "Sacá primero los pares que **destraban** otras fichas. Acá los círculos de las puntas abren los lados.",
        "Take the pairs that **free** other tiles first. Here the circles at the ends open the sides.",
      ),
      figure: draw(table),
    },
  ],
};

export default MAHJONG_GUIDE;
