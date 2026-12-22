import { play } from "$lib/audio.svelte";
import { i18n, t } from "$lib/i18n.svelte";
import { log } from "$lib/log";
import type { Pair } from "./board";
import {
  boardOf,
  canUndo,
  countWin,
  hintFor,
  isStuck,
  isWon,
  newGame,
  pairsLeft,
  recordOf,
  restart,
  shuffle,
  take,
  undo,
  whyBlocked,
  type Board,
  type Game,
} from "./game";
import type { LayoutId } from "./layouts";
import { gameSave, loadOptions, optionsSave, recordsSave } from "./store";
import { faceName } from "./tiles";

/** How long a taken pair takes to leave the table. */
export const LEAVE_MS = 320;

/**
 * The game on screen: the taps, and what they change. It saves after every move, and goes on
 * with the saved game when it opens (or deals a new one).
 */
export class MahjongSession {
  options = $state(loadOptions());
  game = $state.raw<Game>(gameSave.load() ?? newGame(this.options.layout));
  /** The time played. Apart from the game, so a tick doesn't work the board out again. */
  ms = $state(this.game.ms);
  board: Board = $derived.by(() => boardOf(this.game)!);
  records = $state.raw(recordsSave.load() ?? {});

  selected = $state<number | null>(null);
  hint = $state.raw<Pair | null>(null);
  /** The pairs just taken, still on their way out. */
  leaving = $state.raw<Pair[]>([]);
  /** The last tap on a tile that can't be taken; `n` tells two taps on the same one apart. */
  refused = $state.raw<{ tile: number; n: number } | null>(null);
  /** What the last tap or button has to say. */
  message = $state<string | null>(null);
  /** This win's time is the layout's best. */
  isBest = $state(false);

  won = $derived(isWon(this.board));
  stuck = $derived(isStuck(this.board));
  pairs = $derived(pairsLeft(this.board));
  canUndo = $derived(canUndo(this.game) && !this.won);
  record = $derived(recordOf(this.records, this.game.layout));

  private since: number | null = null;

  /** A tap on a tile: picks it, or takes it with the one picked. */
  tap(tile: number): void {
    if (this.won || !this.board.present[tile]) return;
    this.resume();
    const why = whyBlocked(this.board, tile);
    if (why) {
      this.refused = { tile, n: (this.refused?.n ?? 0) + 1 };
      this.message = t(why === "above" ? "mahjong.blocked.above" : "mahjong.blocked.sides");
      return;
    }
    this.message = null;
    if (this.selected === tile) {
      this.selected = null;
      return;
    }
    const next = this.selected === null ? null : take(this.game, this.board, this.selected, tile);
    if (!next) {
      // The first of a pair, or one that doesn't match: the pick moves to it.
      this.selected = tile;
      return;
    }
    const pair: Pair = [this.selected!, tile];
    this.leaving = [...this.leaving, pair];
    setTimeout(() => (this.leaving = this.leaving.filter((p) => p !== pair)), LEAVE_MS);
    play("card");
    this.change(next);
    if (this.won) this.finish();
  }

  undo(): void {
    if (!this.canUndo) return;
    this.leaving = [];
    this.message = null;
    this.change(undo(this.game));
  }

  showHint(): void {
    if (this.won || this.hint) return;
    this.resume();
    const hint = hintFor(this.game, this.board);
    if (!hint) return;
    this.change({ ...this.game, hints: this.game.hints + 1 });
    this.hint = hint.pair;
    const [a, b] = hint.pair.map((tile) => faceName(this.board.faces[tile], i18n.locale));
    this.message = a === b ? t("mahjong.hint.same", { tile: a }) : t("mahjong.hint.pair", { a, b });
  }

  shuffle(): void {
    if (this.won) return;
    const next = shuffle(this.game, this.board);
    if (!next) {
      this.message = t("mahjong.cantShuffle");
      return;
    }
    play("shuffle");
    this.change(next);
    this.message = t("mahjong.shuffled");
  }

  deal(layout: LayoutId = this.game.layout): void {
    this.options.layout = layout;
    optionsSave.save($state.snapshot(this.options));
    this.start(newGame(layout));
  }

  restart(): void {
    this.start(restart(this.game));
  }

  setAssisted(on: boolean): void {
    this.options.assisted = on;
    optionsSave.save($state.snapshot(this.options));
  }

  // --- the clock: it runs from the first tap, while the page is in sight ------------------

  resume(now = performance.now()): void {
    if (!this.won) this.since ??= now;
  }

  /** Brings the time up to now. */
  tick(now = performance.now()): void {
    if (this.since === null) return;
    this.ms += Math.max(0, now - this.since);
    this.since = now;
  }

  /** The page went out of sight or is closing. */
  pause(now = performance.now()): void {
    this.tick(now);
    this.since = null;
    this.save();
  }

  private save(): void {
    // A finished game isn't gone on with: the next visit deals a new one.
    if (this.won) gameSave.clear();
    else gameSave.save({ ...this.game, ms: this.ms });
  }

  private change(next: Game): void {
    this.selected = null;
    this.hint = null;
    this.game = next;
    this.tick();
    this.save();
  }

  private start(game: Game): void {
    this.since = null;
    this.ms = 0;
    this.leaving = [];
    this.message = null;
    this.isBest = false;
    play("shuffle");
    this.change(game);
    log.info("mahjong.dealt", { layout: game.layout, seed: game.seed, again: game.again });
  }

  private finish(): void {
    this.since = null;
    const { records, isBest } = countWin(this.records, { ...this.game, ms: this.ms });
    this.records = records;
    this.isBest = isBest;
    recordsSave.save(records);
    const { layout, seed, hints, shuffles } = this.game;
    log.info("mahjong.won", {
      layout,
      seed,
      hints,
      shuffles: shuffles.length,
      ms: Math.round(this.ms),
    });
  }
}
