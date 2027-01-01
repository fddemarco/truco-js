/**
 * A game of solitario on this device: the state on screen, the moves behind it (undoing one
 * goes back to the state before), the time, the hint and the finish that plays itself. It is
 * saved after every move, so closing the page loses nothing.
 */
import {
  apply,
  deal,
  finishing,
  isWon,
  tapTarget,
  type Card,
  type Move,
  type Options,
  type Source,
  type State,
  type Target,
} from "./game";
import {
  countPlayed,
  countWon,
  loadGame,
  loadOptions,
  replay,
  saveGame,
  saveOptions,
  statsOf,
  type SavedGame,
} from "./records";
import { isStuck, solve } from "./solver";

/** What the hint says: a move of a way that wins, or that there is none, or that it can't tell. */
export type Hint = { kind: "move"; move: Move } | { kind: "lost" } | { kind: "unknown" };

/** Positions the solver looks at to accept a deal: the ones with a way through show it early. */
const DEAL_LIMIT = 2000;
/** And to answer a hint, asked for once in a while: up to half a second. */
const HINT_LIMIT = 20000;
/** Between the cards of the finish that plays itself, over the animations' speed. */
export const FINISH_MS = 160;

/** The seed of a deal that can be won (S2.3), looked for from `from`. */
export function winnableSeed(options: Options, from: number): number {
  for (let i = 0; i < 100; i++) {
    const seed = (from + i) >>> 0;
    if (solve(deal(options, seed), DEAL_LIMIT).kind === "won") return seed;
  }
  return from; // about one deal in twenty isn't winnable: a hundred in a row never happens
}

const newSeed = () => Math.floor(Math.random() * 2 ** 32);

/** A new game of these options, kept as the one being played and as the last options. */
export function newGame(options: Options, seed = winnableSeed(options, newSeed())): SavedGame {
  const game: SavedGame = { options, seed, moves: [], ms: 0, counted: false };
  saveOptions(options);
  saveGame(game);
  return game;
}

export class SolitarioSession {
  /** The states so far, the deal first; the last one is on screen. */
  private states = $state.raw<State[]>([]);
  private moves = $state.raw<Move[]>([]);
  /** The deal on the table. */
  seed = $state(0);
  private counted = false;
  private kept = true;
  /** Time played, in ms. */
  ms = $state(0);
  hint = $state.raw<Hint | null>(null);
  /** The finish is playing itself: the player's moves wait. */
  finishingNow = $state(false);

  readonly state = $derived(this.states[this.states.length - 1]);
  readonly count = $derived(this.moves.length);
  readonly won = $derived(isWon(this.state));
  readonly stuck = $derived(isStuck(this.state));
  readonly finish = $derived(finishing(this.state));

  // The rest of the way the last hint came from: following it, the next hint goes on along it.
  private plan: Move[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** The stored game, or a new one with the last options. `won` games aren't picked up again. */
  constructor(lesson?: { seed: number; state: State }) {
    if (lesson) {
      // A lesson's game: played like any other, but neither kept nor counted.
      this.kept = false;
      this.load(
        { options: lesson.state.options, seed: lesson.seed, moves: [], ms: 0, counted: true },
        [lesson.state],
      );
      return;
    }
    const saved = loadGame();
    const states = saved && replay(saved);
    if (saved && states && !isWon(states[states.length - 1])) this.load(saved, states);
    else this.start(loadOptions());
  }

  private load(game: SavedGame, states: State[]) {
    this.stop();
    this.states = states;
    this.moves = game.moves;
    this.seed = game.seed;
    this.counted = game.counted;
    this.ms = game.ms;
    this.hint = null;
    this.plan = [];
  }

  get options(): Options {
    return this.state.options;
  }

  /** A new game (S2.3). */
  start(options: Options, seed?: number) {
    const game = newGame(options, seed);
    this.load(game, [deal(options, game.seed)]);
  }

  /** The same deal from its start; it still counts as one game (S7.3). */
  restart() {
    const { options, seed, counted } = this;
    this.load({ options, seed, moves: [], ms: 0, counted }, [deal(options, seed)]);
    this.save();
  }

  save() {
    if (!this.kept) return;
    const { options, seed, moves, ms, counted } = this;
    saveGame({ options, seed, moves, ms, counted });
  }

  /** Time goes by only while the game is being played: from its first move until it is won. */
  tick(ms: number) {
    if (this.count && !this.won) this.ms += ms;
  }

  /** Plays a move; false if the rules don't allow it. */
  play(move: Move): boolean {
    const next = apply(this.state, move);
    if (!next || this.won) return false;
    // The way of the last hint goes on only while it is followed.
    const [expected, ...rest] = this.plan;
    this.plan = expected && same(expected, move) ? rest : [];
    this.hint = null;
    this.states = [...this.states, next];
    this.moves = [...this.moves, move];
    if (!this.counted) {
      this.counted = true;
      countPlayed(this.options);
    }
    if (this.won && this.kept) countWon(this.options, this.ms, this.count);
    this.save();
    return true;
  }

  /** A card the player tried had nowhere to go: only a lesson has something to say. */
  refuse(_card: Card) {}

  turn = () => !this.finishingNow && this.play({ kind: "draw" });

  move = (source: Source, target: Target) =>
    !this.finishingNow && this.play({ kind: "move", source, target });

  /** A tap on a card takes it to the first place it fits (S3.6), or where the hint says. */
  tap = (source: Source): boolean => {
    const hinted = this.hint?.kind === "move" ? this.hint.move : null;
    const target =
      hinted?.kind === "move" && same(hinted.source, source)
        ? hinted.target
        : tapTarget(this.state, source);
    return !!target && this.move(source, target);
  };

  /**
   * A column by its key: its longest run that fits somewhere, down to its last card alone, but
   * that card goes to its pila first when it can.
   */
  tapColumn = (column: number): boolean => {
    const { cards, down } = this.state.columns[column];
    if (!cards.length) return false;
    const end = cards.length - 1;
    const last: Source = { from: "column", column, index: end };
    if (tapTarget(this.state, last)?.to === "pile") return this.tap(last);
    for (let index = down; index <= end; index++)
      if (this.tap({ from: "column", column, index })) return true;
    return false;
  };

  readonly canUndo = $derived(this.count > 0 && !this.won && !this.finishingNow);

  undo = () => {
    if (!this.canUndo) return;
    this.states = this.states.slice(0, -1);
    this.moves = this.moves.slice(0, -1);
    this.hint = null;
    this.plan = [];
    this.save();
  };

  /** The next move of a way that wins from here (S7.2). */
  askHint = () => this.findHint();

  protected findHint() {
    if (this.won || this.finishingNow) return;
    if (!this.plan.length) {
      const found = solve(this.state, HINT_LIMIT);
      if (found.kind !== "won") {
        this.hint = { kind: found.kind };
        return;
      }
      this.plan = found.moves;
    }
    this.hint = { kind: "move", move: this.plan[0] };
  }

  /** Takes every card up to its pila, one at a time (S6.3). */
  playFinish = (stepMs: number) => {
    const moves = this.finish;
    if (!moves || this.finishingNow) return;
    this.finishingNow = true;
    const next = (i: number) => {
      this.play(moves[i]);
      if (i + 1 < moves.length) this.timer = setTimeout(() => next(i + 1), stepMs);
      else this.finishingNow = false;
    };
    next(0);
  };

  /** Stops the finish, on leaving or for a new game. */
  stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.finishingNow = false;
  }

  /** The records of this way to play. */
  stats = () => statsOf(this.options);
}

/** Plain values made in one shape: the same text is the same move. */
const same = <T extends Move | Source>(a: T, b: T) => JSON.stringify(a) === JSON.stringify(b);
