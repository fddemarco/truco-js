/** Poker for someone new: the controls and examples worked out by hands.ts. */
import { l, type Figure as Drawn, type Guide, type Text } from "$lib/guide/guide";
import Figure from "./Figure.svelte";
import { cards, compare, kindOf } from "./hands";
import type { HandKind } from "./types";

type Row = { caption?: Text; cards: string };
const draw = (rows: Row[], small = false): Drawn => ({
  component: Figure,
  props: { rows: rows.map((r) => ({ ...r, cards: cards(r.cards) })), small },
});
const BOARD = l("La mesa", "The board");
const YOURS = l("Tus cartas", "Your cards");

/** A hand of each kind, highest first (H8), checked to be what its name says. */
const named = (kind: HandKind, caption: Text, codes: string): Row => {
  if (kindOf(cards(codes)) !== kind) throw new Error(`${codes} isn't ${kind}`);
  return { caption, cards: codes };
};
const strong = [
  named("escalera_color", l("Escalera de color", "Straight flush"), "5h 6h 7h 8h 9h"),
  named("poker", l("Póker", "Four of a kind"), "Qs Qh Qd Qc 4s"),
  named("full", l("Full", "Full house"), "8s 8h 8d Kc Ks"),
  named("color", l("Color, del mismo palo", "Flush, all one suit"), "2d 6d 9d Jd Ad"),
];
const usual = [
  named("escalera", l("Escalera, cinco seguidas", "Straight, five in a row"), "4s 5h 6d 7c 8s"),
  named("pierna", l("Pierna", "Three of a kind"), "Js Jh Jd 5c 2s"),
  named("doble_par", l("Doble par", "Two pair"), "10s 10h 6d 6c As"),
  named("par", l("Par", "Pair"), "Ks Kh 9d 5c 3s"),
  named("carta_alta", l("Carta alta", "High card"), "As Jh 8d 6c 2s"),
];
[...strong, ...usual].reduce((a, b) => {
  if (compare(cards(a.cards), cards(b.cards)) <= 0) throw new Error("out of order");
  return b;
});

const board = "Kh 9s 6d 4c 2s";
const mine = "Kd 9c";
const theirs = "As Kc";
if (
  kindOf([...cards(board), ...cards(mine)]) !== "doble_par" ||
  kindOf([...cards(board), ...cards(theirs)]) !== "par"
)
  throw new Error("bad example");

export const POKER_GUIDE: Guide = {
  controls: [
    l(
      "**No voy**: dejás la mano. Perdés lo que ya pusiste, y nada más.",
      "**Fold**: you leave the hand. You lose what you already put in, and nothing else.",
    ),
    l(
      "**Pasar** o **Igualar**: seguís en la mano, poniendo lo que falte para llegar a la apuesta.",
      "**Check** or **Call**: you stay in, putting in whatever it takes to match the bet.",
    ),
    l(
      "**Apostar**: elegí cuánto con los botones o la barra. Los demás tienen que igualar o irse.",
      "**Bet**: choose how much with the buttons or the slider. The others have to call or fold.",
    ),
  ],
  keys: [
    { key: "Q", does: l("No voy", "Fold") },
    { key: "E", does: l("Pasar o igualar", "Check or call") },
    { key: "R", does: l("Apostar", "Bet") },
    { key: "← →", does: l("Cambiar la apuesta", "Change the bet") },
  ],
  examples: [
    {
      title: l("Dos tuyas y cinco de todos", "Two of yours and five shared"),
      body: l(
        "Tenés **dos cartas** que solo ves vos. En la mesa salen **cinco** que usan todos. Cuenta tu mejor mano de cinco cartas entre las siete.",
        "You hold **two cards** only you can see. **Five** more on the board are for everyone. Your best five-card hand out of the seven counts.",
      ),
      figure: draw([
        { caption: BOARD, cards: board },
        { caption: YOURS, cards: mine },
      ]),
      result: l("Doble par: reyes y nueves", "Two pair: kings and nines"),
    },
    {
      title: l("Las manos más fuertes", "The strongest hands"),
      body: l(
        "De mayor a menor. Póker son cuatro iguales, y full, tres iguales más un par.",
        "Highest first. Four of a kind is four equal cards, and a full house, three equal plus a pair.",
      ),
      figure: draw(strong, true),
    },
    {
      title: l("Las manos más comunes", "The most usual hands"),
      body: l(
        "Siguen en orden. Si dos tienen la misma, gana la de **cartas más altas**.",
        "Still in order. If two players have the same one, the **higher cards** win.",
      ),
      figure: draw(usual, true),
    },
    {
      title: l("Quién gana", "Who wins"),
      body: l(
        "Al final se muestran las cartas. Acá el rival tiene solo un par de reyes: tu doble par le gana.",
        "At the end the cards are shown. Here your rival has just a pair of kings: your two pair beats it.",
      ),
      figure: draw([
        { caption: BOARD, cards: board },
        { caption: l("Vos: doble par", "You: two pair"), cards: mine },
        { caption: l("Rival: par", "Rival: a pair"), cards: theirs },
      ]),
      result: l("El pozo es tuyo", "The pot is yours"),
    },
    {
      title: l("Una mano, paso a paso", "A hand, step by step"),
      body: l(
        "Antes de repartir, dos jugadores ponen una apuesta obligatoria, las **ciegas**. Después de cada paso hay una ronda de apuestas.",
        "Before the deal, two players put in a forced bet, the **blinds**. After each step there is a round of betting.",
      ),
      lines: [
        { label: l("Preflop", "Preflop"), value: l("tus 2 cartas", "your 2 cards") },
        { label: l("Flop", "Flop"), value: l("3 en la mesa", "3 on the board") },
        { label: l("Turn", "Turn"), value: l("la cuarta", "the fourth") },
        { label: l("River", "River"), value: l("la quinta", "the fifth") },
      ],
    },
    {
      title: l("Ganar sin mostrar", "Winning without showing"),
      body: l(
        "Si apostás y **todos se van**, te llevás el pozo sin mostrar nada, tengas lo que tengas. Eso es farolear.",
        "If you bet and **everyone folds**, you take the pot without showing anything, whatever you hold. That is bluffing.",
      ),
      figure: draw([{ caption: YOURS, cards: "7c 2h" }]),
      result: l("Hasta con esto se puede ganar", "Even this can win"),
    },
    {
      title: l("El que se queda sin fichas, pierde", "Out of chips, out of the game"),
      body: l(
        "Las ciegas van subiendo, y gana el último que queda con fichas. Son **de mentira**: valen solo en esta partida.",
        "The blinds keep going up, and the last player with chips wins. They are **play chips**: they only exist in this game.",
      ),
      lines: [
        { label: l("Primeras ciegas", "First blinds"), value: "10 / 20" },
        { label: l("Después", "Then"), value: "15 / 30" },
        { label: l("Y después", "And then"), value: "25 / 50" },
      ],
    },
  ],
};

export default POKER_GUIDE;
