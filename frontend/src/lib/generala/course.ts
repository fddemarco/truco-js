/**
 * Generala's course: three short levels (the turn, the games, choosing a box), each ending in a
 * practice game against a bot. Every answer a rule decides is worked out by `rules.ts`, so a
 * lesson can't contradict the game (`course.test.ts` checks each one).
 */
import {
  answer,
  l,
  type Course,
  type Figure as Drawn,
  type TablePractice,
  type Text,
} from "$lib/learn/course";
import Figure from "./Figure.svelte";
import { points, SERVED } from "./rules";
import type { Box, GeneralaCreate } from "./types";

/** The learner against a fácil bot, with hints. */
const practice: TablePractice = {
  path: "/api/generala",
  body: ({ name, character }): GeneralaCreate => ({
    doble: true,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

type Row = { caption?: Text; dice: number[]; kept?: number[] };
const draw = (...rows: Row[]): Drawn => ({ component: Figure, props: { rows } });
const option = (dice: number[]) => ({
  text: l(dice.join(" "), dice.join(" ")),
  figure: { component: Figure, props: { rows: [{ dice }], small: true } },
});
const NAMES: Partial<Record<Box, Text>> = {
  uno: l("Unos", "Ones"),
  dos: l("Doses", "Twos"),
  tres: l("Treses", "Threes"),
  cuatro: l("Cuatros", "Fours"),
  cinco: l("Cincos", "Fives"),
  seis: l("Seises", "Sixes"),
  escalera: l("Escalera", "Escalera"),
  full: l("Full", "Full"),
  poker: l("Póker", "Póker"),
  generala: l("Generala", "Generala"),
};
const boxOptions = (boxes: Box[]) => boxes.map((box) => ({ text: NAMES[box]! }));

// --- level 1: the turn ------------------------------------------------------------------------

const first = [4, 2, 4, 6, 1];
const second = [4, 4, 4, 3, 1];
const third = [4, 4, 4, 4, 2];
const fours = [4, 1, 4, 4, 3];
/** Two rolls taken: how many are left. */
const ROLLS = 3;

// --- level 2: the games -----------------------------------------------------------------------

const straights = [
  [2, 3, 4, 4, 5],
  [3, 4, 5, 6, 1],
  [5, 6, 1, 2, 3],
];
const fulls = [
  [5, 5, 5, 5, 5],
  [2, 2, 6, 6, 1],
  [3, 3, 3, 1, 1],
];
const poker = [6, 6, 6, 6, 2];

// --- level 3: choosing a box ------------------------------------------------------------------

const last = [6, 6, 6, 6, 1];
const lastBoxes: Box[] = ["seis", "poker", "full"];
const nothing = [2, 3, 4, 6, 6];
const crossable: Box[] = ["uno", "full", "poker"];
const LEAST = { uno: 1, full: 30, poker: 40 } as Record<Box, number>;
const twice = [2, 2, 2, 2, 2];

export const GENERALA_COURSE: Course = {
  game: "generala",
  base: "/generala",
  name: "Generala",
  intro: l(
    "Tres niveles cortos: el turno, los juegos y qué casilla usar. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: the turn, the games and which box to use. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "turno",
      title: l("El turno", "The turn"),
      summary: l(
        "Tres tiros, los dados que se guardan y la casilla.",
        "Three rolls, the dice you keep and the box.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Cinco dados y una planilla", "Five dice and a score sheet"),
          body: l(
            "En tu turno tirás los cinco dados. Después podés guardar los que te sirven y tirar los demás, dos veces más. Al final anotás lo que quedó en una casilla de tu columna.",
            "On your turn you roll all five dice. Then you can keep the ones you like and roll the rest, twice more. At the end you write what is left in a box of your column.",
          ),
          figure: draw(
            {
              caption: l("Primer tiro: guardás los 4", "First roll: you keep the 4s"),
              dice: first,
              kept: [0, 2],
            },
            {
              caption: l("Segundo: salió otro", "Second: another one came"),
              dice: second,
              kept: [0, 1, 2],
            },
            { caption: l("Tercero: póker", "Third: póker"), dice: third },
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Tiraste, guardaste dos dados y volviste a tirar. ¿Cuántos tiros te quedan?",
            "You rolled, kept two dice and rolled again. How many rolls do you have left?",
          ),
          answer: ROLLS - 2,
          explain: l(
            "Son tres tiros por turno como mucho (G3.2). Un dado guardado se puede volver a tirar en el siguiente (G3.3), y podés anotar antes de usarlos todos (G3.4).",
            "There are three rolls a turn at most (G3.2). A die you kept can be rolled again on the next one (G3.3), and you can write before using them all (G3.4).",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "¿Cuánto valen estos dados en la casilla del 4?",
            "What are these dice worth in the box of the 4s?",
          ),
          figure: draw({ dice: fours }),
          answer: points("cuatro", fours),
          explain: l(
            "En los números se suman solo los dados de ese número (G4.1): 4 + 4 + 4.",
            "In the numbers, only the dice of that number are added up (G4.1): 4 + 4 + 4.",
          ),
        },
        {
          kind: "info",
          title: l("Cada casilla, una vez", "Each box, once"),
          body: l(
            "Todos los turnos terminan anotando en una casilla libre (G6.1), aunque los dados no sirvan. Cuando todas las columnas están completas, gana el que suma más.",
            "Every turn ends by writing in a free box (G6.1), even if the dice are no good. When every column is full, whoever adds up the most wins.",
          ),
        },
      ],
    },
    {
      id: "juegos",
      title: l("Los juegos", "The games"),
      summary: l(
        "Escalera, full, póker, generala y lo que vale servido.",
        "Escalera, full, póker, generala and what being served is worth.",
      ),
      practice,
      steps: [
        {
          kind: "choice",
          prompt: l(
            "La escalera vale 20. ¿Cuál de estos tiros es una escalera?",
            "An escalera is worth 20. Which of these rolls is one?",
          ),
          options: straights.map(option),
          answer: answer(straights, (dice) => points("escalera", dice) > 0),
          explain: l(
            "Valen 1-2-3-4-5, 2-3-4-5-6 y 3-4-5-6-1: el as puede ir después del 6, pero no en el medio (G4.2).",
            "1-2-3-4-5, 2-3-4-5-6 and 3-4-5-6-1 count: the 1 can go after the 6, but not in the middle (G4.2).",
          ),
        },
        {
          kind: "choice",
          prompt: l("El full vale 30. ¿Cuál es?", "A full is worth 30. Which one is it?"),
          options: fulls.map(option),
          answer: answer(fulls, (dice) => points("full", dice) > 0),
          explain: l(
            "Tres de un número y dos de otro (G4.3). Cinco iguales no son full: son generala.",
            "Three of one number and two of another (G4.3). Five alike aren't a full: they are a generala.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Póker en el primer tiro, con los cinco dados. ¿Cuánto vale en su casilla?",
            "A póker on the first roll, with all five dice. What is it worth in its box?",
          ),
          figure: draw({ caption: l("Primer tiro", "First roll"), dice: poker }),
          answer: points("poker", poker, { served: true }),
          explain: l(
            `El póker, cuatro iguales, vale 40, y servido ${SERVED} más (G5.1). Si volvés a tirar, aunque sea un dado, ya no es servido.`,
            `A póker, four alike, is worth 40, and ${SERVED} more when served (G5.1). If you roll again, even one die, it no longer is.`,
          ),
        },
        {
          kind: "info",
          title: l("Generala servida", "Generala servida"),
          body: l(
            "La generala, cinco iguales, vale 50. Si sale en el primer tiro no se anota: gana la partida en el acto (G5.2). Pasa una vez cada 1.296 turnos.",
            "A generala, five alike, is worth 50. If it comes on the first roll it isn't written: it wins the partida at once (G5.2). It happens once every 1,296 turns.",
          ),
          figure: draw({ dice: [5, 5, 5, 5, 5] }),
        },
      ],
    },
    {
      id: "casillas",
      title: l("Qué casilla usar", "Which box to use"),
      summary: l(
        "Anotar donde rinde, tachar lo que duele menos y la doble.",
        "Writing where it pays, crossing out what hurts least, and the doble.",
      ),
      practice,
      steps: [
        {
          kind: "choice",
          prompt: l(
            "Último tiro. ¿Qué casilla te da más puntos?",
            "Last roll. Which box gives you the most points?",
          ),
          figure: draw({ dice: last }),
          options: boxOptions(lastBoxes),
          answer: answer(
            lastBoxes,
            (box) => points(box, last) === Math.max(...lastBoxes.map((b) => points(b, last))),
          ),
          explain: l(
            "Póker, 40. En los seises serían 24. Podés elegir la que quieras, no siempre la que más da ahora (G6.4).",
            "Póker, 40. In the sixes it would be 24. You can choose any of them, not always the one that gives the most now (G6.4).",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Último tiro y no salió nada para las casillas que te quedan. ¿Cuál conviene tachar?",
            "Last roll, and nothing came for the boxes you have left. Which one is best crossed out?",
          ),
          figure: draw({ dice: nothing }),
          options: boxOptions(crossable),
          answer: answer(crossable, (box) => LEAST[box] === 1),
          explain: l(
            "Las tres quedarían en 0 (G6.3), así que se tacha la que menos iba a dar: los unos nunca suman más de 5.",
            "All three would stay at 0 (G6.3), so cross out the one that was going to give the least: the ones never add up to more than 5.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Ya anotaste una generala con sus 50 puntos y te sale otra en el segundo tiro. ¿Cuánto vale en la doble?",
            "You already wrote a generala with its 50 points and roll another one on the second roll. What is it worth in the doble?",
          ),
          figure: draw({ dice: twice }),
          answer: points("doble", twice, { generala: true }),
          explain: l(
            "La doble generala vale 100 (G4.6). Si habías tachado la generala, la doble ya no se puede hacer.",
            "The doble generala is worth 100 (G4.6). If you had crossed out the generala, the doble can no longer be made.",
          ),
        },
      ],
    },
  ],
};
