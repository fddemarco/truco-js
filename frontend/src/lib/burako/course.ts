/**
 * Burako's course, for someone who has never played: three short levels (los juegos, el turno,
 * el muerto y el cierre), each ending in a practice game against a bot. Every answer a rule
 * decides is worked out by `rules.ts`, so a lesson can't contradict the game.
 */
import {
  answer,
  l,
  type Course,
  type Figure as Drawn,
  type TablePractice,
  type Text,
} from "$lib/learn/course";
import Figure from "./Figure.svelte";
import { arrange, bonus, CLOSE, extended, isComodin, NO_MUERTO, PURE, tiles, total } from "./rules";
import type { BurakoCreate, Tile } from "./types";

type Row = { caption?: Text; tiles?: Tile[]; melds?: Tile[][] };
const draw = (...rows: Row[]): Drawn => ({ component: Figure, props: { rows } });
const row = (codes: string, caption?: Text) => draw({ caption, tiles: tiles(codes) });
const melds = (...codes: string[]) => draw({ melds: codes.map(tiles) });
const COLOR_NAMES: Record<string, Text> = {
  negro: l("negro", "black"),
  azul: l("azul", "blue"),
  rojo: l("rojo", "red"),
  amarillo: l("amarillo", "yellow"),
};
const yourRack = l("Tu atril", "Your rack");
const onTable = l("En la mesa", "On the table");

/** The learner against a fácil bot, mano a mano to 1500, with hints. */
const practice: TablePractice = {
  path: "/api/burako",
  body: ({ name, character }): BurakoCreate => ({
    game: "burako",
    format: "mano_a_mano",
    target: 1500,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character, level: "normal" },
      { kind: "bot", name: "", level: "facil" },
    ],
  }),
};

// --- level 1: los juegos ---------------------------------------------------------------------

const runs = ["4r 5r 6r", "4r 5a 6r", "4r 6r 8r"];
const sets = ["8n 9n 8r", "8n 8a", "8n 8r 8m"];
const wilds = ["5a 6a * 2r", "5a * 7a", "5a * 8a"];
const sevens = ["5a 6a 7a * 9a 10a 11a", "4m 5m 6m 7m 8m 9m 10m", "10a 11a 12a 13a 1a"];
const isJuego = (codes: string) => arrange(tiles(codes)) !== null;
/** The tiles by name: "4, 5, 6 rojo", or each with its colour. */
function named(codes: string, locale: "es" | "en"): string {
  const all = tiles(codes);
  const word = (c: Tile) => COLOR_NAMES[c.suit]?.[locale] ?? "";
  const colors = new Set(all.flatMap((c) => word(c) || []));
  const number = (c: Tile) => (isComodin(c) ? "comodín" : String(c.number));
  if (colors.size === 1) return `${all.map(number).join(", ")} ${[...colors][0]}`;
  return all.map((c) => `${number(c)} ${word(c)}`.trim()).join(", ");
}
const pick = (all: string[]) =>
  all.map((codes) => ({
    text: l(named(codes, "es"), named(codes, "en")),
    figure: row(codes),
  }));

// --- level 2: el turno -----------------------------------------------------------------------

const onto = tiles("5n 6n 7n");
const adds = ["9n", "8n", "8a"];
const pozo = "11m 3a 9r";
const racks = ["1n 5r 13a", "3n 6m 12r", "9n 9a 4m"];
/** Whether some three tiles of the rack and the pozo make a juego. */
function makesOne(rack: string): boolean {
  const all = tiles(`${rack} ${pozo}`);
  return all.some((a, i) =>
    all.some((b, j) => j > i && all.some((c, k) => k > j && arrange([a, b, c]) !== null)),
  );
}

// --- level 3: el muerto y el cierre ------------------------------------------------------------

const states = [
  {
    muerto: true,
    canasta: false,
    text: l("Muerto tomado, sin canasta", "Muerto taken, no canasta"),
  },
  { muerto: false, canasta: true, text: l("Con canasta, sin el muerto", "A canasta, no muerto") },
  {
    muerto: true,
    canasta: true,
    text: l("Muerto tomado y una canasta", "Muerto taken and a canasta"),
  },
];
const laid = "3r 4r 5r 6r 7r 8r 9r";
const held = "13a 4n";
const canasta = arrange(tiles(laid))!;
const mano = total(canasta.tiles) + bonus(canasta) + CLOSE - total(tiles(held));

export const BURAKO_COURSE: Course = {
  game: "burako",
  base: "/burako",
  name: "Burako",
  intro: l(
    "Para empezar de cero: qué se arma con las fichas, cómo es un turno, y cómo se cierra y se cuenta. Cada nivel termina con una partida de práctica con pistas.",
    "Starting from scratch: what you build with the tiles, how a turn goes, and how to close and count. Each level ends with a practice game with hints.",
  ),
  levels: [
    {
      id: "juegos",
      title: l("Los juegos", "The juegos"),
      summary: l(
        "Escaleras, piernas, comodines y canastas.",
        "Runs, sets, comodines and canastas.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Las fichas", "The tiles"),
          body: l(
            "Hay fichas del **1 al 13** en cuatro colores, dos de cada una, y dos **comodines**. Vas a juntarlas en grupos de tres o más, que se llaman **juegos**, y a bajarlos a la mesa.",
            "There are tiles from **1 to 13** in four colours, two of each, and two **comodines**. You gather them in groups of three or more, called **juegos**, and lay them on the table.",
          ),
          figure: row("5n 8a 11r 1m *"),
        },
        {
          kind: "info",
          title: l("La escalera", "The escalera"),
          body: l(
            "Una **escalera** son fichas **seguidas y del mismo color**. El 1 va antes del 2 o después del 13.",
            "An **escalera** is tiles **in a row and of the same colour**. The 1 goes before the 2 or after the 13.",
          ),
          figure: melds("8a 9a 10a 11a"),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál es una escalera?", "Which one is an escalera?"),
          options: pick(runs),
          answer: answer(runs, isJuego),
          explain: l(
            "4, 5 y 6 rojos: seguidos y del mismo color. En las otras hay un 5 azul, o números salteados.",
            "4, 5 and 6, all red: in a row and one colour. The others have a blue 5, or skip numbers.",
          ),
        },
        {
          kind: "info",
          title: l("La pierna", "The pierna"),
          body: l(
            "Una **pierna** son fichas **del mismo número**. Acá los colores no importan, y se pueden repetir.",
            "A **pierna** is tiles **of the same number**. Here colours don't matter, and they may repeat.",
          ),
          figure: melds("11n 11r 11r"),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál es una pierna?", "Which one is a pierna?"),
          options: pick(sets),
          answer: answer(sets, isJuego),
          explain: l(
            "Tres ochos. Con dos fichas no alcanza: todo juego lleva tres o más.",
            "Three eights. Two tiles aren't enough: every juego takes three or more.",
          ),
        },
        {
          kind: "info",
          title: l("Los comodines", "The comodines"),
          body: l(
            "La ficha con cara reemplaza a cualquier otra. **Los doses también.** Cada juego lleva **un solo comodín**. El numerito violeta dice qué ficha reemplaza.",
            "The tile with a face stands for any other. **So do the twos.** Each juego takes **a single comodín**. The small purple number says which tile it stands for.",
          ),
          figure: melds("5r * 7r", "10n 10a 2m"),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál se puede bajar?", "Which one can go down?"),
          options: pick(wilds),
          answer: answer(wilds, isJuego),
          explain: l(
            "El comodín hace de 6. Otra lleva dos comodines, porque el 2 también lo es, y a la del 5 y el 8 le faltan dos fichas.",
            "The comodín stands for the 6. Another one has two comodines, since the 2 is one too, and between the 5 and the 8 two tiles are missing.",
          ),
        },
        {
          kind: "info",
          title: l("La canasta", "The canasta"),
          body: l(
            `Un juego de **siete fichas** o más es una **canasta**. Es **pura** si no tiene comodín y vale ${PURE}. Si tiene, es **impura** y vale la mitad.`,
            `A juego of **seven tiles** or more is a **canasta**. It is **pura** without a comodín and worth ${PURE}. With one it is **impura** and worth half.`,
          ),
          figure: melds("1n 2n 3n 4n 5n 6n 7n"),
        },
        {
          kind: "choice",
          prompt: l(`¿Cuál vale ${PURE}?`, `Which one is worth ${PURE}?`),
          options: pick(sevens),
          answer: answer(sevens, (codes) => bonus(arrange(tiles(codes))!) === PURE),
          explain: l(
            "Siete fichas y ningún comodín. Una de las otras tiene comodín y la otra, solo cinco fichas.",
            "Seven tiles and no comodín. One of the others has a comodín, and the other only five tiles.",
          ),
        },
      ],
    },
    {
      id: "turno",
      title: l("Tu turno", "Your turn"),
      summary: l(
        "Robar, bajar, tirar, y cuándo llevarse el pozo.",
        "Drawing, laying down, throwing, and when to take the pozo.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Tres pasos", "Three steps"),
          body: l(
            "**1.** Robás una ficha del **mazo**. **2.** Bajás los juegos que tengas, si querés. **3.** Tirás una ficha al **pozo**, y le toca al siguiente.",
            "**1.** You draw a tile from the **mazo**. **2.** You lay down any juegos you have, if you like. **3.** You throw a tile on the **pozo**, and the next player goes.",
          ),
        },
        {
          kind: "info",
          title: l("Agrandar juegos", "Growing juegos"),
          body: l(
            "Los juegos que bajaste siguen creciendo: en cualquier turno les podés **agregar** fichas. Jugando en parejas, los de tu compañero también son tuyos. Así se llega a las siete.",
            "The juegos you laid down keep growing: on any turn you may **add** tiles to them. In parejas, your partner's are yours too. That is how you get to seven.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál le podés agregar a este juego?", "Which one can you add to this juego?"),
          figure: draw({ caption: onTable, melds: [onto] }),
          options: pick(adds),
          answer: answer(adds, (code) => extended(onto, tiles(code)) !== null),
          explain: l(
            "El 8 negro sigue la escalera. Para el 9 primero hace falta el 8, y el 8 azul es de otro color.",
            "The black 8 follows the escalera. The 9 needs the 8 first, and the blue 8 is another colour.",
          ),
        },
        {
          kind: "info",
          title: l("El pozo", "The pozo"),
          body: l(
            "En lugar de robar del mazo te podés llevar **todas** las fichas del pozo. Están a la vista, así que sabés qué te llevás. Lo que no te sirva también queda en tu atril.",
            "Instead of drawing from the mazo you may take **every** tile in the pozo. They are in sight, so you know what you get. The ones you can't use stay in your rack too.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Este es el pozo. ¿Con qué atril te sirve para armar un juego?",
            "This is the pozo. With which rack does it make you a juego?",
          ),
          figure: row(pozo, l("Pozo", "Pozo")),
          options: pick(racks),
          answer: answer(racks, makesOne),
          explain: l(
            "Con dos nueves en el atril, el 9 del pozo completa una pierna.",
            "With two nines in the rack, the 9 in the pozo completes a pierna.",
          ),
        },
        {
          kind: "info",
          title: l("Qué tirar", "What to throw"),
          body: l(
            "Tirá las fichas sueltas, las que no tienen cerca otra del mismo color o número. Y mirá la mesa: lo que tirás se lo puede llevar **el jugador que sigue**.",
            "Throw loose tiles, the ones without another of their colour or number close by. And look at the table: **the next player** may take what you throw.",
          ),
        },
      ],
    },
    {
      id: "cierre",
      title: l("El muerto y el cierre", "The muerto and closing"),
      summary: l(
        "Qué pasa cuando te quedás sin fichas, y cómo se cuenta.",
        "What happens when you run out of tiles, and how to count.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("El muerto", "The muerto"),
          body: l(
            "Al empezar se apartan 11 fichas para cada lado: el **muerto**. La primera vez que te quedás sin fichas no termina nada: tomás el muerto y seguís. En parejas hay uno solo para los dos.",
            "At the start 11 tiles are put aside for each side: the **muerto**. Running out of tiles for the first time ends nothing: you take the muerto and go on. In parejas there is just one for both of you.",
          ),
        },
        {
          kind: "info",
          title: l("Cerrar la mano", "Closing the mano"),
          body: l(
            "Cierra el que se queda sin fichas **después de tomar el muerto** y con **una canasta** en la mesa, pura o impura. Las marcas junto a tu nombre te dicen qué falta.",
            "You close by running out of tiles **after taking the muerto** and with **a canasta** on the table, pura or impura. The marks by your name say what is missing.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Te queda una sola ficha. ¿Cuándo podés tirarla y cerrar?",
            "You have a single tile left. When can you throw it and close?",
          ),
          options: states.map(({ text }) => ({ text })),
          answer: answer(states, (x) => x.muerto && x.canasta),
          explain: l(
            "Hacen falta las dos cosas. Sin el muerto, al quedarte sin fichas lo tomás y seguís jugando.",
            "It takes both. Without the muerto, running out of tiles gets it for you and you play on.",
          ),
        },
        {
          kind: "info",
          title: l("Los puntos", "The points"),
          body: l(
            `Suman las fichas que bajaste, las canastas y ${CLOSE} por cerrar. **Restan** las que te quedaron en el atril, y ${NO_MUERTO} si tu lado nunca tomó el muerto.`,
            `The tiles you laid down, the canastas and ${CLOSE} for closing add up. The ones left in your rack **count against you**, and so do ${NO_MUERTO} if your side never took the muerto.`,
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Del 3 al 7 valen 5 y del 8 al 13 valen 10. ¿Cuánto suman estas fichas, sin contar el premio de la canasta?",
            "3 to 7 are worth 5, and 8 to 13 are worth 10. What do these tiles add up to, without the canasta's prize?",
          ),
          figure: melds(laid),
          answer: total(tiles(laid)),
          explain: l("Cinco de 5 y dos de 10: 45.", "Five of 5 and two of 10: 45."),
        },
        {
          kind: "number",
          prompt: l(
            `Tu compañero cerró (${CLOSE}). Bajaron solo esa canasta pura (${PURE}) y a vos te quedaron dos fichas. ¿Cuánto suma tu lado?`,
            `Your partner closed (${CLOSE}). You laid down only that canasta pura (${PURE}) and you were left with two tiles. What does your side score?`,
          ),
          figure: draw(
            { caption: onTable, melds: [tiles(laid)] },
            { caption: yourRack, tiles: tiles(held) },
          ),
          answer: mano,
          explain: l(
            "45 de fichas, 200 de la canasta y 100 del cierre. Se restan 10 y 5 del atril: 330.",
            "45 in tiles, 200 for the canasta and 100 for closing. Take away 10 and 5 from the rack: 330.",
          ),
        },
        {
          kind: "info",
          title: l("Un consejo", "A tip"),
          body: l(
            "Apurate a tomar el muerto: 11 fichas más son más juegos. Y no te guardes los **comodines** para siempre: un comodín en el atril al final resta 50.",
            "Hurry to the muerto: 11 more tiles mean more juegos. And don't keep **comodines** for ever: one left in your rack at the end costs you 50.",
          ),
        },
      ],
    },
  ],
};
