/**
 * A league of the story mode: everyone plays everyone, once or twice (`Tier.legs`), and only the
 * first goes up. These are its rules and nothing else: who plays the partidos between rivals is `field.ts`, and what is
 * kept, `story.svelte.ts`.
 *
 * Teams are numbers: 0 is the player, and `i` is the tier's rival `i - 1`. The player meets them in
 * that order, and in the second leg again.
 */
import { mix, Rng } from "../bots/sim/rng.ts";
import type { VersionId } from "../setup/variants.ts";
import { toWin, type Tier } from "./tiers.ts";

export const PLAYER = 0;

/** How two teams did against each other in a leg, from 0: the partidos each has won, and its points
 * in all of them. */
export interface Match {
  a: number;
  b: number;
  leg: number;
  won: [number, number];
  points: [number, number];
}

export interface League {
  /** What the partidos between rivals are dealt from. */
  seed: number;
  /** How it is played: its tier's, as it was when the league began. */
  legs: Tier["legs"];
  bestOf: Tier["bestOf"];
  /** The matches played, one of them maybe halfway. */
  matches: Match[];
  /** The partidos to settle who is first, when several end with as many matches won and the same
   * difference. */
  playoff: Match[];
}

export interface Row {
  team: number;
  played: number;
  won: number;
  /** Points scored less points against, in every partido. */
  difference: number;
}

/** What the player has ahead. `won` is how it goes against that rival: the player's first. */
export type Next =
  | { kind: "match" | "playoff"; rival: number; leg: number; won: [number, number] }
  | { kind: "won" }
  | { kind: "lost"; place: number };

export const newLeague = ({ legs, bestOf }: Tier, seed: number): League => ({
  seed,
  legs,
  bestOf,
  matches: [],
  playoff: [],
});

const teamsOf = (tier: Tier): number => tier.rivals.length + 1;

/** Each round's matches in a leg. With an odd number of teams one is free in each, and the player's
 * free round is the one before the last, so that nobody has rested more when the hardest comes. */
export function rounds(tier: Tier): [number, number][][] {
  const teams = teamsOf(tier);
  const odd = teams % 2 === 1;
  // The circle method: the player stays still and meets place `r` in round `r`, while the others
  // pair up around it.
  const places = odd ? teams : teams - 1;
  const teamAt = (place: number): number | null =>
    !odd || place < places - 1 ? place : place === places ? teams - 1 : null;
  return Array.from({ length: places }, (_, i) => {
    const r = i + 1;
    const pairs: (readonly [number | null, number | null])[] = [[PLAYER, teamAt(r)]];
    for (let d = 1; d <= (places - 1) / 2; d++) {
      const x = ((r - 1 - d + places) % places) + 1;
      const y = ((r - 1 + d) % places) + 1;
      pairs.push([teamAt(Math.min(x, y)), teamAt(Math.max(x, y))]);
    }
    return pairs.filter((p): p is [number, number] => p[0] !== null && p[1] !== null);
  });
}

const between = (matches: readonly Match[], a: number, b: number, leg = 0) =>
  matches.find((m) => m.a === a && m.b === b && m.leg === leg);
const winnerOf = (match: Match | undefined, need: number): number | null =>
  !match ? null : match.won[0] >= need ? match.a : match.won[1] >= need ? match.b : null;

/** The table: matches won, then the difference of points, then whoever is better known. */
export function standings(tier: Tier, league: League): Row[] {
  const need = toWin(league.bestOf);
  const rows: Row[] = Array.from({ length: teamsOf(tier) }, (_, team) => {
    let played = 0;
    let won = 0;
    let difference = 0;
    for (const m of league.matches) {
      if (m.a !== team && m.b !== team) continue;
      const [mine, theirs] = m.a === team ? m.points : [m.points[1], m.points[0]];
      difference += mine - theirs;
      const winner = winnerOf(m, need);
      if (winner === null) continue;
      played++;
      if (winner === team) won++;
    }
    return { team, played, won, difference };
  });
  const settled = playoffWinner(rows, league);
  return rows.sort(
    (x, y) =>
      y.won - x.won ||
      y.difference - x.difference ||
      Number(y.team === settled) - Number(x.team === settled) ||
      y.team - x.team,
  );
}

/** The matches each team plays. */
export const matchesEach = (tier: Tier, league: League): number => tier.rivals.length * league.legs;

const over = (tier: Tier, league: League, rows: readonly Row[]) =>
  rows.every((row) => row.played === matchesEach(tier, league));

/** Who shares the first place, with as many wins and the same difference, the player last: they
 * only play whoever is left of the rest. */
function tied(rows: readonly Row[]): number[] {
  const [first] = [...rows].sort((x, y) => y.won - x.won || y.difference - x.difference);
  return rows
    .filter((row) => row.won === first.won && row.difference === first.difference)
    .map((row) => row.team)
    .sort((x, y) => Number(x === PLAYER) - Number(y === PLAYER) || x - y);
}

/** The next partido to settle the first place: the winner stays, until one is left. */
function nextPlayoff(rows: readonly Row[], league: League): [number, number] | number {
  const [first, ...rest] = tied(rows);
  let champion = first;
  for (const team of rest) {
    const [a, b] = [Math.min(champion, team), Math.max(champion, team)];
    const winner = winnerOf(between(league.playoff, a, b), 1);
    if (winner === null) return [a, b];
    champion = winner;
  }
  return champion;
}

function playoffWinner(rows: readonly Row[], league: League): number | null {
  if (!league.playoff.length) return null;
  const next = nextPlayoff(rows, league);
  return typeof next === "number" ? next : null;
}

const isOver = (league: League, a: number, b: number, leg: number): boolean =>
  winnerOf(between(league.matches, a, b, leg), toWin(league.bestOf)) !== null;

/** The leg of the player's match against a rival that isn't over, or the last one. */
export function legAgainst(league: League, rival: number): number {
  let leg = 0;
  while (leg < league.legs - 1 && isOver(league, PLAYER, rival, leg)) leg++;
  return leg;
}

/** How many of the player's matches are over: they come in the order of the rivals, leg by leg. */
function matchesOver(tier: Tier, league: League): number {
  const { length } = tier.rivals;
  let done = 0;
  while (
    done < matchesEach(tier, league) &&
    isOver(league, PLAYER, (done % length) + 1, Math.floor(done / length))
  )
    done++;
  return done;
}

/** How the player's match against a rival ended in the leg being played; null if it hasn't. */
export function against(tier: Tier, league: League, rival: number): "won" | "lost" | null {
  const leg = Math.min(Math.floor(matchesOver(tier, league) / tier.rivals.length), league.legs - 1);
  const winner = winnerOf(between(league.matches, PLAYER, rival, leg), toWin(league.bestOf));
  return winner === null ? null : winner === PLAYER ? "won" : "lost";
}

/** The version of truco of the player's partidos against a rival in a leg: the rival's own, or one
 * drawn from the league's. The same seed always draws the same. None: the reglamento. */
export function versionFor(
  tier: Tier,
  rival: number,
  leg: number,
  seed: number,
): VersionId | undefined {
  const { versions, rivals } = tier;
  return versions
    ? versions[new Rng(mix(seed, PLAYER, rival, leg)).int(versions.length)]
    : rivals[rival - 1].version;
}

/** A partido between two teams that has to be played. */
export interface Fixture {
  a: number;
  b: number;
  leg: number;
  playoff: boolean;
}

/** The matches between rivals that should have been played by now, in order. */
export function due(tier: Tier, league: League): Fixture[] {
  const once = rounds(tier);
  const all = Array.from({ length: league.legs }, (_, leg) =>
    once.map((round) => round.map(([a, b]): Fixture => ({ a, b, leg, playoff: false }))),
  ).flat();
  // Up to the round of the player's next match.
  const reached = all.findIndex((round) =>
    round.some(({ a, b, leg }) => a === PLAYER && !isOver(league, a, b, leg)),
  );
  const missing = all
    .slice(0, reached < 0 ? all.length : reached)
    .flat()
    .filter(({ a, b, leg }) => a !== PLAYER && !isOver(league, a, b, leg));
  if (missing.length) return missing;
  const rows = standings(tier, league);
  if (!over(tier, league, rows)) return [];
  const next = nextPlayoff(rows, league);
  return typeof next === "number" || next[0] === PLAYER
    ? []
    : [{ a: next[0], b: next[1], leg: 0, playoff: true }];
}

/** What comes now for the player; null while partidos between rivals are missing. */
export function nextFor(tier: Tier, league: League): Next | null {
  const done = matchesOver(tier, league);
  if (done < matchesEach(tier, league)) {
    const rival = (done % tier.rivals.length) + 1;
    const leg = Math.floor(done / tier.rivals.length);
    const won = between(league.matches, PLAYER, rival, leg)?.won ?? [0, 0];
    return { kind: "match", rival, leg, won: [...won] };
  }
  if (due(tier, league).length) return null;
  const rows = standings(tier, league);
  const next = nextPlayoff(rows, league);
  if (typeof next !== "number") return { kind: "playoff", rival: next[1], leg: 0, won: [0, 0] };
  if (next === PLAYER) return { kind: "won" };
  return { kind: "lost", place: rows.findIndex((row) => row.team === PLAYER) + 1 };
}

/** Whether the player can still win as many matches as whoever ends first: the difference of
 * points is anyone's until the last one. */
export function canStillWin(tier: Tier, league: League): boolean {
  const rows = standings(tier, league);
  const mine = rows.find((row) => row.team === PLAYER)!;
  const best = mine.won + matchesEach(tier, league) - mine.played;
  return rows.every((row) => row.won <= best);
}

/** The league with one more partido played, and the points each made: whoever has more won. */
export function withPartido(
  league: League,
  { a, b, leg, playoff }: Fixture,
  points: readonly [number, number],
): League {
  const part = playoff ? "playoff" : "matches";
  const before = between(league[part], a, b, leg);
  const first = points[0] > points[1];
  const add = (x: number, y: number, to: [number, number] = [0, 0]): [number, number] => [
    to[0] + x,
    to[1] + y,
  ];
  const match: Match = {
    a,
    b,
    leg,
    won: add(Number(first), Number(!first), before?.won),
    points: add(points[0], points[1], before?.points),
  };
  const others = league[part].filter((m) => m !== before);
  return { ...league, [part]: [...others, match] };
}

/** How leagues were played before they kept it: everyone once, the Nacional to the best of three.
 * One that was halfway goes on like that. */
const formerly = (tier: Tier): Pick<League, "legs" | "bestOf"> => ({
  legs: 1,
  bestOf: tier.id === "nacional" ? 3 : 1,
});

/** A league kept in the browser, or null if it can't be one of this tier's. */
export function parseLeague(tier: Tier, raw: unknown): League | null {
  if (!raw || typeof raw !== "object") return null;
  const { seed, matches, playoff, ...kept } = raw as Record<string, unknown>;
  if (!Number.isSafeInteger(seed)) return null;
  const { legs, bestOf } = "legs" in kept ? (kept as unknown as League) : formerly(tier);
  if (![1, 2].includes(legs) || ![1, 3, 5].includes(bestOf)) return null;
  const read = (list: unknown, need: number, most: number): Match[] | null => {
    if (!Array.isArray(list)) return null;
    const seen = new Set<string>();
    const all = list.map((m) => (m && typeof m === "object" ? { leg: 0, ...m } : null));
    const good = all.every((m) => {
      if (!m || !Array.isArray(m.won) || m.won.length !== 2) return false;
      const teams = [m.a, m.b];
      const key = [...teams, m.leg].join();
      const fits =
        teams.every((x) => Number.isInteger(x) && x >= 0 && x < teamsOf(tier)) &&
        m.a < m.b &&
        Number.isInteger(m.leg) &&
        m.leg >= 0 &&
        m.leg < most &&
        m.won.every((x: unknown) => Number.isInteger(x) && Number(x) >= 0 && Number(x) <= need) &&
        m.won[0] + m.won[1] < 2 * need &&
        Array.isArray(m.points) &&
        m.points.length === 2 &&
        m.points.every((x: unknown) => Number.isInteger(x) && Number(x) >= 0) &&
        !seen.has(key);
      seen.add(key);
      return fits;
    });
    return good
      ? all.map(({ a, b, leg, won, points }: Match) => ({
          a,
          b,
          leg,
          won: [won[0], won[1]],
          points: [points[0], points[1]],
        }))
      : null;
  };
  const played = read(matches, toWin(bestOf), legs);
  const settling = read(playoff, 1, 1);
  return played && settling
    ? { seed: Number(seed), legs, bestOf, matches: played, playoff: settling }
    : null;
}
