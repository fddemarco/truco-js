/** Batalla naval for someone new: the controls and examples drawn on real seas (board.ts). */
import { ARROWS, l, SPACE, type Figure as Drawn, type Guide, type Text } from "$lib/guide/guide";
import { cellNamed, cellsOf, fits, FLEETS, halo, LENGTH } from "./board";
import Figure from "./Figure.svelte";
import type { Sea } from "./show";
import type { Ship, ShipKind } from "./types";

const RIVAL = l("El mar rival", "The rival's sea");
const OWN = l("Tu mar", "Your sea");

const cells = (names: string) => names.split(" ").filter(Boolean).map(cellNamed);
const ship = (kind: ShipKind, at: string, down = false): Ship => ({
  kind,
  cell: cellNamed(at),
  down,
});
const sea = (rest: Partial<Sea>): Sea => ({
  ships: [],
  sunk: [],
  hits: [],
  water: [],
  clear: [],
  ...rest,
});
const draw = (what: Sea, label: Text, aimed = ""): Drawn => ({
  component: Figure,
  props: { sea: what, label, aimed: cells(aimed) },
});

const fleet = [
  ship("portaaviones", "B2"),
  ship("acorazado", "D9", true),
  ship("crucero", "E3", true),
  ship("submarino", "J1"),
  ship("destructor", "H6"),
];
if (!fleet.every((s, i) => fits(s, fleet.toSpliced(i, 1), false))) throw new Error("they touch");
const sunk = ship("crucero", "E4");

export const NAVAL_GUIDE: Guide = {
  controls: [
    l(
      "Al empezar, arrastrá cada barco a su lugar. Un toque lo gira. Cuando estén todos, **Listo**.",
      "To start, drag each ship into place. A tap turns it. When they are all set, **Ready**.",
    ),
    l(
      "En tu turno, tocá una casilla del mar rival y después **¡Fuego!**",
      "On your turn, tap a cell of the rival's sea and then **Fire!**",
    ),
  ],
  keys: [
    { key: ARROWS, does: l("Mover el barco o la mira", "Move the ship or the sight") },
    { key: "1-9", does: l("Elegir un barco", "Choose a ship") },
    { key: "R", does: l("Girar el barco", "Turn the ship") },
    { key: SPACE, does: l("Girar, o apuntar a la casilla", "Turn, or aim at the cell") },
    { key: "Enter", does: l("Listo, o ¡Fuego!", "Ready, or Fire!") },
  ],
  examples: [
    {
      title: l("Esconder la flota", "Hiding the fleet"),
      body: l(
        "Cada uno ubica sus barcos sin que el otro los vea, a lo ancho o a lo alto. En general **no se pueden tocar** entre sí.",
        "Each player places their ships out of the other's sight, across or down. Usually they **can't touch** each other.",
      ),
      figure: draw(sea({ ships: fleet }), OWN),
    },
    {
      title: l("Elegir dónde tirar", "Choosing where to shoot"),
      body: l(
        "Cada casilla tiene una **letra** (la fila) y un **número** (la columna).",
        "Each cell has a **letter** (the row) and a **number** (the column).",
      ),
      figure: draw(sea({}), RIVAL, "C7"),
      result: l("Fila C, columna 7: C7", "Row C, column 7: C7"),
    },
    {
      title: l("Agua o tocado", "Agua or tocado"),
      body: l(
        "Un **anillo blanco** es agua: ahí no hay nada. Un **rombo rojo** es tocado: le diste a un barco. En una partida común, el que toca **tira otra vez**.",
        "A **white ring** is agua (water): nothing there. A **red diamond** is tocado: you hit a ship. In a usual game, a hit **shoots again**.",
      ),
      figure: draw(sea({ hits: cells("D5"), water: cells("B2 G8 I4") }), RIVAL),
      result: l("Tocado en D5, agua en B2, G8 e I4", "A hit in D5, water in B2, G8 and I4"),
    },
    {
      title: l("Buscar el resto del barco", "Finding the rest of the ship"),
      body: l(
        "Los barcos son rectos. Con dos tocados en línea, el resto está en una de **las dos puntas**.",
        "Ships are straight. With two hits in a line, the rest is at one of **the two ends**.",
      ),
      figure: draw(sea({ hits: cells("E5 E6") }), RIVAL, "E4 E7"),
      result: l("Ahora conviene E4 o E7", "Now try E4 or E7"),
    },
    {
      title: l("Hundido", "Hundido"),
      body: l(
        "Cuando le diste en **todas sus casillas**, el barco se hunde y lo ves. Si los barcos no se tocan, alrededor solo hay agua y la app la marca.",
        "Once you have hit **all its cells**, the ship sinks and you see it. If ships can't touch, there is only water around it, and the app marks it.",
      ),
      figure: draw(
        sea({
          ships: [sunk],
          sunk: [sunk],
          hits: cellsOf(sunk),
          clear: halo(cellsOf(sunk)),
        }),
        RIVAL,
      ),
    },
    {
      title: l("Quién gana", "Who wins"),
      body: l(
        "El primero que **hunde toda la flota** del otro. La clásica tiene cinco barcos.",
        "The first to **sink the other's whole fleet**. The classic one has five ships.",
      ),
      lines: [
        { label: l("Portaaviones", "Carrier"), kind: "portaaviones" as const },
        { label: l("Acorazado", "Battleship"), kind: "acorazado" as const },
        { label: l("Crucero", "Cruiser"), kind: "crucero" as const },
        { label: l("Submarino", "Submarine"), kind: "submarino" as const },
        { label: l("Destructor", "Destroyer"), kind: "destructor" as const },
      ].map(({ label, kind }) => {
        if (!FLEETS.clasica.includes(kind)) throw new Error("not in the fleet");
        return { label, value: l(`${LENGTH[kind]} casillas`, `${LENGTH[kind]} cells`) };
      }),
    },
  ],
};

export default NAVAL_GUIDE;
