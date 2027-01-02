/**
 * Escoba de 15's course: three short levels (sumar 15, the count, play with your head), each
 * ending in a practice game against a bot. Every answer a rule decides is worked out by
 * `rules.ts`, so a lesson can't contradict the game (`course.test.ts` checks each one).
 */
import { answer, cards, l, type Card, type Course, type Practice } from "$lib/learn/course";
import { better, captures, sameSet, seventy, sum, sweepable, sweeps, value } from "./rules";
import type { EscobaCreate } from "./types";

const you = l("Vos", "You");
const rival = l("Rival", "Rival");
const onTable = l("En la mesa", "On the table");
const yourHand = l("Tu mano", "Your hand");
const WHO = { you, rival, nobody: l("Nadie (empate)", "Nobody (a tie)") };
const whoOptions = (["you", "rival", "nobody"] as const).map((w) => ({ text: WHO[w], who: w }));

/** One human (the learner) against an easy bot, heads up to 15. */
const practice: Practice = {
  path: "/api/escoba",
  body: ({ name, character }): EscobaCreate => ({
    format: "heads_up",
    target: 15,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "easy" },
    ],
  }),
};

/** A choice of which table cards `card` lifts; `null` takes nothing. */
function takeStep(card: Card, table: Card[], takes: (Card[] | null)[]) {
  const legal = captures(card, table);
  return {
    options: takes.map((take) => ({
      cards: take ?? undefined,
      text: take ? undefined : l("Queda en la mesa", "It stays on the table"),
    })),
    answer: answer(takes, (take) =>
      take ? legal.some((x) => sameSet(x, take)) : legal.length === 0,
    ),
  };
}

/** What each side picked up at the end of a hand, for counting its points (E8). */
interface Pile {
  cards: number;
  coins: number;
  sevenOfCoins: boolean;
  seventy: number | null;
  escobas: number;
}

/** Your points for the hand against `them` (E8.1 to E8.6). */
export function handPoints(me: Pile, them: Pile): number {
  const won = (a: number | null, b: number | null) => (better(a, b) === "you" ? 1 : 0);
  return (
    won(me.cards, them.cards) +
    won(me.coins, them.coins) +
    (me.sevenOfCoins ? 1 : 0) +
    won(me.seventy, them.seventy) +
    me.escobas
  );
}

const pile = (p: Partial<Pile>): Pile => ({
  cards: 20,
  coins: 5,
  sevenOfCoins: false,
  seventy: null,
  escobas: 0,
  ...p,
});

// --- level 1: sumar 15 -------------------------------------------------------------------

const knight = cards("11b")[0];
const t3 = cards("5o 3c 12b 2e");
const p3 = cards("7e")[0];
const t4 = cards("6o 4c");
const p4 = cards("2b")[0];
const t6 = cards("3o 5c 2b");
const h6 = cards("5e 7c 4b");
const openingCards = cards("1o 2c 12b 2e");

// --- level 2: la cuenta ------------------------------------------------------------------

const count1 = {
  me: pile({ cards: 21, coins: 6, sevenOfCoins: true, seventy: 70 }),
  them: pile({ cards: 19, coins: 4, seventy: 60 }),
};
const set4 = cards("7o 6c 1e 12b 3o 2c");
const set5 = { me: cards("7o 7c 5e 2b"), them: cards("6o 7e 7b 1c") };
const set6 = { me: cards("7o 7c 7e 6o 5c"), them: cards("1o 2c 3e 12b") };
const coins = [5, 6, 7];
const count8 = {
  me: pile({ cards: 20, coins: 4, sevenOfCoins: true, seventy: 60, escobas: 2 }),
  them: pile({ cards: 20, coins: 6, seventy: 64 }),
};

// --- level 3: jugar con cabeza -----------------------------------------------------------

const t2 = cards("7o 4c");
const h2 = cards("6e 2o 1b");
const t3b = cards("7o 7e 2b 5c");
const p3b = cards("10c")[0];
const t4b = cards("2o 4c 3b");
const h4b = cards("6e 12o 1c");
const tables5 = [cards("3o 4c"), cards("11o 12c"), cards("6b 5c")];
const t7 = cards("3o 3c 5b");
const p7 = cards("7e")[0];

const isSevenOfCoins = (c: Card) => c.number === 7 && c.suit === "coin";

export const ESCOBA_COURSE: Course = {
  game: "escoba",
  base: "/escoba",
  intro: l(
    "Tres niveles cortos: sumar 15, contar los puntos y jugar con cabeza. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: making 15, counting the points and playing smart. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "make-fifteen",
      title: l("Sumar 15", "Making 15"),
      summary: l(
        "Qué vale cada carta, qué se levanta y qué es una escoba.",
        "What each card is worth, what you pick up and what an escoba is.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Lo que vale cada carta", "What each card is worth"),
          body: l(
            "Se juega con la baraja de 40. Del 1 al 7, cada carta vale su número; la **sota** (10) vale 8, el **caballo** (11) vale 9 y el **rey** (12) vale 10.",
            "The 40-card deck is used. From 1 to 7 each card is worth its number; the **jack** (10) is worth 8, the **knight** (11) 9 and the **king** (12) 10.",
          ),
          rows: [{ cards: cards("1o 7c 10e 11b 12o") }],
        },
        {
          kind: "number",
          prompt: l(
            "¿Cuánto vale el caballo de bastos para sumar 15?",
            "What is the knight of clubs worth toward 15?",
          ),
          rows: [{ cards: [knight] }],
          answer: value(knight),
          explain: l(
            "El caballo vale 9: la sota 8, el caballo 9 y el rey 10.",
            "The knight is worth 9: jack 8, knight 9, king 10.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Jugás el **7 de espadas**. ¿Qué levantás?",
            "You play the **7 of swords**. What do you pick up?",
          ),
          rows: [{ caption: onTable, cards: t3 }],
          ...takeStep(p3, t3, [cards("5o 3c"), cards("3c 2e"), cards("12b")]),
          explain: l(
            "7 + 5 + 3 = 15. Con el rey serían 17 y con el 3 y el 2, 12. Levantás tu carta y las de la mesa que suman 15 con ella.",
            "7 + 5 + 3 = 15. With the king it would be 17, and with the 3 and the 2, 12. You pick up your card and the table cards that make 15 with it.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Jugás el **2 de bastos**. ¿Qué pasa?",
            "You play the **2 of clubs**. What happens?",
          ),
          rows: [{ caption: onTable, cards: t4 }],
          ...takeStep(p4, t4, [null, cards("6o 4c"), cards("6o")]),
          explain: l(
            "2 + 6 = 8, 2 + 4 = 6 y 2 + 6 + 4 = 12: nada llega a 15, así que tu carta **queda en la mesa**.",
            "2 + 6 = 8, 2 + 4 = 6 and 2 + 6 + 4 = 12: nothing makes 15, so your card **stays on the table**.",
          ),
        },
        {
          kind: "info",
          title: l("Si podés, levantás", "If you can, you pick up"),
          body: l(
            "Si la carta que jugás suma 15 con cartas de la mesa, **tenés que levantarlas**. Si hay varias formas, elegís cuál. La app te muestra las que valen.",
            "If the card you play makes 15 with table cards, **you must pick them up**. If there are several ways, you choose one. The app shows you the ones that count.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "¿Con qué carta de tu mano hacés **escoba** (levantás toda la mesa)?",
            "Which card of your hand makes an **escoba** (picks up the whole table)?",
          ),
          rows: [{ caption: onTable, cards: t6 }],
          options: h6.map((c) => ({ cards: [c] })),
          answer: answer(h6, (c) => sweeps(c, t6)),
          explain: l(
            "La mesa suma 10, así que el 5 la levanta toda: escoba. El 7 levanta el 3 y el 5, pero deja el 2.",
            "The table adds up to 10, so the 5 takes it all: escoba. The 7 takes the 3 and the 5 but leaves the 2.",
          ),
        },
        {
          kind: "info",
          title: l("Escobas", "Escobas"),
          body: l(
            "Cada escoba vale **un punto**. Si al repartir las cuatro cartas de la mesa suman 15, el que reparte las levanta y también se anota una escoba (la escoba de mano).",
            "Each escoba is worth **one point**. If the four cards dealt to the table add up to 15, the dealer picks them up and also scores an escoba (the opening escoba).",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Recién repartidas, ¿cuánto suman estas cuatro cartas de la mesa?",
            "Just dealt: what do these four table cards add up to?",
          ),
          rows: [{ caption: onTable, cards: openingCards }],
          answer: sum(openingCards),
          explain: l(
            "1 + 2 + 10 + 2 = 15: el que repartió las levanta y se anota una escoba de mano.",
            "1 + 2 + 10 + 2 = 15: the dealer picks them up and scores an opening escoba.",
          ),
        },
      ],
    },
    {
      id: "the-count",
      title: l("La cuenta", "The count"),
      summary: l(
        "Los puntos de cada mano: cartas, oros, siete de oro, setenta y escobas.",
        "Each hand's points: cards, coins, the seven of coins, seventy and escobas.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Lo que se cuenta", "What counts"),
          body: l(
            "Al terminar la mano cada uno cuenta lo que levantó: un punto para el que tiene más **cartas**, uno para el que tiene más **oros**, uno para el que tiene el **siete de oro**, uno para la mejor **setenta** y uno por cada **escoba**. Si hay empate en cartas, oros o setenta, ese punto no es de nadie.",
            "When the hand ends everyone counts what they picked up: a point for the most **cards**, one for the most **coins**, one for the **seven of coins**, one for the best **seventy** and one for each **escoba**. A tie in cards, coins or seventy gives that point to nobody.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Levantaste ${count1.me.cards} cartas y ${count1.me.coins} oros, con el siete de oro y la mejor setenta. El rival, ${count1.them.cards} cartas y ${count1.them.coins} oros. Sin escobas. ¿Cuántos puntos sumás?`,
            `You picked up ${count1.me.cards} cards and ${count1.me.coins} coins, with the seven of coins and the best seventy. The rival, ${count1.them.cards} cards and ${count1.them.coins} coins. No escobas. How many points do you score?`,
          ),
          answer: handPoints(count1.me, count1.them),
          explain: l(
            "Cartas, oros, siete de oro y setenta: 4 puntos.",
            "Cards, coins, seven of coins and seventy: 4 points.",
          ),
        },
        {
          kind: "info",
          title: l("La setenta", "The seventy"),
          body: l(
            "Se toma la mejor carta de **cada palo** y se suman con estos valores: 7 = 21, 6 = 18, as = 16, 5 = 15, 4 = 14, 3 = 13, 2 = 12 y las figuras 10. Sin una carta de cada palo no hay setenta.",
            "Take the best card of **each suit** and add them with these values: 7 = 21, 6 = 18, ace = 16, 5 = 15, 4 = 14, 3 = 13, 2 = 12 and the face cards 10. Without a card of every suit there is no seventy.",
          ),
          rows: [{ cards: cards("7o 6c 1e 5b") }],
        },
        {
          kind: "number",
          prompt: l(
            "¿Cuánto suma la setenta de estas cartas?",
            "What is the seventy of these cards?",
          ),
          rows: [{ cards: set4 }],
          answer: seventy(set4)!,
          explain: l(
            "Oros: el 7 (21). Copas: el 6 (18). Espadas: el as (16). Bastos: el rey (10). 21 + 18 + 16 + 10 = 65.",
            "Coins: the 7 (21). Cups: the 6 (18). Swords: the ace (16). Clubs: the king (10). 21 + 18 + 16 + 10 = 65.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Quién se lleva la setenta?", "Who takes the seventy?"),
          rows: [
            { caption: you, cards: set5.me },
            { caption: rival, cards: set5.them },
          ],
          options: whoOptions,
          answer: answer(whoOptions, (o) => o.who === better(seventy(set5.me), seventy(set5.them))),
          explain: l(
            "Vos: 21 + 21 + 15 + 12 = 69. El rival: 18 + 21 + 21 + 16 = 76. Dos sietes no alcanzan si el resto es bajo.",
            "You: 21 + 21 + 15 + 12 = 69. The rival: 18 + 21 + 21 + 16 = 76. Two sevens aren't enough if the rest is low.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Y acá?", "And here?"),
          rows: [
            { caption: you, cards: set6.me },
            { caption: rival, cards: set6.them },
          ],
          options: whoOptions,
          answer: answer(whoOptions, (o) => o.who === better(seventy(set6.me), seventy(set6.them))),
          explain: l(
            "Tenés tres sietes pero **ningún basto**: no tenés setenta. El rival tiene una carta de cada palo, así que se la lleva.",
            "You have three sevens but **no club**: you have no seventy. The rival has a card of each suit, so it's theirs.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "En parejas, ¿cuántos de los diez oros necesita un equipo para asegurarse el punto?",
            "In pairs, how many of the ten coins does a team need to be sure of the point?",
          ),
          options: coins.map((n) => ({ text: l(String(n), String(n)) })),
          answer: answer(coins, (n) => n > 10 - n && !(n - 1 > 10 - (n - 1))),
          explain: l(
            "Con 5 y 5 hay empate y el punto no es de nadie: hacen falta 6.",
            "5 and 5 is a tie and the point goes to nobody: you need 6.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Hiciste 2 escobas, tenés el siete de oro y empataste en cartas (20 y 20). El rival tiene más oros y mejor setenta. ¿Cuántos puntos sumás?",
            "You made 2 escobas, have the seven of coins and tied on cards (20 each). The rival has more coins and the better seventy. How many points do you score?",
          ),
          answer: handPoints(count8.me, count8.them),
          explain: l(
            "Dos escobas y el siete de oro: 3. El empate en cartas no da punto.",
            "Two escobas and the seven of coins: 3. The tie on cards scores nothing.",
          ),
        },
      ],
    },
    {
      id: "with-your-head",
      title: l("Jugar con cabeza", "Playing smart"),
      summary: l(
        "No dejar escobas servidas y elegir bien qué levantar.",
        "Not handing out escobas, and choosing well what to pick up.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("La mesa que dejás", "The table you leave"),
          body: l(
            "Una carta vale de 1 a 10, así que una mesa que suma **de 5 a 14** se puede barrer con una sola carta. Si no podés levantar, dejá la mesa en 4 o menos, o en 15 o más.",
            "A card is worth 1 to 10, so a table adding up to **5 to 14** can be swept with a single card. If you can't pick anything up, leave the table at 4 or less, or 15 or more.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "No levantás nada con ninguna carta. ¿Cuál tirás?",
            "None of your cards picks anything up. Which one do you play?",
          ),
          rows: [
            { caption: onTable, cards: t2 },
            { caption: yourHand, cards: h2 },
          ],
          options: h2.map((c) => ({ cards: [c] })),
          answer: answer(h2, (c) => captures(c, t2).length === 0 && !sweepable(sum(t2) + value(c))),
          explain: l(
            "Con el 6 la mesa queda en 17 y nadie la barre. Con el 2 quedaría en 13 y con el as en 12: el rival haría escoba con un 2 o un 3.",
            "With the 6 the table is at 17 and nobody can sweep it. With the 2 it would be 13, and with the ace 12: the rival sweeps with a 2 or a 3.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Jugás la **sota de copas** (8). Podés levantar tres cosas. ¿Cuál elegís?",
            "You play the **jack of cups** (8). You can pick up three things. Which do you choose?",
          ),
          rows: [{ caption: onTable, cards: t3b }],
          options: [cards("7o"), cards("7e"), cards("2b 5c")].map((take) => ({ cards: take })),
          answer: answer(
            [cards("7o"), cards("7e"), cards("2b 5c")],
            (take) => captures(p3b, t3b).some((x) => sameSet(x, take)) && take.some(isSevenOfCoins),
          ),
          explain: l(
            "El **siete de oro** es un punto seguro, y además es oro y el mejor siete para la setenta.",
            "The **seven of coins** is a sure point; it is also a coin and the best seven for the seventy.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Qué carta jugás?", "Which card do you play?"),
          rows: [{ caption: onTable, cards: t4b }],
          options: h4b.map((c) => ({ cards: [c] })),
          answer: answer(h4b, (c) => sweeps(c, t4b)),
          explain: l(
            "La mesa suma 9: el 6 la levanta toda y es escoba, un punto. El rey levanta el 2 y el 3 pero deja el 4.",
            "The table adds up to 9: the 6 takes it all for an escoba, one point. The king takes the 2 and the 3 but leaves the 4.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Le toca al rival. ¿Con cuál de estas mesas estás tranquilo?",
            "It's the rival's turn. Which of these tables is safe?",
          ),
          options: tables5.map((table) => ({ cards: table })),
          answer: answer(tables5, (table) => !sweepable(sum(table))),
          explain: l(
            "Caballo y rey suman 19: ninguna carta llega a 15 con las dos. Las otras suman 7 y 11, y se barren con una sota o un 4.",
            "Knight and king add up to 19: no card makes 15 with both. The others add up to 7 and 11, swept by a jack or a 4.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Jugás el **7 de espadas**. ¿Qué levantás?",
            "You play the **7 of swords**. What do you pick up?",
          ),
          rows: [{ caption: onTable, cards: t7 }],
          options: [cards("3o 5b"), cards("3c 5b")].map((take) => ({ cards: take })),
          answer: answer(
            [cards("3o 5b"), cards("3c 5b")],
            (take) =>
              captures(p7, t7).some((x) => sameSet(x, take)) && take.some((c) => c.suit === "coin"),
          ),
          explain: l(
            "Las dos suman 15; la del 3 de oros te acerca al punto de los oros.",
            "Both make 15; the one with the 3 of coins brings you closer to the coins point.",
          ),
        },
        {
          kind: "info",
          title: l("Lo que queda al final", "What's left at the end"),
          body: l(
            "Cuando se acaba el mazo, las cartas que quedan en la mesa se las lleva **el último que levantó** (no es escoba). Levantar tarde en la mano suma cartas.",
            "When the deck runs out, the cards left on the table go to **the last player who picked up** (not an escoba). Picking up late in the hand adds cards.",
          ),
        },
      ],
    },
  ],
};
