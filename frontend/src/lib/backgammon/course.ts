/**
 * Backgammon's course, for someone who never played: three short levels (moving, hitting, taking
 * off), each ending in a practice game against a bot. Every answer a rule decides is worked out
 * by `rules.ts`, so a lesson can't contradict the game (`course.test.ts` checks each one).
 */
import { answer, l, type Course, type TablePractice } from "$lib/learn/course";
import { draw, OPENING, played } from "./figures";
import {
  BAR,
  canMove,
  endOf,
  legal,
  OFF,
  side,
  START,
  toPlay,
  worthOf,
  type Move,
  type Position,
} from "./rules";
import type { BackgammonCreate } from "./types";

/** The learner against a fácil bot, one partida, with hints. */
const practice: TablePractice = {
  path: "/api/backgammon",
  body: ({ name, character }): BackgammonCreate => ({
    target: 1,
    cubo: false,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

// --- level 1: moving --------------------------------------------------------------------------

const step: Move = { start: 13, die: 5 };
const tries: Move[] = [
  { start: 13, die: 4 },
  { start: 24, die: 5 },
  { start: 6, die: 4 },
];

// --- level 2: hitting -------------------------------------------------------------------------

const ALONE: Position = { mine: START, theirs: side({ 24: 2, 13: 5, 8: 3, 6: 4, 4: 1 }) };
const plays: Move[][] = [
  [
    { start: 13, die: 3 },
    { start: 6, die: 1 },
  ],
  [
    { start: 8, die: 3 },
    { start: 6, die: 1 },
  ],
  [
    { start: 24, die: 3 },
    { start: 24, die: 1 },
  ],
];
const alone = (at: Position) => at.mine.some((n, point) => point && n === 1);
const HELD: Position = {
  mine: side({ 25: 1, 13: 5, 8: 4, 6: 5 }),
  theirs: side({ 13: 3, 6: 3, 5: 3, 4: 3, 3: 3 }),
};
const enter: Move = { start: BAR, die: 4 };
const doors = [6, 4, 2];

// --- level 3: taking off ----------------------------------------------------------------------

const LAST: Position = {
  mine: side({ 5: 2, 4: 2, 2: 1 }),
  theirs: side({ 4: 3, 2: 3, 1: 2 }),
};
/** How many go off with these dice, taking off whatever each one can. */
function taken(at: Position, dice: readonly number[]): number {
  const out = legal(at, dice).find((move) => endOf(move) === OFF);
  if (!out) return 0;
  const left = dice.toSpliced(dice.indexOf(out.die), 1);
  return 1 + (left.length ? taken(played(at, out), left) : 0);
}
const BEATEN: Position = { mine: side({}), theirs: side({ 13: 2, 8: 3, 6: 5, 4: 5 }) };
const worths = [1, 2, 3];

const names = (moves: readonly Move[]) => moves.map((m) => `${m.start} → ${endOf(m)}`).join(", ");
const same = (text: string) => l(text, text);

export const BACKGAMMON_COURSE: Course = {
  game: "backgammon",
  base: "/backgammon",
  name: "Backgammon",
  intro: l(
    "Para empezar de cero: tres niveles cortos, y cada uno termina con una partida contra un bot fácil, con pistas.",
    "From scratch: three short levels, each ending with a game against an easy bot, with hints.",
  ),
  levels: [
    {
      id: "mover",
      title: l("Mover las fichas", "Moving the checkers"),
      summary: l("Una carrera con dos dados.", "A race with two dice."),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Una carrera", "A race"),
          body: l(
            "Tenés quince fichas claras. Van siempre para el mismo lado: de la casilla 24 bajan hasta la 1. Las casillas 1 a 6, abajo a la derecha, son tu **casa**. Cuando las quince están en casa, las vas sacando del tablero. **Gana el primero que saca todas.** Las oscuras son del rival y van para el otro lado.",
            "You have fifteen light checkers. They always go the same way: from point 24 down to point 1. Points 1 to 6, at the bottom right, are your **home** (casa). Once all fifteen are home, you take them off the board. **The first to take them all off wins.** The dark ones are the rival's and go the other way.",
          ),
          figure: draw(OPENING),
        },
        {
          kind: "info",
          title: l("Dos dados, dos movimientos", "Two dice, two moves"),
          body: l(
            "En tu turno tirás dos dados, y cada uno es un movimiento aparte. Con un 5 y un 3 podés mover una ficha cinco casillas y otra tres, o la misma ficha las dos veces. Acá se ve a dónde puede ir una de la 13.",
            "On your turn you roll two dice, and each one is a separate move. With a 5 and a 3 you can move one checker five points and another one three, or the same checker both times. Here you see where one of those on 13 can go.",
          ),
          figure: draw(OPENING, { dice: [5, 3], picked: step.start }),
        },
        {
          kind: "number",
          prompt: l(
            `Movés una ficha de la casilla ${step.start} con un ${step.die}. ¿A qué casilla llega?`,
            `You move a checker from point ${step.start} with a ${step.die}. Which point does it reach?`,
          ),
          figure: draw(OPENING, { dice: [step.die] }),
          answer: endOf(step),
          explain: l(
            "Las fichas bajan: 13 menos 5 es 8. Los números están en el borde del tablero.",
            "Checkers go down: 13 minus 5 is 8. The numbers are on the edge of the board.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "No podés caer donde el rival tiene dos fichas o más. Sacaste 5 y 4: ¿cuál de estos movimientos **no** se puede?",
            "You can't land where the rival has two checkers or more. You rolled 5 and 4: which of these moves is **not** allowed?",
          ),
          figure: draw(OPENING, { dice: [5, 4] }),
          options: tries.map((move) => ({ text: same(names([move])) })),
          answer: answer(tries, (move) => !canMove(OPENING, move)),
          explain: l(
            "En la 19 el rival tiene cinco fichas: está cerrada. Las otras dos casillas están libres.",
            "The rival has five checkers on 19: it is closed. The other two points are free.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Si los dos dados salen iguales, ese número se juega el doble de veces. Sacaste 3 y 3: ¿cuántos movimientos de 3 tenés?",
            "If both dice are the same, you play that number twice as many times. You rolled 3 and 3: how many moves of 3 do you have?",
          ),
          figure: draw(OPENING, { dice: [3, 3] }),
          answer: toPlay([3, 3]).length,
          explain: l(
            "Cuatro. Los repartís entre las fichas como quieras.",
            "Four. You share them among your checkers as you like.",
          ),
        },
      ],
    },
    {
      id: "comer",
      title: l("Comer y cuidarse", "Hitting and staying safe"),
      summary: l("Una ficha sola corre peligro.", "A lone checker is in danger."),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Comer", "Hitting"),
          body: l(
            "Si caés justo donde el rival tiene **una sola** ficha, la comés: va a la **barra** del medio y pierde todo lo que avanzó. Acá, con un 3, la de la 24 come la que está sola en la 21.",
            "If you land right where the rival has **only one** checker, you hit it: it goes to the **bar** (barra) in the middle and loses all the way it had made. Here, with a 3, the one on 24 hits the lone one on 21.",
          ),
          figure: draw(ALONE, { dice: [3], picked: 24 }),
        },
        {
          kind: "choice",
          prompt: l(
            "Sacaste 3 y 1. ¿Con qué jugada no te queda **ninguna ficha sola**?",
            "You rolled 3 and 1. Which play leaves **no checker of yours alone**?",
          ),
          figure: draw(OPENING, { dice: [3, 1] }),
          options: plays.map((moves) => ({ text: same(names(moves)) })),
          answer: answer(plays, (moves) => !alone(played(OPENING, ...moves))),
          explain: l(
            "Las dos caen juntas en la 5: de a dos no te las pueden comer, y además le cierran el paso al rival.",
            "Both land together on 5: in a pair they can't be hit, and they also block the rival's way.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Te comieron una ficha. Entra contando desde la 24: con un 1 cae en la 24, con un 2 en la 23. ¿Dónde cae con un ${enter.die}?`,
            `A checker of yours was hit. It comes in counting from 24: a 1 takes it to 24, a 2 to 23. Where does a ${enter.die} take it?`,
          ),
          answer: endOf(enter),
          explain: l(
            "24, 23, 22, 21. Hasta que no entre, no podés mover ninguna otra.",
            "24, 23, 22, 21. Until it is in, you can't move any other.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Tu ficha está en la barra y el rival cerró cuatro casillas de su casa. ¿Con qué dado entrás?",
            "Your checker is on the bar and the rival has closed four points of their home. Which die brings it in?",
          ),
          figure: draw(HELD),
          options: doors.map((die) => ({ text: l(`Con un ${die}`, `With a ${die}`) })),
          answer: answer(doors, (die) => canMove(HELD, { start: BAR, die })),
          explain: l(
            "El 2 lleva a la 23, que está libre. Con el 3, el 4, el 5 y el 6 cae en casillas cerradas, y si no entra perdés el turno.",
            "The 2 takes it to 23, which is free. The 3, 4, 5 and 6 land on closed points, and if it can't come in you lose the turn.",
          ),
        },
      ],
    },
    {
      id: "sacar",
      title: l("Sacar y ganar", "Taking off and winning"),
      summary: l("El final de la carrera.", "The end of the race."),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Sacar las fichas", "Taking checkers off"),
          body: l(
            "Con todas tus fichas en casa, cada dado puede sacar una: el 4 saca una de la casilla 4. Si el número es más alto que tu ficha más lejana, sale esa. También podés usar el dado para mover adentro de tu casa.",
            "With all your checkers home, each die can take one off: a 4 takes one off point 4. If the number is higher than your farthest checker, that one leaves. You can also use the die to move inside your home.",
          ),
          figure: draw(LAST, { dice: [4], picked: 4 }),
        },
        {
          kind: "number",
          prompt: l(
            "Te quedan estas cinco fichas y sacaste 6 y 4. ¿Cuántas podés sacar en este turno?",
            "You have these five checkers left and rolled 6 and 4. How many can you take off this turn?",
          ),
          figure: draw(LAST, { dice: [6, 4] }),
          answer: taken(LAST, [6, 4]),
          explain: l(
            "Dos. No hay ninguna en la 6, así que ese dado saca una de la 5, que es la más lejana. El 4 saca una de la 4.",
            "Two. There is none on 6, so that die takes one off 5, the farthest. The 4 takes one off 4.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Sacaste tus quince fichas y el rival todavía no sacó ninguna. ¿Cuántos puntos ganás?",
            "You took off all fifteen and the rival hasn't taken off any yet. How many points do you win?",
          ),
          figure: draw(BEATEN),
          options: worths.map((n) => ({ text: same(String(n)) })),
          answer: answer(worths, (n) => n === worthOf(BEATEN.theirs)),
          explain: l(
            "Eso es un **gammon** y vale 2. Si además le hubiera quedado una ficha en tu casa o en la barra, sería un **backgammon** y valdría 3. Lo común es ganar 1.",
            "That is a **gammon** and it is worth 2. If they also had a checker in your home or on the bar, it would be a **backgammon**, worth 3. The usual win is worth 1.",
          ),
        },
        {
          kind: "info",
          title: l("Ideas para jugar mejor", "Ideas to play better"),
          body: l(
            "**De a dos:** dejá las fichas en parejas siempre que puedas. **Casillas seguidas:** varias cerradas una al lado de la otra frenan al rival. **¿Vas adelante?** Corré a casa sin arriesgar. **¿Vas atrás?** Esperá con fichas en la casa del rival para comerle una.",
            "**In pairs:** keep your checkers in pairs whenever you can. **Points in a row:** several closed ones side by side hold the rival back. **Ahead?** Run home without taking risks. **Behind?** Wait with checkers in the rival's home to hit one.",
          ),
        },
      ],
    },
  ],
};
