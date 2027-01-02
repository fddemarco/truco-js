/** Escoba de 15 for someone new: the controls and examples counted by rules.ts. */
import { cards, l, litIn, only, type Guide } from "$lib/guide/guide";
import { captures, seventy, sum, sweeps, value } from "./rules";

const TABLE = l("En la mesa", "On the table");
const PLAYED = l("Tu carta", "Your card");

const all = cards("1o 7c 10e 11b 12o");
const take = { card: cards("7e")[0], table: cards("5o 3c 12b 2e") };
const taken = only(captures(take.card, take.table));
const sweep = { card: cards("4b")[0], table: cards("6o 5c") };
const stay = { card: cards("2c")[0], table: cards("12o 1e") };
if (!sweeps(sweep.card, sweep.table) || captures(stay.card, stay.table).length)
  throw new Error("bad example");
const best = cards("7o 6c 1e 5b");
const WORTH: Record<number, number> = { 7: 21, 6: 18, 1: 16, 5: 15 }; // (E8.4)

const adds = (xs: { number: number; suit: string }[]) =>
  `${xs.map(value).join(" + ")} = ${sum(xs)}`;

export const ESCOBA_GUIDE: Guide = {
  controls: [
    l(
      "Tocá una carta de tu mano y las de la mesa que querés levantar: abajo ves cuánto suman.",
      "Tap a card in your hand and the ones on the table you want to take: below you see what they add up to.",
    ),
    l(
      "Cuando suman 15, tocá **Llevarse**. Si hay una sola posibilidad ya queda elegida: tocá la carta otra vez o arrastrala a la mesa.",
      "When they make 15, tap **Take**. If there is only one way it is already chosen: tap the card again or drag it to the table.",
    ),
  ],
  keys: [
    { key: "1-3", does: l("Elegir una carta", "Choose a card") },
    { key: "Enter", does: l("Jugarla", "Play it") },
  ],
  examples: [
    {
      title: l("Sumar 15", "Making 15"),
      body: l(
        "En tu turno tirás una carta. Si con una o más de la mesa suma **justo 15**, te las llevás todas a tu pila.",
        "On your turn you play a card. If it makes **exactly 15** with one or more on the table, you take them all to your pile.",
      ),
      rows: [
        { caption: TABLE, cards: take.table, lit: litIn(take.table, taken) },
        { caption: PLAYED, cards: [take.card] },
      ],
      result: l(adds([take.card, ...taken]), adds([take.card, ...taken])),
    },
    {
      title: l("Cuánto vale cada carta", "What each card is worth"),
      body: l(
        "Del 1 al 7, su número. Ojo con las figuras: la sota (10) vale **8**, el caballo (11) **9** y el rey (12) **10**.",
        "From 1 to 7, its number. Mind the face cards: the jack (10) is worth **8**, the knight (11) **9** and the king (12) **10**.",
      ),
      rows: [{ cards: all, notes: all.map(value) }],
    },
    {
      title: l("¡Escoba!", "Escoba!"),
      body: l(
        "Si te llevás **todas** las cartas de la mesa, es una escoba y vale un punto.",
        "If you take **every** card on the table, that is an escoba (a sweep), worth a point.",
      ),
      rows: [
        { caption: TABLE, cards: sweep.table, lit: [0, 1] },
        { caption: PLAYED, cards: [sweep.card] },
      ],
      result: l(
        `${adds([sweep.card, ...sweep.table])}: +1 punto`,
        `${adds([sweep.card, ...sweep.table])}: +1 point`,
      ),
    },
    {
      title: l("Si no suma 15", "When nothing makes 15"),
      body: l(
        "La carta queda en la mesa, y el que sigue la puede usar.",
        "The card stays on the table, and the next player can use it.",
      ),
      rows: [
        { caption: TABLE, cards: stay.table },
        { caption: PLAYED, cards: [stay.card] },
      ],
      result: l("Ninguna combinación da 15", "No combination makes 15"),
    },
    {
      title: l("Los puntos", "The points"),
      body: l(
        "Cuando se acaba el mazo, cada uno cuenta su pila. Si empatan, ese punto no es de nadie. Gana la partida el que llega al puntaje elegido: 15, 21 o 30.",
        "When the stock runs out, everyone counts their pile. On a tie, nobody gets that point. Whoever reaches the score you chose, 15, 21 or 30, wins the game.",
      ),
      lines: [
        { label: l("Tener más cartas", "Most cards"), value: 1 },
        { label: l("Tener más oros", "Most coins"), value: 1 },
        { label: l("El siete de oros", "The seven of coins"), value: 1 },
        { label: l("La mejor setenta", "The best seventy"), value: 1 },
        { label: l("Cada escoba", "Each escoba"), value: 1 },
      ],
    },
    {
      title: l("La setenta", "The seventy"),
      body: l(
        "Se toma tu mejor carta **de cada palo**, con otros valores: el 7 es la mejor, después el 6 y el as. Por eso conviene juntar sietes.",
        "It takes your best card **of each suit**, with other values: the 7 is the best, then the 6 and the ace. That is why sevens are worth gathering.",
      ),
      rows: [{ cards: best, notes: best.map((c) => WORTH[c.number]) }],
      result: l(`Tu setenta: ${seventy(best)}`, `Your seventy: ${seventy(best)}`),
    },
  ],
};
if (seventy(best) !== best.reduce((n, c) => n + WORTH[c.number], 0)) throw new Error("seventy");

export default ESCOBA_GUIDE;
