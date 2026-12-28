// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  canStillWin,
  due,
  newLeague,
  nextFor,
  parseLeague,
  PLAYER,
  rounds,
  standings,
  withPartido,
  type League,
} from "./league";
import { TIER_IDS, TIERS, toWin, type Tier } from "./tiers";

const { barrial, provincial, nacional } = TIERS;

/** The points of a partido to 15 that `winner` won by `by`. */
const by = (a: number, winner: number, margin: number): [number, number] =>
  winner === a ? [15, 15 - margin] : [15 - margin, 15];

/** The others' partidos, each won by whoever `winner` says (the first of the two if it doesn't). */
function others(tier: Tier, league: League, winner = (a: number, _b: number) => a): League {
  let now = league;
  for (let next = due(tier, now)[0]; next; next = due(tier, now)[0])
    now = withPartido(now, next, by(next.a, winner(next.a, next.b), 5));
  return now;
}
/** The player wins or loses the partido that comes, by so many points. */
function play(tier: Tier, league: League, won: boolean, margin = 5): League {
  const next = nextFor(tier, league);
  if (next?.kind !== "match" && next?.kind !== "playoff") throw new Error("nothing to play");
  const match = { a: PLAYER, b: next.rival, playoff: next.kind === "playoff" };
  return withPartido(league, match, by(PLAYER, won ? PLAYER : next.rival, margin));
}

describe("the rounds of a league", () => {
  it.each(TIER_IDS)("have everyone play everyone once, the champion last (%s)", (id) => {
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
    let league = newLeague(1);
    expect(due(barrial, league)).toEqual([]);
    league = play(barrial, league, true);
    expect(due(barrial, league)).toHaveLength(1);
    league = others(barrial, league);
    expect(standings(barrial, league).map((row) => row.played)).toEqual([1, 1, 1, 1]);
  });

  it("gives everyone the same rest before the champion", () => {
    let league = newLeague(1);
    for (let i = 0; i < 3; i++) league = others(provincial, play(provincial, league, true));
    const played = Object.fromEntries(standings(provincial, league).map((r) => [r.team, r.played]));
    expect(played[PLAYER]).toBe(3);
    expect(played[4]).toBe(3);
  });

  it("is won by ending first", () => {
    let league = newLeague(1);
    for (let i = 0; i < 3; i++) league = others(barrial, play(barrial, league, true));
    expect(nextFor(barrial, league)).toEqual({ kind: "won" });
  });

  it("is lost by ending anywhere else, with the place", () => {
    let league = newLeague(1);
    const strongest = (a: number, b: number) => Math.max(a, b);
    league = others(barrial, play(barrial, league, true), strongest);
    league = others(barrial, play(barrial, league, true), strongest);
    expect(nextFor(barrial, league)).toMatchObject({ kind: "match", rival: 3 });
    league = others(barrial, play(barrial, league, false), strongest);
    expect(nextFor(barrial, league)).toEqual({ kind: "lost", place: 2 });
  });

  it("knows when the first place is out of reach", () => {
    let league = newLeague(1);
    const strongest = (a: number, b: number) => Math.max(a, b);
    league = others(barrial, play(barrial, league, false), strongest);
    expect(canStillWin(barrial, league)).toBe(true);
    league = others(barrial, play(barrial, league, false), strongest);
    expect(canStillWin(barrial, league)).toBe(false);
  });

  it("settles a tie of wins by the difference of points", () => {
    // The player loses only to the champion, who loses only to rival 1, always by 5 points.
    const winner = (a: number, b: number) => (a === 1 && b === 3 ? 1 : Math.max(a, b));
    const end = (margin: number) => {
      let league = newLeague(1);
      for (const won of [true, true, false])
        league = others(barrial, play(barrial, league, won, won ? margin : 5), winner);
      return league;
    };
    expect(nextFor(barrial, end(6))).toEqual({ kind: "won" });
    expect(standings(barrial, end(6)).map((row) => row.difference)).toEqual([7, 5, -6, -6]);
    expect(nextFor(barrial, end(4))).toEqual({ kind: "lost", place: 2 });
  });

  it("settles a tie of wins and of points with one more partido", () => {
    // The player loses only to the champion, who loses only to rival 1.
    let league = newLeague(1);
    const winner = (a: number, b: number) => (a === 1 && b === 3 ? 1 : Math.max(a, b));
    for (const won of [true, true, false])
      league = others(barrial, play(barrial, league, won), winner);
    expect(nextFor(barrial, league)).toEqual({ kind: "playoff", rival: 3, won: [0, 0] });
    expect(nextFor(barrial, play(barrial, league, true))).toEqual({ kind: "won" });
    const lost = play(barrial, league, false);
    expect(nextFor(barrial, lost)).toEqual({ kind: "lost", place: 2 });
    expect(standings(barrial, lost)[0].team).toBe(3);
  });

  it("has the rivals of a longer tie play first, and the player only whoever is left", () => {
    // 1 beats 2, 2 beats 3, 3 beats 1, and the player beats only 1: 2, 3 and the player tie.
    let league = newLeague(1);
    const winner = (a: number, b: number) => (a === 1 && b === 3 ? 3 : a);
    const wins = [true, true, false];
    for (const won of wins) {
      league = play(barrial, league, won);
      const next = due(barrial, league).filter((match) => !match.playoff);
      for (const match of next)
        league = withPartido(league, match, by(match.a, winner(match.a, match.b), 5));
    }
    const top = standings(barrial, league).filter((row) => row.won === 2);
    expect(top.map((row) => row.team).sort()).toEqual([PLAYER, 3]);

    // All of them with one win but the player, who has none: the three play it out alone.
    let three = newLeague(1);
    for (let i = 0; i < 3; i++) {
      three = play(barrial, three, false);
      for (const match of due(barrial, three).filter((m) => !m.playoff))
        three = withPartido(three, match, by(match.a, winner(match.a, match.b), 5));
    }
    expect(due(barrial, three)).toEqual([{ a: 1, b: 2, playoff: true }]);
    three = others(barrial, three, (_, b) => b);
    expect(three.playoff).toHaveLength(2);
    expect(standings(barrial, three)[0].team).toBe(3);
    expect(nextFor(barrial, three)).toEqual({ kind: "lost", place: 4 });
  });

  it("plays each match to the best of three in the Nacional", () => {
    let league = play(nacional, newLeague(1), true);
    expect(nextFor(nacional, league)).toEqual({ kind: "match", rival: 1, won: [1, 0] });
    expect(due(nacional, league)).toEqual([]);
    league = play(nacional, league, false);
    expect(nextFor(nacional, league)).toEqual({ kind: "match", rival: 1, won: [1, 1] });
    league = others(nacional, play(nacional, league, true));
    expect(nextFor(nacional, league)).toEqual({ kind: "match", rival: 2, won: [0, 0] });
    expect(standings(nacional, league).every((row) => row.played === 1)).toBe(true);
  });
});

describe("a league read back", () => {
  const league = others(nacional, play(nacional, play(nacional, newLeague(9), true), true));

  it("is the one kept", () => {
    expect(parseLeague(nacional, JSON.parse(JSON.stringify(league)))).toEqual(league);
  });

  it.each([
    null,
    {},
    { ...league, seed: "x" },
    { ...league, playoff: null },
    { ...league, matches: [{ a: 0, b: 6, won: [1, 0], points: [9, 9] }] }, // no such rival
    { ...league, matches: [{ a: 2, b: 1, won: [1, 0], points: [9, 9] }] },
    { ...league, matches: [{ a: 0, b: 1, won: [2, 2], points: [9, 9] }] }, // two winners
    { ...league, matches: [{ a: 0, b: 1, won: [3, 0], points: [9, 9] }] },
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
    expect(parseLeague(nacional, raw)).toBeNull();
  });
});

it("a best of ten is the first to six", () => {
  expect([1, 3, 5, 10].map(toWin)).toEqual([1, 2, 3, 6]);
});
