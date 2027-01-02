/**
 * Roca's lesson at truco's own table: it follows the partido as it is shown, says what there is to
 * say, holds Roca and the buttons meanwhile, and stops it all at match point, where the comic
 * goes on (`$lib/bots/rocaLesson` has the cards).
 */
import type { Beat } from "$lib/animation";
import type { GameAction, GameView } from "$lib/api/client";
import { isMatchPoint, LESSON_TARGET, LESSONS, MANOS } from "$lib/bots/rocaLesson";
import { Talk, type Line } from "../talk.svelte";
import { LAST, linesAt } from "./lines";

const YOU = 0;
const ROCA = 1;
const ALWAYS = new Set(["jugar", "quiero", "no_quiero"]);

/** His points, with what he has won so far in the mano on the table. */
const points = (view: GameView): number =>
  view.score[ROCA] + (view.phase && view.envido?.team === ROCA ? view.envido.points : 0);

/** The player has just sung a truco, and nothing else waits for an answer. */
const sang = ({ pending }: GameView): boolean => {
  const last = pending.at(-1);
  return last?.family === "truco" && last.chanter === YOU;
};

/** The partido is his but for the last mano, or its truco. */
export const stops = (view: GameView): boolean =>
  !!view.result || isMatchPoint(points(view), sang(view));

export class Lesson extends Talk {
  /** Match point, and everything said. */
  over = $state(false);
  /** The mano whose cards have been seen: until then Roca waits. */
  private mano = 0;
  private stopped = false;
  /** What the mano has had: a truco, an envido, and how the player left it. */
  private had = { truco: false, envido: false, left: false, won: 0 };
  private gathered: Line[] = [];

  /** A move of the partido, as it lands on the table. */
  saw({ kind, seat, event, points: won }: Beat): void {
    const { had } = this;
    const mano = this.mano;
    const say = (...lines: Line[]) => this.gathered.push(...lines);
    if (kind === "reparto") this.had = { truco: false, envido: false, left: false, won: 0 };
    else if (kind === "truco") {
      had.truco = true;
      if (seat === ROCA) say(...linesAt(mano, "truco"));
    } else if (kind === "me_voy_al_mazo") had.left = seat === YOU;
    else if (kind === "no_quiero") had.left = seat === YOU;
    else if (kind === "envido_resuelto") {
      had.left = false; // it was the envido's no quiero
      had.envido = true;
      had.won = won?.[YOU] ?? 0;
      if (event.tantos?.some((tanto) => tanto !== null)) say(...linesAt(mano, "envido"));
      else if (won?.[ROCA]) say(...linesAt(mano, "refused"));
    } else if (kind === "fin_mano") {
      if ((won?.[YOU] ?? 0) > had.won) say(...linesAt(mano, had.truco ? "sung" : "won", "won"));
      else if (had.truco && !had.envido && linesAt(mano, "hurried").length)
        say(...linesAt(mano, "hurried"));
      else if (had.left) say(...linesAt(mano, "left"));
      else say(...linesAt(mano, had.truco ? "paid" : "lost", "lost"));
    }
  }

  /** The table has shown every move there was. */
  settled(view: GameView): void {
    if (this.stopped || !view.started) return;
    const said = this.gathered;
    this.gathered = [];
    if (stops(view)) {
      const last = view.phase && !sang(view);
      if (!last && view.score[ROCA] >= LESSON_TARGET - 1 && !view.result) {
        // The mano that got him there has ended: the last one is still to be dealt.
        this.say(said);
        return;
      }
      this.stopped = true;
      this.say([...said, ...(last ? LAST : [])]);
      return;
    }
    if (view.phase && view.hand_number !== this.mano) {
      this.mano = view.hand_number;
      if (view.my_cards.length === 3 && !view.truco_level && !view.envido)
        said.push(...linesAt(this.mano, "start"));
    }
    this.say(said);
  }

  private say(lines: Line[]): void {
    if (lines.length) this.lines = [...this.lines, ...lines];
    else if (this.stopped && !this.lines.length) this.over = true;
  }

  override next(): void {
    super.next();
    if (this.stopped && !this.lines.length) this.over = true;
  }

  /** Whether Roca waits before moving: something is being said or about to be, or it is over. */
  holds(latest: GameView): boolean {
    return this.lines.length > 0 || latest.hand_number !== this.mano || stops(latest);
  }

  /** The player's moves: what he has explained by now, and none while he speaks. */
  allowed(view: GameView): GameAction[] {
    if (this.lines.length || this.stopped || view.hand_number !== this.mano) return [];
    const sings: readonly string[] = MANOS[Math.min(this.mano, MANOS.length) - 1]?.sings ?? [];
    // He never explains that an envido can be raised (Anexo B): over his, it would look like
    // singing it twice. It is only answered, until he has nothing left to teach.
    const raises = this.mano <= LESSONS && view.pending.at(-1)?.family === "envido";
    return view.actions.filter(
      ({ kind }) =>
        ALWAYS.has(kind) || (sings.includes(kind) && !(raises && kind.includes("envido"))),
    );
  }
}
