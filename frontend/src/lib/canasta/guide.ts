/** Canasta for someone new: the controls and examples counted by rules.ts. */
import { l, type Figure as Drawn, type Guide, type Text } from "$lib/guide/guide";
import Figure from "./Figure.svelte";
import { bonus, canTake, cards, minimum, problem, total } from "./rules";
import type { Card } from "./types";

type Row = { caption?: Text; cards?: Card[]; melds?: Card[][] };
const draw = (...rows: Row[]): Drawn => ({ component: Figure, props: { rows } });

const plain = cards("Kp Kc Kd");
const wild = cards("8p 8c *");
if (problem(13, plain) || problem(8, wild)) throw new Error("not a juego");
const clean = cards("Kp Kc Kd Kt Kp Kc Kd");
const dirty = cards("8p 8c 8d 8t 8p 2c *");
const few = cards("Qp Qd 2c");
const enough = cards("Ap Ad 2t");
const opening = minimum(0);
if (total(few) >= opening || total(enough) < opening) throw new Error("bad example");
const top = cards("9d");
const nines = cards("9p 9t");
if (!canTake(top[0], nines, { frozen: true })) throw new Error("that pozo can't be taken");

export const CANASTA_GUIDE: Guide = {
  controls: [
    l(
      "Empezá levantando: tocá el **mazo**, o el **pozo** si te lo podés llevar.",
      "Start by drawing: tap the **mazo**, or the **pozo** if you can take it.",
    ),
    l(
      "Para bajar un juego, tocá sus cartas en tu mano y después **Bajar**. Para agregar a uno que ya está en la mesa, tocá las cartas y después el juego.",
      "To lay a juego down, tap its cards in your hand and then **Lay down**. To add to one on the table, tap the cards and then the juego.",
    ),
    l(
      "Terminá el turno con una sola carta elegida y **Tirar**.",
      "End your turn with a single card chosen and **Throw**.",
    ),
  ],
  examples: [
    {
      title: l("Juntar cartas iguales", "Gathering equal cards"),
      body: l(
        "Un **juego** son tres cartas o más **del mismo número**. El palo no importa y no hay escaleras.",
        "A **juego** is three or more cards **of the same number**. Suits don't matter and there are no runs.",
      ),
      figure: draw({ cards: plain }),
    },
    {
      title: l("Los comodines", "The comodines"),
      body: l(
        "Los **jokers** y los **doses** reemplazan cualquier carta. Cada juego lleva al menos dos cartas de verdad y tres comodines como mucho.",
        "**Jokers** and **twos** stand for any card. Each juego needs at least two real cards and takes three comodines at most.",
      ),
      figure: draw({ caption: l("Tres ochos", "Three eights"), cards: wild }),
    },
    {
      title: l("La canasta", "The canasta"),
      body: l(
        "Un juego de **siete cartas** es una canasta, lo que más puntos da. Es **limpia** si no tiene comodines y **sucia** si tiene.",
        "A juego of **seven cards** is a canasta, which scores the most. It is **limpia** (clean) without comodines and **sucia** (dirty) with them.",
      ),
      figure: draw(
        { caption: l("Limpia", "Limpia"), cards: clean },
        { caption: l("Sucia", "Sucia"), cards: dirty },
      ),
      result: l(
        `Limpia: ${bonus(clean)} · Sucia: ${bonus(dirty)}`,
        `Limpia: ${bonus(clean)} · Sucia: ${bonus(dirty)}`,
      ),
    },
    {
      title: l("Abrir", "Opening"),
      body: l(
        `Lo primero que baja tu lado tiene que sumar un mínimo: **${opening}** al empezar, y más cuando ya tenés muchos puntos. La mesa te va diciendo cuánto llevás.`,
        `The first thing your side lays down has to add up to a minimum: **${opening}** at the start, and more once you have a lot of points. The table tells you how much you have.`,
      ),
      figure: draw(
        { caption: l(`${total(few)}: no alcanza`, `${total(few)}: not enough`), cards: few },
        { caption: l(`${total(enough)}: abrís`, `${total(enough)}: you open`), cards: enough },
      ),
    },
    {
      title: l("Lo que vale cada carta", "What each card is worth"),
      body: l(
        "Lo que bajaste suma, y lo que te queda en la mano **resta**.",
        "What you laid down adds up, and what is left in your hand is **taken off**.",
      ),
      lines: [
        { label: l("Joker", "Joker"), value: total(cards("*")) },
        { label: l("2 y as", "2 and ace"), value: total(cards("2p")) },
        { label: l("Del 8 al rey", "8 to king"), value: total(cards("8p")) },
        { label: l("Del 4 al 7", "4 to 7"), value: total(cards("4p")) },
      ],
    },
    {
      title: l("Llevarse el pozo", "Taking the pozo"),
      body: l(
        "Con **dos cartas iguales a la de arriba** te llevás el pozo entero, en vez de levantar del mazo.",
        "With **two cards that match the top one** you take the whole pozo, instead of drawing from the mazo.",
      ),
      figure: draw(
        { caption: l("Arriba del pozo", "On top of the pozo"), cards: top },
        { caption: l("En tu mano", "In your hand"), cards: nines },
      ),
      result: l("El pozo es tuyo", "The pozo is yours"),
    },
    {
      title: l("Los treses", "The threes"),
      body: l(
        "Un tres **rojo** va solo a la mesa y vale 100, pero resta si no bajaste nada. Un tres **negro** tirado al pozo no deja que el siguiente se lo lleve.",
        "A **red** three goes to the table by itself and is worth 100, but counts against you if you laid nothing down. A **black** three thrown on the pozo stops the next player from taking it.",
      ),
      figure: draw(
        { caption: l("Premio", "Bonus"), cards: cards("3c 3d") },
        { caption: l("Tapa el pozo", "Blocks the pozo"), cards: cards("3p 3t") },
      ),
    },
    {
      title: l("Cortar", "Cutting"),
      body: l(
        "La mano termina cuando alguien se queda **sin cartas**. Para eso tu lado necesita una canasta (dos, si juegan mano a mano).",
        "The hand ends when someone runs **out of cards**. For that your side needs a canasta (two, when playing one against one).",
      ),
      lines: [
        { label: l("Cortar", "Cutting"), value: "+100" },
        { label: l("Cada canasta limpia", "Each canasta limpia"), value: `+${bonus(clean)}` },
        { label: l("Cada canasta sucia", "Each canasta sucia"), value: `+${bonus(dirty)}` },
      ],
    },
  ],
};

export default CANASTA_GUIDE;
