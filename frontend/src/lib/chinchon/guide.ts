/** Chinchón for someone new: the controls and examples counted by rules.ts. */
import { cards, l, type Guide, type Key, type Text } from "$lib/guide/guide";
import { cutScore, cutWith, isChinchon, isMeld } from "./rules";

const HAND = l("Tu mano", "Your hand");
const LOOSE = l("Lo que queda suelto", "What is left loose");

/** The controls at chinchón's table, conga's too. */
export const CHINCHON_CONTROLS: Text[] = [
  l(
    "Para levantar, tocá el **mazo** (no sabés qué sale) o el **pozo** (la carta que se ve).",
    "To draw, tap the **mazo** (you don't know what comes) or the **pozo** (the card in sight).",
  ),
  l(
    "Después tocá una carta de tu mano y elegí **Tirar**, o arrastrala a la mesa.",
    "Then tap a card in your hand and choose **Throw**, or drag it to the table.",
  ),
  l(
    "Las cartas con ✂ sirven para cortar: elegí una y tocá **Cortar** dos veces.",
    "The cards with ✂ can cut: choose one and tap **Cut** twice.",
  ),
  l(
    "**Ordenar** acomoda tu mano por juegos, por palo o por número. También podés arrastrar las cartas a mano.",
    "**Sort** arranges your hand by juegos, by suit or by number. You can drag the cards by hand too.",
  ),
];

/** The keys of chinchón's table, conga's too. */
export const CHINCHON_KEYS: Key[] = [
  { key: "M / P", does: l("Levantar del mazo o del pozo", "Draw from the mazo or the pozo") },
  { key: "1-8", does: l("Elegir una carta", "Choose a card") },
  { key: "T", does: l("Tirarla", "Throw it") },
  { key: "C C", does: l("Cortar", "Cut") },
  { key: "O", does: l("Ordenar la mano", "Sort the hand") },
];

const escalera = cards("4c 5c 6c");
const pierna = cards("7o 7c 7e");
const wild = cards("3b J1 5b");
for (const meld of [escalera, pierna, wild]) if (!isMeld(meld)) throw new Error("not a juego");

const before = cards("4c 5c 7o 7c 7e 2b 12o");
const drawn = cards("6c")[0];
const eight = [...before, drawn];
const thrown = before[6];
const cut = cutWith(eight, thrown);
if (!cut) throw new Error("that hand can't cut");
const score = cutScore(cut);
const clean = cards("1b 2b 3b 4b 10o 10c 10e");
const ten = cutWith([...clean, thrown], thrown);
const straight = cards("3e 4e 5e 6e 7e 8e 9e");
if (!ten || cutScore(ten) !== -10 || !isChinchon(straight)) throw new Error("bad example");

export const CHINCHON_GUIDE: Guide = {
  controls: CHINCHON_CONTROLS,
  keys: CHINCHON_KEYS,
  examples: [
    {
      title: l("Juntar juegos", "Making juegos"),
      body: l(
        "Tenés siete cartas y querés que todas formen **juegos**, de tres o más: una **escalera** (seguidas del mismo palo) o una **pierna** (del mismo número).",
        "You hold seven cards and want them all in **juegos**, sets of three or more: an **escalera** (in a row, same suit) or a **pierna** (same number).",
      ),
      rows: [
        { caption: l("Escalera", "Escalera"), cards: escalera },
        { caption: l("Pierna", "Pierna"), cards: pierna },
      ],
    },
    {
      title: l("El comodín", "The comodín"),
      body: l(
        "Reemplaza la carta que te falta. Va **uno por juego** como mucho, y no se tira.",
        "It stands for the card you are missing. **One per juego** at most, and it is never thrown.",
      ),
      rows: [{ cards: wild, notes: ["", "= 4", ""] }],
    },
    {
      title: l("Tu turno: levantar y tirar", "Your turn: draw and throw"),
      body: l(
        "Levantás una carta y tirás otra, así siempre quedás con siete. Acá el 6 de copas completa la escalera, y tirás el rey, que es lo que más suma.",
        "You draw one card and throw another, so you always end with seven. Here the 6 de copas completes the escalera, and you throw the rey, which counts the most.",
      ),
      rows: [
        { caption: l("Levantás", "You draw"), cards: [drawn] },
        { caption: HAND, cards: before, lit: [0, 1] },
        { caption: l("Tirás", "You throw"), cards: [thrown] },
      ],
    },
    {
      title: l("Cortar", "Cutting"),
      body: l(
        "Si lo que te queda suelto suma **5 o menos**, podés **cortar** en vez de tirar: la mano termina y todos muestran sus cartas.",
        "If what you have left loose adds up to **5 or less**, you may **cut** instead of throwing: the hand ends and everyone shows their cards.",
      ),
      rows: [
        { caption: l("Tus juegos", "Your juegos"), cards: cut.melds.flat() },
        { caption: LOOSE, cards: cut.loose },
      ],
      result: l(`Cortás con ${score}`, `You cut with ${score}`),
    },
    {
      title: l("Los puntos son malos", "Points are bad"),
      body: l(
        "Cada uno suma lo que le quedó suelto. Cortar con **todo en juegos** resta 10. El que pasa de 100 queda afuera, y gana el último que queda.",
        "Everyone adds up what they have left loose. Cutting with **everything in juegos** takes 10 off. Passing 100 puts you out, and the last one in wins.",
      ),
      rows: [{ caption: l("Todo en juegos", "Everything in juegos"), cards: clean }],
      result: l("Menos diez: -10 puntos", "Menos diez: -10 points"),
    },
    {
      title: l("¡Chinchón!", "Chinchón!"),
      body: l(
        "Cortar con las **siete cartas en una sola escalera**, sin comodín, gana la partida en el momento.",
        "Cutting with **all seven cards in one escalera**, without a comodín, wins the whole game on the spot.",
      ),
      rows: [{ cards: straight }],
    },
  ],
};

export default CHINCHON_GUIDE;
