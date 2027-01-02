// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  against,
  canStillWin,
  due,
  newLeague,
  nextFor,
  parseLeague,
  PLAYER,
  rounds,
  standings,
  versionFor,
  withMatch,
  type League,
} from "./league";
import { TIER_IDS, TIERS, toWin, type Tier } from "./tiers";

const { national, world } = TIERS;
/** Everyone once: the rules are the same, with fewer matches. */
const neighborhood: Tier = { ...TIERS.neighborhood, legs: 1 };
const provincial: Tier = { ...TIERS.provincial, legs: 1 };

/** The points of a match to 15 that `winner` won by `by`. */
const by = (a: number, winner: number, margin: number): [number, number] =>
  winner === a ? [15, 15 - margin] : [15 - margin, 15];

/** The others' matches, each won by whoever `winner` says (the first of the two if it doesn't). */
function others(tier: Tier, league: League, winner = (a: number, _b: number) => a): League {
  let now = league;
  for (let next = due(tier, now)[0]; next; next = due(tier, now)[0])
    now = withMatch(now, next, by(next.a, winner(next.a, next.b), 5));
  return now;
}
/** The player wins or loses the match that comes, by so many points. */
function play(tier: Tier, league: League, won: boolean, margin = 5): League {
  const next = nextFor(tier, league);
  if (next?.kind !== "match" && next?.kind !== "playoff") throw new Error("nothing to play");
  const match = { a: PLAYER, b: next.rival, leg: next.leg, playoff: next.kind === "playoff" };
  return withMatch(league, match, by(PLAYER, won ? PLAYER : next.rival, margin));
}

describe("the rounds of a league", () => {
  it.each(TIER_IDS)("have everyone play everyone once, the hardest last (%s)", (id) => {
    const tier = TIERS[id];
    const teams = tier.rivals.length + 1;
    const all = rounds(tier);
    const pairs = all.flat().map((pair) => pair.join());
    expect(new Set(pairs).size).toBe((teams * (teams - 1)) / 2);
    expect(pairs).toHaveLength((teams * (teams - 1)) / 2);
    for (const round of all) expect(new Set(round.flat()).size).toBe(round.length * 2);
    const mine = all.flat().filter(([a]) => a === PLAYER);
    expect(mine.map(([, b]) => b)).toEqual(tier.rivals.map((_, i) => i + 1));
    expect(all.at(-1)).toContainEqual([PLAYER, teams - 1]);
  });
});

describe("a league", () => {
  it("has the others play as many rounds as the player", () => {
    let league = newLeague(neighborhood, 1);
    expect(due(neighborhood, league)).toEqual([]);
    league = play(neighborhood, league, true);
    expect(due(neighborhood, league)).toHaveLength(1);
    league = others(neighborhood, league);
    expect(standings(neighborhood, league).map((row) => row.played)).toEqual([1, 1, 1, 1]);
  });

  it("gives everyone the same rest before the champion", () => {
    let league = newLeague(provincial, 1);
    for (let i = 0; i < 3; i++) league = others(provincial, play(provincial, league, true));
    const played = Object.fromEntries(standings(provincial, league).map((r) => [r.team, r.played]));
    expect(played[PLAYER]).toBe(3);
    expect(played[4]).toBe(3);
  });

  it("is won by ending first", () => {
    let league = newLeague(neighborhood, 1);
    for (let i = 0; i < 3; i++) league = others(neighborhood, play(neighborhood, league, true));
    expect(nextFor(neighborhood, league)).toEqual({ kind: "won" });
  });

  it("is lost by ending anywhere else, with the place", () => {
    let league = newLeague(neighborhood, 1);
    const strongest = (a: number, b: number) => Math.max(a, b);
    league = others(neighborhood, play(neighborhood, league, true), strongest);
    league = others(neighborhood, play(neighborhood, league, true), strongest);
    expect(nextFor(neighborhood, league)).toMatchObject({ kind: "match", rival: 3 });
    league = others(neighborhood, play(neighborhood, league, false), strongest);
    expect(nextFor(neighborhood, league)).toEqual({ kind: "lost", place: 2 });
  });

  it("knows when the first place is out of reach", () => {
    let league = newLeague(neighborhood, 1);
    const strongest = (a: number, b: number) => Math.max(a, b);
    league = others(neighborhood, play(neighborhood, league, false), strongest);
    expect(canStillWin(neighborhood, league)).toBe(true);
    league = others(neighborhood, play(neighborhood, league, false), strongest);
    expect(canStillWin(neighborhood, league)).toBe(false);
  });

  it("settles a tie of wins by the difference of points", () => {
    // The player loses only to the champion, who loses only to rival 1, always by 5 points.
    const winner = (a: number, b: number) => (a === 1 && b === 3 ? 1 : Math.max(a, b));
    const end = (margin: number) => {
      let league = newLeague(neighborhood, 1);
      for (const won of [true, true, false])
        league = others(neighborhood, play(neighborhood, league, won, won ? margin : 5), winner);
      return league;
    };
    expect(nextFor(neighborhood, end(6))).toEqual({ kind: "won" });
    expect(standings(neighborhood, end(6)).map((row) => row.difference)).toEqual([7, 5, -6, -6]);
    expect(nextFor(neighborhood, end(4))).toEqual({ kind: "lost", place: 2 });
  });

  it("settles a tie of wins and of points with one more match", () => {
    // The player loses only to the champion, who loses only to rival 1.
    let league = newLeague(neighborhood, 1);
    const winner = (a: number, b: number) => (a === 1 && b === 3 ? 1 : Math.max(a, b));
    for (const won of [true, true, false])
      league = others(neighborhood, play(neighborhood, league, won), winner);
    expect(nextFor(neighborhood, league)).toEqual({
      kind: "playoff",
      rival: 3,
      leg: 0,
      won: [0, 0],
    });
    expect(nextFor(neighborhood, play(neighborhood, league, true))).toEqual({ kind: "won" });
    const lost = play(neighborhood, league, false);
    expect(nextFor(neighborhood, lost)).toEqual({ kind: "lost", place: 2 });
    expect(standings(neighborhood, lost)[0].team).toBe(3);
  });

  it("has the rivals of a longer tie play first, and the player only whoever is left", () => {
    // 1 beats 2, 2 beats 3, 3 beats 1, and the player beats only 1: 2, 3 and the player tie.
    let league = newLeague(neighborhood, 1);
    const winner = (a: number, b: number) => (a === 1 && b === 3 ? 3 : a);
    const wins = [true, true, false];
    for (const won of wins) {
      league = play(neighborhood, league, won);
      const next = due(neighborhood, league).filter((match) => !match.playoff);
      for (const match of next)
        league = withMatch(league, match, by(match.a, winner(match.a, match.b), 5));
    }
    const top = standings(neighborhood, league).filter((row) => row.won === 2);
    expect(top.map((row) => row.team).sort()).toEqual([PLAYER, 3]);

    // All of them with one win but the player, who has none: the three play it out alone.
    let three = newLeague(neighborhood, 1);
    for (let i = 0; i < 3; i++) {
      three = play(neighborhood, three, false);
      for (const match of due(neighborhood, three).filter((m) => !m.playoff))
        three = withMatch(three, match, by(match.a, winner(match.a, match.b), 5));
    }
    expect(due(neighborhood, three)).toEqual([{ a: 1, b: 2, leg: 0, playoff: true }]);
    three = others(neighborhood, three, (_, b) => b);
    expect(three.playoff).toHaveLength(2);
    expect(standings(neighborhood, three)[0].team).toBe(3);
    expect(nextFor(neighborhood, three)).toEqual({ kind: "lost", place: 4 });
  });

  it("plays each match to the best of five in the National", () => {
    let league = newLeague(national, 1);
    const wins = [true, false, true, false];
    for (const [i, won] of wins.entries()) {
      league = play(national, league, won);
      const mine = wins.slice(0, i + 1).filter(Boolean).length;
      expect(nextFor(national, league)).toEqual({
        kind: "match",
        rival: 1,
        leg: 0,
        won: [mine, i + 1 - mine],
      });
      expect(due(national, league)).toEqual([]);
    }
    league = others(national, play(national, league, true));
    expect(nextFor(national, league)).toEqual({ kind: "match", rival: 2, leg: 0, won: [0, 0] });
    expect(standings(national, league).every((row) => row.played === 1)).toBe(true);
  });
});

describe("a league of two legs", () => {
  const tier = TIERS.neighborhood;
  const after = (wins: boolean[]) =>
    wins.reduce(
      (league, won) => others(tier, play(tier, league, won), (a, b) => Math.max(a, b)),
      newLeague(tier, 1),
    );

  it("meets every rival, and then all of them again", () => {
    expect(nextFor(tier, after([true, true, true]))).toMatchObject({ rival: 1, leg: 1 });
    const league = after([true, true, true, true, true, true]);
    expect(nextFor(tier, league)).toEqual({ kind: "won" });
    expect(league.matches).toHaveLength(12);
    expect(standings(tier, league).map((row) => row.played)).toEqual([6, 6, 6, 6]);
    expect(standings(tier, league)[0]).toMatchObject({ team: PLAYER, won: 6 });
  });

  it("counts each match, so that a rival can be lost to once and still be passed", () => {
    // The hardest rival beats everyone else: with one each against them, their difference decides.
    const league = after([true, true, false, true, true, true]);
    const [first, second] = standings(tier, league);
    expect([first.won, second.won]).toEqual([5, 5]);
    expect(nextFor(tier, league)?.kind).toBe("playoff");
  });

  it("has the first place in reach until the matches left aren't enough", () => {
    expect(canStillWin(tier, after([false, false, false]))).toBe(true);
    expect(canStillWin(tier, after([false, false, false, false]))).toBe(false);
  });

  it("shows how each rival went in the leg being played", () => {
    expect(against(tier, after([true, false]), 2)).toBe("lost");
    expect(against(tier, after([true, false]), 3)).toBeNull();
    const second = after([true, false, true, false]);
    expect([1, 2, 3].map((rival) => against(tier, second, rival))).toEqual(["lost", null, null]);
  });
});

describe("the version of truco of a match", () => {
  it("is the rival's own", () => {
    expect(versionFor(national, 1, 0, 7)).toBe("mendocino");
    expect(versionFor(national, 5, 0, 7)).toBeUndefined();
    expect(versionFor(TIERS.neighborhood, 1, 1, 7)).toBeUndefined();
  });

  it("is drawn for each one in the World, always the same for a league", () => {
    const drawn = (seed: number) =>
      [0, 1].flatMap((leg) => world.rivals.map((_, i) => versionFor(world, i + 1, leg, seed)));
    expect(drawn(7)).toEqual(drawn(7));
    expect(drawn(7)).not.toEqual(drawn(8));
    const all = Array.from({ length: 20 }, (_, seed) => drawn(seed)).flat();
    expect(new Set(all)).toEqual(new Set(world.versions));
  });
});

describe("a league read back", () => {
  const two = TIERS.neighborhood;
  const league = others(
    national,
    play(national, play(national, newLeague(national, 9), true), true),
  );

  it("is the one kept", () => {
    expect(parseLeague(national, JSON.parse(JSON.stringify(league)))).toEqual(league);
  });

  it("keeps both legs", () => {
    let kept = newLeague(two, 2);
    for (let i = 0; i < 4; i++) kept = others(two, play(two, kept, true));
    expect(parseLeague(two, JSON.parse(JSON.stringify(kept)))).toEqual(kept);
  });

  it("goes on as it began, if it is from before the leagues were longer", () => {
    const match = { a: 0, b: 1, won: [2, 0], points: [60, 20] };
    const old = parseLeague(national, { seed: 4, matches: [match], playoff: [] })!;
    expect(old).toMatchObject({ legs: 1, bestOf: 3, matches: [{ ...match, leg: 0 }] });
    expect(nextFor(national, others(national, old))).toMatchObject({ rival: 2 });
    let one = parseLeague(two, { seed: 4, matches: [], playoff: [] })!;
    expect(one).toMatchObject({ legs: 1, bestOf: 1 });
    for (let i = 0; i < 3; i++) one = others(two, play(two, one, true));
    expect(nextFor(two, one)).toEqual({ kind: "won" });
  });

  it.each([
    null,
    {},
    { ...league, legs: 3 },
    { ...league, bestOf: "5" },
    { ...league, matches: [{ a: 0, b: 1, leg: 1, won: [1, 0], points: [9, 9] }] }, // no such leg
    { ...league, seed: "x" },
    { ...league, playoff: null },
    { ...league, matches: [{ a: 0, b: 6, won: [1, 0], points: [9, 9] }] }, // no such rival
    { ...league, matches: [{ a: 2, b: 1, won: [1, 0], points: [9, 9] }] },
    { ...league, matches: [{ a: 0, b: 1, won: [3, 3], points: [9, 9] }] }, // two winners
    { ...league, matches: [{ a: 0, b: 1, won: [4, 0], points: [9, 9] }] },
    { ...league, matches: [{ a: 0, b: 1, won: [1, 0] }] }, // without its points
    { ...league, matches: [{ a: 0, b: 1, won: [1, 0], points: [9, -1] }] },
    {
      ...league,
      matches: [
        { a: 0, b: 1, won: [1, 0], points: [9, 9] },
        { a: 0, b: 1, won: [1, 0], points: [9, 9] },
      ],
    },
  ])("is dropped when it can't be one: %j", (raw) => {
    expect(parseLeague(national, raw)).toBeNull();
  });
});

it("a best of ten is the first to six", () => {
  expect([1, 3, 5, 10].map(toWin)).toEqual([1, 2, 3, 6]);
});
