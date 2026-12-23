/** Burako for someone who has never played: the controls and examples counted by rules.ts. */
import { l, type Figure as Drawn, type Guide, type Text } from "$lib/guide/guide";
import Figure from "./Figure.svelte";
import { arrange, bonus, CLOSE, NO_MUERTO, tiles, value } from "./rules";
import type { Tile } from "./types";

type Row = { caption?: Text; tiles?: (Tile | null)[]; melds?: Tile[][] };
const draw = (...rows: Row[]): Drawn => ({ component: Figure, props: { rows } });

const juego = (codes: string) => {
  const found = arrange(tiles(codes));
  if (!found) throw new Error(`${codes} isn't a juego`);
  return found;
};
const escalera = juego("5r 6r 7r");
const high = juego("12a 13a 1a");
const pierna = juego("9n 9r 9m");
const joker = juego("5a * 7a");
const two = juego("11n 11r 2m");
const pura = juego("3r 4r 5r 6r 7r 8r 9r");
const impura = juego("9n 9n 9a 9a 9r 9m *");
if (escalera.kind !== "escalera" || pierna.kind !== "pierna") throw new Error("bad example");
const worth = (code: string) => value(tiles(code)[0]);

export const BURAKO_GUIDE: Guide = {
  controls: [
    l(
      "Empezá robando: tocá el **mazo** para una ficha, o el **pozo** para llevarte todas las que hay ahí.",
      "Start by drawing: tap the **mazo** for one tile, or the **pozo** to take every tile in it.",
    ),
    l(
      "Para bajar un juego, tocá sus fichas en tu atril y después **Bajar**. Para agregar a uno de la mesa, tocá la ficha y después el juego que se marca.",
      "To lay a juego down, tap its tiles in your rack and then **Lay down**. To add to one on the table, tap the tile and then the juego that lights up.",
    ),
    l(
      "Terminá el turno con una sola ficha elegida y **Tirar**.",
      "End your turn with a single tile chosen and **Throw**.",
    ),
    l(
      "**Ordenar** acomoda tu atril por color, para ver escaleras, o por número, para ver piernas.",
      "**Sort** arranges your rack by colour, to spot runs, or by number, to spot sets.",
    ),
  ],
  examples: [
    {
      title: l("De qué se trata", "What it is about"),
      body: l(
        "En cada turno **robás**, **bajás** los juegos que armaste y **tirás** una ficha. Ganás puntos por lo que bajás y perdés por lo que te queda en el atril.",
        "Each turn you **draw**, **lay down** the juegos you have made and **throw** a tile. You score what you lay down and lose what is left in your rack.",
      ),
      figure: draw(
        { caption: l("1. Robás", "1. You draw"), tiles: tiles("7r") },
        {
          caption: l("2. Bajás un juego, si tenés", "2. You lay a juego down, if you have one"),
          melds: [escalera.tiles],
        },
        { caption: l("3. Tirás una ficha", "3. You throw a tile"), tiles: tiles("12m") },
      ),
    },
    {
      title: l("Escalera", "Escalera (a run)"),
      body: l(
        "Tres fichas o más **seguidas y del mismo color**. El 1 va antes del 2 o después del 13.",
        "Three or more tiles **in a row and of the same colour**. The 1 goes before the 2 or after the 13.",
      ),
      figure: draw({ melds: [escalera.tiles, high.tiles] }),
    },
    {
      title: l("Pierna", "Pierna (a set)"),
      body: l(
        "Tres fichas o más **del mismo número**. Los colores no importan.",
        "Three or more tiles **of the same number**. Colours don't matter.",
      ),
      figure: draw({ melds: [pierna.tiles] }),
    },
    {
      title: l("Los comodines", "The comodines"),
      body: l(
        "La ficha con cara y **todos los doses** reemplazan a cualquier otra. Cada juego lleva **uno solo**. El numerito violeta dice qué ficha reemplaza.",
        "The tile with a face and **every two** stand for any other tile. Each juego takes **only one**. The small purple number says which tile it stands for.",
      ),
      figure: draw({ melds: [joker.tiles, two.tiles] }),
    },
    {
      title: l("La canasta", "The canasta"),
      body: l(
        "Un juego de **siete fichas** es una canasta, lo que más puntos da. Es **pura** sin comodín e **impura** con comodín. Los juegos de la mesa se siguen agrandando turno a turno.",
        "A juego of **seven tiles** is a canasta, which scores the most. It is **pura** (pure) without a comodín and **impura** with one. Juegos on the table keep growing turn after turn.",
      ),
      figure: draw({ melds: [pura.tiles] }, { melds: [impura.tiles] }),
      result: l(
        `Pura: ${bonus(pura)} · Impura: ${bonus(impura)}`,
        `Pura: ${bonus(pura)} · Impura: ${bonus(impura)}`,
      ),
    },
    {
      title: l("El pozo", "The pozo"),
      body: l(
        "Las fichas que se tiran quedan a la vista en el pozo. En lugar de robar una del mazo, te podés llevar **el pozo entero**, te sirvan o no.",
        "Thrown tiles stay in sight in the pozo. Instead of drawing one from the mazo, you may take **the whole pozo**, useful or not.",
      ),
      figure: draw({
        caption: l("Todas estas, o ninguna", "All of these, or none"),
        tiles: tiles("11m 3a 9r 1n"),
      }),
    },
    {
      title: l("El muerto", "The muerto"),
      body: l(
        "Cada lado tiene guardadas otras 11 fichas: su **muerto**. Lo recibe el primero de ese lado que se queda sin fichas. Si las bajaste todas, seguís jugando en el mismo turno; si tiraste la última, desde el próximo.",
        "Each side has 11 more tiles put away: its **muerto**. The first player of that side to run out of tiles gets it. If you laid them all down you go on in the same turn; if you threw the last one, from your next turn.",
      ),
      figure: draw({ tiles: Array.from({ length: 11 }, () => null) }),
      result: l(`Si nadie lo tomó: −${NO_MUERTO}`, `If nobody took it: −${NO_MUERTO}`),
    },
    {
      title: l("Cerrar", "Closing"),
      body: l(
        "La mano termina cuando alguien se queda **sin fichas otra vez**. Para eso tu lado ya tiene que haber tomado el muerto y tener **una canasta**. Las marcas junto a tu nombre dicen qué te falta.",
        "The mano ends when someone runs **out of tiles again**. For that your side must have taken the muerto and have **a canasta**. The marks by your name say what you still need.",
      ),
      figure: draw(
        { caption: l("Una canasta en la mesa", "A canasta on the table"), melds: [pura.tiles] },
        {
          caption: l("Y tirás la última ficha", "And you throw your last tile"),
          tiles: tiles("4m"),
        },
      ),
      result: l(`Cerrar: +${CLOSE}`, `Closing: +${CLOSE}`),
    },
    {
      title: l("Lo que vale cada ficha", "What each tile is worth"),
      body: l(
        "Lo que bajaste suma, y lo que te queda en el atril **resta**. La partida se juega en varias manos, hasta 3000 puntos.",
        "What you laid down adds up, and what is left in your rack is **taken off**. A partida takes several manos, up to 3000 points.",
      ),
      lines: [
        { label: l("Comodín", "Comodín"), value: worth("*") },
        { label: l("2", "2"), value: worth("2n") },
        { label: l("1", "1"), value: worth("1n") },
        { label: l("Del 8 al 13", "8 to 13"), value: worth("8n") },
        { label: l("Del 3 al 7", "3 to 7"), value: worth("3n") },
      ],
    },
  ],
};

export default BURAKO_GUIDE;
