/**
 * Batalla naval's course: three short levels (shooting, the fleet, the hunt), each ending in a
 * practice game against a bot. Every answer a rule decides is worked out by `board.ts`, so a
 * lesson can't contradict the game (`course.test.ts` checks each one).
 */
import {
  answer,
  l,
  type Course,
  type Figure as Drawn,
  type TablePractice,
  type Text,
} from "$lib/learn/course";
import { cellName, cellNamed, cellsOf, fits, FLEETS, halo, SIDE } from "./board";
import Figure from "./Figure.svelte";
import type { Sea } from "./show";
import type { NavalCreate, Ship, ShipKind } from "./types";

/** The learner against a fácil bot, with hints. */
const practice: TablePractice = {
  path: "/api/naval",
  body: ({ name, character }): NavalCreate => ({
    tiros: "repite",
    fleet: "clasica",
    touching: false,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

const ship = (kind: ShipKind, at: string, down = false): Ship => ({
  kind,
  cell: cellNamed(at),
  down,
});
const cells = (names: string) => names.split(" ").filter(Boolean).map(cellNamed);
const sea = ({
  hits = "",
  water = "",
  ...rest
}: { hits?: string; water?: string } & Partial<Pick<Sea, "ships" | "sunk" | "clear">>): Sea => ({
  ships: [],
  sunk: [],
  clear: [],
  ...rest,
  hits: cells(hits),
  water: cells(water),
});
const RIVAL = l("El mar rival", "The rival's sea");
const OWN = l("Tu mar", "Your sea");
const draw = (what: Sea, label: Text, aimed: string = ""): Drawn => ({
  component: Figure,
  props: { sea: what, label, aimed: cells(aimed) },
});
const same = (name: string): Text => l(name, name);

// --- level 1: shooting ------------------------------------------------------------------------

const target = cellNamed("C7");
const targets = ["G3", "C7", "C8", "B7"];

// --- level 2: the fleet -----------------------------------------------------------------------

const placed = [ship("acorazado", "C3"), ship("submarino", "F8", true)];
/** Where the cruiser could go. */
const spots = [ship("crucero", "D4"), ship("crucero", "E5"), ship("crucero", "D6", true)];
const around = halo(cellsOf(ship("destructor", "E5")));
const FLEET = FLEETS.clasica;
const cellCount = (kinds: readonly ShipKind[]) =>
  kinds.reduce((sum, kind) => sum + cellsOf({ kind, cell: 0, down: false }).length, 0);

// --- level 3: the hunt ------------------------------------------------------------------------

const line = sea({ hits: "F4 F5", water: "F3" });
const nexts = ["E5", "F6", "G4"];
/** A cell can be part of the ship if the ship could lie over it and both hits. */
const goesOn = (name: string) => {
  const [hits, dry] = [line.hits, line.water];
  return [0, 1, 2].some((back) => {
    const start = cellNamed("F6") - back;
    const own = [start, start + 1, start + 2];
    return (
      own.includes(cellNamed(name)) &&
      hits.every((h) => own.includes(h)) &&
      !dry.some((d) => own.includes(d))
    );
  });
};
/** Only the carrier is left: the runs of open water, and whether it fits. */
const runs: { text: string; long: number }[] = [
  { text: "A1-A4", long: 4 },
  { text: "C6-G6", long: 5 },
  { text: "J7-J9", long: 3 },
];
const CARRIER = cellCount(["portaaviones"]);
const even = Array.from({ length: SIDE * SIDE }, (_, c) => c).filter(
  (c) => (Math.floor(c / SIDE) + (c % SIDE)) % 2 === 0,
);

export const NAVAL_COURSE: Course = {
  game: "naval",
  base: "/naval",
  name: "Batalla naval",
  intro: l(
    "Tres niveles cortos: tirar, ubicar la flota y cazar barcos. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: shooting, placing the fleet and hunting ships. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "tirar",
      title: l("Agua, tocado, hundido", "Agua, tocado, hundido"),
      summary: l("Dos mares, una letra y un número.", "Two seas, a letter and a number."),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Dos mares escondidos", "Two hidden seas"),
          body: l(
            "Cada uno esconde su flota en su mar. En tu turno tirás a una casilla del mar rival y te contestan: **agua** si no había nada (anillo blanco), **tocado** si le diste a un barco (rombo rojo) o **hundido** si era su última casilla. Gana el que hunde toda la flota del otro.",
            "Each player hides a fleet in their sea. On your turn you shoot at a cell of the rival's sea and get an answer: **agua** (water) if there was nothing (white ring), **tocado** (hit) if you hit a ship (red diamond) or **hundido** (sunk) if it was its last cell. Whoever sinks the whole rival fleet wins.",
          ),
          figure: draw(sea({ hits: "D5", water: "B2 G8 I4" }), RIVAL),
        },
        {
          kind: "choice",
          prompt: l("¿A qué casilla apuntás?", "Which cell are you aiming at?"),
          figure: draw(sea({}), RIVAL, cellName(target)),
          options: targets.map((name) => ({ text: same(name) })),
          answer: answer(targets, (name) => cellNamed(name) === target),
          explain: l(
            "Primero la letra de la fila y después el número de la columna (N3.2).",
            "First the row's letter, then the column's number (N3.2).",
          ),
        },
        {
          kind: "info",
          title: l("El que pega, repite", "A hit shoots again"),
          body: l(
            "En una partida común, si tocás o hundís volvés a tirar, y el turno pasa con el agua (N4.2). También se puede jugar de a un tiro, o en **salva**: tantos tiros juntos como barcos te queden a flote.",
            "In a usual game, if you hit or sink you shoot again, and the turn passes with an agua (N4.2). You can also play one shot each, or in **salvas** (volleys): as many shots together as ships you have left afloat.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Jugás en salva y ya te hundieron dos de tus cinco barcos. ¿Cuántos tiros tenés en tu turno?",
            "You play in salvas and two of your five ships are already sunk. How many shots do you have on your turn?",
          ),
          answer: FLEET.length - 2,
          explain: l(
            "Uno por cada barco propio a flote (N4.3). Se eligen todos y salen juntos.",
            "One for each ship of yours afloat (N4.3). You choose them all and they go together.",
          ),
        },
      ],
    },
    {
      id: "flota",
      title: l("Ubicar la flota", "Placing the fleet"),
      summary: l("Dónde puede ir cada barco.", "Where each ship can go."),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Cinco barcos", "Five ships"),
          body: l(
            "La flota clásica tiene un portaaviones de 5 casillas, un acorazado de 4, un crucero y un submarino de 3 y un destructor de 2. Van a lo ancho o a lo largo, nunca en diagonal. En la mesa los arrastrás, y un toque los gira.",
            "The classic fleet has a carrier of 5 cells, a battleship of 4, a cruiser and a submarine of 3 and a destroyer of 2. They lie across or down, never diagonally. At the table you drag them, and a tap turns them.",
          ),
          figure: draw(
            sea({
              ships: [
                ship("portaaviones", "B2"),
                ship("acorazado", "D9", true),
                ship("crucero", "E3", true),
                ship("submarino", "I6"),
                ship("destructor", "G6"),
              ],
            }),
            OWN,
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Los barcos no se pueden tocar. ¿Dónde puede ir el crucero?",
            "Ships can't touch. Where can the cruiser go?",
          ),
          options: spots.map((spot, i) => ({
            text: l(`Lugar ${i + 1}`, `Place ${i + 1}`),
            figure: {
              component: Figure,
              props: { sea: sea({ ships: [...placed, spot] }), label: OWN, small: true },
            },
          })),
          answer: answer(spots, (spot) => fits(spot, placed, false)),
          explain: l(
            "Tiene que quedar agua alrededor de cada barco, también en las puntas (N2.4). Al crear la partida se puede permitir que se toquen.",
            "There has to be water around every ship, at the corners too (N2.4). When creating the game you can let them touch.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "¿Cuántas casillas hay que tocar para hundir la flota clásica entera?",
            "How many cells do you have to hit to sink the whole classic fleet?",
          ),
          answer: cellCount(FLEET),
          explain: l("5 + 4 + 3 + 3 + 2.", "5 + 4 + 3 + 3 + 2."),
        },
      ],
    },
    {
      id: "cazar",
      title: l("Cazar barcos", "Hunting ships"),
      summary: l(
        "Seguir la línea, saltear casillas y descartar agua.",
        "Following the line, skipping cells and ruling out water.",
      ),
      practice,
      steps: [
        {
          kind: "choice",
          prompt: l(
            "Tocaste F4 y F5, y F3 fue agua. ¿Dónde sigue el barco?",
            "You hit F4 and F5, and F3 was water. Where does the ship go on?",
          ),
          figure: draw(line, RIVAL),
          options: nexts.map((name) => ({ text: same(name) })),
          answer: answer(nexts, goesOn),
          explain: l(
            "Dos tocados seguidos son el mismo barco si no se pueden tocar entre sí, y va derecho (N2.2): por F3 no sigue, así que es F6.",
            "Two hits in a row are the same ship when ships can't touch, and it lies straight (N2.2): it doesn't go on at F3, so it is F6.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Hundiste un destructor en E5 y E6. Si los barcos no se tocan, ¿cuántas casillas de alrededor son agua seguro?",
            "You sank a destroyer at E5 and E6. If ships don't touch, how many cells around it are surely water?",
          ),
          figure: draw(
            sea({
              ships: [ship("destructor", "E5")],
              sunk: [ship("destructor", "E5")],
              hits: "E5 E6",
            }),
            RIVAL,
          ),
          answer: around.length,
          explain: l(
            "Cuatro arriba, cuatro abajo y una en cada punta: diez (N5.4). La app las marca sola con un puntito.",
            "Four above, four below and one at each end: ten (N5.4). The app marks them with a small dot.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Solo queda el portaaviones. ¿En qué hueco puede estar?",
            "Only the carrier is left. Which gap can it be in?",
          ),
          options: runs.map(({ text }) => ({ text: same(text) })),
          answer: answer(runs, ({ long }) => long >= CARRIER),
          explain: l(
            "Mide 5 casillas: donde no entra, no gastes un tiro. La fila de barcos de arriba dice cuáles quedan.",
            "It is 5 cells long: where it doesn't fit, don't waste a shot. The row of ships at the top says which ones are left.",
          ),
        },
        {
          kind: "info",
          title: l("Salteá casillas", "Skip cells"),
          body: l(
            "Mientras buscás, tirá como en un tablero de damas: todo barco de dos o más casillas pisa alguna de estas, y son la mitad. Con un tocado, cerrá las cuatro de al lado hasta encontrar la línea.",
            "While you search, shoot as on a draughts board: every ship of two or more cells covers one of these, and they are half of them. After a hit, try the four beside it until you find the line.",
          ),
          figure: {
            component: Figure,
            props: { sea: sea({ clear: even }), label: RIVAL },
          },
        },
      ],
    },
  ],
};
