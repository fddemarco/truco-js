/** Conga for someone new: chinchón's controls, and examples counted by conga's own rules.ts. */
import { CHINCHON_CONTROLS, CHINCHON_KEYS } from "$lib/chinchon/guide";
import { cards, l, type Guide } from "$lib/guide/guide";
import { cutScore, cutWith, isConga, isMeld } from "./rules";

const HAND = l("Tu mano", "Your hand");

const escalera = cards("6c 7c 10c");
const pierna = cards("4c 4e 4b");
const wild = cards("5e 1o 7e");
for (const meld of [escalera, pierna, wild]) if (!isMeld(meld)) throw new Error("not a juego");

const opening = cards("6c 7c 10c 4e 4b 2o 11e 12b");
const eight = cards("6c 7c 10c 4c 4e 4b 3o 12b");
const thrown = eight[7];
const cut = cutWith(eight, thrown);
const clean = cards("1b 2b 3b 4b 10o 10c 10e");
const ten = cutWith([...clean, thrown], thrown);
const straight = cards("2c 3c 4c 5c 6c 7c 10c");
if (!cut || !ten || cutScore(ten) !== -10 || !isConga(straight)) throw new Error("bad example");
const score = cutScore(cut);

export const CONGA_GUIDE: Guide = {
  controls: CHINCHON_CONTROLS,
  keys: CHINCHON_KEYS,
  examples: [
    {
      title: l("Juntar juegos", "Making juegos"),
      body: l(
        "Querés que tus siete cartas formen **juegos**, de tres o más: una **escalera** (seguidas del mismo palo) o una **pierna** (del mismo número). No hay ochos ni nueves: después del 7 viene el 10.",
        "You want your seven cards in **juegos**, sets of three or more: an **escalera** (in a row, same suit) or a **pierna** (same number). There are no eights or nines: the 10 follows the 7.",
      ),
      rows: [
        { caption: l("Escalera", "Escalera"), cards: escalera },
        { caption: l("Pierna", "Pierna"), cards: pierna },
      ],
    },
    {
      title: l("El as de oros es el comodín", "The as de oros is the comodín"),
      body: l(
        "Reemplaza la carta que te falta. No se tira, y si te queda suelto suma **25**: no te lo quedes sin usar.",
        "It stands for the card you are missing. It is never thrown, and left loose it counts **25**: don't get caught with it.",
      ),
      rows: [{ cards: wild, lit: [1], notes: ["", "= 6", ""] }],
    },
    {
      title: l("Empezar la mano", "Starting the hand"),
      body: l(
        "El **mano** recibe ocho cartas y empieza tirando una. Después, cada uno en su turno levanta una y tira otra.",
        "The **mano** (the first player) gets eight cards and starts by throwing one. After that, everyone draws one and throws one on their turn.",
      ),
      rows: [{ caption: HAND, cards: opening, lit: [7] }],
      result: l(
        "Tirás el rey: no arma nada y suma 12",
        "Throw the rey: it makes nothing and counts 12",
      ),
    },
    {
      title: l("Cortar", "Cutting"),
      body: l(
        "Si lo suelto suma **5 o menos**, podés **cortar** en vez de tirar, y la mano termina. En la primera vuelta no se puede.",
        "If what is loose adds up to **5 or less**, you may **cut** instead of throwing, and the hand ends. Not in the first round, though.",
      ),
      rows: [
        { caption: l("Tus juegos", "Your juegos"), cards: cut.melds.flat() },
        { caption: l("Lo que queda suelto", "What is left loose"), cards: cut.loose },
      ],
      result: l(`Cortás con ${score}`, `You cut with ${score}`),
    },
    {
      title: l("Los puntos son malos", "Points are bad"),
      body: l(
        "Cada uno suma lo que le quedó suelto. Cortar con **todo en juegos** resta 10. El que pasa del límite (70, 100 o 150) queda afuera, y gana el último que queda.",
        "Everyone adds up what they have left loose. Cutting with **everything in juegos** takes 10 off. Passing the limit (70, 100 or 150) puts you out, and the last one in wins.",
      ),
      rows: [{ caption: l("Todo en juegos", "Everything in juegos"), cards: clean }],
      result: l("Menos diez: -10 puntos", "Menos diez: -10 points"),
    },
    {
      title: l("¡Conga!", "Conga!"),
      body: l(
        "Cortar con las **siete cartas en una sola escalera**, sin comodín, gana la partida en el momento.",
        "Cutting with **all seven cards in one escalera**, without a comodín, wins the whole game on the spot.",
      ),
      rows: [{ cards: straight }],
    },
  ],
};

export default CONGA_GUIDE;
