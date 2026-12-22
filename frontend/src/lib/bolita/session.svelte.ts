import type { MessageKey } from "$lib/i18n.svelte";
import { log } from "$lib/log";
import {
  answerOf,
  backwards,
  choose,
  countGame,
  isOver,
  newGame,
  rateAfter,
  recordKey,
  roundOf,
  type Game,
  type Options,
  type Records,
  type Round,
} from "./game";
import type { CupShow } from "./show";
import { gameSave, loadOptions, optionsSave, recordsSave } from "./store";

/** ready: before a shuffle; busy: something moves; pick: the player says where; over: the end. */
export type Phase = "ready" | "busy" | "pick" | "over";
/** What the table says: a message and its numbers. */
export type Line = readonly [key: MessageKey, params?: Record<string, number>];

/** The rewind of the glass replay, in swaps a second. */
const REWIND_RATE = 3.5;
const ASIDE_MS = 1600;

/** The game on screen: it decides, and tells the show what to draw. */
export class BolitaSession {
  options = $state.raw<Options>(loadOptions());
  game = $state.raw<Game>(gameSave.load() ?? newGame(this.options));
  records = $state.raw<Records>(recordsSave.load() ?? {});
  phase = $state<Phase>("busy"); // until there is a table to play on
  /** The last round played, for the glass replay. */
  played = $state.raw<Round | null>(null);
  isBest = $state(false);

  best = $derived(this.records[recordKey(this.game.options)] ?? 0);
  /** Swaps a second in the next shuffle, at its fastest. */
  rate = $derived(rateAfter(this.game.options.speed, this.game.found));
  canReplay = $derived(this.played !== null && (this.phase === "ready" || this.phase === "over"));

  private line = $state.raw<Line>(["bolita.start"]);
  /** Something said over the line for a moment. */
  private aside = $state.raw<Line | null>(null);
  says = $derived(this.aside ?? this.line);

  private show: CupShow | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** There is a table to show the game on. */
  attach(show: CupShow): void {
    this.show = show;
    show.set(this.game.options.cups, this.game.at);
    this.phase = "ready";
  }

  mutter = (key: MessageKey): void => {
    this.aside = [key];
    clearTimeout(this.timer);
    this.timer = setTimeout(() => (this.aside = null), ASIDE_MS);
  };

  private say(...line: Line): void {
    clearTimeout(this.timer);
    this.aside = null;
    this.line = line;
  }

  /** A round: the ball in sight, then the whole shuffle, fixed before it starts (B2.1). */
  async shuffle(): Promise<void> {
    const { show } = this;
    if (!show || this.phase !== "ready") return;
    this.phase = "busy";
    const round = roundOf(this.game);
    this.say("bolita.here");
    await show.turnTo(false);
    await show.present(round.start);
    this.say("bolita.follow");
    await show.run(round);
    this.phase = "pick";
    this.say("bolita.where");
  }

  /** The player's answer. */
  async choose(place: number): Promise<void> {
    const { show, game } = this;
    if (!show || this.phase !== "pick" || !(place >= 0 && place < game.options.cups)) return;
    this.phase = "busy";
    this.say("bolita.see");
    const round = roundOf(game);
    const ball = answerOf(round);
    const next = choose(game, place);
    // Kept before it is shown: closing the page now doesn't take the answer back.
    const counted = this.keep(next);
    await show.reveal(place, ball);
    this.game = next;
    this.played = round;
    this.records = counted.records;
    this.isBest ||= counted.isBest;
    if (isOver(next)) {
      this.phase = "over";
      this.say("bolita.over");
      return;
    }
    this.phase = "ready";
    if (place === ball) this.say("bolita.found");
    else this.say("bolita.missed");
  }

  /** The same shuffle with glass cups: back to its start, then as it was (B5.1). */
  async replay(): Promise<void> {
    const { show, played } = this;
    if (!show || !played || !this.canReplay) return;
    const { phase } = this;
    this.phase = "busy";
    this.say("bolita.rewind");
    await show.turnTo(true);
    await show.run(backwards(played, REWIND_RATE));
    this.say("bolita.again");
    await show.run(played);
    this.phase = phase;
    this.say("bolita.same");
  }

  /** A new game, with other options or the same. */
  start(options: Options = this.game.options): void {
    if (this.phase === "busy") return;
    this.options = options;
    optionsSave.save(options);
    this.game = newGame(options);
    this.played = null;
    this.isBest = false;
    gameSave.save(this.game);
    this.show?.set(options.cups, null);
    this.phase = "ready";
    this.say("bolita.start");
    log.info("bolita.started", { ...options });
  }

  /** Saves the game and its record; the screen gets the record once the cup is up. */
  private keep(game: Game): { records: Records; isBest: boolean } {
    const counted = countGame(this.records, game);
    if (counted.isBest) recordsSave.save(counted.records);
    if (isOver(game)) {
      gameSave.clear(); // the next visit starts a new one
      log.info("bolita.over", { ...game.options, found: game.found });
    } else gameSave.save(game);
    return counted;
  }
}
