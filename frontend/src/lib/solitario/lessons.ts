/**
 * The solitario's lessons: each level is a real deal on the real table, and a few things to do in
 * it, in order. What to do is a rule and a question to the engine ("does this move do it?"),
 * never a card or a place by name, so a lesson can't contradict the game or how the table looks:
 * `coach.ts` finds the cards in the position being played. `lessons.test.ts` plays each one.
 */
import { l, type LearnPath, type Text } from "$lib/learn/course";
import {
  apply,
  isWon,
  taken,
  TOP_VALUE,
  valueOf,
  type Move,
  type Options,
  type State,
} from "./game";

export interface Task {
  id: string;
  /** The rule, and what to do. Nothing about where things are on the screen. */
  ask: Text;
  /** Whether this legal move does it. */
  by: (state: State, move: Move) => boolean;
  /** Hints are part of it: asking for one costs no star. */
  free?: boolean;
}

export interface Lesson {
  id: string;
  title: Text;
  summary: Text;
  options: Options;
  /** The deal, chosen so that each task comes up soon (`lessons.test.ts` says how soon). */
  seed: number;
  tasks: Task[];
}

type CardMove = Extract<Move, { kind: "move" }>;
const isMove = (move: Move): move is CardMove => move.kind === "move";
const toColumn = (state: State, move: Move, empty: boolean): move is CardMove =>
  isMove(move) &&
  move.target.to === "column" &&
  (state.columns[move.target.column].cards.length === 0) === empty;
const toPile = (move: Move): move is CardMove => isMove(move) && move.target.to === "pile";
const first = (state: State, move: CardMove) => taken(state, move.source)[0];

/** How many face-down cards the column a move uncovers had; 0 if it turns none over (S3.3). */
function uncovers(move: Move, state: State): number {
  if (!isMove(move) || move.source.from !== "column") return 0;
  const { down } = state.columns[move.source.column];
  return move.source.index === down ? down : 0;
}

/** The most face-down cards a column that some move can uncover has. */
const deepest = (state: State) =>
  Math.max(
    0,
    ...state.columns.map(({ down }, column) =>
      down &&
      state.columns.some(
        (_, to) =>
          apply(state, {
            kind: "move",
            source: { from: "column", column, index: down },
            target: { to: "column", column: to },
          }) !== null,
      )
        ? down
        : 0,
    ),
  );

interface LessonPath extends LearnPath {
  levels: Lesson[];
}

export const SOLITARIO_LESSONS: LessonPath = {
  game: "solitario",
  base: "/solitario",
  name: "Solitario",
  intro: l(
    "Tres partidas de verdad, con alguien que te va diciendo qué buscar.",
    "Three real games, with someone telling you what to look for.",
  ),
  levels: [
    {
      id: "columnas",
      title: l("Las columnas", "The columns"),
      summary: l(
        "Bajar de a uno, siempre sobre otro palo.",
        "Going down one at a time, always onto another suit.",
      ),
      options: { draw: 1 },
      seed: 15,
      tasks: [
        {
          id: "otro-palo", // (S3.1)
          ask: l(
            "Una carta va sobre la que le sigue, si es de otro palo: un 6 sobre un 7. Buscá una que entre y tocala.",
            "A card goes on the next one up, if it is of another suit: a 6 on a 7. Find one that fits and tap it.",
          ),
          by: (s, m) => toColumn(s, m, false) && taken(s, m.source).length === 1,
        },
        {
          id: "destapar", // (S3.3)
          ask: l(
            "Si la carta que movés tapaba a otra, esa se da vuelta. Destapá una.",
            "If the card you move was covering another, that one is turned over. Uncover one.",
          ),
          by: (s, m) => uncovers(m, s) > 0,
        },
        {
          id: "escalera", // (S3.2)
          ask: l(
            "Las cartas que ya están en orden se mueven juntas. Tocá la primera de una escalera para llevarla entera.",
            "Cards that are already in order move together. Tap the first one of a run to take it whole.",
          ),
          by: (s, m) => toColumn(s, m, false) && taken(s, m.source).length > 1,
        },
        {
          id: "rey", // (S3.4)
          ask: l(
            "En una columna vacía solo entra un rey (12), solo o con su escalera. Poné uno.",
            "Only a rey (12) goes in an empty column, alone or with its run. Put one there.",
          ),
          by: (s, m) => toColumn(s, m, true) && valueOf(first(s, m)) === TOP_VALUE,
        },
      ],
    },
    {
      id: "pilas-y-mazo",
      title: l("Las pilas y el mazo", "The pilas and the mazo"),
      summary: l(
        "Subir cada palo desde el as, y sacar cartas del mazo.",
        "Taking each suit up from the as, and turning the mazo.",
      ),
      options: { draw: 1 },
      seed: 32,
      tasks: [
        {
          id: "as", // (S4.1)
          ask: l(
            "Ganás cuando cada palo está completo en su pila, y todas empiezan por el as. Subí uno.",
            "You win when each suit is complete in its pila, and they all start with the as. Take one up.",
          ),
          by: (s, m) => toPile(m) && valueOf(first(s, m)) === 0,
        },
        {
          id: "mazo", // (S5.1)
          ask: l(
            "El mazo te da más cartas: salen al pozo, y podés dar todas las vueltas que quieras. Tocalo.",
            "The mazo gives you more cards: they go to the pozo, and you can go round as often as you like. Tap it.",
          ),
          by: (_, m) => m.kind === "draw",
        },
        {
          id: "pozo", // (S5.2)
          ask: l(
            "La carta a la vista del pozo se juega como cualquier otra. Usala cuando entre en algún lado.",
            "The card on show in the pozo is played like any other. Use it when it fits somewhere.",
          ),
          by: (_, m) => isMove(m) && m.source.from === "waste",
        },
        {
          id: "sube", // (S4.1)
          ask: l(
            "Después del as, cada pila sube de a una y del mismo palo. Subí la que sigue en alguna.",
            "After the as, each pila goes up one card at a time in the same suit. Take the next one up.",
          ),
          by: (s, m) => toPile(m) && valueOf(first(s, m)) > 0,
        },
      ],
    },
    {
      id: "elegir",
      title: l("Elegir la jugada", "Choosing a move"),
      summary: l(
        "Destapar primero, y ganar una partida entera.",
        "Uncover first, and win a whole game.",
      ),
      options: { draw: 1 },
      seed: 28,
      tasks: [
        {
          id: "la-mas-tapada",
          ask: l(
            "Sin las cartas tapadas no se gana. Si podés destapar en varias columnas, elegí la que más esconde.",
            "You can't win without the face-down cards. If several columns can be uncovered, choose the one hiding most.",
          ),
          by: (s, m) =>
            toColumn(s, m, false) && uncovers(m, s) > 0 && uncovers(m, s) === deepest(s),
        },
        {
          id: "ganar", // (S6.1, S7)
          ask: l(
            "Ahora es toda tuya: ganala. Si te trabás, deshacé las veces que quieras o pedí una pista.",
            "Now it is all yours: win it. If you get stuck, undo as much as you like or ask for a hint.",
          ),
          by: (s, m) => isWon(apply(s, m)!),
          free: true,
        },
      ],
    },
  ],
};

export const lessonOf = (id: string) => SOLITARIO_LESSONS.levels.find((x) => x.id === id);
