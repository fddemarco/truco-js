/**
 * Ludo's course: three short levels (the way round, meeting the others, choosing the token),
 * each ending in a practice game against a bot. Every answer a rule decides is worked out by
 * `rules.ts`, so a lesson can't contradict the game (`course.test.ts` checks each one).
 */
import {
  answer,
  l,
  type Course,
  type Figure as Drawn,
  type TablePractice,
} from "$lib/learn/course";
import Figure from "./Figure.svelte";
import { FINAL, LEFT, LUDO_EXAMPLES, OUT } from "./guide";
import { eaten, isSafe, META, square, landing, type Side } from "./rules";
import type { LudoCreate } from "./types";

/** The learner against a fácil bot, with hints and two tokens each, so it is short. */
const practice: TablePractice = {
  path: "/api/ludo",
  body: ({ name, character }): LudoCreate => ({
    fichas: 2,
    barreras: true,
    premio: true,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

const draw = (props: Record<string, unknown>): Drawn => ({ component: Figure, props });
const side = (arm: number, ...tokens: number[]): Side => ({ arm, tokens });
const number = (n: number) => ({ text: l(String(n), String(n)) });
const { leaving, eating, barrier } = LUDO_EXAMPLES;

// --- level 1: the way round -------------------------------------------------------------------

const DICE = [1, 5, 6];
const near = [side(0, META - 4, META, META, META)];
const all = [1, 2, 3, 4, 5, 6];

// --- level 2: meeting the others --------------------------------------------------------------

const takes = all.filter((die) => {
  const end = landing(eating, 0, 0, die);
  return end !== null && eaten(eating, 0, end).length > 0;
});
const passes = all.filter((die) => landing(barrier, 0, 0, die) !== null);

// --- level 3: choosing the token --------------------------------------------------------------

/** With a 4: one token can take a rival, another only walks. */
const choice = [side(0, 6, 3, 0, 0), side(2, 36, 0, 0, 0)];
const DIE = 4;
const CHOICES = [
  { token: 0, name: l("La de adelante", "The one ahead") },
  { token: 1, name: l("La de atrás", "The one behind") },
];
/** With a 2: one stops on the star, the other in the open, with a rival behind both. */
const risky = [side(0, 7, 5, 0, 0), side(2, 28, 0, 0, 0)];
const safe = (token: number) => isSafe(square(0, landing(risky, 0, token, 2)!)!);

export const LUDO_COURSE: Course = {
  game: "ludo",
  base: "/ludo",
  name: "Ludo",
  intro: l(
    "Tres niveles cortos: la vuelta, los encuentros con los demás y qué ficha conviene mover. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: the way round, meeting the others and which token to move. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "vuelta",
      title: l("La vuelta", "The way round"),
      summary: l(
        "Salir con un 6, avanzar y llegar justo.",
        "Out with a 6, along, and home exactly.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("De la casa a la meta", "From the casa to the meta"),
          body: l(
            "Cada ficha sale de su casa, da la vuelta al tablero en el sentido del reloj y sube por la recta de su color hasta la meta. Gana el que lleva todas primero.",
            "Each token leaves its casa, goes round the board clockwise and climbs the straight of its colour to the meta. Whoever gets them all there first wins.",
          ),
          figure: draw({ sides: [side(0, 1, 18, 53, META), side(2, 0, 0, 0, 30)] }),
        },
        {
          kind: "choice",
          prompt: l(
            "Tenés todas las fichas en la casa. ¿Con qué número sacás una?",
            "All your tokens are in their casa. Which number brings one out?",
          ),
          figure: draw({ sides: leaving, crop: OUT }),
          options: DICE.map(number),
          answer: answer(DICE, (die) => landing(leaving, 0, 0, die) !== null),
          explain: l(
            "Solo con un 6 (L3.2). La ficha queda en la salida, y como sacaste un 6 tirás otra vez (L3.4).",
            "Only a 6 (L3.2). The token stops on the salida, and since you rolled a 6 you roll again (L3.4).",
          ),
        },
        {
          kind: "info",
          title: l("Tres 6 son demasiados", "Three 6s are too many"),
          body: l(
            "Cada 6 te da otro tiro. Pero si sacás tres seguidos, el tercero no se mueve y perdés el turno (L3.5).",
            "Every 6 gives you another roll. But if you roll three in a row, the third isn't moved and you lose the turn (L3.5).",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "A tu última ficha le falta poco. ¿Qué número tiene que salir para llegar a la meta?",
            "Your last token is nearly there. Which number takes it to the meta?",
          ),
          figure: draw({ sides: near, crop: FINAL }),
          answer: all.find((die) => landing(near, 0, 0, die) === META)!,
          explain: l(
            "Se llega con el número exacto (L6.2): tres casillas de la recta y la meta. Con más, esa ficha no se mueve.",
            "It takes the exact number (L6.2): three squares of the straight and the meta. With more, that token doesn't move.",
          ),
        },
      ],
    },
    {
      id: "encuentros",
      title: l("Los encuentros", "Meeting the others"),
      summary: l(
        "Comer, casillas seguras y barreras.",
        "Taking tokens, safe squares and barriers.",
      ),
      practice,
      steps: [
        {
          kind: "number",
          prompt: l(
            "Jugás con las rojas. ¿Qué número te hace falta para comerte la amarilla?",
            "You play red. Which number do you need to take the yellow one?",
          ),
          figure: draw({ sides: eating, crop: LEFT }),
          answer: takes[0],
          explain: l(
            "Hay que terminar justo en su casilla (L4.1); pasarla por encima no la come (L4.4). Vuelve a su casa y vos tirás otra vez (L3.6).",
            "You have to stop exactly on its square (L4.1); going past doesn't take it (L4.4). It goes back to its casa and you roll again (L3.6).",
          ),
        },
        {
          kind: "info",
          title: l("Donde nadie come", "Where nobody is taken"),
          body: l(
            "En las cuatro salidas y en las cuatro estrellas las fichas están a salvo y comparten la casilla (L4.2). En la recta de cada color tampoco entra nadie más (L4.3).",
            "On the four salidas and the four stars tokens are safe and share the square (L4.2). Nobody else enters each colour's straight either (L4.3).",
          ),
          figure: draw({ sides: LUDO_EXAMPLES.star, crop: LEFT }),
        },
        {
          kind: "number",
          prompt: l(
            "Dos amarillas juntas son una barrera: no se puede caer ahí ni pasar. ¿Cuál es el número más alto con el que la roja puede mover?",
            "Two yellows together are a barrier: you can't land there or go past. What is the highest number the red one can move?",
          ),
          figure: draw({ sides: barrier, crop: LEFT }),
          answer: Math.max(...passes),
          explain: l(
            "Con 2 queda justo antes. Con 3 o más choca con la barrera (L5.1). Tus propias barreras sí las podés pasar (L5.2).",
            "A 2 stops just before it. A 3 or more runs into the barrier (L5.1). You can go past your own barriers (L5.2).",
          ),
        },
      ],
    },
    {
      id: "elegir",
      title: l("Qué ficha mover", "Which token to move"),
      summary: l(
        "Comer cuando se puede y descansar donde es seguro.",
        "Taking when you can, and resting where it is safe.",
      ),
      practice,
      steps: [
        {
          kind: "choice",
          prompt: l(
            "Sos las rojas y salió un 4. ¿Qué ficha come?",
            "You are red and it's a 4. Which token takes one?",
          ),
          figure: draw({ sides: choice, die: DIE }),
          options: CHOICES.map(({ name }) => ({ text: name })),
          answer: answer(
            CHOICES,
            ({ token }) => eaten(choice, 0, landing(choice, 0, token, DIE)!).length > 0,
          ),
          explain: l(
            "La de adelante cae justo sobre la amarilla, que pierde más de media vuelta. Casi siempre es la mejor jugada, y encima tirás otra vez.",
            "The one ahead lands right on the yellow, which loses more than half a lap. It is nearly always the best move, and you roll again too.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Ahora salió un 2 y hay una amarilla atrás. ¿Qué ficha queda a salvo?",
            "Now it's a 2, and there is a yellow behind. Which token ends up safe?",
          ),
          figure: draw({ sides: risky, die: 2, show: [0, 1] }),
          options: CHOICES.map(({ name }) => ({ text: name })),
          answer: answer(CHOICES, ({ token }) => safe(token)),
          explain: l(
            "La de adelante llega a la estrella, donde no la pueden comer (L4.2).",
            "The one ahead reaches the star, where it can't be taken (L4.2).",
          ),
        },
        {
          kind: "info",
          title: l("A más de seis casillas", "More than six squares away"),
          body: l(
            "Una rival que viene a seis casillas o menos te come con un solo número: una vez de cada seis. Si estás más lejos necesita un 6 antes. Por eso conviene correr con la que tiene a alguien cerca, o juntar dos.",
            "A rival six squares behind or closer takes you with just one number: one time in six. Any farther and it needs a 6 first. So run with the one that has somebody close, or bring two together.",
          ),
        },
      ],
    },
  ],
};
