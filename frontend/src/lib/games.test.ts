import { describe, expect, it } from "vitest";
import { GAMES, GROUPS, gamesIn, tileCards } from "./games";

describe("the games catalogue", () => {
  it("opens truco, escoba and chinchón and lists the card game still being built", () => {
    expect(GAMES.map((g) => g.id)).toEqual(["truco", "escoba", "chinchon", "chancho"]);
    expect(GAMES.filter((g) => g.href).map((g) => g.href)).toEqual([
      "/truco",
      "/escoba",
      "/chinchon",
    ]);
  });

  it("puts every game in a group the hub shows", () => {
    const shown = GROUPS.flatMap((g) => gamesIn(g.id));
    expect(shown).toHaveLength(GAMES.length);
  });

  it("gives every game a sensible table size and cards with art", () => {
    for (const game of GAMES) {
      const [min, max] = game.players;
      expect(min).toBeGreaterThanOrEqual(2);
      expect(max).toBeGreaterThanOrEqual(min);
      expect(tileCards(game).every((src) => src.endsWith(".webp"))).toBe(true);
    }
  });
});
