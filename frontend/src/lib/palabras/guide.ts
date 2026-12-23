/**
 * The word game for someone new: the controls and examples counted by board.ts. The words are
 * ones Spanish and English share, as in the lessons.
 */
import { ARROWS, l, SPACE, type Figure as Drawn, type Guide } from "$lib/guide/guide";
import { CENTRE as C, count, FULL_RACK, RACK, type Placed } from "./board";
import { board, word } from "./course";
import Figure from "./Figure.svelte";

const draw = (props: Record<string, unknown>): Drawn => ({ component: Figure, props });
const middle = [C - 3, C - 3, 7, 7];

/** A play drawn on the board, and the words and points it makes. */
function play(rows: string[], placed: Placed[]) {
  const made = count(rows, placed, "es");
  if (!made?.ok) throw new Error("not a play");
  return {
    figure: draw({ rows, placed, window: middle }),
    points: made.points,
    words: made.words.map((w) => w.word).join(", "),
  };
}
const first = play(board(), word("SOL", C, C - 1));
const solar = board(word("SOLAR", C, C - 2));
const cross = play(solar, word("T RO", C - 1, C - 1, true));
const sol = board(word("SOL", C, C - 1));
const longer = play(sol, word("AR", C, C + 2));
const wild = play(board(), word("SoL", C, C - 1));

const said = (p: { words: string; points: number }) =>
  l(`${p.words}: ${p.points} puntos`, `${p.words}: ${p.points} points`);

export const PALABRAS_GUIDE: Guide = {
  controls: [
    l(
      "Arrastrá una ficha del atril al tablero, o tocá la ficha y después la casilla.",
      "Drag a tile from the rack to the board, or tap the tile and then the square.",
    ),
    l(
      "El botón **Jugar** dice cuántos puntos vale antes de mandarla. Si una palabra no existe, las fichas vuelven y probás otra vez.",
      "The **Play** button says what it is worth before you send it. If a word doesn't exist, the tiles come back and you try again.",
    ),
    l(
      "Si no se te ocurre nada, podés **cambiar** fichas o **pasar**. Las dos cosas usan tu turno.",
      "If you can't think of anything, you can **change** tiles or **pass**. Either one uses up your turn.",
    ),
  ],
  keys: [
    { key: l("Letras", "Letters"), does: l("Escribir desde el cursor", "Type from the cursor") },
    { key: ARROWS, does: l("Mover el cursor", "Move the cursor") },
    { key: SPACE, does: l("Escribir a lo ancho o hacia abajo", "Type across or down") },
    { key: "Enter", does: l("Jugar", "Play") },
    { key: "Backspace", does: l("Sacar la última ficha", "Take the last tile back") },
    { key: "Esc", does: l("Juntar todas las fichas", "Take every tile back") },
  ],
  examples: [
    {
      title: l("Armar palabras con siete letras", "Making words from seven letters"),
      body: l(
        "Tenés siete fichas en el atril. Cada una dice cuánto vale: las letras raras valen más.",
        "You have seven tiles on your rack. Each says what it is worth: rare letters are worth more.",
      ),
      figure: draw({ tiles: "SOLARDE" }),
    },
    {
      title: l("La primera palabra", "The first word"),
      body: l(
        "Tiene que pasar por **el sol**, en el centro del tablero, y vale el doble.",
        "It has to cross **the sun**, in the middle of the board, and counts double.",
      ),
      figure: first.figure,
      result: said(first),
    },
    {
      title: l("Cruzar una palabra", "Crossing a word"),
      body: l(
        "Las que siguen tienen que **tocar** una ficha del tablero. Acá usás la O de SOLAR para armar otra hacia abajo.",
        "The next ones have to **touch** a tile on the board. Here you use the O of SOLAR to make another going down.",
      ),
      figure: cross.figure,
      result: said(cross),
    },
    {
      title: l("Alargar una palabra", "Making a word longer"),
      body: l(
        "También podés agregarle letras a una que ya está. Te anotás la palabra entera.",
        "You can also add letters to one already there. You score the whole word.",
      ),
      figure: longer.figure,
      result: said(longer),
    },
    {
      title: l("Las casillas que multiplican", "The squares that multiply"),
      body: l(
        "Los **círculos** multiplican la letra que les ponés encima, y los **rombos**, la palabra entera. Cuentan una sola vez.",
        "**Circles** multiply the letter you put on them, and **diamonds** the whole word. They count only once.",
      ),
      figure: draw({ legend: true }),
    },
    {
      title: l("El comodín", "The comodín"),
      body: l(
        "La ficha en blanco es la letra que quieras, pero vale 0.",
        "The blank tile is any letter you like, but it is worth 0.",
      ),
      figure: wild.figure,
      result: l(
        `Con comodín en la O: ${wild.points} puntos`,
        `With a comodín for the O: ${wild.points} points`,
      ),
    },
    {
      title: l("El final", "The end"),
      body: l(
        "Termina cuando no quedan fichas en la bolsa y alguien usa las suyas. A los demás se les resta lo que les quedó. Gana el que tiene más puntos.",
        "It ends when the bag is empty and someone runs out of tiles. Everyone else loses what they have left. The most points win.",
      ),
      lines: [
        {
          label: l(`Poner las ${RACK} fichas juntas`, `Playing all ${RACK} tiles at once`),
          value: `+${FULL_RACK}`,
        },
        {
          label: l("Fichas sin usar al final", "Tiles left at the end"),
          value: l("restan su valor", "their value off"),
        },
      ],
    },
  ],
};

export default PALABRAS_GUIDE;
