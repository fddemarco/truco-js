/**
 * Truco in a dozen pictures, for someone who has never played: below the controls in Cómo jugar
 * (the table's menu, the settings and the reglamento's first page). The learning tree
 * (levels.ts) teaches the same with questions; here every sum and winner is worked out by
 * truco.ts, so an example can't contradict the rules it cites.
 */
import { l, type Card, type Example, type Row } from "$lib/guide/guide";
import { cards, manoWinner, rondaWinner, tanto, type RondaResult } from "./truco";

const RIVAL = l("Rival", "Rival");
const YOU = l("Vos", "You");
const YOUR_HAND = l("Tu mano", "Your hand");

/** The highest cards first, one of each rank: four rows from strongest to weakest. */
export const LADDER = [cards("1e 1b 7e 7o"), cards("3c 2e 1c 12b 11o"), cards("10e 7c 6b 5o 4e")];

/** Rondas between the rival and you: the winner of each is lit. */
function duel(rival: string, you: string): { rows: Row[]; results: RondaResult[] } {
  const [theirs, yours] = [cards(rival), cards(you)];
  const results = yours.map((card, i) =>
    rondaWinner([
      { team: 0, card },
      { team: 1, card: theirs[i] },
    ]),
  );
  const lit = (team: 0 | 1) => results.flatMap((r, i) => (r === team ? [i] : []));
  const notes = yours.map((_, i) => String(i + 1));
  return {
    rows: [
      { caption: RIVAL, cards: theirs, lit: lit(1) },
      { caption: YOU, cards: yours, lit: lit(0), notes: yours.length > 1 ? notes : undefined },
    ],
    results,
  };
}

/** A duel you win, as the rules count it; anything else is a mistake in the example. */
function won(rival: string, you: string): Row[] {
  const { rows, results } = duel(rival, you);
  if (manoWinner(results, 1) !== 0) throw new Error("you don't win this example");
  return rows;
}

const ronda = duel("12e", "3c");
const parda = duel("2o 5c", "2b 6e");
if (parda.results[0] !== "parda" || ronda.results[0] !== 0) throw new Error("bad example");

/** Three against three: your partner's card wins the ronda. */
const them = cards("12c 3o 10b");
const us = cards("4o 7e 5c");
const plays = [
  ...them.map((card) => ({ team: 1 as const, card })),
  ...us.map((card) => ({ team: 0 as const, card })),
];
if (rondaWinner(plays) !== 0) throw new Error("bad example");

const worth = (c: Card) => (c.number <= 7 ? c.number : 0);
/** A hand's tanto as a sum: the cards that count lit, their value under them. */
function count(codes: string, used: number[]): { row: Row; sum: string } {
  const hand = cards(codes);
  const points = tanto(hand);
  const values = used.map((i) => worth(hand[i]));
  const sum = values.length === 2 ? [20, ...values] : values;
  if (sum.reduce((a, b) => a + b, 0) !== points) throw new Error(`${codes} is ${points}`);
  return {
    row: { cards: hand, lit: used, notes: hand.map(worth) },
    sum: values.length === 2 ? `${sum.join(" + ")} = ${points}` : String(points),
  };
}
const opening = cards("1e 6o 5o");
const best = count("7o 6o 2c", [0, 1]);
const figures = count("12e 5e 3c", [0, 1]);
const loose = count("7c 4o 11b", [0]);

export const TRUCO_EXAMPLES: Example[] = [
  {
    title: l("De qué se trata", "What it is about"),
    body: l(
      "En cada **mano** te tocan tres cartas. Con ellas se ganan puntos de dos formas: con el **truco**, tirando cartas más fuertes que las del rival, y con el **envido**, juntando dos del mismo palo. Gana el primero que llega a **30** (o al puntaje que hayan elegido). Los primeros 15 se llaman **malas** y los otros 15, **buenas**.",
      "In each **mano** (a hand) you get three cards. They earn points in two ways: with the **truco**, by playing stronger cards than your rival, and with the **envido**, by holding two of the same suit. The first to **30** wins (or to the score you chose). The first 15 are called **malas** and the other 15, **buenas**.",
    ),
    rows: [{ caption: YOUR_HAND, cards: opening }],
    result: l(
      `Un ancho para el truco y ${tanto(opening)} para el envido`,
      `An ancho for the truco and ${tanto(opening)} for the envido`,
    ),
  },
  {
    title: l("Qué carta le gana a cuál", "Which card beats which"),
    body: l(
      "No gana el número más alto. Arriba de todo hay cuatro cartas especiales, en este orden. Después vienen los 3, los 2, los otros 1, y recién ahí el 12. Salvo en los 1 y los 7, **el palo no importa**.",
      "The highest number doesn't win. At the very top are four special cards, in this order. Then come the 3s, the 2s, the other 1s, and only then the 12. Except for the 1s and the 7s, **the suit doesn't matter**.",
    ),
    rows: [
      {
        caption: l("Las cuatro mejores, de mayor a menor", "The best four, highest first"),
        cards: LADDER[0],
        notes: ["1", "2", "3", "4"],
      },
      { caption: l("Después, de cualquier palo", "Then, in any suit"), cards: LADDER[1] },
      { caption: l("Las más bajas", "The lowest"), cards: LADDER[2] },
    ],
  },
  {
    title: l("Una ronda", "A ronda"),
    body: l(
      "Cada uno tira una carta y gana la más fuerte. El que gana la **ronda** tira primero en la siguiente.",
      "Everyone plays a card and the strongest wins. Whoever wins the **ronda** (a trick) plays first in the next one.",
    ),
    rows: ronda.rows,
    result: l("Tu 3 le gana al 12", "Your 3 beats the 12"),
  },
  {
    title: l("Ganar la mano: dos de tres", "Winning the mano: two out of three"),
    body: l(
      "La mano es de quien gana **dos rondas**. Acá perdés la segunda, pero ganás la primera y la tercera.",
      "The mano goes to whoever wins **two rondas**. Here you lose the second, but you win the first and the third.",
    ),
    rows: won("12e 7o 2c", "3c 4b 1e"),
    result: l("La mano es tuya", "The mano is yours"),
  },
  {
    title: l("Parda: un empate", "Parda: a tie"),
    body: l(
      "Dos cartas de la misma fuerza empatan: es **parda**. Si la primera ronda es parda, el que gana la segunda se lleva la mano.",
      "Two cards of the same strength tie: that is a **parda**. If the first ronda is a parda, whoever wins the second takes the mano.",
    ),
    rows: won("2o 5c", "2b 6e"),
    result: l("Empatan los 2, y tu 6 le gana al 5", "The 2s tie, and your 6 beats the 5"),
  },
  {
    title: l("Cantar truco", "Singing truco"),
    body: l(
      "Una mano vale 1 punto. Para que valga más, cantás **truco** cuando quieras. El rival contesta **quiero** (se juega por 2), **no quiero** (te llevás 1 y la mano termina) o **retruco**, para subirla a 3. Lo último es el **vale cuatro**. Solo puede subir el que dijo quiero la última vez.",
      "A mano is worth 1 point. To make it worth more, sing **truco** whenever you like. Your rival answers **quiero** (accepts, and you play for 2), **no quiero** (refuses: you take 1 and the mano ends) or **retruco**, to raise it to 3. The last step is the **vale cuatro**. Only the side that last said quiero may raise.",
    ),
    lines: [
      { label: l("Sin cantar", "Nothing sung"), value: 1 },
      { label: l("Truco", "Truco"), value: 2 },
      { label: l("Retruco", "Retruco"), value: 3 },
      { label: l("Vale cuatro", "Vale cuatro"), value: 4 },
    ],
  },
  {
    title: l("Contar el envido", "Counting the envido"),
    body: l(
      "Con **dos cartas del mismo palo** tenés 20 más lo que suman. Este es el mejor **tanto** posible. La tercera carta no cuenta.",
      "With **two cards of the same suit** you have 20 plus what they add up to. This is the best **tanto** (envido score) there is. The third card doesn't count.",
    ),
    rows: [best.row],
    result: l(best.sum, best.sum),
  },
  {
    title: l("Las figuras valen cero", "Face cards count zero"),
    body: l(
      "Para el envido, el 10, el 11 y el 12 valen **0**, pero igual sirven para juntar dos del mismo palo.",
      "For the envido the 10, 11 and 12 count **0**, but they still make a pair of the same suit.",
    ),
    rows: [figures.row],
    result: l(figures.sum, figures.sum),
  },
  {
    title: l("Sin dos del mismo palo", "No two of a suit"),
    body: l(
      "Si las tres son de palos distintos, tu tanto es la carta que más vale.",
      "If all three are of different suits, your tanto is the card worth the most.",
    ),
    rows: [loose.row],
    result: l(`Tenés ${loose.sum}`, `You have ${loose.sum}`),
  },
  {
    title: l("Cantar envido", "Singing envido"),
    body: l(
      "Se canta **solo en la primera ronda**. Si el rival quiere, gana el tanto más alto, y si empatan, el que es **mano** (el que empezó). Si no quiere, el que cantó se lleva 1. Las cartas no se gastan: después se sigue jugando la mano.",
      "It is sung **only during the first ronda**. If your rival accepts, the highest tanto wins, and on a tie, the **mano** (the player who started). If they don't, whoever sang takes 1. Your cards aren't used up: the mano goes on afterwards.",
    ),
    lines: [
      { label: l("Envido", "Envido"), value: 2 },
      { label: l("Real envido", "Real envido"), value: 3 },
      {
        label: l("Falta envido", "Falta envido"),
        value: l("lo que le falta al que va ganando", "what the leader still needs"),
      },
    ],
  },
  {
    title: l("Mentir vale", "Bluffing is allowed"),
    body: l(
      "Con estas cartas casi seguro perdés, pero el rival no las ve. Cantás **truco**, y si dice **no quiero**, el punto es tuyo sin mostrar nada.",
      "With these cards you will almost surely lose, but your rival can't see them. Sing **truco**, and if they say **no quiero**, the point is yours without showing anything.",
    ),
    rows: [{ caption: YOUR_HAND, cards: cards("4c 5o 6b") }],
    result: l("No quiero: +1 para vos", "No quiero: +1 for you"),
  },
  {
    title: l("En equipo", "In teams"),
    body: l(
      "De a cuatro o de a seis, los compañeros se sientan salteados y suman para el mismo lado: en cada ronda alcanza con que **uno** tenga la carta más fuerte. Con las **señas** le contás a tu compañero qué tenés. En las manos de **pica-pica**, que se alternan entre los 5 y los 25 puntos, cada uno juega solo contra el de enfrente.",
      "With four or six players, partners sit in alternate seats and score together: in each ronda it is enough for **one** of you to have the strongest card. With **señas** you tell your partner what you hold. In the **pica-pica** manos, every other one between 5 and 25 points, each of you plays alone against whoever sits across.",
    ),
    rows: [
      { caption: l("Ellos", "Them"), cards: them, lit: [] },
      { caption: l("Ustedes", "Your side"), cards: us, lit: [1] },
    ],
    result: l(
      "Gana tu compañero: la ronda es de los tres",
      "Your partner wins the ronda for all three",
    ),
  },
];
