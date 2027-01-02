import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deal, type Options } from "./game";
import { inPlay, loadGame, loadOptions, parseGame, statsOf } from "./records";
import { newGame, SolitaireSession, winnableSeed } from "./session.svelte";
import { solve } from "./solver";

const ONE: Options = { draw: 1 };
const THREE: Options = { draw: 3 };

/** Plays the hints to the end, the way someone lost would. */
function win(game: SolitaireSession) {
  for (let i = 0; i < 500 && !game.won; i++) {
    game.askHint();
    if (game.hint?.kind !== "move") throw new Error("no way from here");
    expect(game.play(game.hint.move)).toBe(true);
  }
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

describe("a game of solitaire", () => {
  it("deals only what can be won (S2.3)", () => {
    for (let from = 0; from < 30; from++)
      expect(solve(deal(THREE, winnableSeed(THREE, from)), 2000).kind).toBe("won");
  });

  it("goes on where it was left, after closing the page", () => {
    const game = new SolitaireSession();
    game.turn();
    game.tick(1500);
    game.save();
    const again = new SolitaireSession();
    expect(again.state).toEqual(game.state);
    expect([again.count, again.ms]).toEqual([1, 1500]);
    expect(inPlay(loadGame())).toBe(true);
  });

  it("undoes to the start (S7.1)", () => {
    const game = new SolitaireSession();
    const start = game.state;
    game.undo();
    for (let i = 0; i < 5; i++) game.turn();
    expect(game.count).toBe(5);
    for (let i = 0; i < 9; i++) game.undo();
    expect(game.state).toEqual(start);
    expect(game.canUndo).toBe(false);
  });

  it("counts a game once, from its first move, over restarts and undos (S7.3)", () => {
    const game = new SolitaireSession();
    game.tick(1000);
    expect([game.ms, statsOf(ONE).played]).toEqual([0, 0]);
    game.turn();
    game.undo();
    game.turn();
    const first = game.state;
    game.restart();
    expect([game.count, game.ms]).toEqual([0, 0]);
    game.turn();
    expect(game.state).toEqual(first);
    expect(statsOf(ONE)).toMatchObject({ played: 1, won: 0 });
  });

  it("wins by its hints and keeps the records of each way to play (S7.2, S7.4)", () => {
    newGame(THREE, winnableSeed(THREE, 5));
    const game = new SolitaireSession();
    expect(game.options).toEqual(THREE);
    game.turn();
    game.undo();
    win(game);
    expect(game.won).toBe(true);
    expect(statsOf(THREE)).toEqual({ played: 1, won: 1, bestMs: 0, bestMoves: game.count });
    expect(statsOf(ONE).played).toBe(0);
    expect(game.turn()).toBe(false);
    expect(game.canUndo).toBe(false);
    // The next visit starts another one, set the same way.
    expect(inPlay(loadGame())).toBe(false);
    const next = new SolitaireSession();
    expect(next.count).toBe(0);
    expect(next.options).toEqual(THREE);
    expect(loadOptions()).toEqual(THREE);
  });

  it("takes the hinted card where the hint says", () => {
    const game = new SolitaireSession();
    for (let i = 0; i < 40 && !game.won; i++) {
      game.askHint();
      const hint = game.hint;
      if (hint?.kind !== "move") throw new Error("no way from here");
      if (hint.move.kind === "draw") game.turn();
      else {
        const { source, target } = hint.move;
        const before = game.state;
        expect(game.tap(source)).toBe(true);
        if (target.to === "column")
          expect(game.state.columns[target.column].cards.length).toBeGreaterThan(
            before.columns[target.column].cards.length,
          );
      }
    }
  });

  /** A game of this deal, played by its hints until it can finish by itself. */
  function almostWon(seed: number) {
    vi.useFakeTimers();
    newGame(ONE, seed);
    const game = new SolitaireSession();
    for (let i = 0; i < 400 && !game.finish; i++) {
      game.askHint();
      if (game.hint?.kind === "move") game.play(game.hint.move);
    }
    return game;
  }

  it("finishes by itself, one card at a time (S6.3)", () => {
    const game = almostWon(winnableSeed(ONE, 5));
    game.playFinish(10);
    expect(game.finishingNow).toBe(true);
    expect(game.turn()).toBe(false); // the player's moves wait
    vi.runAllTimers();
    expect(game.won).toBe(true);
    expect(game.finishingNow).toBe(false);
  });

  it("finishes at once with only one card left, as a deal in a few hundred does (S6.3)", () => {
    const game = almostWon(196);
    expect(game.finish).toHaveLength(1);
    game.playFinish(10);
    expect(game.won).toBe(true);
    expect(game.finishingNow).toBe(false);
  });

  it("plays a column by its key", () => {
    const game = new SolitaireSession();
    let played = 0;
    for (let i = 0; i < 30; i++)
      for (let column = 0; column < 7; column++) if (game.tapColumn(column)) played++;
    expect(game.count).toBe(played);
  });
});

describe("what is stored", () => {
  it("is taken only if every move is legal", () => {
    const good = { options: ONE, seed: 3, moves: [{ kind: "draw" }], ms: 5, counted: true };
    expect(parseGame(good)).toEqual(good);
    for (const bad of [
      null,
      "x",
      { ...good, options: { draw: 2 } },
      { ...good, options: { deck: 40, draw: 1 } }, // from when there was a deck of 40
      { ...good, seed: -1 },
      { ...good, moves: "draw" },
      { ...good, moves: [{ kind: "cheat" }] },
      { ...good, moves: [{ kind: "move", source: { from: "waste" }, target: { to: "pile" } }] },
      { ...good, moves: [{ kind: "move", source: { from: "sleeve" }, target: { to: "pile" } }] },
    ])
      expect(parseGame(bad)).toBeNull();
  });

  it("keeps how the stock is turned from when there was a deck of 40", () => {
    localStorage.setItem("solo:solitaire:options", '{"deck":40,"draw":3}');
    expect(loadOptions()).toEqual(THREE);
  });

  it("starts afresh from broken storage", () => {
    localStorage.setItem("solo:solitaire", "{");
    localStorage.setItem("solo:solitaire:options", '{"draw":2}');
    localStorage.setItem("solo:solitaire:records", '{"48-1":{"played":"many"}}');
    expect(new SolitaireSession().options).toEqual(ONE);
    expect(statsOf(ONE).played).toBe(0);
  });
});
