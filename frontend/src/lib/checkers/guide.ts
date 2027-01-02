/** Checkers for someone new: the controls and examples drawn on real positions (rules.ts). */
import { ARROWS, l, only, type Figure as Drawn, type Guide, type Text } from "$lib/guide/guide";
import { cellName } from "./cells";
import Figure from "./Figure.svelte";
import type { Marks } from "./marks";
import { lawful, position, START, type Move, type Placed, type Position } from "./rules";

const draw = (at: Position, label: Text, marks: Marks = {}, gone: number[] = []): Drawn => ({
  component: Figure,
  props: { at, label, marks, gone },
});
const BOARD = l("El tablero", "The board");

const white = (placed: Placed) => {
  const at = position(placed);
  return { at, moves: lawful(at, "white") };
};
const ends = (moves: Move[]) => moves.map((m) => m.path[m.path.length - 1]);
const from = (moves: Move[]) => [...new Set(moves.map((m) => m.path[0]))];
const taking = (move: Move): Marks => ({ last: move.path.slice(1), selected: [move.path[0]] });

const step = white({ w: "c3", b: "f6" });
const take = white({ w: "c3", b: "d4 h8" });
const chain = white({ w: "a1", b: "b2 d4 d6 h8" });
const flying = white({ W: "d4", b: "h2 a3" });
const landing = white({ W: "a1", b: "d4" });
const most = white({ w: "a3 g3", b: "b4 f4 d6 e7" });
const three = only(chain.moves);
const two = only(most.moves);
const shutIn = position({ w: "g3 f2 b2", b: "h4" });
if (lawful(shutIn, "black").length) throw new Error("bad example");

export const CHECKERS_GUIDE: Guide = {
  controls: [
    l(
      "Tocá una ficha tuya y después la casilla marcada donde va. También podés **arrastrarla**.",
      "Tap one of your pieces and then the marked cell it goes to. You can also **drag** it.",
    ),
    l(
      "Si comés varias, la ficha sigue sola. Cuando hay más de un camino, elegís vos cada salto.",
      "If you take several, the piece goes on by itself. When there is more than one way, you choose each jump.",
    ),
    l(
      "Cuando tenés que comer, las fichas que pueden hacerlo están **recuadradas**.",
      "When you have to take, the pieces that can are **outlined**.",
    ),
    l(
      "En una partida con soplar nadie te avisa que podés comer. Si el rival se olvida, tocá **Soplar** y después jugá.",
      "In a game with huffing nobody tells you that you can take. If your rival forgets, press **Huff** and then move.",
    ),
  ],
  keys: [
    { key: ARROWS, does: l("Ir por el tablero", "Move around the board") },
    { key: "Enter", does: l("Elegir la ficha o la casilla", "Choose the piece or the cell") },
    { key: "Esc", does: l("Dejar la ficha donde estaba", "Put the piece back") },
    { key: "S", does: l("Soplar", "Huff") },
  ],
  examples: [
    {
      title: l("Cómo se empieza", "How it starts"),
      body: l(
        "Cada uno tiene **doce fichas**. Se juega solo en las casillas oscuras y empiezan las blancas.",
        "Each player has **twelve pieces**. Only the dark cells are played on, and white starts.",
      ),
      figure: draw(START, BOARD),
    },
    {
      title: l("Mover", "Moving"),
      body: l(
        "La ficha va en diagonal, **una casilla para adelante**. Nunca vuelve.",
        "A piece goes diagonally, **one cell forward**. It never goes back.",
      ),
      figure: draw(step.at, BOARD, { selected: from(step.moves), target: ends(step.moves) }),
      result: l(
        `De c3 puede ir a ${ends(step.moves).map(cellName).join(" o ")}`,
        `From c3 it can go to ${ends(step.moves).map(cellName).join(" or ")}`,
      ),
    },
    {
      title: l("Comer", "Taking"),
      body: l(
        "Si al lado hay una rival y **atrás está libre**, la saltás y la sacás. Es obligatorio.",
        "If a rival's piece is next to yours and **the cell behind is free**, you jump over it and take it. You have to.",
      ),
      figure: draw(take.at, BOARD, { selected: from(take.moves), capture: ends(take.moves) }),
      result: l(
        `Salta a ${cellName(ends(take.moves)[0])} y se lleva la de d4`,
        `It jumps to ${cellName(ends(take.moves)[0])} and takes the one on d4`,
      ),
    },
    {
      title: l("Seguir comiendo", "Taking on"),
      body: l(
        "Si desde donde cayó puede comer otra, **sigue** en la misma jugada.",
        "If it can take another from where it landed, it **goes on** in the same move.",
      ),
      figure: draw(chain.at, BOARD, taking(three), three.taken),
      result: l(
        `${three.path.map(cellName).join(" → ")}: come ${three.taken.length}`,
        `${three.path.map(cellName).join(" → ")}: takes ${three.taken.length}`,
      ),
    },
    {
      title: l("Si hay varias, la que más come", "If there are several, the one that takes most"),
      body: l(
        "Tenés que comer **la mayor cantidad**. Si es la misma, la que se lleve más damas, y si no, con la dama.",
        "You have to take **the most pieces**. If it's the same number, the most checkers, and if not, with your king.",
      ),
      figure: draw(most.at, BOARD, taking(two), two.taken),
      result: l(
        `La de ${cellName(two.path[0])} come ${two.taken.length}: es esa`,
        `The one on ${cellName(two.path[0])} takes ${two.taken.length}: that's the one`,
      ),
    },
    {
      title: l("La dama", "The king"),
      body: l(
        "La ficha que llega a la **última fila** se hace dama. Va para adelante y para atrás, **todo lo que quiera**.",
        "A piece that reaches the **last row** becomes a king. It goes forward and backward, **as far as it likes**.",
      ),
      figure: draw(flying.at, BOARD, {
        selected: from(flying.moves),
        target: ends(flying.moves),
      }),
      result: l(
        `Puede ir a ${flying.moves.length} casillas`,
        `It can go to ${flying.moves.length} cells`,
      ),
    },
    {
      title: l("La dama come de lejos", "The king takes from afar"),
      body: l(
        "No hace falta que esté al lado, y cae en **cualquier casilla libre** que siga.",
        "The piece needn't be next to it, and it lands on **any free cell** beyond.",
      ),
      figure: draw(landing.at, BOARD, {
        selected: from(landing.moves),
        capture: ends(landing.moves),
      }),
      result: l(
        `Come la de d4 y elige entre ${ends(landing.moves).map(cellName).join(", ")}`,
        `It takes the one on d4 and chooses between ${ends(landing.moves).map(cellName).join(", ")}`,
      ),
    },
    {
      title: l("Quién gana", "Who wins"),
      body: l(
        "El que se come **todas** las del rival, o lo deja **sin poder mover**. Si no pasa nada por mucho tiempo, son **tablas**.",
        "Whoever takes **all** the rival's pieces, or leaves them **unable to move**. If nothing happens for a long time, it is a **draw**.",
      ),
      figure: draw(shutIn, BOARD),
      result: l(
        "La negra no puede ni mover ni comer: ganan las blancas",
        "Black can neither move nor take: white wins",
      ),
    },
  ],
};

export default CHECKERS_GUIDE;
