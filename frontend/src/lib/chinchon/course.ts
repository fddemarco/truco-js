/**
 * Chinchón's course: three short levels (juegos, cortar, robar y tirar), each ending in a
 * practice game against a bot. Every answer a rule decides is worked out by `rules.ts`, so a
 * lesson can't contradict the game (`course.test.ts` checks each one).
 */
import { answer, cards, l, lowest, type Card, type Course, type Practice } from "$lib/learn/course";
import { arrange, cutScore, cutWith, isChinchon, isMeld } from "./rules";
import type { ChinchonCreate } from "./types";

const yourHand = l("Tu mano", "Your hand");

/** One human (the learner) against a fácil bot, with the full deck. */
const practice: Practice = {
  path: "/api/chinchon",
  body: ({ name, character }): ChinchonCreate => ({
    deck: 50,
    limit: 100,
    menos_diez: true,
    reenganche: false,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

const without = (hand: Card[], card: Card) => hand.filter((c) => c !== card);

/** The fewest loose points after taking `card` and throwing the best card back. */
const bestWith = (hand: Card[], card: Card) =>
  Math.min(...hand.map((out) => arrange([...without(hand, out), card]).points));

// --- level 1: juegos ---------------------------------------------------------------------

const melds2 = [cards("4c 5c 6c"), cards("4c 5e 6c"), cards("12o 1o 2o")];
const melds4 = [cards("3b J1 5b"), cards("J1 J2 7o"), cards("6o 7o 9e")];
const melds5 = [cards("10c 11c 12c"), cards("5o 5c 5e 5b"), cards("11b 12b 1b")];
const hand6 = cards("4o 5o 6o 6c 6e 1b 3c");

// --- level 2: cortar ---------------------------------------------------------------------

const hand2 = cards("2o 3o 4o 7c 7e 7b 1e 12b");
const pick2 = [hand2[7], hand2[6], hand2[3]];
const hand5 = cards("1c 2c 3c 4c 5c 6c 7c 11o");
const pick5 = [hand5[7], hand5[0], hand5[6]];
const hand6b = cards("5o 6o 7o 8o 2c 2e 2b 12e");

// --- level 3: robar y tirar --------------------------------------------------------------

const hand2c = cards("4b 5b 9o 9c 12e 2o 3c");
const pozo2 = cards("6b")[0];
const sources = ["pozo", "mazo"] as const;
const hand3 = [...hand2c, pozo2];
const pick3 = [hand3[4], hand3[2], hand3[6]];
const hand5c = cards("J1 7o 8o 2c 2e 11b 12c 1e");
const pick5c = [hand5c[6], hand5c[5], hand5c[3]];
const yesNo = [l("Sí", "Yes"), l("No", "No")];

const one = (c: Card) => ({ cards: [c] });

export const CHINCHON_COURSE: Course = {
  game: "chinchon",
  base: "/chinchon",
  name: "Chinchón",
  intro: l(
    "Tres niveles cortos: armar juegos, cortar y elegir qué robar y qué tirar. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: making juegos, cutting, and choosing what to draw and what to throw. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "juegos",
      title: l("Juegos", "Juegos"),
      summary: l("Escaleras, piernas y el comodín.", "Escaleras, piernas and the comodín."),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Escaleras y piernas", "Escaleras and piernas"),
          body: l(
            "Tenés siete cartas y querés armar **juegos**: una **escalera** son tres o más cartas seguidas del mismo palo; una **pierna**, tres o cuatro del mismo número. Lo que queda suelto suma puntos, y gana el que termina con menos.",
            "You hold seven cards and want to make **juegos**: an **escalera** is three or more cards in a row of one suit; a **pierna**, three or four of one number. What's left loose counts points, and the lowest total wins.",
          ),
          rows: [
            { caption: l("Escalera", "Escalera"), cards: cards("3o 4o 5o") },
            { caption: l("Pierna", "Pierna"), cards: cards("7c 7e 7b") },
          ],
        },
        {
          kind: "choice",
          prompt: l("¿Cuál es un juego?", "Which one is a juego?"),
          options: melds2.map((group) => ({ cards: group })),
          answer: answer(melds2, isMeld),
          explain: l(
            "4, 5 y 6 de copas. La del medio mezcla palos, y la escalera no da la vuelta del rey al as.",
            "4, 5 and 6 de copas. The middle one mixes suits, and an escalera doesn't wrap from the rey to the ace.",
          ),
        },
        {
          kind: "info",
          title: l("El comodín", "The comodín"),
          body: l(
            "Con 50 cartas hay dos **comodines**: cada uno reemplaza cualquier carta, pero cada juego lleva **uno como mucho**. No se tiran al pozo, y uno suelto al final suma **20**.",
            "With 50 cards there are two **comodines**: each one stands for any card, but a juego takes **one at most**. They are never thrown to the pozo, and one left loose at the end counts **20**.",
          ),
          rows: [{ cards: cards("J1 J2") }],
        },
        {
          kind: "choice",
          prompt: l("¿Cuál vale como juego?", "Which one counts as a juego?"),
          options: melds4.map((group) => ({ cards: group })),
          answer: answer(melds4, isMeld),
          explain: l(
            "El comodín hace de 4 de bastos: 3, 4, 5. Dos comodines en un juego no valen, y al 6 y 7 de oros les falta el 8.",
            "The comodín stands for the 4 de bastos: 3, 4, 5. Two comodines in one juego don't count, and the 6 and 7 de oros need the 8.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál **no** es un juego?", "Which one is **not** a juego?"),
          options: melds5.map((group) => ({ cards: group })),
          answer: answer(melds5, (group) => !isMeld(group)),
          explain: l(
            "El as va solo abajo, antes del 2: después del rey no sigue el as.",
            "The ace only goes at the bottom, before the 2: the ace doesn't follow the rey.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Acomodando lo mejor posible, ¿cuántos puntos te quedan sueltos?",
            "Arranged as well as possible, how many points are left loose?",
          ),
          rows: [{ caption: yourHand, cards: hand6 }],
          answer: arrange(hand6).points,
          explain: l(
            "El 6 de oros sirve para la escalera o para la pierna, no para las dos. Con la pierna de seises quedan 4 + 5 + 1 + 3 = 13; con la escalera, 6 + 6 + 1 + 3 = 16.",
            "The 6 de oros fits the escalera or the pierna, not both. With the pierna of sixes, 4 + 5 + 1 + 3 = 13 is left; with the escalera, 6 + 6 + 1 + 3 = 16.",
          ),
        },
      ],
    },
    {
      id: "cortar",
      title: l("Cortar", "Cutting"),
      summary: l(
        "Cuándo se puede cortar, cómo se cuenta, menos diez y chinchón.",
        "When you can cut, how it counts, menos diez and chinchón.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Cortar", "Cutting"),
          body: l(
            "Después de robar tenés ocho cartas. En vez de tirar, podés **cortar** si, apartando una boca abajo, lo que te queda suelto suma **5 o menos**. Todos bajan sus juegos y suman lo suelto. El que pasa de 100 queda afuera; gana el último que queda.",
            "After drawing you hold eight cards. Instead of throwing, you may **cut** if, putting one face down, what's left loose adds up to **5 or less**. Everyone lays down their juegos and adds up what's loose. Passing 100 puts you out; the last one in wins.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Robaste y tenés estas ocho. ¿Con qué carta cortás?",
            "You drew and hold these eight. Which card do you cut with?",
          ),
          rows: [{ caption: yourHand, cards: hand2 }],
          options: pick2.map(one),
          answer: answer(pick2, (c) => cutWith(hand2, c) !== null),
          explain: l(
            "Apartando el rey te queda la escalera de oros, la pierna de sietes y el as suelto: 1 punto. Con las otras sobran más de 5.",
            "Putting the rey face down leaves the escalera de oros, the pierna of sevens and the loose ace: 1 point. With the others more than 5 is left.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Cortaste con el rey. ¿Cuántos puntos sumás en esta mano?",
            "You cut with the rey. How many points do you score this hand?",
          ),
          rows: [{ caption: yourHand, cards: without(hand2, hand2[7]) }],
          answer: cutScore(cutWith(hand2, hand2[7])!),
          explain: l(
            "Solo cuenta lo suelto: el as, 1 punto.",
            "Only what's loose counts: the ace, 1 point.",
          ),
        },
        {
          kind: "info",
          title: l("Menos diez y chinchón", "Menos diez and chinchón"),
          body: l(
            "Si cortás con las siete cartas en juegos, no sumás: **restás 10** (menos diez). Y si las siete forman **una sola escalera sin comodín**, es **chinchón**: ganás la partida en el acto.",
            "If you cut with all seven cards in juegos, you don't add: you **take away 10** (menos diez). And if the seven make **one escalera with no comodín**, it's **chinchón**: you win the partida on the spot.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Qué carta apartás?", "Which card do you put face down?"),
          rows: [{ caption: yourHand, cards: hand5 }],
          options: pick5.map(one),
          answer: answer(pick5, (c) => {
            const laid = cutWith(hand5, c);
            return laid !== null && isChinchon(without(hand5, c));
          }),
          explain: l(
            "Apartando el caballo quedan del 1 al 7 de copas: ¡chinchón! Sin el as o sin el 7 sobraría el caballo y no podrías cortar.",
            "Putting the caballo face down leaves 1 to 7 de copas: chinchón! Without the ace or the 7, the caballo would be left over and you couldn't cut.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Cortás con el rey de espadas. ¿Cuánto te anotás?",
            "You cut with the rey de espadas. What do you score?",
          ),
          rows: [{ caption: yourHand, cards: hand6b }],
          answer: cutScore(cutWith(hand6b, hand6b[7])!),
          explain: l(
            "La escalera de oros y la pierna de doses usan las siete: menos diez, −10.",
            "The escalera de oros and the pierna of twos use all seven: menos diez, −10.",
          ),
        },
      ],
    },
    {
      id: "robar-tirar",
      title: l("Robar y tirar", "Drawing and throwing"),
      summary: l(
        "Del mazo o del pozo, y qué carta soltar.",
        "From the mazo or the pozo, and which card to let go.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Tu turno", "Your turn"),
          body: l(
            "Robás una carta, la de arriba del **mazo** (no sabés cuál es) o la del **pozo** (la ven todos). Después tirás una al pozo o cortás. No podés tirar la que acabás de levantar del pozo, ni un comodín.",
            "You draw one card: the top of the **mazo** (unseen) or the top of the **pozo** (everyone sees it). Then you throw one to the pozo or cut. You can't throw the card you just took from the pozo, nor a comodín.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "En el pozo está el **6 de bastos**. ¿De dónde robás?",
            "The **6 de bastos** is on the pozo. Where do you draw from?",
          ),
          rows: [
            { caption: l("Pozo", "Pozo"), cards: [pozo2] },
            { caption: yourHand, cards: hand2c },
          ],
          options: [{ text: l("Del pozo", "The pozo") }, { text: l("Del mazo", "The mazo") }],
          answer: answer(
            [...sources],
            (s) => s === (bestWith(hand2c, pozo2) < arrange(hand2c).points ? "pozo" : "mazo"),
          ),
          explain: l(
            "Con el 4 y el 5 de bastos, el 6 te arma una escalera: tus sueltas bajan de 44 a 23. Del mazo puede venir cualquier cosa.",
            "With the 4 and 5 de bastos, the 6 makes an escalera: your loose points drop from 44 to 23. The mazo could bring anything.",
          ),
        },
        {
          kind: "choice",
          prompt: l("Levantaste el 6. ¿Qué tirás?", "You took the 6. What do you throw?"),
          rows: [{ caption: yourHand, cards: hand3 }],
          options: pick3.map(one),
          answer: lowest(pick3, (c) => arrange(without(hand3, c)).points),
          explain: l(
            "El rey es la carta más alta y no forma nada. Los nueves esperan un tercero, y el 2 y el 3 suman poco.",
            "The rey is the highest card and makes nothing. The nines wait for a third, and the 2 and 3 add little.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Tenés un comodín que no te sirve. ¿Lo podés tirar al pozo?",
            "You hold a comodín you have no use for. Can you throw it to the pozo?",
          ),
          rows: [{ cards: cards("J2") }],
          options: yesNo.map((text) => ({ text })),
          answer: answer(yesNo, (text) => text.es === "No"),
          explain: l(
            "Los comodines no se tiran: el que lo tiene lo guarda hasta el final, y suelto suma 20. Usalo en un juego.",
            "Comodines are never thrown: you keep it to the end, and loose it counts 20. Put it in a juego.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Qué tirás?", "What do you throw?"),
          rows: [{ caption: yourHand, cards: hand5c }],
          options: pick5c.map(one),
          answer: lowest(pick5c, (c) => arrange(without(hand5c, c)).points),
          explain: l(
            "El comodín ya arma juego con el 7 y el 8 de oros. De lo suelto, el rey es lo que más suma; el par de doses espera un tercero.",
            "The comodín already makes a juego with the 7 and 8 de oros. Of what's loose, the rey counts the most; the pair of twos waits for a third.",
          ),
        },
        {
          kind: "info",
          title: l("Mirá el pozo", "Watch the pozo"),
          body: l(
            "Lo que levantan los demás del pozo dice qué juntan: no les tires cartas que les sirvan. Y cortá apenas puedas con pocos puntos; esperar un menos diez a veces sale caro.",
            "What the others take from the pozo shows what they collect: don't throw them cards they need. And cut as soon as you can with few points; waiting for a menos diez sometimes costs you.",
          ),
        },
      ],
    },
  ],
};
