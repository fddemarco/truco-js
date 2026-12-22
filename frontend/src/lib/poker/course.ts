/**
 * Poker's course: three short levels (the hands, a hand from the deal to the showdown, and
 * deciding with the odds), each ending in a practice table against bots. Every answer a rule
 * decides is worked out by `hands.ts` or from the example's own numbers, so a lesson can't
 * contradict the game (`course.test.ts` checks each one).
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
import { cards, compare, kindOf, oddsNeeded, outs } from "./hands";
import type { PokerCreate } from "./types";

/** The learner against two fácil bots, with hints and blinds that go up fast. */
const practice: TablePractice = {
  path: "/api/poker",
  body: ({ name, character }): PokerCreate => ({
    game: "poker",
    stack: 1000,
    pace: 4,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character, level: "normal" },
      { kind: "bot", name: "", level: "facil" },
      { kind: "bot", name: "", level: "facil" },
    ],
  }),
};

type Row = { caption?: Text; cards: string };
const draw = (...rows: Row[]): Drawn => ({
  component: Figure,
  props: { rows: rows.map((r) => ({ ...r, cards: cards(r.cards) })) },
});
const SUITS: Record<string, string> = { s: "♠", h: "♥", d: "♦", c: "♣" };
const named = (codes: string) => codes.replace(/[shdc]\b/g, (s) => SUITS[s]);
const option = (codes: string) => ({
  text: l(named(codes), named(codes)),
  figure: { component: Figure, props: { rows: [{ cards: cards(codes) }], small: true } },
});
const BOARD = l("La mesa", "The board");
const YOURS = l("Tus cartas", "Your cards");

// --- level 1: the hands -----------------------------------------------------------------------

const flushes = ["2h 5h 9h Jh Ks", "3s 4s 5s 6s 7h", "2d 6d 7d Jd Ad"];
const strongest = ["10h Jd Qc Ks Ah", "3s 7s 9s Js Ks", "4s 4h 4d 9c 9s"];

/** Two hands against the same board: who wins, or a tie. */
interface Duel {
  board: string;
  ana: string;
  beto: string;
}
const RESULTS = [l("Ana", "Ana"), l("Beto", "Beto"), l("Empatan", "They tie")];
function duel({ board, ana, beto }: Duel) {
  const won = Math.sign(
    compare([...cards(board), ...cards(ana)], [...cards(board), ...cards(beto)]),
  );
  return {
    figure: draw(
      { caption: BOARD, cards: board },
      { caption: l("Ana", "Ana"), cards: ana },
      { caption: l("Beto", "Beto"), cards: beto },
    ),
    options: RESULTS.map((text) => ({ text })),
    answer: answer([1, -1, 0], (x) => x === won),
  };
}
const kicker: Duel = { board: "Ks 9h 6d 4c 2s", ana: "Kh Qd", beto: "Kd Jc" };
const shared: Duel = { board: "As Kh Qd Jc 10s", ana: "9h 9d", beto: "Ah 3c" };

// --- level 2: a hand, step by step ------------------------------------------------------------

const SMALL = 10;
const BIG = 20;
const PLAYERS = ["Ana", "Beto", "Caro", "Dani"];
/** Before the flop the first to act comes after the big blind, three seats from the button. */
const opener = PLAYERS[3 % PLAYERS.length];
const bet = 60;
const allIn = { ana: 100, others: 500 };

// --- level 3: thinking ------------------------------------------------------------------------

const starts = ["As Ah", "Ks 7d", "9c 2h"];
const pairOf = (codes: string) => cards(codes)[0].number === cards(codes)[1].number;
const draws = { mine: "As 7s", board: "Ks 9s 2h 3d" };
const flushOuts = outs(cards(`${draws.board} ${draws.mine}`), "color").length;
const UNSEEN = 52 - 6;
const chance = Math.round((100 * flushOuts) / UNSEEN);
const price = { call: 30, pot: 90 };
const dear = { call: 50, pot: 100 };
const needed = oddsNeeded(dear.call, dear.pot);

export const POKER_COURSE: Course = {
  game: "poker",
  base: "/poker",
  name: "Póker",
  intro: l(
    "Tres niveles cortos: las manos, cómo se juega una de punta a punta y cuándo conviene seguir. Cada uno termina con una mesa de práctica contra bots, con fichas de mentira.",
    "Three short levels: the hands, how one is played from start to finish and when it pays to stay in. Each one ends with a practice table against bots, with play chips.",
  ),
  levels: [
    {
      id: "manos",
      title: l("Las manos", "The hands"),
      summary: l(
        "De la carta alta a la escalera real, y quién gana.",
        "From the high card to the royal flush, and who wins.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Cinco cartas de siete", "Five cards out of seven"),
          body: l(
            "Tenés dos cartas que nadie más ve, y en la mesa salen cinco que son de todos. Tu mano son las mejores cinco de esas siete. Acá, cinco picas: color.",
            "You have two cards nobody else sees, and five that belong to everyone come out on the table. Your hand is the best five of those seven. Here, five spades: a flush.",
          ),
          figure: draw(
            { caption: BOARD, cards: "Ks 9s 2h 3s 3d" },
            { caption: YOURS, cards: "As 7s" },
          ),
        },
        {
          kind: "info",
          title: l("De menor a mayor", "From lowest to highest"),
          body: l(
            "Carta alta, par, doble par, pierna (tres iguales), escalera (cinco seguidas), color (cinco del mismo palo), full (tres y dos), póker (cuatro iguales), escalera de color y escalera real.",
            "High card, pair, two pair, three of a kind, straight (five in a row), flush (five of one suit), full house (three and two), four of a kind, straight flush and royal flush.",
          ),
          figure: draw(
            { caption: l("Escalera", "Straight"), cards: "5s 6h 7d 8c 9s" },
            { caption: l("Full", "Full house"), cards: "Ks Kh Kd 7c 7s" },
            { caption: l("Póker", "Four of a kind"), cards: "8s 8h 8d 8c Js" },
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál de estas manos es un color?", "Which of these hands is a flush?"),
          options: flushes.map(option),
          answer: answer(flushes, (hand) => kindOf(cards(hand)) === "color"),
          explain: l(
            "Las cinco del mismo palo (H8.4). Con cuatro no alcanza.",
            "All five of the same suit (H8.4). Four aren't enough.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál gana?", "Which one wins?"),
          options: strongest.map(option),
          answer: answer(strongest, (hand) =>
            strongest.every((x) => compare(cards(hand), cards(x)) >= 0),
          ),
          explain: l(
            "El full le gana al color, y el color a la escalera, por más altas que sean las cartas (H8).",
            "A full house beats a flush, and a flush beats a straight, however high the cards are (H8).",
          ),
        },
        {
          kind: "choice",
          prompt: l("Los dos tienen par de K. ¿Quién gana?", "Both have a pair of K. Who wins?"),
          ...duel(kicker),
          explain: l(
            "Con el mismo par deciden las cartas que lo acompañan (H8.10): la Q de Ana le gana a la J de Beto.",
            "With the same pair, the cards beside it decide (H8.10): Ana's Q beats Beto's J.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Y ahora?", "And now?"),
          ...duel(shared),
          explain: l(
            "La mejor mano de los dos es la escalera de la mesa: empatan y se reparten el pozo (H6.3). Se pueden usar las dos cartas propias, una o ninguna (H7.2).",
            "The best hand for both is the straight on the table: they tie and split the pot (H6.3). You can use both of your cards, one or none (H7.2).",
          ),
        },
      ],
    },
    {
      id: "mano",
      title: l("Una mano de punta a punta", "A hand from start to finish"),
      summary: l(
        "Las ciegas, las cuatro rondas y lo que podés hacer en cada una.",
        "The blinds, the four rounds and what you can do in each.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("El botón y las ciegas", "The button and the blinds"),
          body: l(
            "La ficha con la D marca quién reparte, y pasa de lugar en cada mano. Los dos que siguen ponen las ciegas, dos apuestas obligatorias: sin ellas nadie tendría apuro. Suben cada tantas manos.",
            "The chip with the D marks who deals, and it moves every hand. The two players after it put in the blinds, two forced bets: without them nobody would be in a hurry. They go up every few hands.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Las ciegas son ${SMALL}/${BIG} y pusiste la chica. Nadie subió. ¿Cuánto te falta para igualar?`,
            `The blinds are ${SMALL}/${BIG} and you put in the small one. Nobody raised. How much is it to call?`,
          ),
          answer: BIG - SMALL,
          explain: l(
            "Lo que pusiste de ciega cuenta (H2.2): se iguala hasta la grande.",
            "What you put in as the blind counts (H2.2): you call up to the big one.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Juegan Ana, Beto, Caro y Dani, en ese orden. Reparte Ana. ¿Quién habla primero antes del flop?",
            "Ana, Beto, Caro and Dani are playing, in that order. Ana deals. Who acts first before the flop?",
          ),
          options: PLAYERS.map((name) => ({ text: l(name, name) })),
          answer: answer(PLAYERS, (name) => name === opener),
          explain: l(
            "Beto y Caro pusieron las ciegas, así que empieza Dani (H3.4). En las otras rondas habla primero el que sigue al botón.",
            "Beto and Caro put in the blinds, so Dani starts (H3.4). On the other rounds the first to act is the player after the button.",
          ),
        },
        {
          kind: "info",
          title: l("Cuatro rondas", "Four rounds"),
          body: l(
            "Se apuesta con las dos cartas en la mano, con las tres del flop, con la del turn y con la del river. Si nadie apostó, podés pasar. Si alguien apostó, igualás, subís o no vas. Si todos los demás se van, ganás el pozo sin mostrar.",
            "There is betting with the two cards in hand, with the three of the flop, with the turn and with the river. If nobody has bet, you can check. If somebody has, you call, raise or fold. If all the others fold, you win the pot without showing.",
          ),
          figure: draw(
            { caption: l("Flop", "Flop"), cards: "Qh 8c 3d" },
            { caption: l("Turn y river", "Turn and river"), cards: "5s Kd" },
          ),
        },
        {
          kind: "number",
          prompt: l(
            `En el flop, Beto apuesta ${bet}. Si querés subir, ¿a cuánto como mínimo?`,
            `On the flop, Beto bets ${bet}. If you want to raise, what is the smallest total?`,
          ),
          answer: 2 * bet,
          explain: l(
            `La suba es, por lo menos, tan grande como la apuesta (H5.3): ${bet} para igualar y ${bet} más. No hay máximo: podés poner todo.`,
            `The raise is at least as big as the bet (H5.3): ${bet} to call and ${bet} more. There is no maximum: you can put everything in.`,
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Ana tiene ${allIn.ana} fichas y las pone todas. Beto y Caro ponen ${allIn.others} cada uno. ¿Cuánto puede ganar Ana, como mucho?`,
            `Ana has ${allIn.ana} chips and puts them all in. Beto and Caro put in ${allIn.others} each. How much can Ana win, at most?`,
          ),
          answer: allIn.ana * 3,
          explain: l(
            `Juega solo por lo que cubrió: ${allIn.ana} de cada uno. El resto es un pozo aparte, entre Beto y Caro (H6.1).`,
            `She plays only for what she covered: ${allIn.ana} from each. The rest is a side pot, between Beto and Caro (H6.1).`,
          ),
        },
      ],
    },
    {
      id: "cabeza",
      title: l("Cuándo seguir", "When to stay in"),
      summary: l(
        "Con qué cartas entrar, contar las que te sirven y el precio de igualar.",
        "Which cards to play, counting the ones that help you and the price of a call.",
      ),
      practice,
      steps: [
        {
          kind: "choice",
          prompt: l(
            "¿Con cuál de estas conviene subir siempre?",
            "Which of these is always worth raising?",
          ),
          options: starts.map(option),
          answer: answer(starts, pairOf),
          explain: l(
            "Un par de ases es la mejor mano de salida. Un K con un 7 parece buena, pero cuando sale otro K suele perder contra uno con mejor compañía. No ir con cartas flojas es la jugada más común del póker.",
            "A pair of aces is the best starting hand. A K with a 7 looks good, but when another K comes it often loses to one with a better card beside it. Folding weak cards is the most common move in poker.",
          ),
        },
        {
          kind: "info",
          title: l("Hablar último", "Acting last"),
          body: l(
            "Cerca del botón ves qué hacen los demás antes de decidir, así que podés entrar con más manos. Si te toca hablar primero, entrá con menos.",
            "Near the button you see what the others do before you decide, so you can play more hands. When you act first, play fewer.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Tenés cuatro picas y falta una carta. ¿Cuántas de las que no viste te dan color?",
            "You have four spades and one card to come. How many of the cards you haven't seen give you a flush?",
          ),
          figure: draw(
            { caption: BOARD, cards: draws.board },
            { caption: YOURS, cards: draws.mine },
          ),
          answer: flushOuts,
          explain: l(
            `Hay trece picas y ves cuatro. Son ${flushOuts} de ${UNSEEN} cartas: cerca de ${chance} de cada 100 veces. Una cuenta rápida: dos por cada carta que te sirve.`,
            `There are thirteen spades and you see four. That is ${flushOuts} of ${UNSEEN} cards: about ${chance} times in 100. A quick count: two for each card that helps you.`,
          ),
        },
        {
          kind: "number",
          prompt: l(
            `En el pozo hay ${price.pot}, con la apuesta del rival. Igualar cuesta ${price.call}. ¿Cuántas veces de cada 100 tenés que ganar para no perder fichas?`,
            `There is ${price.pot} in the pot, with your rival's bet. Calling costs ${price.call}. How many times in 100 do you have to win so as not to lose chips?`,
          ),
          answer: oddsNeeded(price.call, price.pot),
          explain: l(
            `Ponés ${price.call} para llevarte un pozo de ${price.pot + price.call}: es la cuarta parte.`,
            `You put in ${price.call} to take a pot of ${price.pot + price.call}: a quarter of it.`,
          ),
        },
        {
          kind: "choice",
          prompt: l(
            `Seguís con cuatro picas y falta una carta. Hay ${dear.pot} en el pozo y el rival va all-in: igualar cuesta ${dear.call}. ¿Qué hacés?`,
            `You still have four spades and one card to come. There is ${dear.pot} in the pot and your rival is all-in: calling costs ${dear.call}. What do you do?`,
          ),
          options: [{ text: l("Igualar", "Call") }, { text: l("No ir", "Fold") }],
          answer: answer([true, false], (call) => call === chance >= needed),
          explain: l(
            `Tenés que ganar ${needed} de cada 100 y el color sale cerca de ${chance}: es caro. Con un pozo más grande, la misma mano se iguala.`,
            `You have to win ${needed} in 100 and the flush comes about ${chance}: it is too expensive. With a bigger pot, the same hand is a call.`,
          ),
        },
      ],
    },
  ],
};
