/**
 * The solitario's course: three short levels (the columns, the pilas and the mazo, choosing
 * well), each ending in a game. Every answer a rule decides is worked out by the engine's own
 * rules, so a lesson can't contradict the game (`course.test.ts` checks each one).
 */
import type { Suit } from "$lib/cards";
import { SUITS } from "$lib/cards";
import { answer, cards, l, type Card, type Course, type SoloPractice } from "$lib/learn/course";
import { cardOf, numbersOf, stacks, topValue, valueOf } from "./game";

const practice: SoloPractice = { href: "/solitario/play" };

/** A lesson's card as the engine's, in the deck of 40. */
export const idOf = (c: Card) =>
  cardOf(numbersOf(40).indexOf(c.number), SUITS.indexOf(c.suit as Suit));
const fits = (card: Card, on: Card) => stacks(idOf(card), idOf(on));
const one = (code: string) => cards(code)[0];
const each = (xs: Card[]) => xs.map((c) => ({ cards: [c] }));

const column = l("La última carta de la columna", "The last card of the column");

// --- level 1: the columns -------------------------------------------------------------------
const on1 = one("7o");
const options1 = cards("6o 6c 5e 10b");
const on2 = one("10c");
const options2 = cards("9e 7e 7c 11b");
const options3 = cards("1o 7e 12c 11b");

// --- level 2: the pilas and the mazo ---------------------------------------------------------
const piles = cards("3o 1c 2e");
const options4 = cards("4o 3c 2b 4e");
/** Whether a card is the next one of its suit's pila, going by the card each pila shows. */
function goesUp(card: Card): boolean {
  const top = piles.find((p) => p.suit === card.suit);
  return valueOf(idOf(card)) === (top ? valueOf(idOf(top)) + 1 : 0);
}
const turned = cards("5b 11o 4c");
const mazo = 12;

// --- level 3: choosing well ------------------------------------------------------------------
/** Columns whose last card, a 5, can go on the same 6: how many cards each has face down. */
const hidden = [0, 4, 1];
const most = Math.max(...hidden);

export const SOLITARIO_COURSE: Course = {
  game: "solitario",
  base: "/solitario",
  name: "Solitario español",
  intro: l(
    "Tres niveles cortos: las columnas, las pilas con el mazo, y cómo elegir la jugada.",
    "Three short levels: the columns, the pilas and the mazo, and how to choose a move.",
  ),
  levels: [
    {
      id: "columnas",
      title: l("Las columnas", "The columns"),
      summary: l(
        "Bajar de a uno, siempre sobre otro palo.",
        "Going down one at a time, always onto another suit.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("De mayor a menor, y otro palo", "Going down, and another suit"),
          body: l(
            "En las siete columnas las cartas van **de mayor a menor**, y cada una sobre una de **otro palo**. No importa cuál, mientras no sea el mismo.",
            "In the seven columns the cards go **down**, each one on a card of **another suit**. Any suit will do, as long as it isn't the same.",
          ),
          rows: [{ cards: cards("12o 11c 10e 7b") }],
        },
        {
          kind: "choice",
          prompt: l(
            "¿Qué carta va sobre el **7 de oros**?",
            "Which card goes on the **7 de oros**?",
          ),
          rows: [{ caption: column, cards: [on1] }],
          options: each(options1),
          answer: answer(options1, (c) => fits(c, on1)),
          explain: l(
            "Un 6 que no sea de oros. El 6 de oros es del mismo palo, y el 5 se saltea una carta.",
            "A 6 that isn't an oro. The 6 de oros is of the same suit, and the 5 skips a card.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Con la baraja de 40, ¿qué carta va sobre la **sota de copas** (10)?",
            "With the deck of 40, which card goes on the **sota de copas** (10)?",
          ),
          rows: [{ caption: column, cards: [on2] }],
          options: each(options2.filter((c) => numbersOf(40).includes(c.number))),
          answer: answer(
            options2.filter((c) => numbersOf(40).includes(c.number)),
            (c) => fits(c, on2),
          ),
          explain: l(
            "En la baraja del truco no hay ochos ni nueves: debajo de la sota viene el siete. De copas no puede ser, así que va el 7 de espadas.",
            "Truco's deck has no ochos or nueves: the siete comes right below the sota. It can't be a copa, so it's the 7 de espadas.",
          ),
        },
        {
          kind: "info",
          title: l("Mover una escalera", "Moving a run"),
          body: l(
            "Podés mover una carta boca arriba **con todas las que tiene encima**. Cuando una carta tapada queda última, se da vuelta.",
            "You can move a face-up card **with every card on top of it**. When a face-down card is left last, it is turned over.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Se vació una columna. ¿Cuál de estas cartas puede ir ahí?",
            "A column is empty. Which of these cards can go there?",
          ),
          options: each(options3),
          answer: answer(options3, (c) => valueOf(idOf(c)) === topValue(40)),
          explain: l(
            "En una columna vacía solo va un rey, solo o con su escalera.",
            "Only a rey goes in an empty column, alone or with its run.",
          ),
        },
      ],
    },
    {
      id: "pilas-y-mazo",
      title: l("Las pilas y el mazo", "The pilas and the mazo"),
      summary: l(
        "Subir cada palo desde el as, y sacar cartas del mazo.",
        "Taking each suit up from the as, and turning the mazo.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Las cuatro pilas", "The four pilas"),
          body: l(
            "Ganás cuando las cuatro **pilas** de arriba están completas. Cada una es de un palo: empieza con el as y sube de a una **del mismo palo** hasta el rey.",
            "You win when the four **pilas** at the top are complete. Each is one suit: it starts with the as and goes up one card at a time **in the same suit** to the rey.",
          ),
          rows: [{ cards: cards("1o 2o 3o 4o") }],
        },
        {
          kind: "choice",
          prompt: l(
            "Las pilas de oros, copas y espadas van por estas cartas y la de bastos está vacía. ¿Cuál puede subir?",
            "The pilas of oros, copas and espadas show these cards and the bastos one is empty. Which card can go up?",
          ),
          rows: [{ caption: l("Las pilas", "The pilas"), cards: piles }],
          options: each(options4),
          answer: answer(options4, goesUp),
          explain: l(
            "La de oros va por el 3: sigue el 4 de oros. A las otras les falta una carta antes, y bastos espera su as.",
            "The oros are up to the 3, so the 4 de oros is next. The others miss a card before, and bastos wait for their as.",
          ),
        },
        {
          kind: "info",
          title: l("El mazo y el pozo", "The mazo and the pozo"),
          body: l(
            "Con el mazo das vuelta cartas sobre el **pozo**, de a una o de a tres. Solo se juega **la última** del pozo. Cuando se termina, el pozo se da vuelta y vuelve a ser el mazo, todas las veces que quieras.",
            "The mazo turns cards onto the **pozo**, one or three at a time. Only **the last** card of the pozo can be played. When it runs out, the pozo is turned over and is the mazo again, as many times as you like.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "De a tres, salieron estas cartas en este orden. ¿Cuál podés jugar?",
            "Three at a time, these cards came out in this order. Which one can you play?",
          ),
          rows: [{ caption: l("El pozo", "The pozo"), cards: turned }],
          options: each(turned),
          answer: turned.length - 1,
          explain: l(
            "La última que salió, el 4 de copas. Si la jugás, queda libre el caballo de oros.",
            "The last one out, the 4 de copas. If you play it, the caballo de oros is free.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Con ${mazo} cartas en el mazo y de a tres, ¿cuántas veces lo das vuelta hasta que se termina?`,
            `With ${mazo} cards in the mazo, three at a time, how many turns until it runs out?`,
          ),
          answer: mazo / 3,
          explain: l(
            "12 entre 3 son 4 vueltas, y en cada una ves una sola carta que se puede jugar. Al sacar una, en la próxima pasada se ven otras.",
            "12 by 3 is 4 turns, and each shows a single card you can play. Once you take one, the next time around shows different ones.",
          ),
        },
      ],
    },
    {
      id: "elegir",
      title: l("Elegir la jugada", "Choosing a move"),
      summary: l(
        "Destapar primero, y no vaciar una columna sin un rey.",
        "Uncover first, and don't empty a column without a rey.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Destapar es lo que importa", "Uncovering is what counts"),
          body: l(
            "Al principio hay **21 cartas tapadas** en las columnas, y sin ellas no se gana. Entre dos jugadas, casi siempre conviene la que da vuelta una carta, y más si es de una columna con muchas tapadas.",
            "At the start **21 cards are face down** in the columns, and you can't win without them. Between two moves, the one that turns a card over is nearly always better, more so in a column with many face down.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Tres columnas terminan en un 5 que puede ir sobre el mismo 6. ¿Cuál movés?",
            "Three columns end in a 5 that can go on the same 6. Which one do you move?",
          ),
          options: hidden.map((n) =>
            n === 0
              ? { text: l("La que no tiene cartas tapadas", "The one with no cards face down") }
              : {
                  text: l(
                    `La que tiene ${n} ${n === 1 ? "tapada" : "tapadas"}`,
                    `The one with ${n} face down`,
                  ),
                },
          ),
          answer: answer(hidden, (n) => n === most),
          explain: l(
            "La que tiene 4 tapadas: das vuelta una carta y empezás a abrir la columna que más esconde.",
            "The one with 4 face down: you turn a card over and start opening the column that hides the most.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Podés vaciar una columna moviendo su única carta, pero no hay ningún rey a la vista. ¿Qué conviene?",
            "You could empty a column by moving its only card, but there is no rey in sight. What is best?",
          ),
          options: [
            { text: l("Vaciarla ya", "Empty it now") },
            { text: l("Esperar a tener un rey", "Wait until you have a rey") },
          ],
          answer: 1,
          explain: l(
            "Una columna vacía solo recibe un rey. Sin uno a mano perdés un lugar donde apoyar cartas.",
            "An empty column only takes a rey. Without one at hand you lose a place to put cards on.",
          ),
        },
        {
          kind: "info",
          title: l("Si te trabás", "If you get stuck"),
          body: l(
            "Todos los repartos de la app **se pueden ganar**. Si te trabás, deshacé las veces que quieras o pedí una **pista**: te muestra la próxima jugada de un camino que gana, o te avisa que desde ahí ya no hay.",
            "Every deal in the app **can be won**. If you get stuck, undo as much as you like or ask for a **hint**: it shows the next move of a way that wins, or tells you there is none left from there.",
          ),
        },
      ],
    },
  ],
};
