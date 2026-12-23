/**
 * The cup game's course: following the cup, and how the speed works. The answers come from the
 * game's own rules (game.ts), so a lesson can't contradict the table (`course.test.ts`).
 */
import { answer, l, type Course, type Figure } from "$lib/learn/course";
import CupsFigure from "./CupsFigure.svelte";
import { answerOf, rateAfter, type Round, type Swap } from "./game";

/** A shuffle from pairs of places, counted from 0. */
export const shuffle = (start: number, ...pairs: [number, number][]): Round => ({
  start,
  extras: [],
  steps: pairs.map(([a, b]) => ({ swaps: [{ a, b, front: true }], rate: 1 })),
});
const swapsOf = (round: Round): Swap[] => round.steps.flatMap((s) => s.swaps);
const drawn = (cups: number, round: Round): Figure => ({
  component: CupsFigure,
  props: { cups, ball: round.start, swaps: swapsOf(round) },
});
const places = (cups: number) =>
  Array.from({ length: cups }, (_, i) => ({ text: l(`En el ${i + 1}`, `In ${i + 1}`) }));
const indexes = (cups: number) => Array.from({ length: cups }, (_, i) => i);

export const three = shuffle(0, [0, 2], [0, 1], [1, 2]);
export const five = shuffle(2, [0, 1], [2, 4], [1, 3], [3, 4]);
/** How many of its swaps move the ball's cup. */
export const touching = (round: Round): number =>
  swapsOf(round).filter((_, i, all) => {
    const before = answerOf({ start: round.start, steps: round.steps.slice(0, i) });
    return all[i].a === before || all[i].b === before;
  }).length;

/** Which ball found, of these, adds the most speed. */
const gains = [1, 6, 15];
const gain = (found: number) => rateAfter("normal", found) - rateAfter("normal", found - 1);

const practice = { href: "/bolita/play" };

export const BOLITA_COURSE: Course = {
  game: "bolita",
  base: "/bolita",
  name: "¿Dónde está la bolita?",
  intro: l(
    "Dos niveles cortos: seguir el vaso y entender la velocidad.",
    "Two short levels: following the cup, and how the speed works.",
  ),
  levels: [
    {
      id: "seguir-el-vaso",
      title: l("Seguir el vaso", "Follow the cup"),
      summary: l("La bolita nunca sale de su vaso.", "The ball never leaves its cup."),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Sin trampa", "No cheating"),
          body: l(
            "La bolita entra en un vaso a la vista y **de ahí no sale**. La mezcla entera se decide antes de empezar y nada la cambia. Si seguís el vaso con la vista, la encontrás siempre.",
            "The ball goes into a cup in plain sight and **never leaves it**. The whole shuffle is decided before it starts, and nothing changes it. If you keep your eye on the cup, you always find the ball.",
          ),
          figure: { component: CupsFigure, props: { cups: 3, ball: 1 } },
        },
        {
          kind: "choice",
          prompt: l(
            "Los cambios van de arriba para abajo. ¿En qué lugar termina la bolita?",
            "The swaps go from top to bottom. Which place does the ball end in?",
          ),
          figure: drawn(3, three),
          options: places(3),
          answer: answer(indexes(3), (i) => i === answerOf(three)),
          explain: l(
            "Con el primer cambio va del 1 al 3. El segundo no la toca. El tercero la lleva del 3 al 2.",
            "The first swap takes it from 1 to 3. The second doesn't touch it. The third takes it from 3 to 2.",
          ),
        },
        {
          kind: "info",
          title: l("Mirá un solo vaso", "Watch one cup only"),
          body: l(
            "No intentes seguir a todos. **Los cambios que no tocan tu vaso no importan**, por más ruido que hagan. Con más vasos hay más cambios de esos.",
            "Don't try to follow them all. **Swaps that don't touch your cup don't matter**, however much noise they make. The more cups, the more of those there are.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "¿Cuántos de estos cambios mueven el vaso de la bolita?",
            "How many of these swaps move the ball's cup?",
          ),
          figure: drawn(5, five),
          answer: touching(five),
          explain: l(
            "El 2, que la lleva del 3 al 5, y el 4, que la lleva del 5 al 4. Los otros dos pasan de largo.",
            "Number 2, which takes it from 3 to 5, and number 4, which takes it from 5 to 4. The other two pass it by.",
          ),
        },
      ],
    },
    {
      id: "la-velocidad",
      title: l("La velocidad", "The speed"),
      summary: l(
        "Cómo sube y qué hacer cuando la perdés.",
        "How it climbs, and what to do when you lose the ball.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Una curva en S", "An S curve"),
          body: l(
            "Cada bolita que encontrás sube la velocidad: **poco al principio, cada vez más después**, y al final se queda en el tope. Un error no la cambia, pero al tercero termina la partida.",
            "Every ball you find raises the speed: **a little at first, then more and more**, until it stays at the top. A miss doesn't change it, but the third one ends the game.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "¿Con cuál de estas bolitas sube más la velocidad?",
            "Which of these balls raises the speed the most?",
          ),
          options: [
            { text: l("La primera", "The first") },
            { text: l("La sexta", "The sixth") },
            { text: l("La número 15", "Number 15") },
          ],
          answer: answer(gains, (n) => gains.every((m) => m === n || gain(n) > gain(m))),
          explain: l(
            "La parte empinada de la S está cerca de la sexta. La primera apenas la mueve, y para la 15 ya está casi en el tope.",
            "The steep part of the S is around the sixth. The first barely moves it, and by the 15th it is almost at the top.",
          ),
        },
        {
          kind: "info",
          title: l("Si la perdiste", "If you lost it"),
          body: l(
            "Elegí igual y después tocá **Ver en vidrio**: la mezcla vuelve para atrás y se repite con los vasos transparentes, para que veas en qué cambio se te fue. No cuesta nada.",
            "Choose anyway, then tap **Glass replay**: the shuffle rewinds and plays again with see-through cups, so you can see which swap lost you. It costs nothing.",
          ),
        },
      ],
    },
  ],
};
