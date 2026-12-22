/**
 * Dominó's course: three short levels (unir fichas, dominó o cierre, jugar con cabeza), each
 * ending in a practice game against a bot. Every answer a rule decides is worked out by
 * `rules.ts`, so a lesson can't contradict the game (`course.test.ts` checks each one).
 */
import {
  answer,
  l,
  lowest,
  type Course,
  type Figure as Drawn,
  type TablePractice,
  type Text,
} from "$lib/learn/course";
import Figure from "./Figure.svelte";
import { cierre, dominoPoints, endsAfter, fits, salidaOf, tiles, unseen } from "./rules";
import { tileText } from "./text";
import { isDouble, pips, type DominoCreate, type Tile } from "./types";

const onTable = l("En la mesa", "On the table");
const yourHand = l("Tus fichas", "Your tiles");

type Row = { caption?: Text; line?: Tile[]; hand?: Tile[] };
const draw = (...rows: Row[]): Drawn => ({ component: Figure, props: { rows } });
const table = (line: Tile[], hand?: Tile[]) =>
  draw({ caption: onTable, line }, ...(hand ? [{ caption: yourHand, hand }] : []));
const tileOption = (t: Tile) => ({
  text: l(tileText(t), tileText(t)),
  figure: draw({ hand: [t] }),
});

/** The learner against a fácil bot, mano a mano to 50, with hints. */
const practice: TablePractice = {
  path: "/api/domino",
  body: ({ name, character }): DominoCreate => ({
    format: "mano_a_mano",
    target: 50,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

// --- level 1: unir fichas ------------------------------------------------------------------

const some = tiles("00 63 66");
const worth = tiles("54")[0];
const dealt = tiles("65 44 22");
const line1 = tiles("36 66 64");
const hand1 = tiles("52 41 50");
const line2 = tiles("25 55 51");
const hand2 = tiles("64 30 33");
const turns = [
  { text: l("Robás del pozo", "You draw from the pozo"), plays: false },
  { text: l("Jugás una ficha", "You play a tile"), plays: true },
];

// --- level 2: dominó o cierre --------------------------------------------------------------

const names = [l("Vos", "You"), l("Beto", "Beto"), l("Caro", "Caro"), l("Nadie", "Nobody")];
const hands = (all: Tile[][]) => draw(...all.map((hand, i) => ({ caption: names[i], hand })));
/** Who wins a cierre: a name's index, the last one for nobody. */
const winnerOf = (all: Tile[][]) => cierre(all)?.winner ?? names.length - 1;
const seats = names.map((_, i) => i);

const left = [tiles("53 10"), tiles("66")];
const closed = [tiles("21 30"), tiles("54"), tiles("62 00")];
const tied = [tiles("31"), tiles("40"), tiles("65")];
const rivalPair = [tiles("53"), tiles("61")];
const partner = tiles("66");

// --- level 3: jugar con cabeza ---------------------------------------------------------------

const heavyLine = tiles("31 16");
const heavyHand = tiles("65 60 32");
const doubleLine = tiles("40 05");
const doubleHand = tiles("53 44");
const seenLine = tiles("35 55 54");
const seenHand = tiles("51 52 20");
const blockLine = tiles("42 25");
const blockTile = tiles("54")[0];
const sides = [
  { side: "left" as const, text: l("A la izquierda", "On the left") },
  { side: "right" as const, text: l("A la derecha", "On the right") },
];

export const DOMINO_COURSE: Course = {
  game: "domino",
  base: "/domino",
  name: "Dominó",
  intro: l(
    "Tres niveles cortos: unir las fichas, cómo se gana una mano y jugar con cabeza. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: matching the tiles, how a mano is won and playing smart. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "unir-fichas",
      title: l("Unir fichas", "Matching tiles"),
      summary: l(
        "Las fichas, quién sale y qué se puede jugar.",
        "The tiles, who opens and what can be played.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Las fichas", "The tiles"),
          body: l(
            "Son **28**: cada par de números del 0 (la blanca) al 6, una vez. Las que repiten el número son los **dobles**. Mano a mano, cada uno recibe siete y las demás quedan boca abajo: el **pozo**.",
            "There are **28**: every pair of numbers from 0 (the blank) to 6, once. The ones that repeat a number are the **doubles**. Mano a mano, each player gets seven and the rest stay face down: the **pozo**.",
          ),
          figure: draw({ hand: some }),
        },
        {
          kind: "number",
          prompt: l("¿Cuántos puntos vale esta ficha?", "How many points is this tile worth?"),
          figure: draw({ hand: [worth] }),
          answer: pips([worth]),
          explain: l(
            "La suma de sus dos números: 5 + 4 = 9.",
            "The sum of its two numbers: 5 + 4 = 9.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Son las fichas más altas que se repartieron. ¿Con cuál se sale?",
            "These are the highest tiles that were dealt. Which one opens?",
          ),
          options: dealt.map(tileOption),
          answer: answer(dealt, (t) => t === salidaOf(dealt)),
          explain: l(
            "Sale el **doble más alto**, aunque haya una ficha con más puntos. Solo si nadie tiene un doble sale la ficha más alta.",
            "The **highest double** opens, even if another tile has more points. Only when nobody holds a double does the highest tile open.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Qué ficha podés jugar?", "Which tile can you play?"),
          figure: table(line1),
          options: hand1.map(tileOption),
          answer: answer(hand1, (t) => fits(t, line1)),
          explain: l(
            "Las puntas son 3 y 4: solo el 4-1 tiene uno de los dos. Se pone con el 4 pegado al 4.",
            "The ends are 3 and 4: only the 4-1 has one of them. It goes with its 4 against the 4.",
          ),
        },
        {
          kind: "info",
          title: l("Si podés jugar, jugás", "If you can play, you play"),
          body: l(
            "Tocá una ficha marcada para ponerla. Si va en las dos puntas, la app te muestra los dos lugares y elegís uno. Los dobles van **cruzados**, pero la fila sigue teniendo dos puntas.",
            "Tap a marked tile to put it down. If it goes at both ends, the app shows both places and you choose. Doubles lie **across**, but the line still has two ends.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Te toca, mano a mano. ¿Qué hacés?",
            "It's your turn, mano a mano. What do you do?",
          ),
          figure: table(line2, hand2),
          options: turns.map(({ text }) => ({ text })),
          answer: answer(turns, (x) => x.plays === hand2.some((t) => fits(t, line2))),
          explain: l(
            "Las puntas son 2 y 1, y no tenés ninguno. Robás del pozo, de a una, hasta sacar una ficha que vaya.",
            "The ends are 2 and 1, and you have neither. You draw from the pozo, one at a time, until a tile fits.",
          ),
        },
        {
          kind: "info",
          title: l("Paso", "Paso"),
          body: l(
            "En el pozo siempre quedan dos fichas (una, si juegan más de dos). Si ya no se puede robar, **pasás**: la app lo hace por vos. En parejas no hay pozo, así que el que no puede jugar pasa.",
            "Two tiles always stay in the pozo (one, with more than two players). When nothing can be drawn, you **pass**: the app does it for you. In parejas there is no pozo, so whoever can't play passes.",
          ),
        },
      ],
    },
    {
      id: "domino-o-cierre",
      title: l("Dominó o cierre", "Dominó or cierre"),
      summary: l(
        "Las dos formas de ganar una mano y cuánto se anota.",
        "The two ways to win a mano, and what it scores.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("¡Dominó!", "¡Dominó!"),
          body: l(
            "El que pone su última ficha hace **dominó**: gana la mano y anota los puntos de las fichas que les quedaron a los demás.",
            "Whoever puts down their last tile makes **dominó**: they win the mano and score the points of the tiles the others are left with.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Hiciste dominó y a los demás les quedó esto. ¿Cuánto anotás?",
            "You made dominó and the others were left with this. What do you score?",
          ),
          figure: draw(...left.map((hand, i) => ({ caption: names[i + 1], hand }))),
          answer: dominoPoints(left),
          explain: l("8 + 1 de Beto y 12 de Caro: 21.", "8 + 1 from Beto and 12 from Caro: 21."),
        },
        {
          kind: "info",
          title: l("Cierre", "Cierre"),
          body: l(
            "Si nadie puede jugar ninguna ficha, la mano se **cierra**. Gana el que tiene **menos puntos** en la mano, y anota la diferencia con cada uno de los demás.",
            "If nobody can play any tile, the mano is **closed**. Whoever holds the **fewest points** wins, and scores the difference with each of the others.",
          ),
        },
        {
          kind: "choice",
          prompt: l("Se cerró. ¿Quién gana la mano?", "It's closed. Who wins the mano?"),
          figure: hands(closed),
          options: names.map((text) => ({ text })),
          answer: answer(seats, (i) => i === winnerOf(closed)),
          explain: l(
            "Tenés 6 puntos; Beto, 9, y Caro, 8. No importa cuántas fichas tiene cada uno, sino los puntos.",
            "You hold 6 points; Beto, 9, and Caro, 8. It's the points that count, not how many tiles.",
          ),
        },
        {
          kind: "number",
          prompt: l("¿Y cuánto anotás?", "And how much do you score?"),
          figure: hands(closed),
          answer: cierre(closed)!.points,
          explain: l(
            "La diferencia con cada uno: 9 − 6 = 3 y 8 − 6 = 2. En total, 5.",
            "The difference with each one: 9 − 6 = 3 and 8 − 6 = 2. That makes 5.",
          ),
        },
        {
          kind: "choice",
          prompt: l("Otro cierre. ¿Quién gana?", "Another cierre. Who wins?"),
          figure: hands(tied),
          options: names.map((text) => ({ text })),
          answer: answer(seats, (i) => i === winnerOf(tied)),
          explain: l(
            "Vos y Beto empatan en lo más bajo, con 4: nadie gana la mano y nadie anota.",
            "You and Beto tie for the lowest, with 4: nobody wins the mano and nobody scores.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "En parejas, tu compañero hizo dominó. A los rivales les quedó esto. ¿Cuánto anota tu pareja?",
            "In parejas, your partner made dominó. The rivals were left with this. What does your pair score?",
          ),
          figure: draw(
            { caption: l("Los rivales", "The rivals"), hand: rivalPair.flat() },
            { caption: yourHand, hand: partner },
          ),
          answer: dominoPoints(rivalPair),
          explain: l(
            "Solo cuentan las fichas de la otra pareja: 8 + 7 = 15. Tu doble seis no suma ni resta.",
            "Only the other pair's tiles count: 8 + 7 = 15. Your double six neither adds nor takes away.",
          ),
        },
      ],
    },
    {
      id: "con-cabeza",
      title: l("Jugar con cabeza", "Playing smart"),
      summary: l(
        "Soltar lo pesado, contar los números y dejar al rival sin jugada.",
        "Dropping the heavy tiles, counting numbers and leaving the rival stuck.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Las fichas pesan", "Tiles weigh"),
          body: l(
            "Lo que te queda en la mano son puntos para el que gana. Si no hay una razón mejor, soltá primero las fichas **de más puntos**.",
            "What you are left holding is points for the winner. Unless you have a better reason, drop the tiles with **the most points** first.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Todas van. ¿Cuál te saca más puntos de encima?",
            "They all fit. Which one takes the most points off you?",
          ),
          figure: table(heavyLine),
          options: heavyHand.map(tileOption),
          answer: lowest(heavyHand, (t) => -pips([t])),
          explain: l(
            "El 6-5 vale 11. El 6-0 vale 6 y el 3-2, 5.",
            "The 6-5 is worth 11. The 6-0 is worth 6 and the 3-2, 5.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Estas dos valen 8 puntos. ¿Cuál conviene soltar?",
            "These two are worth 8 points each. Which one is better to drop?",
          ),
          figure: table(doubleLine),
          options: doubleHand.map(tileOption),
          answer: answer(doubleHand, isDouble),
          explain: l(
            "El **doble**: va con un solo número, así que es más fácil que te quede en la mano. El 5-3 va con dos.",
            "The **double**: it goes with one number only, so you are more likely to be stuck with it. The 5-3 goes with two.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Cada número está en siete fichas. ¿Cuántas con un 5 no viste todavía?",
            "Each number is on seven tiles. How many with a 5 haven't you seen yet?",
          ),
          figure: table(seenLine, seenHand),
          answer: unseen(5, [...seenLine, ...seenHand]),
          explain: l(
            "En la mesa hay tres y en tu mano dos: faltan 2, el 5-0 y el 6-5.",
            "Three are on the table and two in your hand: 2 are missing, the 5-0 and the 6-5.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "El rival robó cuando había un 5 en una punta: no tiene cincos. ¿Dónde ponés el 5-4?",
            "The rival drew when there was a 5 at one end: they hold no fives. Where do you put the 5-4?",
          ),
          figure: table(blockLine, [blockTile]),
          options: sides.map(({ text }) => ({ text })),
          answer: answer(sides, ({ side }) =>
            endsAfter(blockLine, blockTile, side).every((n) => n === 5),
          ),
          explain: l(
            "A la izquierda, pegada al 4, deja un 5 en **las dos puntas**: el rival tiene que robar o pasar. A la derecha dejaría dos cuatros.",
            "On the left, against the 4, it leaves a 5 at **both ends**: the rival has to draw or pass. On the right it would leave two fours.",
          ),
        },
        {
          kind: "info",
          title: l("Lo que cada uno no tiene", "What each player lacks"),
          body: l(
            "Cuando alguien roba o pasa, muestra que no tiene los números de las puntas. Con las pistas encendidas, la mesa te lo anota debajo de cada jugador: «sin 3, 5».",
            "When someone draws or passes, they show they don't have the numbers at the ends. With hints on, the table notes it under each player: “no 3, 5”.",
          ),
        },
      ],
    },
  ],
};
