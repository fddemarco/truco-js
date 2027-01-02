// @vitest-environment node
import { expect, it } from "vitest";
import achievements from "./achievements";
import { answersOf, choose, DEFAULTS, newGame, parseGame, roundOf, type Game } from "./game";

const deeds = (game: Partial<Game>) => achievements.deeds({ ...newGame(DEFAULTS, 1), ...game });

it("counts the balls found, the best run and the game", () => {
  expect(deeds({ found: 9, bestRun: 6 })).toEqual([
    { id: "finds", add: 9 },
    { id: "streak", reach: 6 },
    { id: "matches", add: 1 },
  ]);
  expect(deeds({})).toEqual([{ id: "matches", add: 1 }]);
});

it("knows ten balls with the most cups at the top speed, and a long run", () => {
  const options = { ...DEFAULTS, cups: 7, speed: "lightning" as const };
  const ids = (game: Partial<Game>) => deeds(game).map((d) => d.id);
  expect(ids({ options, found: 10 })).toContain("seven_cups");
  expect(ids({ options, found: 9 })).not.toContain("seven_cups");
  expect(ids({ found: 10 })).not.toContain("seven_cups");
  expect(ids({ bestRun: 25 })).toContain("eagle_eye");
});

it("keeps the run of balls found, until a miss", () => {
  let game = newGame(DEFAULTS, 5);
  const right = () => answersOf(roundOf(game));
  game = choose(game, right(), 6);
  game = choose(game, right(), 7);
  expect([game.run, game.bestRun]).toEqual([2, 2]);
  game = choose(game, [(right()[0] + 1) % 3], 8);
  expect([game.run, game.bestRun]).toEqual([0, 2]);
  expect(parseGame(JSON.parse(JSON.stringify(game)))).toEqual(game);
});
