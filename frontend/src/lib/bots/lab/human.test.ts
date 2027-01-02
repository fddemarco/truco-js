// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "../sim/actions.ts";
import { cardName } from "../sim/cards.ts";
import { replay, status, type HumanGame } from "./human.ts";
import { resolve } from "./catalog.ts";

const game = (moves: number[] = []): HumanGame => ({
  slug: "t",
  bot: "tidy",
  spec: resolve("tidy"),
  seed: 11,
  target: 15,
  seat: 0,
  moves,
  started: "",
});

/** Plays the first legal move every turn until the match ends. */
function playOut(): HumanGame {
  const g = game();
  const legal = new Int8Array(A.MAX_LEGAL);
  for (let r = replay(g); r.duel; r = replay(g)) {
    r.duel.legal(legal);
    g.moves.push(legal[0]);
  }
  return g;
}

describe("human games", () => {
  it("never shows the bot's hidden cards", () => {
    const g = game();
    const r = replay(g);
    const d = r.duel!;
    const text = status(g, r) + r.lines.map((l) => l.text).join("\n");
    for (let i = 3; i < 6; i++) {
      if (d.hand[i] >= 0) expect(text).not.toContain(cardName(d.hand[i]));
    }
  });

  it("replays the same match from the seed and the moves", () => {
    const g = playOut();
    const a = replay(g);
    const b = replay(g);
    expect(a.duel).toBeNull();
    expect(a.hands).toEqual(b.hands);
    expect(Math.max(...a.match.score)).toBe(15);
    // Every hand's steps alternate the player's moves with the bot's, in the order played.
    const mine = a.hands.flatMap((m) => m.steps.filter(([s]) => s === 0).map(([, x]) => x));
    expect(mine).toEqual(g.moves);
  });
});
