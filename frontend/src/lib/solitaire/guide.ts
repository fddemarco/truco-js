/** The solitaire for someone new: the controls and examples checked by the engine's rules. */
import {
  cards,
  l,
  SPACE,
  type Card,
  type Figure as Drawn,
  type Guide,
  type Text,
} from "$lib/guide/guide";
import Figure from "./Figure.svelte";
import { SUITS, type Suit } from "$lib/cards";
import { cardOf, stacks, TOP_VALUE, valueOf } from "./game";

type Column = { caption?: Text; down?: number; up: Card[]; lit?: number[] };
const draw = (...columns: Column[]): Drawn => ({ component: Figure, props: { columns } });
/** A card of the guide as the engine's. */
const idOf = (c: Card) => cardOf(c.number - 1, SUITS.indexOf(c.suit as Suit));
const goes = (card: Card, on: Card) => stacks(idOf(card), idOf(on));

const run = cards("12o 11c 10e 9b");
if (!run.every((c, i) => !i || goes(c, run[i - 1]))) throw new Error("not a run");
const on = cards("7o")[0];
const [yes, no] = cards("6c 6o");
if (!goes(yes, on) || goes(no, on)) throw new Error("bad example");
const target = cards("10e")[0];
const moved = cards("9b 8o");
if (!goes(moved[0], target) || !goes(moved[1], moved[0])) throw new Error("bad example");
const king = cards("12c")[0];
if (valueOf(idOf(king)) !== TOP_VALUE) throw new Error("bad example");

export const SOLITAIRE_GUIDE: Guide = {
  controls: [
    l(
      "Tocá una carta y va sola al primer lugar donde entra. También podés arrastrarla y elegir.",
      "Tap a card and it goes to the first place it fits. You can also drag it and choose.",
    ),
    l("Tocá el **mazo** para dar vuelta otra carta.", "Tap the **stock** to turn another card."),
    l(
      "**Deshacer** vuelve atrás las veces que quieras, y **Pista** marca la próxima jugada.",
      "**Undo** goes back as many times as you like, and **Hint** marks the next move.",
    ),
  ],
  keys: [
    { key: SPACE, does: l("Dar vuelta el mazo", "Turn the stock") },
    { key: "1-7", does: l("Mover desde una columna", "Move from a column") },
    { key: "P", does: l("Jugar la carta del pozo", "Play the waste's card") },
    { key: "Z", does: l("Deshacer", "Undo") },
    { key: "H", does: l("Pista", "Hint") },
    { key: "N", does: l("Partida nueva", "New game") },
  ],
  examples: [
    {
      title: l("El objetivo", "The goal"),
      body: l(
        "Llevar todas las cartas a las cuatro **pilas**, una por palo, **del as al rey**.",
        "Take every card to the four **piles**, one per suit, **from the ace to the king**.",
      ),
      rows: [
        {
          caption: l("La pila de oros va creciendo", "The pile of coins grows"),
          cards: cards("1o 2o 3o 4o 5o"),
        },
      ],
    },
    {
      title: l("Las columnas, al revés", "Columns, the other way round"),
      body: l(
        "En las siete columnas las cartas van **de mayor a menor**, cada una sobre una de **otro palo**.",
        "In the seven columns the cards go **from high to low**, each one on a card of **another suit**.",
      ),
      figure: draw({ up: run }),
    },
    {
      title: l("Qué entra y qué no", "What fits and what doesn't"),
      body: l(
        "Sobre el 7 de oros va un 6 de cualquier palo **menos oros**.",
        "On the 7 of coins goes a 6 of any suit **but coins**.",
      ),
      figure: draw(
        { caption: l("Sí ✓", "Yes ✓"), up: [on, yes], lit: [1] },
        { caption: l("No ✗", "No ✗"), up: [on, no] },
      ),
    },
    {
      title: l("Mover varias juntas", "Moving several together"),
      body: l(
        "Si están en orden, se mueven todas a la vez. La carta tapada que queda última **se da vuelta**: destapar es lo que te hace avanzar.",
        "If they are in order, they all move at once. The face-down card left last **is turned over**: that is how you get ahead.",
      ),
      figure: draw(
        { caption: l("De acá", "From here"), down: 3, up: moved, lit: [0, 1] },
        { caption: l("Acá", "To here"), down: 1, up: [target] },
      ),
    },
    {
      title: l("Una columna vacía", "An empty column"),
      body: l(
        "Ahí solo puede ir un **rey**, solo o con las que tiene encima.",
        "Only a **king** can go there, alone or with the cards on it.",
      ),
      figure: draw(
        { caption: l("Vacía", "Empty"), up: [] },
        { caption: l("El rey", "The king"), up: [king], lit: [0] },
      ),
    },
    {
      title: l("El mazo y el pozo", "The stock and the waste"),
      body: l(
        "Cuando no hay más jugadas, das vuelta cartas del mazo. Solo se juega **la última** del pozo. Si el mazo se acaba, empieza otra vez.",
        "When you run out of moves, turn cards from the stock. Only **the last one** on the waste can be played. When the stock runs out, it starts again.",
      ),
      rows: [{ caption: l("El pozo", "The waste"), cards: cards("5b 11o 4c"), lit: [2] }],
    },
  ],
};

export default SOLITAIRE_GUIDE;
