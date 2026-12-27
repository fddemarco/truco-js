/** The cup game for someone new: the controls and examples followed by game.ts. */
import { flags } from "$lib/flags";
import { l, SPACE, type Figure as Drawn, type Guide } from "$lib/guide/guide";
import CupsFigure from "./CupsFigure.svelte";
import { answerOf, MISSES, type Round } from "./game";

/** A shuffle from pairs of places, counted from 0. */
const shuffle = (start: number, ...pairs: [number, number][]): Round => ({
  start,
  extras: [],
  steps: pairs.map(([a, b]) => ({ swaps: [{ a, b, front: true }], rate: 1 })),
});
const draw = (cups: number, round: Round): Drawn => ({
  component: CupsFigure,
  props: { cups, ball: round.start, swaps: round.steps.flatMap((s) => s.swaps) },
});
const still = shuffle(1);
const one = shuffle(0, [0, 2]);
const three = shuffle(0, [0, 1], [0, 2], [1, 2]);
const place = (round: Round) => answerOf(round) + 1;

export const BOLITA_GUIDE: Guide = {
  controls: [
    l(
      "Tocá **Mezclar** y seguí el vaso con la vista.",
      "Tap **Shuffle** and keep your eye on the cup.",
    ),
    l(
      "Cuando se quedan quietos, tocá el vaso donde creés que está la bolita.",
      "When they stop, tap the cup you think the ball is under.",
    ),
    l(
      "**Ver en vidrio** repite la mezcla con vasos transparentes.",
      "**Glass replay** plays the shuffle again with see-through cups.",
    ),
  ],
  keys: [
    { key: SPACE, does: l("Mezclar", "Shuffle") },
    { key: "1-7", does: l("Elegir un vaso", "Choose a cup") },
    { key: "R", does: l("Ver en vidrio", "Glass replay") },
  ],
  examples: [
    {
      title: l("Mirá dónde entra", "Watch where it goes in"),
      body: l(
        "La bolita entra en un vaso **a la vista** y nunca sale de él.",
        "The ball goes into a cup **in plain sight** and never leaves it.",
      ),
      figure: draw(3, still),
      result: l(`Está en el vaso ${place(still)}`, `It is in cup ${place(still)}`),
    },
    {
      title: l("Un cambio", "A swap"),
      body: l(
        "Dos vasos se cambian de lugar. La flecha une los dos que se cruzan, y la bolita viaja con el suyo.",
        "Two cups trade places. The arrow joins the two that cross, and the ball travels with its own.",
      ),
      figure: draw(3, one),
      result: l(`Pasa del 1 al ${place(one)}`, `It goes from 1 to ${place(one)}`),
    },
    {
      title: l("Seguí un solo vaso", "Follow one cup only"),
      body: l(
        "Los cambios van de arriba para abajo. El segundo no toca tu vaso, así que **no importa**.",
        "The swaps go from top to bottom. The second one doesn't touch your cup, so it **doesn't matter**.",
      ),
      figure: draw(3, three),
      result: l(`Termina en el ${place(three)}`, `It ends in ${place(three)}`),
    },
    {
      title: l("Cada vez más rápido", "Faster and faster"),
      body: l(
        "Cada bolita que encontrás suma uno y acelera la mezcla. Buscá tu récord.",
        "Each ball you find adds one and speeds the shuffle up. Go for your record.",
      ),
      lines: [
        { label: l("La encontrás", "You find it"), value: "+1" },
        { label: l("Errores para perder", "Misses that end the game"), value: MISSES },
      ],
    },
    ...(flags.party
      ? [
          {
            title: l("Modo Fiesta", "Modo Fiesta"),
            body: l(
              "Se prende en **Opciones**: cae cerveza, cambian los colores, vuela un vaso de una patada. Nunca es el de la bolita, así que seguí mirando el tuyo. Con varias bolitas, tocá un vaso por cada una.",
              "Turn it on in **Options**: beer falls, colours change, a cup gets kicked away. It is never the one with the ball, so keep watching yours. With several balls, tap one cup for each.",
            ),
            lines: [{ label: l("Cada bolita que encontrás", "Each ball you find"), value: "+1" }],
          },
        ]
      : []),
  ],
};

export default BOLITA_GUIDE;
