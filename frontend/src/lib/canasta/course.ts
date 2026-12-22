/**
 * Canasta's course: three short levels (juegos y canastas, el pozo, cortar y contar), each
 * ending in a practice game against a bot. Every answer a rule decides is worked out by
 * `rules.ts`, so a lesson can't contradict the game (`course.test.ts` checks each one).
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
import { bonus, canTake, cards, minimum, problem, redThrees, total } from "./rules";
import type { CanastaCreate, Card } from "./types";

const yourHand = l("Tu mano", "Your hand");
const onTop = l("Arriba del pozo", "On top of the pozo");
const yourJuegos = l("Tus juegos", "Your juegos");

type Row = { caption?: Text; cards?: Card[]; melds?: Card[][] };
const draw = (...rows: Row[]): Drawn => ({ component: Figure, props: { rows } });
const row = (codes: string, caption?: Text) => draw({ caption, cards: cards(codes) });
const options = (all: { cards: Card[]; name: Text }[]) =>
  all.map((x) => ({ text: x.name, figure: draw({ cards: x.cards }) }));

/** The learner against a fácil bot, mano a mano to 1500, with hints. */
const practice: TablePractice = {
  path: "/api/canasta",
  body: ({ name, character }): CanastaCreate => ({
    format: "mano_a_mano",
    target: 1500,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

// --- level 1: juegos y canastas --------------------------------------------------------------

const worth = cards("* 2c Ap Kd 6t");
const tries = [
  { number: 7, cards: cards("7p 7c 7d"), name: l("Tres sietes", "Three sevens") },
  { number: 9, cards: cards("8p 9p 10p"), name: l("8, 9 y 10", "8, 9 and 10") },
  { number: 12, cards: cards("Qc * 2t"), name: l("Q y dos comodines", "Q and two comodines") },
];
const canastas = [
  { cards: cards("Kp Kc Kd Kt Kp Kc Kd"), name: l("Siete reyes", "Seven kings") },
  {
    cards: cards("8p 8c 8d 8t 8p 2c *"),
    name: l("Cinco ochos y dos comodines", "Five eights and two comodines"),
  },
];
const openers = [
  { cards: cards("5p 5c 5d"), name: l("Tres cincos", "Three fives") },
  { cards: cards("Qp Qd 2c"), name: l("Q, Q y un dos", "Q, Q and a two") },
  { cards: cards("Ap Ad 2t"), name: l("A, A y un dos", "A, A and a two") },
];

// --- level 2: el pozo --------------------------------------------------------------------------

const yesNo = [
  { text: l("Sí", "Yes"), can: true },
  { text: l("No", "No"), can: false },
];
const pozo = (top: string, hand: string) =>
  draw({ caption: onTop, cards: cards(top) }, { caption: yourHand, cards: cards(hand) });
const free = { top: "9d", hand: "9p 2c Kt Kd 5p" };
const closed = { top: "Jd", hand: "Jp 2c * 8t 8d" };
const twins = { top: "10t", hand: "10p 10c Ad 6p" };
const can = (x: { top: string; hand: string }, state: { frozen?: boolean; meld?: boolean }) =>
  answer(yesNo, (o) => o.can === canTake(cards(x.top)[0], cards(x.hand), state));
const throws = [
  { cards: cards("Qd"), name: l("La Q", "The Q") },
  { cards: cards("3p"), name: l("El tres negro", "The black three") },
  { cards: cards("6c"), name: l("El 6", "The 6") },
];
const rivalHand = cards("Qp Qc 6p 6t");

// --- level 3: cortar y contar --------------------------------------------------------------------

const done = [cards("Kp Kc Kd Kt Kp 2d *"), cards("6p 6c 6d")];
const held = cards("Ap 9c");
const cutting = 100;
const mano = done.reduce((n, m) => n + total(m) + bonus(m), 0) + cutting - total(held);
const sides = [
  { melds: [cards("5p 5c 5d 5t")], text: l("Un juego de cuatro", "A juego of four") },
  { melds: [cards("9p 9c 9d 9t 9p 9c 2d")], text: l("Una canasta sucia", "A canasta sucia") },
  { melds: [cards("Ap Ac Ad"), cards("Jp Jc Jd Jt")], text: l("Dos juegos", "Two juegos") },
];

export const CANASTA_COURSE: Course = {
  game: "canasta",
  base: "/canasta",
  name: "Canasta",
  intro: l(
    "Tres niveles cortos: los juegos y las canastas, el pozo, y cómo se corta y se cuenta. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: juegos and canastas, the pozo, and how to cut and count. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "juegos",
      title: l("Juegos y canastas", "Juegos and canastas"),
      summary: l(
        "Qué se junta, cuánto vale y con cuánto se abre.",
        "What you gather, what it is worth and what it takes to open.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Juntar iguales", "Gathering equals"),
          body: l(
            "Se juega con dos barajas inglesas y cuatro jokers. Se juntan cartas del **mismo número**, sin importar el palo: tres o más son un **juego**. Los jokers y los doses son **comodines** y valen por cualquiera.",
            "It is played with two English decks and four jokers. You gather cards of the **same number**, whatever the suit: three or more are a **juego**. Jokers and twos are **comodines** and stand for any card.",
          ),
          figure: draw({ melds: [cards("7p 7c 7d 7t"), cards("Qc Qd *")] }),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál de estos es un juego?", "Which of these is a juego?"),
          options: options(tries),
          answer: answer(tries, (x) => problem(x.number, x.cards) === null),
          explain: l(
            "No hay escaleras. Y un juego lleva al menos **dos cartas naturales** y tres comodines como mucho: con una sola Q no alcanza.",
            "There are no runs. And a juego takes at least **two natural cards** and three comodines at most: a single Q isn't enough.",
          ),
        },
        {
          kind: "info",
          title: l("Canasta", "Canasta"),
          body: l(
            "Un juego de **siete cartas** es una canasta. Sin comodines es **limpia** y vale 500; con alguno es **sucia** y vale 300.",
            "A juego of **seven cards** is a canasta. Without comodines it is **limpia** (clean) and worth 500; with any it is **sucia** (dirty) and worth 300.",
          ),
          figure: draw({ melds: canastas.map((x) => x.cards) }),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál vale 500?", "Which one is worth 500?"),
          options: options(canastas),
          answer: answer(canastas, (x) => bonus(x.cards) === 500),
          explain: l(
            "La que no tiene comodines. Si a una limpia le agregás un comodín, pasa a ser sucia.",
            "The one without comodines. Add a comodín to a clean one and it becomes dirty.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "El joker vale 50; el dos y el as, 20; del 8 al rey, 10; del 4 al 7, 5. ¿Cuánto suman estas?",
            "A joker is worth 50; a two or an ace, 20; 8 to king, 10; 4 to 7, 5. What do these add up to?",
          ),
          figure: draw({ cards: worth }),
          answer: total(worth),
          explain: l("50 + 20 + 20 + 10 + 5 = 105.", "50 + 20 + 20 + 10 + 5 = 105."),
        },
        {
          kind: "choice",
          prompt: l(
            "Lo primero que baja tu bando tiene que sumar 50 puntos (después de 1500 anotados, 90; de 3000, 120). ¿Con cuál abrís?",
            "The first thing your side lays down has to add up to 50 points (90 once you have 1500, 120 from 3000). Which one opens?",
          ),
          options: options(openers),
          answer: answer(openers, (x) => total(x.cards) >= minimum(0)),
          explain: l(
            "20 + 20 + 20 = 60. Las otras suman 15 y 40. También se puede abrir con varios juegos a la vez.",
            "20 + 20 + 20 = 60. The others add up to 15 and 40. You can also open with several juegos at once.",
          ),
        },
        {
          kind: "info",
          title: l("Tu turno", "Your turn"),
          body: l(
            "Robás del mazo, bajás lo que quieras y **tirás** una carta. Tocá las cartas de tu mano para elegirlas y después **Bajar**. Si no llegás a los puntos para abrir, el juego queda **apartado** en la mesa hasta que sumes más.",
            "You draw from the mazo, lay down what you like and **throw** a card. Tap the cards in your hand to pick them, then **Lay down**. If you don't have the points to open yet, the juego is **set aside** on the table until you add more.",
          ),
        },
      ],
    },
    {
      id: "pozo",
      title: l("El pozo", "The pozo"),
      summary: l(
        "Cuándo se levanta, cuándo está congelado y cómo taparlo.",
        "When to take it, when it is frozen and how to block it.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Levantar el pozo", "Taking the pozo"),
          body: l(
            "En lugar de robar, podés levantar **todo** el pozo si usás en el momento la carta de arriba: con **dos iguales** de tu mano, con **una igual y un comodín**, o agregándola a un juego tuyo.",
            "Instead of drawing, you may take the **whole** pozo if you use its top card right away: with **two equal cards** from your hand, with **one equal card and a comodín**, or by adding it to a juego of yours.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Tu bando ya abrió y el pozo no está congelado. ¿Lo podés levantar?",
            "Your side has opened and the pozo isn't frozen. Can you take it?",
          ),
          figure: pozo(free.top, free.hand),
          options: yesNo.map(({ text }) => ({ text })),
          answer: can(free, {}),
          explain: l(
            "Sí: el 9 de arriba con tu 9 y el dos, que es comodín, forman un juego.",
            "Yes: the 9 on top with your 9 and the two, a comodín, make a juego.",
          ),
        },
        {
          kind: "info",
          title: l("Congelado", "Frozen"),
          body: l(
            "Si alguien tira un **comodín**, el pozo queda **congelado** hasta que alguien lo levante: hacen falta dos iguales de tu mano, sin comodines. Para el bando que **todavía no abrió**, siempre está congelado.",
            "If someone throws a **comodín**, the pozo is **frozen** until somebody takes it: it needs two equal cards from your hand, no comodines. For a side that **hasn't opened yet**, it is always frozen.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "El pozo está congelado. ¿Lo podés levantar?",
            "The pozo is frozen. Can you take it?",
          ),
          figure: pozo(closed.top, closed.hand),
          options: yesNo.map(({ text }) => ({ text })),
          answer: can(closed, { frozen: true }),
          explain: l(
            "No: tenés una sola J, y los comodines no sirven para un pozo congelado.",
            "No: you have a single J, and comodines are no use for a frozen pozo.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Sigue congelado, con otra carta arriba. ¿Y ahora?",
            "Still frozen, with another card on top. And now?",
          ),
          figure: pozo(twins.top, twins.hand),
          options: yesNo.map(({ text }) => ({ text })),
          answer: can(twins, { frozen: true }),
          explain: l(
            "Sí, con tus dos dieces. Por eso conviene **guardar pares**.",
            "Yes, with your two tens. That is why **keeping pairs** pays.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Viste que el rival levantó estas cartas. ¿Qué le tirás para que no levante el pozo?",
            "You saw the rival pick these cards up. What do you throw so that they can't take the pozo?",
          ),
          figure: draw({ caption: l("El rival tiene", "The rival holds"), cards: rivalHand }),
          options: options(throws),
          answer: answer(throws, (x) => !canTake(x.cards[0], rivalHand)),
          explain: l(
            "Sobre un **tres negro** nadie puede levantar. Dura un turno, así que guardalo para cuando el pozo sea grande.",
            "Nobody can take a pozo with a **black three** on top. It lasts one turn, so keep it for a big pozo.",
          ),
        },
      ],
    },
    {
      id: "cortar",
      title: l("Cortar y contar", "Cutting and counting"),
      summary: l(
        "Cómo termina la mano y cuánto suma cada bando.",
        "How the mano ends and what each side scores.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Cortar", "Cutting"),
          body: l(
            "La mano termina cuando alguien se queda **sin cartas**. Para cortar, su bando tiene que tener una **canasta** (dos, si se juega mano a mano). En parejas le podés preguntar a tu compañero «¿puedo cortar?», y hay que hacerle caso.",
            "The mano ends when somebody runs **out of cards**. To cut, their side needs a **canasta** (two, mano a mano). In parejas you may ask your partner “may I cut?”, and you have to do as they say.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Juegan en parejas. ¿Con cuál de estas mesas podés cortar?",
            "You play in parejas. With which of these tables can you cut?",
          ),
          options: sides.map((x) => ({ text: x.text, figure: draw({ melds: x.melds }) })),
          answer: answer(sides, (x) => x.melds.some((m) => bonus(m) > 0)),
          explain: l(
            "Hace falta un juego de siete o más. Que sea sucia no importa.",
            "It takes a juego of seven or more. A dirty one will do.",
          ),
        },
        {
          kind: "info",
          title: l("Los treses rojos", "The red threes"),
          body: l(
            "Se ponen solos en la mesa y valen **100** cada uno; los cuatro juntos, **800**. Pero si tu bando no bajó ningún juego, **se restan**.",
            "They go on the table by themselves and are worth **100** each; all four together, **800**. But if your side laid no juego down, they are **taken away**.",
          ),
          figure: row("3c 3d"),
        },
        {
          kind: "number",
          prompt: l(
            "El rival cortó. Tu bando tenía dos treses rojos y no había abierto. ¿Cuántos puntos te **sacan** por ellos?",
            "The rival cut. Your side had two red threes and hadn't opened. How many points do they **cost** you?",
          ),
          figure: row("3c 3d"),
          answer: -redThrees(2, false),
          explain: l(
            "100 por cada uno. Por eso, con treses rojos conviene abrir pronto.",
            "100 for each. That is why red threes are a reason to open early.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Tu compañero cortó (100). A vos te quedaron dos cartas. ¿Cuánto suma tu bando en la mano?",
            "Your partner cut (100). You were left with two cards. What does your side score in the mano?",
          ),
          figure: draw(
            { caption: yourJuegos, melds: done },
            { caption: l("Te quedaron", "You were left with"), cards: held },
          ),
          answer: mano,
          explain: l(
            "Canasta sucia, 300; las cartas bajadas, 120 + 15; el corte, 100. Se restan las de la mano: 20 + 10. Total, 505.",
            "Canasta sucia, 300; the cards laid down, 120 + 15; the cut, 100. Take away the ones in hand: 20 + 10. That makes 505.",
          ),
        },
        {
          kind: "info",
          title: l("Cuándo cortar", "When to cut"),
          body: l(
            "Cortar temprano deja a los rivales con la mano llena, que **les resta**. Pero si a tu compañero le quedan muchas cartas, también restan para ustedes: a veces conviene esperar otra canasta.",
            "Cutting early leaves the rivals with a full hand, which **counts against them**. But your partner's cards count against you too: sometimes another canasta is worth the wait.",
          ),
        },
      ],
    },
  ],
};
