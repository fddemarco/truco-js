/** Casita robada for someone new: the controls and examples counted by rules.ts. */
import { cards, l, litIn, type Card, type Figure as Drawn, type Guide } from "$lib/guide/guide";
import Figure from "./Figure.svelte";
import { gain, matches, takes } from "./rules";

const TABLE = l("En la mesa", "On the table");
const PLAYED = l("Tu carta", "Your card");
const YOURS = l("Tu casita", "Your casita");
const THEIRS = l("La del rival", "Your rival's");

const draw = (...houses: { caption: typeof YOURS; top: Card | null; count: number }[]): Drawn => ({
  component: Figure,
  props: { houses },
});

const table = cards("7e 4b 7b 2c");
const seven = cards("7o")[0];
const taken = takes(seven, table);

const top = cards("11c")[0];
const caballo = cards("11b")[0];
const own = 5;
const stolen = 8;
const four = cards("4c")[0];
const mine = cards("4e")[0];
if (!matches(top, caballo) || !matches(four, mine)) throw new Error("bad example");
const total = own + stolen + 1; // (R5.3)

const useless = cards("5o 12c 3b 1e");
const last = cards("6o")[0];
if (takes(last, useless).length) throw new Error("bad example");

export const CASITA_GUIDE: Guide = {
  controls: [
    l(
      "Las cartas que podés jugar están marcadas. Tocá una: si sirve para una sola cosa, se juega en el momento.",
      "The cards you can play are marked. Tap one: if it can do only one thing, it is played at once.",
    ),
    l(
      "Si sirve para varias, se iluminan los lugares: tocá la carta de la mesa, la casita del rival o la tuya.",
      "If it can do more, the places light up: tap the card on the table, a rival's casita or your own.",
    ),
  ],
  keys: [
    { key: "1-3", does: l("Elegir una carta", "Choose a card") },
    { key: "Esc", does: l("Soltarla", "Put it back") },
  ],
  examples: [
    {
      title: l("Llevarse cartas", "Taking cards"),
      body: l(
        "Con una carta te llevás **todas las del mismo número** que hay en la mesa. El palo no importa.",
        "One card takes **every card of the same number** on the table. The suit doesn't matter.",
      ),
      rows: [
        { caption: TABLE, cards: table, lit: litIn(table, taken) },
        { caption: PLAYED, cards: [seven] },
      ],
      result: l(
        `${gain.levantar(seven, table)} cartas para tu casita`,
        `${gain.levantar(seven, table)} cards for your casita`,
      ),
    },
    {
      title: l("Tu casita", "Your casita"),
      body: l(
        "Lo que te llevás se apila a tu lado: es tu **casita**. Solo se ve la carta de arriba, y el techo dice cuántas hay.",
        "What you take piles up beside you: that is your **casita** (little house). Only the top card shows, and the roof says how many there are.",
      ),
      figure: draw({ caption: YOURS, top: seven, count: gain.levantar(seven, table) }),
    },
    {
      title: l("¡Robar!", "Stealing!"),
      body: l(
        "Si tenés una carta **igual a la de arriba** de la casita de otro, te la llevás entera.",
        "If you hold a card **that matches the top** of someone else's casita, you take the whole thing.",
      ),
      figure: draw(
        { caption: THEIRS, top, count: stolen },
        { caption: YOURS, top: mine, count: own },
      ),
      rows: [{ caption: PLAYED, cards: [caballo] }],
      result: l(`Tu casita pasa de ${own} a ${total}`, `Your casita goes from ${own} to ${total}`),
    },
    {
      title: l("Agregar a la tuya", "Adding to yours"),
      body: l(
        "También podés poner en tu casita una carta igual a la que tiene arriba.",
        "You can also put a card on your own casita when it matches the top one.",
      ),
      figure: draw({ caption: YOURS, top: mine, count: own }),
      rows: [{ caption: PLAYED, cards: [four] }],
      result: l("Una carta más", "One more card"),
    },
    {
      title: l("Si no podés hacer nada", "When you can't do anything"),
      body: l(
        "Dejás una carta en la mesa. Solo se puede cuando ninguna de las tuyas sirve para otra cosa.",
        "You leave a card on the table. You may only do it when none of yours can do anything else.",
      ),
      rows: [
        { caption: TABLE, cards: useless },
        { caption: PLAYED, cards: [last] },
      ],
      result: l("El 6 queda en la mesa", "The 6 stays on the table"),
    },
    {
      title: l("Quién gana", "Who wins"),
      body: l(
        "Cuando se acaba el mazo, gana la mano **la casita con más cartas**. No importa cuáles.",
        "When the mazo runs out, **the casita with the most cards** wins the hand. It doesn't matter which cards.",
      ),
      figure: draw({ caption: YOURS, top: seven, count: 23 }, { caption: THEIRS, top, count: 17 }),
      result: l("Ganás 23 a 17", "You win 23 to 17"),
    },
  ],
};

export default CASITA_GUIDE;
