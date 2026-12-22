/**
 * Casita robada's course: three short levels (llevarse cartas, robar, cuidar la casita), each
 * ending in a practice game against a bot. Every answer a rule decides is worked out by
 * `rules.ts`, so a lesson can't contradict the game (`course.test.ts` checks each one).
 */
import { answer, cards, l, type Course, type Practice } from "$lib/learn/course";
import { gain, matches, takes, unseen } from "./rules";
import type { CasitaCreate } from "./types";

const onTable = l("En la mesa", "On the table");
const yourHand = l("Tu mano", "Your hand");
const yours = (n: number) => l(`Tu casita (${n} cartas)`, `Your casita (${n} cards)`);
const theirs = (n: number) =>
  l(`La casita del rival (${n} cartas)`, `The rival's casita (${n} cards)`);

/** One human (the learner) against a fácil bot, one mano, with hints. */
const practice: Practice = {
  path: "/api/casita",
  body: ({ name, character }): CasitaCreate => ({
    game: "casita",
    target: 1,
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
    ],
  }),
};

// --- level 1: llevarse cartas ------------------------------------------------------------

const t1 = cards("5o 12c 3b 1e");
const h1 = cards("7e 12b 6o");
const t2 = cards("7e 4b 7b 2c");
const p2 = cards("7o")[0];
const t3 = cards("6o 11c 2e");
const h3 = cards("4o 5c 1b");
const h4 = cards("4o 11e 1b");

// --- level 2: robar ----------------------------------------------------------------------

const top1 = cards("11c")[0];
const h5 = cards("1o 6c 11b");
const mine6 = 5;
const theirs6 = 8;
const top7 = cards("4e")[0];
const under7 = cards("7o 7c")[0];
const p7 = cards("7b")[0];
const p8 = cards("5b")[0];
const t8 = cards("5o 10c 2e");
const top8 = cards("5c")[0];
const own8 = cards("5e")[0];
const deeds8 = [
  { text: l("Levantar el 5 de la mesa", "Take the 5 on the table"), n: gain.levantar(p8, t8) },
  { text: l("Robar la casita del rival", "Steal the rival's casita"), n: gain.robar(p8, top8, 9) },
  { text: l("Agregarlo a tu casita", "Add it to your casita"), n: gain.agregar(p8, own8) },
];
const end9 = { mine: 17, left: cards("3o 10b 6e") };

// --- level 3: cuidar la casita -----------------------------------------------------------

const seen10 = cards("6o 6c 2b 6e 11o");
const p10 = cards("6b")[0];
const t11 = cards("3o 12e");
const h11 = cards("3b 12o");
const seen11 = [...t11, ...h11, ...cards("3c 3e 1o 7c")];
const h12 = cards("2o 10e 5c");
const seen12 = [...h12, ...cards("10o 10c 10b 2c 7e")];
const p13 = cards("4o")[0];
const t13 = cards("4c 4b 1e");
const deeds13 = [
  { text: l("Levantar los dos 4", "Take both 4s"), n: gain.levantar(p13, t13) },
  {
    text: l("Robar una casita de 2 cartas", "Steal a casita of 2 cards"),
    n: gain.robar(p13, cards("4e")[0], 2),
  },
];
const best = (deeds: { n: number }[]) => Math.max(...deeds.map((d) => d.n));

export const CASITA_COURSE: Course = {
  game: "casita",
  base: "/casita",
  name: "Casita robada",
  intro: l(
    "Tres niveles cortos: llevarte cartas, robar casitas y cuidar la tuya. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: taking cards, stealing casitas and guarding your own. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "llevarse-cartas",
      title: l("Llevarse cartas", "Taking cards"),
      summary: l(
        "Igual con igual: qué levanta cada carta y cuándo se tira.",
        "Like with like: what each card takes, and when you leave one.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Juntar más cartas", "Gather the most cards"),
          body: l(
            "Tenés tres cartas en la mano y hay cuatro en la mesa. En tu turno jugás una: si en la mesa hay otra **del mismo número**, te llevás las dos. El palo no importa. Gana el que junta más cartas.",
            "You hold three cards and there are four on the table. On your turn you play one: if there is another **of the same number** on the table, you take both. The suit doesn't matter. Whoever gathers the most cards wins.",
          ),
          rows: [{ cards: cards("12c 12b") }],
        },
        {
          kind: "choice",
          prompt: l(
            "¿Con qué carta de tu mano te llevás algo?",
            "Which card of your hand takes something?",
          ),
          rows: [
            { caption: onTable, cards: t1 },
            { caption: yourHand, cards: h1 },
          ],
          options: h1.map((c) => ({ cards: [c] })),
          answer: answer(h1, (c) => takes(c, t1).length > 0),
          explain: l(
            "El rey de bastos se lleva el rey de copas. No hay ningún 7 ni ningún 6 en la mesa.",
            "The rey de bastos takes the rey de copas. There is no 7 and no 6 on the table.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Jugás el **7 de oros**. ¿Cuántas cartas van a tu casita?",
            "You play the **7 de oros**. How many cards go to your casita?",
          ),
          rows: [{ caption: onTable, cards: t2 }],
          answer: gain.levantar(p2, t2),
          explain: l(
            "Una carta se lleva **todas** las de su número: los dos 7 de la mesa y el que jugaste, 3.",
            "A card takes **every** card of its number: both 7s on the table and the one you played, 3.",
          ),
        },
        {
          kind: "info",
          title: l("Si no hay nada para llevarte", "When there is nothing to take"),
          body: l(
            "Si ninguna de tus cartas sirve, **tirás** una: queda boca arriba en la mesa y otro se la puede llevar. Si alguna sirve, tenés que usarla.",
            "If none of your cards is any use, you **leave** one: it stays face up on the table and someone else can take it. If one of them is, you have to use it.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Qué podés hacer con esta mano?", "What can you do with this hand?"),
          rows: [
            { caption: onTable, cards: t3 },
            { caption: yourHand, cards: h3 },
          ],
          options: [
            { text: l("Tirar una carta", "Leave a card") },
            { text: l("Llevarme algo", "Take something") },
          ],
          answer: h3.some((c) => takes(c, t3).length) ? 1 : 0,
          explain: l(
            "No tenés ningún 6, ningún caballo ni ningún 2: tirás la que quieras.",
            "You have no 6, no caballo and no 2: leave whichever you like.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Misma mesa, otra mano. ¿Qué carta tenés que jugar?",
            "The same table, another hand. Which card do you have to play?",
          ),
          rows: [{ caption: onTable, cards: t3 }],
          options: h4.map((c) => ({ cards: [c] })),
          answer: answer(h4, (c) => takes(c, t3).length > 0),
          explain: l(
            "El caballo se lleva el caballo. Como podés llevarte algo, no podés tirar otra carta.",
            "The caballo takes the caballo. Since you can take something, you can't leave another card.",
          ),
        },
      ],
    },
    {
      id: "robar",
      title: l("Robar la casita", "Stealing the casita"),
      summary: l(
        "La carta de arriba, cómo se roba y cómo termina la mano.",
        "The top card, how to steal and how the mano ends.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Tu casita está a la vista", "Your casita is in plain sight"),
          body: l(
            "Lo que te llevás se apila boca arriba: esa es tu **casita**, y arriba queda la carta que jugaste. Si un rival tiene otra de ese número, **se lleva la casita entera**. Vos podés hacer lo mismo con la suya.",
            "What you take piles up face up: that is your **casita**, with the card you played on top. If a rival has another of that number, they **take the whole casita**. You can do the same with theirs.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Con qué carta le robás la casita?", "Which card steals the casita?"),
          rows: [
            { caption: theirs(6), cards: [top1] },
            { caption: yourHand, cards: h5 },
          ],
          options: h5.map((c) => ({ cards: [c] })),
          answer: answer(h5, (c) => matches(c, top1)),
          explain: l(
            "Arriba hay un caballo: la robás con tu caballo.",
            "There is a caballo on top: your caballo steals it.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Tu casita tiene ${mine6} cartas y robás una de ${theirs6}. ¿Cuántas tenés ahora?`,
            `Your casita has ${mine6} cards and you steal one of ${theirs6}. How many do you have now?`,
          ),
          answer: mine6 + theirs6 + 1,
          explain: l(
            "5 tuyas, 8 robadas y la carta con la que robaste: 14. El rival se queda sin casita.",
            "Your 5, the 8 you stole and the card you stole them with: 14. The rival is left with no casita.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Viste que el rival se llevó dos 7, y después esto. Tenés el **7 de bastos**. ¿Le robás?",
            "You saw the rival take two 7s, and then this. You hold the **7 de bastos**. Can you steal?",
          ),
          rows: [{ caption: theirs(4), cards: [top7] }],
          options: [{ text: l("Sí", "Yes") }, { text: l("No", "No") }],
          answer: matches(p7, top7) ? 0 : 1,
          explain: l(
            `Solo cuenta la carta **de arriba**, y es un ${top7.number}. Los ${under7.number} quedaron abajo.`,
            `Only the **top** card counts, and it is a ${top7.number}. The ${under7.number}s are underneath.`,
          ),
        },
        {
          kind: "info",
          title: l("Agregar a la tuya", "Adding to your own"),
          body: l(
            "Si tenés una carta igual a la de arriba de **tu** casita, la podés poner encima: es una carta más, y una menos con la que te la pueden robar.",
            "If you have a card that matches the top of **your** casita, you can put it on: it is one more card, and one fewer that could steal it.",
          ),
          rows: [{ caption: yours(6), cards: cards("2o 2b") }],
        },
        {
          kind: "choice",
          prompt: l(
            "Jugás el **5 de bastos**, que sirve para tres cosas. ¿Cuál te conviene más?",
            "You play the **5 de bastos**, which is good for three things. Which one pays the most?",
          ),
          rows: [
            { caption: onTable, cards: t8 },
            { caption: theirs(9), cards: [top8] },
            { caption: yours(3), cards: [own8] },
          ],
          options: deeds8.map(({ text }) => ({ text })),
          answer: answer(deeds8, (d) => d.n === best(deeds8)),
          explain: l(
            "Una carta hace **una sola cosa**. Robar te da 9 cartas y se las saca al rival; las otras te dan una o dos.",
            "A card does **only one thing**. Stealing gives you 9 cards and takes them from the rival; the others give you one or two.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Se acabó el mazo. Fuiste el último en llevarte algo, tenés ${end9.mine} cartas y en la mesa quedaron estas. ¿Con cuántas terminás?`,
            `The mazo has run out. You were the last to take something, you have ${end9.mine} cards and these were left on the table. How many do you end with?`,
          ),
          rows: [{ caption: onTable, cards: end9.left }],
          answer: end9.mine + end9.left.length,
          explain: l(
            "Lo que queda en la mesa es del **último que levantó o robó**: 17 + 3 = 20.",
            "What is left on the table goes to **the last player who took or stole**: 17 + 3 = 20.",
          ),
        },
      ],
    },
    {
      id: "cuidar-la-casita",
      title: l("Cuidar la casita", "Guarding the casita"),
      summary: l(
        "Contar las que salieron para que no te roben.",
        "Counting what went by, so nobody steals yours.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Hay cuatro de cada número", "There are four of each number"),
          body: l(
            "De cada número hay **cuatro** cartas. Si ya viste tres y la otra es la de arriba de tu casita, nadie te la puede robar.",
            "There are **four** cards of each number. If you have seen three and the other one is on top of your casita, nobody can steal it.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "Ya salieron estas cartas y vos tenés el **6 de bastos**. ¿Cuántos 6 pueden tener los demás?",
            "These cards have gone by and you hold the **6 de bastos**. How many 6s can the others have?",
          ),
          rows: [{ cards: seen10 }],
          answer: unseen(p10, [...seen10, p10]),
          explain: l(
            "Salieron tres 6 y el cuarto lo tenés vos: ninguno. Una casita con ese 6 arriba está segura.",
            "Three 6s went by and you have the fourth: none. A casita with that 6 on top is safe.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Las dos cartas se llevan una. Ya viste pasar el 3 de copas y el 3 de espadas. ¿Con cuál te quedás más tranquilo?",
            "Both cards take one. You have seen the 3 de copas and the 3 de espadas go by. Which is the safer play?",
          ),
          rows: [{ caption: onTable, cards: t11 }],
          options: h11.map((c) => ({ cards: [c] })),
          answer: answer(h11, (c) => unseen(c, seen11) === 0),
          explain: l(
            "Con el 3 no queda ningún otro 3 para robarte. De los reyes faltan dos, y los puede tener el rival.",
            "With the 3 there is no other 3 left to rob you with. Two reyes are still out, and the rival may have them.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Tenés que tirar una. Ya salieron las otras tres sotas. ¿Cuál no le sirve a nadie?",
            "You have to leave one. The other three sotas have gone by. Which one is no use to anybody?",
          ),
          rows: [{ caption: yourHand, cards: h12 }],
          options: h12.map((c) => ({ cards: [c] })),
          answer: answer(h12, (c) => unseen(c, seen12) === 0),
          explain: l(
            "Nadie tiene otra sota, así que esa carta se queda en la mesa hasta el final. El 2 y el 5 se los pueden llevar.",
            "Nobody has another sota, so that card stays on the table until the end. The 2 and the 5 can be taken.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Contra un solo rival, jugás el **4 de oros**. ¿Qué te deja más arriba?",
            "Against a single rival, you play the **4 de oros**. What puts you further ahead?",
          ),
          options: deeds13.map(({ text }) => ({ text })),
          answer: answer(deeds13, (d) => d.n === best(deeds13)),
          explain: l(
            "Con los dos 4 sumás 3 cartas. Robando también sumás 3, pero además el rival **pierde 2**.",
            "Taking both 4s adds 3 cards. Stealing also adds 3, and the rival **loses 2** as well.",
          ),
        },
        {
          kind: "info",
          title: l("El final", "The end"),
          body: l(
            "En el último reparto las casitas son grandes, y un robo da vuelta la mano sin tiempo para la revancha. Si podés elegir, dejá arriba de la tuya un número que ya salió, y mirá siempre qué muestra la del rival.",
            "In the last deal the casitas are big, and one theft turns the mano around with no time to steal it back. If you can choose, leave a number that has already gone by on top of yours, and always watch what the rival's shows.",
          ),
        },
      ],
    },
  ],
};
