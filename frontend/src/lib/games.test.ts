import { describe, expect, it } from "vitest";
import { GAMES, GROUPS, gamesIn, isPlayPath, tileCards } from "./games";

describe("isPlayPath", () => {
  it("knows a table and a one-player game from the pages around them", () => {
    expect(isPlayPath("/play/abc")).toBe(true);
    expect(isPlayPath("/mahjong/play")).toBe(true);
    for (const path of ["/", "/play", "/mahjong", "/mahjong/rules", "/truco/play", "/truco/local"])
      expect(isPlayPath(path)).toBe(false);
  });
});

describe("the games catalogue", () => {
  it("opens every card game in its own section", () => {
    const cards = gamesIn("cartas");
    expect(cards.map((g) => g.id)).toEqual([
      "truco",
      "escoba",
      "chinchon",
      "conga",
      "chancho",
      "casita",
      "canasta",
      "poker",
    ]);
    expect(cards.map((g) => g.href)).toEqual([
      "/truco",
      "/escoba",
      "/chinchon",
      "/conga",
      "/chancho",
      "/casita",
      "/canasta",
      "/poker",
    ]);
  });

  it("puts every game in a group the hub shows", () => {
    const shown = GROUPS.flatMap((g) => gamesIn(g.id));
    expect(shown).toHaveLength(GAMES.length);
  });

  it("gives every game a sensible table size and art on its tile", () => {
    for (const game of GAMES) {
      const [min, max] = game.players;
      expect(min).toBeGreaterThanOrEqual(game.group === "solitarios" ? 1 : 2);
      expect(max).toBeGreaterThanOrEqual(min);
      expect(tileCards(game).length).toBeGreaterThan(0);
      expect(tileCards(game).every((src) => /\.(webp|svg)$/.test(src))).toBe(true);
    }
  });
});
