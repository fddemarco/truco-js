/** Backgammon for someone who never played: the controls and examples on real boards. */
import { l, SPACE, type Guide } from "$lib/guide/guide";
import { draw, OPENING, played } from "./figures";
import { BAR, canMove, endOf, HOME, hits, side, START, worthOf, type Position } from "./rules";

/** The rival has one checker alone, on what is point 21 for the player. */
const ALONE: Position = { mine: START, theirs: side({ 24: 2, 13: 5, 8: 3, 6: 4, 4: 1 }) };
const HIT = { start: 24, die: 3 };
if (!hits(ALONE, HIT)) throw new Error("that isn't a hit");

const ON_BAR: Position = { mine: side({ 25: 1, 24: 1, 13: 5, 8: 3, 6: 5 }), theirs: START };
const [IN, SHUT] = [
  { start: BAR, die: 4 },
  { start: BAR, die: 6 },
];
if (!canMove(ON_BAR, IN) || canMove(ON_BAR, SHUT)) throw new Error("the wrong dice enter");

const CLOSED = { start: 24, die: 5 };
if (canMove(OPENING, CLOSED)) throw new Error("that point is open");

const HOMECOMING: Position = {
  mine: side({ 6: 2, 5: 3, 4: 3, 3: 3, 2: 2, 1: 1 }),
  theirs: side({ 5: 3, 4: 4, 3: 4, 2: 2 }),
};
const WINS = [
  { loser: side({ 5: 3, 2: 4 }), name: "Simple" },
  {
    loser: side({ 8: 3, 5: 5, 3: 7 }),
    name: "Gammon",
  },
  {
    loser: side({ 22: 1, 5: 7, 3: 7 }),
    name: "Backgammon",
  },
].map(({ loser, name }) => ({ label: l(name, name), value: worthOf(loser) }));

export const BACKGAMMON_GUIDE: Guide = {
  controls: [
    l(
      "Tocá **Tirar** (o el cubilete) para tirar los dos dados.",
      "Tap **Roll** (or the cup) to roll the two dice.",
    ),
    l(
      "Las fichas que podés mover tienen un aro. Tocá una y después el lugar iluminado, o arrastrala. Si hay un solo lugar, un toque alcanza.",
      "The checkers you can move have a ring. Tap one and then the lit place, or drag it. When there is only one place, one tap is enough.",
    ),
    l(
      "Hasta tocar **Listo** podés **Deshacer** y probar otra cosa.",
      "Until you tap **Done** you can **Undo** and try something else.",
    ),
  ],
  keys: [
    { key: SPACE, does: l("Tirar los dados", "Roll the dice") },
    { key: "⌫", does: l("Deshacer un movimiento", "Undo a move") },
    { key: "Enter", does: l("Listo", "Done") },
  ],
  examples: [
    {
      title: l("Es una carrera", "It is a race"),
      body: l(
        "Tus fichas son las claras. Avanzan de la casilla más alta a la más baja, hasta tu **casa**: las casillas 1 a 6, abajo a la derecha. Las del rival van al revés. Gana el primero que lleva las quince a su casa y las **saca del tablero**.",
        "Yours are the light checkers. They go from the highest point down to the lowest, to your **home** (casa): points 1 to 6, at the bottom right. The rival's go the other way. The first to bring all fifteen home and **take them off the board** wins.",
      ),
      figure: draw(OPENING),
      result: l("Así empieza siempre", "It always starts like this"),
    },
    {
      title: l("Cada dado es un movimiento", "Each die is a move"),
      body: l(
        "Con un 5 y un 3 movés una ficha cinco casillas y otra tres. O la misma ficha las ocho, un dado después del otro. Hay que usar los dos dados si se puede.",
        "With a 5 and a 3 you move one checker five points and another one three. Or the same checker all eight, one die after the other. You must use both dice if you can.",
      ),
      figure: draw(OPENING, { dice: [5, 3], picked: 13 }),
      result: l(
        "La de la 13 puede ir a la 8, a la 10 o a la 5",
        "The one on 13 can go to 8, 10 or 5",
      ),
    },
    {
      title: l("Dónde no se puede caer", "Where you can't land"),
      body: l(
        "Donde el rival tiene **dos fichas o más** no podés caer: la casilla está cerrada. En las demás sí.",
        "Where the rival has **two checkers or more** you can't land: the point is closed. Anywhere else you can.",
      ),
      figure: draw(OPENING, { dice: [5, 4], picked: CLOSED.start }),
      result: l(
        `Con el 5 no: en la ${endOf(CLOSED)} hay cinco fichas del rival`,
        `Not with the 5: the rival has five checkers on ${endOf(CLOSED)}`,
      ),
    },
    {
      title: l("Comer una ficha sola", "Hitting a lone checker"),
      body: l(
        "Si caés donde el rival tiene **una sola** ficha, la comés: va a la **barra**, el borde del medio, y tiene que empezar su camino de nuevo. A vos te puede pasar lo mismo, así que conviene dejar las fichas de a dos.",
        "If you land where the rival has **only one** checker, you hit it: it goes to the **bar** (barra), the strip in the middle, and has to start its way again. The same can happen to you, so it is good to keep your checkers in pairs.",
      ),
      figure: draw(ALONE, { dice: [HIT.die], picked: HIT.start }),
      result: l(
        `Con el 3, la de la 24 come la de la ${endOf(HIT)}`,
        `With the 3, the one on 24 hits the one on ${endOf(HIT)}`,
      ),
    },
    {
      title: l("Volver a entrar", "Coming back in"),
      body: l(
        "Con una ficha en la barra, primero hay que entrarla. Entra por la casa del rival, contando desde la 24: con un 1 va a la 24, con un 2 a la 23, y así. Si no puede entrar, perdés el turno.",
        "With a checker on the bar, you must bring it in first. It comes in through the rival's home, counting from 24: a 1 takes it to 24, a 2 to 23, and so on. If it can't come in, you lose the turn.",
      ),
      figure: draw(ON_BAR, { dice: [SHUT.die, IN.die], picked: BAR }),
      result: l(
        `Entra con el 4, en la ${endOf(IN)}. Con el 6 no: la ${endOf(SHUT)} está cerrada`,
        `It comes in with the 4, on ${endOf(IN)}. Not with the 6: ${endOf(SHUT)} is closed`,
      ),
    },
    {
      title: l("El doble vale cuatro", "A double counts four times"),
      body: l(
        "Si los dos dados salen iguales, movés ese número **cuatro veces**.",
        "If both dice show the same number, you move it **four times**.",
      ),
      figure: draw(
        played(
          OPENING,
          { start: 13, die: 2 },
          { start: 13, die: 2 },
          { start: 6, die: 2 },
          { start: 6, die: 2 },
        ),
        { dice: [2, 2] },
      ),
      result: l(
        "Con doble 2: dos de la 13 a la 11, y dos de la 6 a la 4",
        "With double 2: two from 13 to 11, and two from 6 to 4",
      ),
    },
    {
      title: l("Sacar las fichas", "Taking checkers off"),
      body: l(
        `Con las quince en tu casa (casillas 1 a ${HOME}) ya podés sacarlas. Un 5 saca una ficha de la casilla 5. Si no te queda ninguna tan atrás, saca la que esté más lejos.`,
        `Once all fifteen are home (points 1 to ${HOME}) you can take them off. A 5 takes one off point 5. If you have none that far back, it takes the farthest one.`,
      ),
      figure: draw(HOMECOMING, { dice: [5], picked: 5 }),
      result: l("Con el 5 sale una de la 5", "With the 5, one leaves from point 5"),
    },
    {
      title: l("Cuánto vale ganar", "What a win is worth"),
      body: l(
        "Lo común es ganar un punto. Si el rival no llegó a sacar **ninguna** ficha es un **gammon** y vale el doble. Si además le quedó una en tu casa o en la barra es un **backgammon** y vale el triple. El partido lo gana el primero que llega a los puntos elegidos.",
        "A win is usually worth one point. If the rival didn't take **any** checker off, it is a **gammon** and counts double. If they also have one left in your home or on the bar, it is a **backgammon** and counts triple. The first to the points you chose wins the match.",
      ),
      lines: WINS,
    },
    {
      title: l("El cubo de doblar (opcional)", "The doubling cube (optional)"),
      body: l(
        "Es para cuando ya sabés jugar, y viene apagado. Antes de tirar, el que va ganando puede proponer jugar **por el doble**. El otro acepta, o se rinde y pierde lo que la partida valía hasta ahí. El que acepta es el único que puede volver a doblar.",
        "This is for when you know the game, and it is off to begin with. Before rolling, whoever is ahead can offer to play **for double**. The other accepts, or gives up and loses what the game was worth so far. Only the one who accepted can double again.",
      ),
      figure: draw(HOMECOMING, { cube: { value: 2, owner: 1 } }),
      result: l(
        "El rival aceptó: vale 2, y el cubo quedó de su lado",
        "The rival accepted: it is worth 2, and the cube is on their side",
      ),
    },
  ],
};

export default BACKGAMMON_GUIDE;
