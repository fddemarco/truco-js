/** Ludo for someone new: the controls, and examples worked out by rules.ts. */
import { l, SPACE, type Figure as Drawn, type Guide } from "$lib/guide/guide";
import Figure from "./Figure.svelte";
import { eaten, GOAL, landing, type Side } from "./rules";

const reds = (...tokens: number[]): Side => ({ arm: 0, tokens });
const yellows = (...tokens: number[]): Side => ({ arm: 2, tokens });
const draw = (props: Record<string, unknown>): Drawn => ({ component: Figure, props });
/** Parts of the board: the near left arm's way out, the left arm, and the end of the way. */
export const OUT = { at: [-2.5, 4.5], w: 5, h: 3 } as const;
export const LEFT = { at: [-4, 0], w: 3.5, h: 2 } as const;
export const FINAL = { at: [0, 4], w: 3.5, h: 3.5 } as const;

/** Fails when the module loads if an example doesn't show what it says. */
function must(ok: boolean, what: string): void {
  if (!ok) throw new Error(`bad example: ${what}`);
}

const leaving = [reds(0, 0, 0, 0)];
must(landing(leaving, 0, 0, 6) === 1 && landing(leaving, 0, 0, 5) === null, "only a 6 comes out");
// Seat 1's step 8 is seat 0's 34; here the yellows are near the end of the reds' first arm.
const eating = [reds(7, 0, 0, 0), yellows(36, 0, 0, 0)];
must(eaten(eating, 0, landing(eating, 0, 0, 3)!).length === 1, "it eats");
const barrier = [reds(7, 0, 0, 0), yellows(36, 36, 0, 0)];
must(landing(barrier, 0, 0, 3) === null && landing(barrier, 0, 0, 5) === null, "it is a barrier");
const star = [reds(7, 0, 0, 0), yellows(35, 0, 0, 0)];
must(eaten(star, 0, landing(star, 0, 0, 2)!).length === 0, "the star is safe");
const ending = [reds(GOAL - 3, GOAL, GOAL, 0)];
must(landing(ending, 0, 0, 3) === GOAL && landing(ending, 0, 0, 4) === null, "the exact number");

export const LUDO_EXAMPLES = { leaving, eating, barrier, star, ending };

export const LUDO_GUIDE: Guide = {
  controls: [
    l("Tocá **Tirar**, o el dado, para tirarlo.", "Tap **Roll**, or the die itself, to roll it."),
    l(
      "Tocá la **ficha** que querés mover, o el aro que marca dónde caería. Las que pueden mover tienen un aro amarillo.",
      "Tap the **token** you want to move, or the ring where it would land. The ones that can move have a yellow ring.",
    ),
    l(
      "Si hay una sola jugada posible, la mesa la hace por vos. Si no hay ninguna, pasa el turno.",
      "When there is only one possible move the table makes it for you. When there is none, it passes.",
    ),
  ],
  keys: [
    { key: SPACE, does: l("Tirar", "Roll") },
    { key: "1-4", does: l("Mover esa ficha", "Move that token") },
  ],
  examples: [
    {
      title: l("La vuelta entera", "All the way round"),
      body: l(
        "Tus fichas salen de la casa, dan toda la vuelta en el sentido del reloj y suben por la recta de tu color. Gana el primero que lleva **todas sus fichas a la meta**, en el centro.",
        "Your tokens leave their home, go all the way round clockwise and climb the home stretch of your colour. The first to get **all their tokens to the goal**, in the middle, wins.",
      ),
      figure: draw({ sides: [reds(1, 18, 53, GOAL), yellows(0, 0, 0, 30)] }),
    },
    {
      title: l("Con un 6 se sale", "A 6 comes out"),
      body: l(
        "Para sacar una ficha de la casa hace falta un **6**. Además, con cada 6 **tirás otra vez**. Pero ojo: al tercero seguido perdés el turno.",
        "You need a **6** to bring a token out of the home. Every 6 also lets you **roll again**. But careful: the third in a row loses the turn.",
      ),
      figure: draw({ sides: leaving, die: 6, show: [0], crop: OUT }),
    },
    {
      title: l("Comer", "Taking a token"),
      body: l(
        "Si terminás justo donde hay una ficha rival, te la comés: **vuelve a su casa** y vos tirás otra vez.",
        "If you stop exactly where a rival's token is, you take it: it **goes back to its home** and you roll again.",
      ),
      figure: draw({ sides: eating, die: 3, show: [0], crop: LEFT }),
    },
    {
      title: l("Casillas seguras", "Safe squares"),
      body: l(
        "En las **estrellas** y en las **salidas** nadie come a nadie: las fichas comparten la casilla.",
        "On the **stars** and the **starts** nobody takes anybody: tokens share the square.",
      ),
      figure: draw({ sides: star, die: 2, show: [0], crop: LEFT }),
    },
    {
      title: l("Barreras", "Barriers"),
      body: l(
        "Dos fichas del mismo color juntas son una **barrera**: los rivales no pueden caer ahí ni pasar.",
        "Two tokens of the same colour together are a **barrier**: rivals can neither land there nor go past.",
      ),
      figure: draw({ sides: barrier, die: 5, crop: LEFT }),
      result: l("Con un 5, la roja no puede mover", "With a 5, the red one can't move"),
    },
    {
      title: l("A la meta, justo", "The exact number"),
      body: l(
        "A la meta se entra con el **número exacto**. Si te pasás, esa ficha no se mueve.",
        "You need the **exact number** to get home. If it is too much, that token doesn't move.",
      ),
      figure: draw({ sides: ending, die: 3, show: [0], crop: FINAL }),
    },
  ],
};

export default LUDO_GUIDE;
