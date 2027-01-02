/** Dominó for someone new: the controls and examples counted by rules.ts. */
import { l, only, type Figure as Drawn, type Guide, type Text } from "$lib/guide/guide";
import Figure from "./Figure.svelte";
import { block, dominoPoints, endsOf, fits, startOf, tiles } from "./rules";
import { pips, type Tile } from "./types";

const TABLE = l("En la mesa", "On the table");
const HAND = l("Tus fichas", "Your tiles");
const NAMES = [l("Vos", "You"), l("Beto", "Beto"), l("Caro", "Caro")];

type Row = { caption?: Text; line?: Tile[]; hand?: Tile[] };
const draw = (...rows: Row[]): Drawn => ({ component: Figure, props: { rows } });
const name = (t: Tile) => `${t.a}-${t.b}`;

const line = tiles("36 66 64");
const [left, right] = endsOf(line);
const hand = tiles("52 41 50");
const good = only(hand.filter((t) => fits(t, line)));

const blocked = tiles("25 55 51");
const none = tiles("64 30 33");
if (none.some((t) => fits(t, blocked))) throw new Error("bad example");
const [a, b] = endsOf(blocked);

const dealt = tiles("65 44 22");
const others = [tiles("53 10"), tiles("66")];
const closed = [tiles("21 30"), tiles("54"), tiles("62 00")];
const end = block(closed);
if (end?.winner !== 0) throw new Error("bad example");

export const DOMINO_GUIDE: Guide = {
  controls: [
    l(
      "Las fichas que podés jugar están encendidas. Tocá una y va a la mesa.",
      "The tiles you can play are lit. Tap one and it goes to the table.",
    ),
    l(
      "Si entra en las dos puntas, tocá en la fila el lugar donde la querés.",
      "If it fits at both ends, tap the place you want on the line.",
    ),
    l(
      "Si no tenés ninguna, tocá el **pozo** para robar. Cuando no se puede robar, la mesa pasa sola.",
      "If you have none, tap the **boneyard** to draw. When you can't draw, the table passes for you.",
    ),
  ],
  examples: [
    {
      title: l("Unir números iguales", "Matching numbers"),
      body: l(
        "En tu turno ponés una ficha en una de las **dos puntas** de la fila. El número que toca tiene que ser el mismo.",
        "On your turn you put a tile at one of the **two ends** of the line. The numbers that touch must be the same.",
      ),
      figure: draw({ caption: TABLE, line }, { caption: HAND, hand }),
      result: l(
        `Las puntas son ${left} y ${right}: jugás el ${name(good)}`,
        `The ends are ${left} and ${right}: play the ${name(good)}`,
      ),
    },
    {
      title: l("Quién empieza", "Who starts"),
      body: l(
        "Sale el que tiene el **doble más alto**, con esa ficha.",
        "Whoever has the **highest double** opens with it.",
      ),
      figure: draw({ caption: HAND, hand: dealt }),
      result: l(
        `Si nadie tiene uno más alto, salís con el ${name(startOf(dealt))}`,
        `If nobody has a higher one, you open with the ${name(startOf(dealt))}`,
      ),
    },
    {
      title: l("Si no te entra ninguna", "When none fits"),
      body: l(
        "Robás del pozo hasta sacar una que entre. Si ya no se puede robar, o juegan en parejas, pasás.",
        "You draw from the boneyard until one fits. If no more can be drawn, or you play in pairs, you pass.",
      ),
      figure: draw({ caption: TABLE, line: blocked }, { caption: HAND, hand: none }),
      result: l(`Ni ${a} ni ${b}: a robar`, `No ${a} and no ${b}: draw`),
    },
    {
      title: l("¡Dominó!", "Domino!"),
      body: l(
        "Gana la mano el que pone su **última ficha**, y se anota los puntos que les quedaron a los demás.",
        "Whoever plays their **last tile** wins the hand, and scores the points the others are left with.",
      ),
      figure: draw(...others.map((hand, i) => ({ caption: NAMES[i + 1], hand }))),
      result: l(
        `${others.map(pips).join(" + ")} = ${dominoPoints(others)} puntos para vos`,
        `${others.map(pips).join(" + ")} = ${dominoPoints(others)} points for you`,
      ),
    },
    {
      title: l("El cierre", "The block"),
      body: l(
        "Si nadie puede jugar más, la mano se cierra y gana el que tiene **menos puntos** en sus fichas.",
        "If nobody can play any more, the hand is blocked, and whoever holds the **fewest points** wins.",
      ),
      figure: draw(
        ...closed.map((hand, i) => ({
          caption: l(`${NAMES[i].es}: ${pips(hand)}`, `${NAMES[i].en}: ${pips(hand)}`),
          hand,
        })),
      ),
      result: l(
        `Ganás vos: te anotás ${end.points}, la diferencia con cada uno`,
        `You win: you score ${end.points}, the difference with each`,
      ),
    },
    {
      title: l("La partida", "The game"),
      body: l(
        "Se juegan manos hasta que alguien llega al puntaje elegido. Conviene sacarse primero las fichas pesadas: si perdés, suman para el otro.",
        "You play hands until someone reaches the score you chose. It pays to get rid of heavy tiles first: if you lose, they count for your rival.",
      ),
      figure: draw(
        { caption: l("Pesadas", "Heavy"), hand: tiles("66 65 55") },
        { caption: l("Livianas", "Light"), hand: tiles("00 10 11") },
      ),
      result: l("Gana el primero en llegar a 100 o a 50", "First to 100 or 50 wins"),
    },
  ],
};

export default DOMINO_GUIDE;
