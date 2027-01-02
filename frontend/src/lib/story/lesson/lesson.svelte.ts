/**
 * Rock's lesson at truco's own table: it follows the match as it is shown, says what there is to
 * say, holds Rock and the buttons meanwhile, and stops it all at match point, where the comic
 * goes on (`$lib/bots/rockLesson` has the cards).
 */
import type { Beat } from "$lib/animation";
import type { GameAction, GameView } from "$lib/api/client";
import { isMatchPoint, LESSON_TARGET, LESSONS, HANDS } from "$lib/bots/rockLesson";
import { Talk, type Line } from "../talk.svelte";
import { LAST, linesAt } from "./lines";

const YOU = 0;
const ROCK = 1;
const ALWAYS = new Set(["play", "quiero", "no_quiero"]);

/** His points, with what he has won so far in the hand on the table. */
const points = (view: GameView): number =>
  view.score[ROCK] + (view.phase && view.envido?.team === ROCK ? view.envido.points : 0);

/** The player has just sung a truco, and nothing else waits for an answer. */
const sang = ({ pending }: GameView): boolean => {
  const last = pending.at(-1);
  return last?.family === "truco" && last.chanter === YOU;
};

/** The match is his but for the last hand, or its truco. */
export const stops = (view: GameView): boolean =>
  !!view.result || isMatchPoint(points(view), sang(view));

export class Lesson extends Talk {
  /** Match point, and everything said. */
  over = $state(false);
  /** The hand whose cards have been seen: until then Rock waits. */
  private handNo = 0;
  private stopped = false;
  /** What the hand has had: a truco, an envido, and how the player left it. */
  private had = { truco: false, envido: false, left: false, won: 0 };
  private gathered: Line[] = [];

  /** A move of the match, as it lands on the table. */
  saw({ kind, seat, event, points: won }: Beat): void {
    const { had } = this;
    const handNo = this.handNo;
    const say = (...lines: Line[]) => this.gathered.push(...lines);
    if (kind === "deal") this.had = { truco: false, envido: false, left: false, won: 0 };
    else if (kind === "truco") {
      had.truco = true;
      if (seat === ROCK) say(...linesAt(handNo, "truco"));
    } else if (kind === "fold") had.left = seat === YOU;
    else if (kind === "no_quiero") had.left = seat === YOU;
    else if (kind === "envido_resolved") {
      had.left = false; // it was the envido's no quiero
      had.envido = true;
      had.won = won?.[YOU] ?? 0;
      if (event.tallies?.some((tally) => tally !== null)) say(...linesAt(handNo, "envido"));
      else if (won?.[ROCK]) say(...linesAt(handNo, "refused"));
    } else if (kind === "hand_end") {
      if ((won?.[YOU] ?? 0) > had.won) say(...linesAt(handNo, had.truco ? "sung" : "won", "won"));
      else if (had.truco && !had.envido && linesAt(handNo, "hurried").length)
        say(...linesAt(handNo, "hurried"));
      else if (had.left) say(...linesAt(handNo, "left"));
      else say(...linesAt(handNo, had.truco ? "paid" : "lost", "lost"));
    }
  }

  /** The table has shown every move there was. */
  settled(view: GameView): void {
    if (this.stopped || !view.started) return;
    const said = this.gathered;
    this.gathered = [];
    if (stops(view)) {
      const last = view.phase && !sang(view);
      if (!last && view.score[ROCK] >= LESSON_TARGET - 1 && !view.result) {
        // The hand that got him there has ended: the last one is still to be dealt.
        this.say(said);
        return;
      }
      this.stopped = true;
      this.say([...said, ...(last ? LAST : [])]);
      return;
    }
    if (view.phase && view.hand_number !== this.handNo) {
      this.handNo = view.hand_number;
      if (view.my_cards.length === 3 && !view.truco_level && !view.envido)
        said.push(...linesAt(this.handNo, "start"));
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

  /** Whether Rock waits before moving: something is being said or about to be, or it is over. */
  holds(latest: GameView): boolean {
    return this.lines.length > 0 || latest.hand_number !== this.handNo || stops(latest);
  }

  /** The player's moves: what he has explained by now, and none while he speaks. */
  allowed(view: GameView): GameAction[] {
    if (this.lines.length || this.stopped || view.hand_number !== this.handNo) return [];
    const sings: readonly string[] = HANDS[Math.min(this.handNo, HANDS.length) - 1]?.sings ?? [];
    // He never explains that an envido can be raised (Annex B): over his, it would look like
    // singing it twice. It is only answered, until he has nothing left to teach.
    const raises = this.handNo <= LESSONS && view.pending.at(-1)?.family === "envido";
    return view.actions.filter(
      ({ kind }) =>
        ALWAYS.has(kind) || (sings.includes(kind) && !(raises && kind.includes("envido"))),
    );
  }
}
