/**
 * Checkers' course: three short levels (move y capture, kings, play with your head), each ending in
 * a practice game against a bot. What the rules decide is worked out by `rules.ts`, so a lesson
 * can't contradict the game (`course.test.ts` checks each one).
 */
import {
  answer,
  l,
  type Course,
  type Figure as Drawn,
  type TablePractice,
  type Text,
} from "$lib/learn/course";
import { cellName } from "./cells";
import Figure from "./Figure.svelte";
import type { Marks } from "./marks";
import { after, cells, lawful, position, START, type Move, type Position } from "./rules";
import type { CheckersCreate } from "./types";

const BOARD = l("El tablero", "The board");
const draw = (at: Position, marks: Marks = {}, gone: number[] = []): Drawn => ({
  component: Figure,
  props: { at, label: BOARD, marks, gone },
});
const same = (text: string): Text => l(text, text);
const has = (moves: Move[], path: number[]) => moves.some((m) => m.path.join() === path.join());

/** Moves to choose from, as "c3 d4". */
const choices = (...names: string[]) => names.map(cells);
const said = ([from, to]: number[]) => ({
  text: l(`De ${cellName(from)} a ${cellName(to)}`, `From ${cellName(from)} to ${cellName(to)}`),
});
const play = (at: Position, path: number[]) => {
  const move = lawful(at, "white").find((m) => m.path.join() === path.join());
  if (!move) throw new Error("not a move");
  return after(at, move);
};

/** The learner against an easy bot, with hints. */
const practice: TablePractice = {
  path: "/api/checkers",
  body: ({ name, character }): CheckersCreate => ({
    game: "checkers",
    capture: "mandatory",
    speed: "normal",
    assisted: true,
    seats: [
      { kind: "human", name, character },
      { kind: "bot", level: "easy" },
    ],
  }),
};

// --- level 1: mover y comer ----------------------------------------------------------------

const move1 = position({ w: "c3 d4", b: "h8" });
const goes = cells("b4 b2 c4");
const take1 = position({ w: "a3 e3 h2", b: "b4 c5 f4" });
const takers = cells("a3 e3 h2");
const chain1 = position({ w: "a1", b: "b2 d4 d6 h8" });

// --- level 2: la dama ------------------------------------------------------------------------

const crowning = position({ w: "b6 g3", b: "c7 h6" });
const crowned = play(crowning, cells("b6 d8"));
const open = position({ W: "d4", w: "f2", b: "b6 a7" });
const far = position({ W: "a1", b: "d4" });
const most = position({ w: "a3 g3", b: "b4 f4 d6 e7" });
const mostFrom = cells("a3 g3");
const tie = position({ w: "a3", W: "h2", b: "b4 g3" });
const tieFrom = cells("a3 h2");

// --- level 3: jugar con cabeza ---------------------------------------------------------------

const danger = position({ w: "c3 a1 h2", b: "c5 a5 e5 h8" });
const dangerMoves = choices("c3 b4", "c3 d4", "a1 b2");
const isSafe = (at: Position, path: number[]) =>
  lawful(play(at, path), "black").every((m) => !m.taken.length);

const gift = position({ w: "c3 b2 a1 f2 g1", b: "e5 c5 h8" });
const giftMoves = choices("c3 b4", "c3 d4", "f2 g3");
/** What white takes back at least, whatever black does after a move. */
const back = (at: Position, path: number[]) => {
  const next = play(at, path);
  return Math.min(
    ...lawful(next, "black").map((m) => lawful(after(next, m), "white")[0]?.taken.length ?? 0),
  );
};

const shut = position({ w: "g3 c1 e1", b: "h4" });
const shutMoves = choices("c1 d2", "e1 f2", "g3 f4");

export const CHECKERS_COURSE: Course = {
  game: "checkers",
  base: "/checkers",
  intro: l(
    "Tres niveles cortos: mover y comer, la dama y jugar con cabeza. Cada uno termina con una partida de práctica contra un bot.",
    "Three short levels: moving and taking, the king and playing smart. Each one ends with a practice game against a bot.",
  ),
  levels: [
    {
      id: "move-and-capture",
      title: l("Mover y comer", "Moving and taking"),
      summary: l(
        "Cómo va una ficha y cuándo se lleva a otra.",
        "How a piece goes and when it takes another.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("El tablero", "The board"),
          body: l(
            "Cada uno tiene **doce fichas**, en las casillas oscuras. Las claras no se usan. Empiezan las **blancas** y juegan una vez cada uno.",
            "Each player has **twelve pieces**, on the dark cells. The light ones aren't used. **White** starts, and you take turns.",
          ),
          figure: draw(START),
        },
        {
          kind: "choice",
          prompt: l("¿A dónde puede ir la ficha de c3?", "Where can the piece on c3 go?"),
          figure: draw(move1, { selected: cells("c3") }),
          options: goes.map((cell) => ({ text: same(cellName(cell)) })),
          answer: answer(goes, (to) => has(lawful(move1, "white"), [cells("c3")[0], to])),
          explain: l(
            "Va en diagonal, **una casilla para adelante**. A b2 sería volver, y c4 está derecho. A d4 no puede: hay una tuya.",
            "It goes diagonally, **one cell forward**. b2 would be going back, and c4 is straight ahead. d4 is taken by one of yours.",
          ),
        },
        {
          kind: "info",
          title: l("Comer", "Taking"),
          body: l(
            "Si al lado tenés una rival y **la casilla de atrás está libre**, la saltás y te la llevás. Comer es **obligatorio**: si podés, no hay otra jugada.",
            "If a rival's piece is next to yours and **the cell behind it is free**, you jump over it and take it. Taking is **compulsory**: if you can, there is no other move.",
          ),
          figure: draw(position({ w: "c3", b: "d4 h8" }), {
            selected: cells("c3"),
            capture: cells("e5"),
          }),
        },
        {
          kind: "choice",
          prompt: l("¿Cuál de tus fichas puede comer?", "Which of your pieces can take?"),
          figure: draw(take1),
          options: takers.map((cell) => ({ text: same(cellName(cell)) })),
          answer: answer(takers, (cell) => lawful(take1, "white").some((m) => m.path[0] === cell)),
          explain: l(
            "La de e3 salta a f4 y cae en g5. La de a3 también tiene una al lado, pero atrás hay otra y no puede caer.",
            "The one on e3 jumps over f4 to g5. The one on a3 is next to a rival too, but there is another behind it and nowhere to land.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "¿Cuántas come la ficha de a1 en una sola jugada?",
            "How many does the piece on a1 take in a single move?",
          ),
          figure: draw(chain1, { selected: cells("a1") }),
          answer: lawful(chain1, "white")[0].taken.length,
          explain: l(
            "Salta a c3, de ahí a e5 y de ahí a c7: se lleva **tres**. Mientras pueda comer, sigue.",
            "It jumps to c3, from there to e5 and from there to c7: it takes **three**. While it can take, it goes on.",
          ),
        },
      ],
    },
    {
      id: "kings",
      title: l("La dama", "The king"),
      summary: l(
        "Coronar, correr por la diagonal y comer lo que más vale.",
        "Crowning, running along the diagonal and taking what is worth most.",
      ),
      practice,
      steps: [
        {
          kind: "info",
          title: l("Hacer dama", "Making a king"),
          body: l(
            "La ficha que llega a la **última fila** se hace dama, y ahí termina la jugada. La dama va para adelante y para atrás, **todas las casillas libres** que quiera.",
            "A piece that reaches the **last row** becomes a king, and the move ends there. The king goes forward and backward, over **as many free cells** as it likes.",
          ),
          figure: draw(crowned, { last: cells("b6 d8") }),
        },
        {
          kind: "number",
          prompt: l(
            "¿A cuántas casillas puede ir la dama de d4?",
            "How many cells can the king on d4 go to?",
          ),
          figure: draw(open, { selected: cells("d4") }),
          answer: lawful(open, "white").filter((m) => m.path[0] === cells("d4")[0]).length,
          explain: l(
            "Cuatro hasta h8, tres hasta a1, e3 y c5: **nueve**. Tu ficha de f2 le cierra el paso, y a la de b6 no la puede comer porque atrás está la de a7.",
            "Four up to h8, three down to a1, e3 and c5: **nine**. Your piece on f2 is in the way, and it can't take the one on b6 because a7 is behind it.",
          ),
        },
        {
          kind: "number",
          prompt: l(
            "La dama come de lejos. ¿En cuántas casillas distintas puede caer?",
            "The king takes from afar. On how many different cells can it land?",
          ),
          figure: draw(far, { selected: cells("a1") }),
          answer: lawful(far, "white").length,
          explain: l(
            "En cualquiera de las libres que siguen: e5, f6, g7 o h8. Conviene la que te deje **seguir comiendo** o a salvo.",
            "On any of the free ones beyond: e5, f6, g7 or h8. Choose the one that lets you **take on**, or leaves you safe.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Dos fichas pueden comer. ¿Con cuál tenés que jugar?",
            "Two pieces can take. Which one do you have to move?",
          ),
          figure: draw(most),
          options: mostFrom.map((cell) => ({ text: same(cellName(cell)) })),
          answer: answer(mostFrom, (cell) => lawful(most, "white").some((m) => m.path[0] === cell)),
          explain: l(
            "Siempre la que come **más fichas**: la de g3 se lleva dos, la de a3 una sola.",
            "Always the one that takes **the most pieces**: the one on g3 takes two, the one on a3 only one.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Ahora las dos comen una. ¿Con cuál?",
            "Now both take one. Which one do you move?",
          ),
          figure: draw(tie),
          options: [
            { text: l("Con la ficha de a3", "The piece on a3") },
            { text: l("Con la dama de h2", "The king on h2") },
          ],
          answer: answer(tieFrom, (cell) => lawful(tie, "white").some((m) => m.path[0] === cell)),
          explain: l(
            "Si comen lo mismo, come **la dama**. Antes de eso se mira quién se lleva más damas del rival.",
            "If they take the same, **the king** takes. Before that comes who takes more of the rival's checkers.",
          ),
        },
      ],
    },
    {
      id: "with-your-head",
      title: l("Jugar con cabeza", "Playing smart"),
      summary: l(
        "No regalar fichas, regalar una para comer dos y encerrar al rival.",
        "Not giving pieces away, giving one to take two and shutting the rival in.",
      ),
      practice,
      steps: [
        {
          kind: "choice",
          prompt: l("¿Qué jugada no te cuesta una ficha?", "Which move doesn't cost you a piece?"),
          figure: draw(danger),
          options: dangerMoves.map(said),
          answer: answer(dangerMoves, (path) => isSafe(danger, path)),
          explain: l(
            "Si c3 avanza, queda pegada a una negra con la casilla de atrás libre. **Antes de mover, mirá qué te pueden comer.**",
            "If c3 moves up, it ends next to a black piece with a free cell behind. **Before you move, look at what they can take.**",
          ),
        },
        {
          kind: "info",
          title: l("Como comer es obligatorio…", "Since taking is compulsory…"),
          body: l(
            "…podés **llevar al rival adonde te conviene**: le regalás una ficha y, al comerla, te abre el paso para comer más.",
            "…you can **lead your rival where it suits you**: give a piece away and, as they take it, they open the way for you to take more.",
          ),
        },
        {
          kind: "choice",
          prompt: l(
            "Regalá una para comer dos. ¿Qué jugás?",
            "Give one away to take two. What do you play?",
          ),
          figure: draw(gift),
          options: giftMoves.map(said),
          answer: answer(giftMoves, (path) => back(gift, path) >= 2),
          explain: l(
            "En d4 la pueden comer la de e5 o la de c5, y tienen que hacerlo. Con cualquiera de las dos, vos comés **dos** en la jugada siguiente.",
            "On d4 either e5 or c5 can take it, and one of them has to. Whichever it is, you take **two** on your next move.",
          ),
        },
        {
          kind: "info",
          title: l("La última fila", "The last row"),
          body: l(
            "Las fichas de tu primera fila son las que **no dejan coronar** al rival. No las muevas todas temprano: una dama en contra vale por varias fichas.",
            "The pieces on your first row are what **keeps the rival from crowning**. Don't move them all early: a king against you is worth several pieces.",
          ),
          figure: draw(START, { hint: cells("a1 c1 e1 g1") }),
        },
        {
          kind: "choice",
          prompt: l(
            "Al rival le queda una sola ficha. ¿Con qué jugada ganás ya mismo?",
            "Your rival has a single piece left. Which move wins right now?",
          ),
          figure: draw(shut),
          options: shutMoves.map(said),
          answer: answer(shutMoves, (path) => !lawful(play(shut, path), "black").length),
          explain: l(
            "Con f2 ocupada, la de h4 no puede mover ni comer. **Dejar sin jugadas** también es ganar.",
            "With f2 covered, the one on h4 can neither move nor take. **Leaving them without a move** wins too.",
          ),
        },
      ],
    },
  ],
};
