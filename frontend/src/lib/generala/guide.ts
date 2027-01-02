/** Generala for someone new: the controls and examples counted by rules.ts. */
import { l, SPACE, type Figure as Drawn, type Guide, type Text } from "$lib/guide/guide";
import Figure from "./Figure.svelte";
import { points, SERVED } from "./rules";

type Row = { caption?: Text; dice: number[]; kept?: number[] };
const draw = (...rows: Row[]): Drawn => ({ component: Figure, props: { rows } });

const fours = [4, 1, 4, 4, 3];
const straight = [2, 3, 4, 5, 6];
const full = [3, 3, 3, 1, 1];
const poker = [6, 6, 6, 6, 2];
const generala = [5, 5, 5, 5, 5];
const poor = [2, 3, 4, 6, 6];
if (points("poker", poor) || points("full", poor)) throw new Error("bad example");
const worth = (es: string, en: string, n: number) => l(`${es}: ${n}`, `${en}: ${n}`);

export const GENERALA_GUIDE: Guide = {
  controls: [
    l("Tocá **Tirar** para tirar los dados.", "Tap **Roll** to roll the dice."),
    l(
      "Tocá los dados que querés **guardar** y volvé a tirar: se tiran los demás.",
      "Tap the dice you want to **keep** and roll again: the rest are rolled.",
    ),
    l(
      "Para terminar, tocá una casilla de tu columna y después **Anotar**.",
      "To finish, tap a box of your column and then **Write**.",
    ),
  ],
  keys: [
    { key: SPACE, does: l("Tirar", "Roll") },
    { key: "1-5", does: l("Guardar o soltar un dado", "Keep a die or let it go") },
    { key: "← →", does: l("Elegir una casilla", "Choose a box") },
    { key: "Enter", does: l("Anotar en la casilla elegida", "Write in the chosen box") },
  ],
  examples: [
    {
      title: l("Hasta tres tiros", "Up to three rolls"),
      body: l(
        "En tu turno tirás los cinco dados. Guardás los que te sirven y volvés a tirar los otros, **dos veces más** como mucho.",
        "On your turn you roll all five dice. Keep the ones you like and roll the others again, **twice more** at most.",
      ),
      figure: draw(
        {
          caption: l("Primer tiro: guardás los 4", "First roll: keep the 4s"),
          dice: [4, 2, 4, 6, 1],
          kept: [0, 2],
        },
        {
          caption: l("Segundo: salió otro 4", "Second: another 4 came"),
          dice: [4, 4, 4, 3, 1],
          kept: [0, 1, 2],
        },
        {
          caption: l("Tercero: ¡cuatro iguales!", "Third: four of a kind!"),
          dice: [4, 4, 4, 4, 2],
        },
      ),
    },
    {
      title: l("Anotar en los números", "Writing in the numbers"),
      body: l(
        "Las casillas del 1 al 6 suman **solo los dados de ese número**.",
        "The boxes from 1 to 6 add up **only the dice of that number**.",
      ),
      figure: draw({ dice: fours, kept: [0, 2, 3] }),
      result: l(
        `En la casilla del 4: 4 + 4 + 4 = ${points("four", fours)}`,
        `In the box of the 4s: 4 + 4 + 4 = ${points("four", fours)}`,
      ),
    },
    {
      title: l("Los juegos", "The games"),
      body: l(
        "Valen siempre lo mismo, salgan los números que salgan.",
        "They are always worth the same, whatever the numbers.",
      ),
      figure: draw(
        {
          caption: worth(
            "Escalera, cinco seguidos",
            "Straight, five in a row",
            points("straight", straight),
          ),
          dice: straight,
        },
        {
          caption: worth("Full, tres y dos", "Full house, three and two", points("full", full)),
          dice: full,
        },
        {
          caption: worth("Póker, cuatro iguales", "Poker, four of a kind", points("poker", poker)),
          dice: poker,
        },
        {
          caption: worth(
            "Generala, cinco iguales",
            "Generala, five of a kind",
            points("generala", generala),
          ),
          dice: generala,
        },
      ),
    },
    {
      title: l("Servido", "Served"),
      body: l(
        "Si una escalera, un full o un póker sale en el **primer tiro**, vale 5 más. Una generala servida **gana la partida**.",
        "If a straight, a full house or a poker comes on the **first roll**, it is worth 5 more. A served generala **wins the game**.",
      ),
      figure: draw({ caption: l("Primer tiro", "First roll"), dice: poker }),
      result: l(
        `Póker servido: ${points("poker", poker)} + ${SERVED} = ${points("poker", poker, { served: true })}`,
        `Served poker: ${points("poker", poker)} + ${SERVED} = ${points("poker", poker, { served: true })}`,
      ),
    },
    {
      title: l("Cuando no sale nada", "When nothing comes"),
      body: l(
        "Igual tenés que anotar en una casilla libre, y cada una se usa **una sola vez**. Podés poner poco en un número, o tachar un juego con 0.",
        "You still have to write in a free box, and each is used **only once**. Put a little in a number, or cross a game out with 0.",
      ),
      figure: draw({ dice: poor }),
      result: l(
        `En la casilla del 2: ${points("two", poor)}. En la del full: ${points("full", poor)}`,
        `In the box of the 2s: ${points("two", poor)}. In the full house's: ${points("full", poor)}`,
      ),
    },
    {
      title: l("Quién gana", "Who wins"),
      body: l(
        "La partida termina cuando todos llenaron su columna. Gana el que **suma más**.",
        "The game ends when everyone has filled their column. The **highest total** wins.",
      ),
      lines: [
        { label: l("Los números, como mucho", "The numbers, at most"), value: 105 },
        { label: l("Escalera", "Straight"), value: points("straight", straight) },
        { label: l("Full", "Full house"), value: points("full", full) },
        { label: l("Póker", "Poker"), value: points("poker", poker) },
        { label: l("Generala", "Generala"), value: points("generala", generala) },
        {
          label: l("Doble generala", "Double generala"),
          value: points("double", generala, { generala: true }),
        },
      ],
    },
  ],
};

export default GENERALA_GUIDE;
