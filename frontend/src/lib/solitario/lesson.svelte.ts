/**
 * A lesson being played: a game of solitario like any other, but not kept nor counted in the
 * records, that follows the level's tasks. Any legal move is allowed.
 */
import { i18n, t } from "$lib/i18n.svelte";
import { completeLevel } from "$lib/learn/progress.svelte";
import { advise, whyNot } from "./coach";
import { deal, type Card, type Move } from "./game";
import { SOLITARIO_LESSONS, type Lesson } from "./lessons";
import { SolitarioSession } from "./session.svelte";
import { hintText } from "./text";

export class LessonSession extends SolitarioSession {
  /** How many tasks are done. */
  done = $state(0);
  /** A card that had nowhere to go, until the next move. */
  private refused = $state<Card | null>(null);
  private asked = false; // for a hint, in this task
  private alone = 0; // tasks done without one
  readonly lesson!: Lesson; // set once the game is on the table

  readonly task = $derived(this.lesson.tasks[this.done]);
  readonly advice = $derived(this.task && !this.won ? advise(this.state, this.task) : null);

  constructor(lesson: Lesson) {
    super({ seed: lesson.seed, state: deal(lesson.options, lesson.seed) });
    this.lesson = lesson;
  }

  get total() {
    return this.lesson.tasks.length;
  }
  readonly finished = $derived(this.done === this.total);

  override play(move: Move): boolean {
    const { state, task } = this;
    if (!super.play(move)) return false;
    this.refused = null;
    if (task?.by(state, move)) {
      if (task.free || !this.asked) this.alone++;
      this.asked = false;
      this.done++;
      if (this.finished)
        completeLevel(SOLITARIO_LESSONS.game, this.lesson.id, this.alone, this.total);
    }
    return true;
  }

  override refuse(card: Card) {
    this.refused = card;
  }

  /** The hint is a move that does the task, or the way to one; the usual one after the last. */
  protected override findHint() {
    if (this.finished) return super.findHint();
    const { advice } = this;
    if (!advice || this.finishingNow) return;
    this.refused = null;
    this.asked = true;
    this.hint = advice.kind === "lost" ? { kind: "lost" } : { kind: "move", move: advice.move };
  }

  /** What is said now. */
  readonly says = $derived.by((): string => {
    if (this.finished && !this.hint)
      return t(this.won ? "solitario.lesson.won" : "solitario.lesson.done");
    if (this.hint) return hintText(this.hint, this.state);
    if (this.refused !== null) return whyNot(this.refused);
    const { advice, task } = this;
    if (advice?.kind === "lost") return t("solitario.hint.lost");
    // A game to win alone isn't played for anyone: there the hint has to be asked for.
    if (advice?.kind === "before" && !task.free)
      return t("solitario.lesson.before", {
        hint: hintText({ kind: "move", move: advice.move }, this.state),
      });
    return task.ask[i18n.locale];
  });
}
