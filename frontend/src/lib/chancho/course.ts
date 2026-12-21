/**
 * Chancho va's course: two short levels (cuatro iguales, la mano), each ending in a practice
 * game against bots. Every answer a rule decides is worked out by `rules.ts`, so a lesson
 * can't contradict the game (`course.test.ts` checks each one).
 */
import { answer, cards, l, type Course, type Practice } from "$lib/learn/course";
import { deckSize, fourOf, goodPass, letterFor, lettersLeft, WORD } from "./rules";
import type { ChanchoCreate } from "./types";

const yourHand = l("Tu mano", "Your hand");

/** The learner against three fácil bots, with hints. */
const practice: Practice = {
  path: "/api/chancho",
  body: ({ name, character }): ChanchoCreate => ({
    speed: "normal",
    assisted: true,
    eliminacion: false,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "facil" },
      { kind: "bot", level: "facil" },
      { kind: "bot", level: "facil" },
    ],
  }),
};

// --- level 1: cuatro iguales -------------------------------------------------------------

const hands1 = [cards("3o 3c 3e 5b"), cards("2o 2c 2e 2b"), cards("1o 4c 1e 4b")];
const hand2 = cards("6o 6c 6e 2b");
const pass2 = cards("6o 2b");
const hand3 = cards("4o 4c 1e 5b");
const pass3 = cards("4c 1e");

// --- level 2: la mano ----------------------------------------------------------------------

const race = ["Ana", "Beto", "Vos", "Caro"];
const times = [0, 800, 520, null];
const times2 = [0, 610, 1300, 940];
const letters = 4; // CHAN
const seatsOf = (names: string[]) => names.map((_, i) => i);

export const CHANCHO_COURSE: Course = {
  game: "chancho",
  base: "/chancho",
  name: "Chancho va",
  intro: l(
    "Dos niveles cortos: juntar cuatro iguales y ganarle a la mano. Cada uno termina con una partida de práctica contra bots.",
    "Two short levels: gathering four of a kind and beating everyone to the table. Each one ends with a practice game against bots.",
  ),
  levels: [
    {
      id: "cuatro-iguales",
      title: l("Cuatro iguales", "Four of a kind"),
      summary: l(
        "El mazo, el pase a la izquierda y qué carta pasar.",
        "The deck, passing to the left and which card to pass.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("El mazo", "The deck"),
          body: l(
            "Por cada jugador entra **un número con sus cuatro palos**: con cuatro jugadores, los unos, los doses, los treses y los cuatros. Cada uno recibe **cuatro cartas**.",
            "Each player brings **one number in its four suits** into the deck: with four players, the unos, doses, treses and cuatros. Everyone gets **four cards**.",
          ),
          rows: [{ cards: cards("1o 2c 3e 4b") }],
        },
        {
          kind: "number",
          prompt: l(
            "Juegan cinco. ¿Cuántas cartas hay en el mazo?",
            "Five play. How many cards are in the deck?",
          ),
          answer: deckSize(5),
          explain: l(
            "Cinco números con sus cuatro palos: 5 × 4 = 20 cartas, cuatro para cada uno.",
            "Five numbers in four suits: 5 × 4 = 20 cards, four for each player.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Qué mano es **chancho**?", "Which hand is **chancho**?"),
          options: hands1.map((h) => ({ cards: h })),
          answer: answer(hands1, (h) => fourOf(h) !== null),
          explain: l(
            "Chancho son las cuatro cartas de un mismo número: los cuatro doses. Con eso ponés la mano en la mesa.",
            "Chancho is the four cards of one number: the four doses. With them you put your hand on the table.",
          ),
        },
        {
          kind: "info",
          title: l("El pase", "The pass"),
          body: l(
            "Todos eligen a la vez una carta sin mostrarla. Cuando eligieron todos, cada uno pasa la suya **al de la izquierda** y levanta la que le pasó el de la derecha. Así hasta que alguien junte cuatro iguales.",
            "Everyone picks a card at the same time without showing it. Once all have picked, each passes theirs **to the left** and picks up the one passed from the right. On and on, until someone gathers four of a kind.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Tenés tres seises. ¿Qué carta pasás?",
            "You hold three seises. Which card do you pass?",
          ),
          rows: [{ caption: yourHand, cards: hand2 }],
          options: pass2.map((c) => ({ cards: [c] })),
          answer: answer(pass2, (c) => goodPass(hand2, c)),
          explain: l(
            "Juntás el número que más tenés: los seises. Pasás la carta que no te sirve, el 2, y esperás que te llegue el cuarto seis.",
            "Collect the number you hold most of: the seises. Pass the card that doesn't help, the 2, and wait for the fourth seis.",
          ),
        },
        {
          kind: "choice",
          prompt: l("¿Y con esta mano?", "And with this hand?"),
          rows: [{ caption: yourHand, cards: hand3 }],
          options: pass3.map((c) => ({ cards: [c] })),
          answer: answer(pass3, (c) => goodPass(hand3, c)),
          explain: l(
            "Tenés dos cuatros: esos se quedan. Pasás una de las sueltas, el 1 o el 5.",
            "You hold two cuatros: they stay. Pass one of the loose cards, the 1 or the 5.",
          ),
        },
      ],
    },
    {
      id: "la-mano",
      title: l("La mano", "The hand"),
      summary: l(
        "Poner la mano rápido, la mano en falso y las letras.",
        "Putting your hand down fast, the mano en falso and the letters.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("¡Chancho!", "¡Chancho!"),
          body: l(
            "El que junta cuatro iguales pone la mano en la mesa. En cuanto la ves, **ponés la tuya**, aunque no tengas nada: el último en ponerla se lleva una letra. En la app, el botón de la mano o la barra espaciadora.",
            "Whoever gathers four of a kind puts their hand on the table. As soon as you see it, **put yours down**, even with nothing: the last hand down takes a letter. In the app, the hand button or the space bar.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Ana puso la mano. Beto tardó 0,8 s, vos 0,52 s y Caro no la puso en 5 segundos. ¿Quién se lleva la letra?",
            "Ana put her hand down. Beto took 0.8 s, you 0.52 s and Caro didn't within 5 seconds. Who takes the letter?",
          ),
          options: race.map((name) => ({ text: l(name, name) })),
          answer: answer(seatsOf(race), (i) => letterFor(times).includes(i)),
          explain: l(
            "El que no pone la mano a tiempo se lleva la letra. Si todos la ponen, se la lleva el último.",
            "Whoever doesn't put their hand down in time takes the letter. If everyone does, the last one takes it.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Ahora todos la pusieron: Beto a los 0,61 s, vos a los 1,3 s y Caro a los 0,94 s. ¿Quién se lleva la letra?",
            "Now everyone did: Beto at 0.61 s, you at 1.3 s and Caro at 0.94 s. Who takes the letter?",
          ),
          options: race.map((name) => ({ text: l(name, name) })),
          answer: answer(seatsOf(race), (i) => letterFor(times2).includes(i)),
          explain: l("Fuiste el último: la letra es tuya.", "You were last: the letter is yours."),
        },
        {
          kind: "info",
          title: l("La mano en falso", "The mano en falso"),
          body: l(
            "Si ponés la mano **primero sin tener cuatro iguales**, es una mano en falso: te llevás una letra y se reparte de nuevo. No te apures antes de tiempo.",
            "If you put your hand down **first without four of a kind**, it's a mano en falso: you take a letter and the cards are dealt again. Don't jump the gun.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            `Tenés ${WORD.slice(0, letters)}. ¿Cuántas letras más te faltan para ser el chancho?`,
            `You have ${WORD.slice(0, letters)}. How many more letters until you are the chancho?`,
          ),
          answer: lettersLeft(letters),
          explain: l(
            "La palabra es CHANCHO, siete letras: te faltan C, H y O. El que la completa pierde.",
            "The word is CHANCHO, seven letters: C, H and O are left. Whoever completes it loses.",
          ),
        },
      ],
    },
  ],
};
