/**
 * Conga's course: three short levels (juegos, the hand, cortar), each ending in a practice game
 * against a bot. Every answer a rule decides is worked out by `rules.ts`, so a lesson can't
 * contradict the game (`course.test.ts` checks each one).
 */
import type { Schemas } from "$lib/api/client";
import { answer, cards, l, lowest, type Card, type Course, type Practice } from "$lib/learn/course";
import { arrange, cutScore, cutWith, isConga, isMeld } from "./rules";

const yourHand = l("Tu mano", "Your hand");

/** One human (the learner) against a fácil bot. */
const practice: Practice = {
  path: "/api/conga",
  body: ({ name, character }): Schemas["CongaCreate"] => ({
    game: "conga",
    deck: 40,
    limit: 100,
    reenganche: true,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

const without = (hand: Card[], card: Card) => hand.filter((c) => c !== card);
const leaves = (hand: Card[]) => (c: Card) => arrange(without(hand, c)).points;
const one = (c: Card) => ({ cards: [c] });
const yesNo = [l("Sí", "Yes"), l("No", "No")];
const saysNo = (text: (typeof yesNo)[number]) => text.es === "No";

// --- level 1: juegos ---------------------------------------------------------------------

const melds2 = [cards("6c 7c 10c"), cards("6c 7e 10c"), cards("12b 1b 2b")];
const melds4 = [cards("5e 1o 7e"), cards("1o 4b"), cards("1o 4b 6b 10b")];
const hand5 = cards("1o 6b 7b 4c 4e 12c 2e");

// --- level 2: the hand -------------------------------------------------------------------

const opening = cards("5c 6c 7c 3e 3b 2o 4e 12b");
const openers = [opening[7], opening[3], opening[1]];
const waiting = cards("10o 11o 3c 3e 12b 5b 2c");
const pozo = cards("12o")[0];
const taking = Math.min(...waiting.map((out) => arrange([...without(waiting, out), pozo]).points));
const sources = ["pozo", "mazo"] as const;

// --- level 3: cortar ---------------------------------------------------------------------

const cutting = cards("2o 3o 4o 7c 7e 7b 4b 11e");
const cutters = [cutting[7], cutting[6], cutting[3]];
const clean = cards("1o 5e 6e 10c 10b 10e 10o 12b");
const congas = [cards("2c 3c 4c 5c 6c 7c 10c"), cards("1o 2c 3c 4c 5c 6c 7c")];

export const CONGA_COURSE: Course = {
  game: "conga",
  base: "/conga",
  name: "Conga",
  intro: l(
    "Tres niveles cortos: los juegos y el as de oros, cómo se juega la mano, y cuándo cortar. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: juegos and the as de oros, how a hand is played, and when to cut. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "juegos",
      title: l("Juegos", "Juegos"),
      summary: l(
        "Escaleras, piernas y el as de oros, que es el comodín.",
        "Escaleras, piernas and the as de oros, which is the comodín.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Escaleras y piernas", "Escaleras and piernas"),
          body: l(
            "Tenés siete cartas y querés armar **juegos**: una **escalera** son tres o más cartas seguidas del mismo palo (después del 7 viene el 10); una **pierna**, tres o cuatro del mismo número. Lo que queda suelto suma puntos: el que pasa de 100 queda afuera y gana el último que sigue.",
            "You hold seven cards and want to make **juegos**: an **escalera** is three or more cards in a row of one suit (the 10 follows the 7); a **pierna**, three or four of one number. What's left loose counts points: passing 100 puts you out, and the last one in wins.",
          ),
          rows: [
            { caption: l("Escalera", "Escalera"), cards: cards("7o 10o 11o") },
            { caption: l("Pierna", "Pierna"), cards: cards("4c 4e 4b") },
          ],
        },
        {
          kind: "choice",
          prompt: l("¿Cuál es un juego?", "Which one is a juego?"),
          options: melds2.map((group) => ({ cards: group })),
          answer: answer(melds2, isMeld),
          explain: l(
            "6, 7 y 10 de copas van seguidas, porque no hay ochos ni nueves. La del medio mezcla palos, y la escalera no da la vuelta del rey al as.",
            "6, 7 and 10 de copas are in a row, since there are no eights or nines. The middle one mixes suits, and an escalera doesn't wrap from the rey to the ace.",
          ),
        },
        {
          kind: "info",
          title: l("El as de oros", "The as de oros"),
          body: l(
            "El **as de oros es el comodín**: reemplaza cualquier carta en un juego. No se tira al pozo, y suelto al final suma **25**, más que ninguna otra.",
            "The **as de oros is the comodín**: it stands for any card in a juego. It is never thrown to the pozo, and left loose at the end it counts **25**, more than any other card.",
          ),
          rows: [{ cards: cards("1o") }],
        },
        {
          kind: "choice",
          prompt: l("¿Cuál vale como juego?", "Which one counts as a juego?"),
          options: melds4.map((group) => ({ cards: group })),
          answer: answer(melds4, isMeld),
          explain: l(
            "El as de oros hace de 6 de espadas: 5, 6, 7. Con dos cartas no alcanza, y a la última le faltan dos cartas, el 5 y el 7 de bastos.",
            "The as de oros stands for the 6 de espadas: 5, 6, 7. Two cards aren't enough, and the last one is missing two cards, the 5 and the 7 de bastos.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Acomodando lo mejor posible, ¿cuántos puntos te quedan sueltos?",
            "Arranged as well as possible, how many points are left loose?",
          ),
          rows: [{ caption: yourHand, cards: hand5 }],
          answer: arrange(hand5).points,
          explain: l(
            "El as de oros va con el 6 y el 7 de bastos, que son los que más suman: quedan 4 + 4 + 12 + 2 = 22. Con los cuatros quedarían 6 + 7 + 12 + 2 = 27.",
            "The as de oros goes with the 6 and 7 de bastos, which add up to more: 4 + 4 + 12 + 2 = 22 is left. With the fours it would be 6 + 7 + 12 + 2 = 27.",
          ),
        },
      ],
    },
    {
      id: "la-mano",
      title: l("La mano", "The hand"),
      summary: l(
        "El mano abre con ocho cartas; después, robar y tirar.",
        "The mano opens with eight cards; then, draw and throw.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("El mano abre", "The mano opens"),
          body: l(
            "El que sigue al que reparte es el **mano**: recibe **ocho cartas** y empieza tirando una, que abre el pozo. Los demás tienen siete.",
            "The player after the dealer is the **mano**: they get **eight cards** and start by throwing one, which opens the pozo. Everyone else holds seven.",
          ),
        },
        {
          kind: "choice",
          prompt: l("Sos mano. ¿Con cuál abrís?", "You are the mano. Which one do you open with?"),
          rows: [{ caption: yourHand, cards: opening }],
          options: openers.map(one),
          answer: lowest(openers, leaves(opening)),
          explain: l(
            "El rey de bastos no forma nada y es lo que más suma. El 6 es parte de la escalera, y los treses esperan un tercero.",
            "The rey de bastos makes nothing and counts the most. The 6 is part of the escalera, and the threes wait for a third.",
          ),
        },
        {
          kind: "info",
          title: l("Robar y tirar", "Draw and throw"),
          body: l(
            "Después, en tu turno robás una carta, la de arriba del **mazo** (no sabés cuál es) o la del **pozo** (la ven todos), y tirás una. No podés tirar la que acabás de levantar del pozo.",
            "After that, on your turn you draw one card, the top of the **mazo** (unseen) or the top of the **pozo** (everyone sees it), and throw one. You can't throw the card you just took from the pozo.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "En el pozo está el **rey de oros**. ¿De dónde robás?",
            "The **rey de oros** is on the pozo. Where do you draw from?",
          ),
          rows: [
            { caption: l("Pozo", "Pozo"), cards: [pozo] },
            { caption: yourHand, cards: waiting },
          ],
          options: [{ text: l("Del pozo", "The pozo") }, { text: l("Del mazo", "The mazo") }],
          answer: answer(
            [...sources],
            (s) => s === (taking < arrange(waiting).points ? "pozo" : "mazo"),
          ),
          explain: l(
            "Con la sota y el caballo de oros te arma una escalera, y podés tirar el otro rey: tus sueltas bajan de 46 a 13.",
            "With the sota and the caballo de oros it makes an escalera, and you can throw the other rey: your loose points drop from 46 to 13.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "El as de oros no te sirve para nada. ¿Lo podés tirar?",
            "You have no use for the as de oros. Can you throw it?",
          ),
          rows: [{ cards: cards("1o") }],
          options: yesNo.map((text) => ({ text })),
          answer: answer(yesNo, saysNo),
          explain: l(
            "El comodín no se tira, y suelto suma 25. Guardá dos cartas que se lleven bien para ponerlo con ellas.",
            "The comodín is never thrown, and loose it counts 25. Keep two cards that go together to put it with.",
          ),
        },
      ],
    },
    {
      id: "cortar",
      title: l("Cortar", "Cutting"),
      summary: l(
        "Cuándo se puede, menos diez y la conga.",
        "When you can, menos diez and the conga.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Cortar", "Cutting"),
          body: l(
            "En vez de tirar, podés **cortar** si, apartando una carta boca abajo, lo que te queda suelto suma **5 o menos**. Todos bajan sus juegos, los demás pueden agregar cartas a los que ya están en la mesa, y cada uno suma lo suelto.",
            "Instead of throwing, you may **cut** if, putting one card face down, what's left loose adds up to **5 or less**. Everyone lays down their juegos, the others may add cards to those already on the table, and each counts what's loose.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Con qué carta cortás?", "Which card do you cut with?"),
          rows: [{ caption: yourHand, cards: cutting }],
          options: cutters.map(one),
          answer: answer(cutters, (c) => cutWith(cutting, c) !== null),
          explain: l(
            "Apartando el caballo quedan la escalera de oros, la pierna de sietes y el 4 suelto: 4 puntos. Con las otras sobra el caballo.",
            "Putting the caballo face down leaves the escalera de oros, the pierna of sevens and the loose 4: 4 points. With the others the caballo is left over.",
          ),
        },
        {
          kind: "info",
          title: l("Cuándo no se corta", "When you can't cut"),
          body: l(
            "En la **primera vuelta** no corta nadie: antes tienen que haber tirado todos. Y no podés cortar si con lo suelto **pasás el límite**: con 98 puntos, un corte con 4 no vale.",
            "Nobody cuts in the **first round**: everyone must have thrown a card first. And you can't cut if your loose cards put you **over the limit**: with 98 points, a cut with 4 isn't allowed.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Sos mano y tus ocho cartas ya alcanzan para cortar. ¿Podés cortar ahora?",
            "You are the mano and your eight cards are already enough to cut. Can you cut now?",
          ),
          options: yesNo.map((text) => ({ text })),
          answer: answer(yesNo, saysNo),
          explain: l(
            "Es la primera vuelta: tirá una y cortá en tu próximo turno, si nadie te gana de mano.",
            "It's the first round: throw one, and cut on your next turn if nobody does it before you.",
          ),
        },
        {
          kind: "info",
          title: l("Menos diez", "Menos diez"),
          body: l(
            "Si cortás con las siete cartas en juegos, **restás 10**, y además nadie puede agregar cartas a los juegos de la mesa.",
            "If you cut with all seven cards in juegos, you **take 10 off**, and nobody may add cards to the juegos on the table.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Cortás con el rey de bastos. ¿Cuánto te anotás?",
            "You cut with the rey de bastos. What do you score?",
          ),
          rows: [{ caption: yourHand, cards: clean }],
          answer: cutScore(cutWith(clean, clean[7])!),
          explain: l(
            "El as de oros completa la escalera de espadas con el 5 y el 6, y las cuatro sotas son una pierna: menos diez, −10.",
            "The as de oros completes the escalera de espadas with the 5 and 6, and the four sotas are a pierna: menos diez, −10.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Siete cartas en **una sola escalera sin comodín** son **conga**: ganás la partida en el acto. ¿Cuál es una conga?",
            "Seven cards in **one escalera with no comodín** are a **conga**: you win the partida on the spot. Which one is a conga?",
          ),
          options: congas.map((group) => ({ cards: group })),
          answer: answer(congas, isConga),
          explain: l(
            "Del 2 al 10 de copas, sin saltos. La otra lleva el as de oros, así que vale menos diez.",
            "From the 2 to the 10 de copas, with no gaps. The other uses the as de oros, so it counts as menos diez.",
          ),
        },
      ],
    },
  ],
};
