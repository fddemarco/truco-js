import type { MessageKey } from "$lib/i18n.svelte";
import { log } from "$lib/log";
import {
  answersOf,
  backwards,
  bare,
  choose,
  countGame,
  cupsAfter,
  isOver,
  newGame,
  rateAfter,
  recordKey,
  roundOf,
  settling,
  widest,
  type Game,
  type Options,
  type Records,
  type Round,
} from "./game";
import { surpriseOf, type SurpriseId } from "./party";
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
  /** The cups chosen so far, when there is more than one ball to find (B7.3). */
  picks = $state.raw<readonly number[]>([]);
  /** The surprises of this round that already showed, the last one last (B7.2). */
  happened = $state.raw<readonly SurpriseId[]>([]);

  best = $derived(this.records[recordKey(this.game.options)] ?? 0);
  /** Swaps a second in the next shuffle, at its fastest. */
  rate = $derived(rateAfter(this.game.options.speed, this.game.found));
  canReplay = $derived(this.played !== null && (this.phase === "ready" || this.phase === "over"));

  /** The cups there are to choose from. */
  choices = $derived(
    this.phase === "pick"
      ? cupsAfter(this.game.options.cups, roundOf(this.game))
      : this.game.options.cups,
  );

  private line = $state.raw<Line>(["bolita.start"]);
  /** Something said over the line for a moment. */
  private aside = $state.raw<Line | null>(null);
  says = $derived(this.aside ?? this.line);

  private show: CupShow | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** There is a table to show the game on. */
  attach(show: CupShow): void {
    this.show = show;
    show.set(this.game.options.cups, this.game.at, widest(this.game.options));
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
    const { options } = this.game;
    const round = roundOf(this.game);
    const balls = 1 + round.extras.length;
    this.happened = [];
    this.picks = [];
    this.say("bolita.here");
    await show.turnTo(false);
    if (options.party) await show.tidy(this.played ? settling(options.cups, this.played) : []);
    if (balls > 1) {
      this.happen("bolitas");
      this.say("bolita.hereMany", { n: balls });
    }
    await show.present([round.start, ...round.extras]);
    this.say(balls > 1 ? "bolita.followMany" : "bolita.follow");
    await show.run(round, (moment) => this.happen(surpriseOf(moment)));
    this.phase = "pick";
    if (balls > 1) this.say("bolita.whereMany", { n: balls });
    else this.say("bolita.where");
  }

  /** A surprise shows: it stays named on the screen until the next round. */
  private happen(id: SurpriseId): void {
    this.happened = [...this.happened.filter((other) => other !== id), id];
  }

  /** The player's answer: one cup, or as many as there are balls. Until the last one is chosen,
   * choosing a cup again takes it back. */
  async choose(place: number): Promise<void> {
    const { show, game } = this;
    if (!show || this.phase !== "pick" || !(place >= 0 && place < this.choices)) return;
    const round = roundOf(game);
    const balls = answersOf(round);
    const picks = this.picks.includes(place)
      ? this.picks.filter((p) => p !== place)
      : [...this.picks, place];
    this.picks = picks;
    if (balls.length > 1) show.mark(picks);
    if (picks.length < balls.length) return;
    this.phase = "busy";
    this.say("bolita.see");
    const next = choose(game, picks);
    // Kept before it is shown: closing the page now doesn't take the answer back.
    const counted = this.keep(next);
    await show.reveal(picks, balls);
    this.picks = [];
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
    const found = next.found - game.found;
    if (found === balls.length) this.say("bolita.found");
    else if (found) this.say("bolita.foundSome", { n: found, of: balls.length });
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
    await show.run(bare(played));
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
    this.happened = [];
    gameSave.save(this.game);
    this.show?.set(options.cups, null, widest(this.game.options));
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
