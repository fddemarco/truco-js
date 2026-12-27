/**
 * A league of the story mode: everyone plays everyone once, and only the first goes up. These are
 * its rules and nothing else: who plays the partidos between rivals is `field.ts`, and what is
 * kept, `story.svelte.ts`.
 *
 * Teams are numbers: 0 is the player, and `i` is the tier's rival `i - 1`, so the last one is the
 * champion. The player meets them in that order, the champion in the last round.
 */
import { toWin, type Tier } from "./tiers.ts";

export const PLAYER = 0;

/** How two teams did against each other: the partidos each has won, and its points in all of
 * them. */
export interface Match {
  a: number;
  b: number;
  won: [number, number];
  points: [number, number];
}

export interface League {
  /** What the partidos between rivals are dealt from. */
  seed: number;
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

/** What the player has ahead. `match` is how it goes against that rival: the player's first. */
export type Next =
  | { kind: "match" | "playoff"; rival: number; won: [number, number] }
  | { kind: "won" }
  | { kind: "lost"; place: number };

export const newLeague = (seed: number): League => ({ seed, matches: [], playoff: [] });

const teamsOf = (tier: Tier): number => tier.rivals.length + 1;

/** Each round's matches. With an odd number of teams one is free in each, and the player's free
 * round is the one before the last, so that nobody has rested more when the champion comes. */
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

const between = (matches: readonly Match[], a: number, b: number) =>
  matches.find((m) => m.a === a && m.b === b);
const winnerOf = (match: Match | undefined, need: number): number | null =>
  !match ? null : match.won[0] >= need ? match.a : match.won[1] >= need ? match.b : null;

/** The table: matches won, then the difference of points, then whoever is better known. */
export function standings(tier: Tier, league: League): Row[] {
  const need = toWin(tier.bestOf);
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

const over = (tier: Tier, rows: readonly Row[]) =>
  rows.every((row) => row.played === teamsOf(tier) - 1);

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

/** How the player's match against a rival ended; null if it hasn't. */
export function against(tier: Tier, league: League, rival: number): "won" | "lost" | null {
  const winner = winnerOf(between(league.matches, PLAYER, rival), toWin(tier.bestOf));
  return winner === null ? null : winner === PLAYER ? "won" : "lost";
}

/** How many of the player's matches are over: they come in the order of the rivals. */
function matchesOver(tier: Tier, league: League): number {
  const need = toWin(tier.bestOf);
  const open = tier.rivals.findIndex(
    (_, i) => winnerOf(between(league.matches, PLAYER, i + 1), need) === null,
  );
  return open < 0 ? tier.rivals.length : open;
}

/** The matches between rivals that should have been played by now, in order. */
export function due(tier: Tier, league: League): { a: number; b: number; playoff: boolean }[] {
  const need = toWin(tier.bestOf);
  const done = matchesOver(tier, league);
  const all = rounds(tier);
  const reached =
    done === tier.rivals.length
      ? all.length
      : all.findIndex((round) => round[0][0] === PLAYER && round[0][1] === done + 1);
  const missing = all
    .slice(0, reached)
    .flat()
    .filter(([a, b]) => a !== PLAYER && winnerOf(between(league.matches, a, b), need) === null)
    .map(([a, b]) => ({ a, b, playoff: false }));
  if (missing.length) return missing;
  const rows = standings(tier, league);
  if (!over(tier, rows)) return [];
  const next = nextPlayoff(rows, league);
  return typeof next === "number" || next[0] === PLAYER
    ? []
    : [{ a: next[0], b: next[1], playoff: true }];
}

/** What comes now for the player; null while partidos between rivals are missing. */
export function nextFor(tier: Tier, league: League): Next | null {
  const done = matchesOver(tier, league);
  if (done < tier.rivals.length) {
    const rival = done + 1;
    const won = between(league.matches, PLAYER, rival)?.won ?? [0, 0];
    return { kind: "match", rival, won: [...won] };
  }
  if (due(tier, league).length) return null;
  const rows = standings(tier, league);
  const next = nextPlayoff(rows, league);
  if (typeof next !== "number") return { kind: "playoff", rival: next[1], won: [0, 0] };
  if (next === PLAYER) return { kind: "won" };
  return { kind: "lost", place: rows.findIndex((row) => row.team === PLAYER) + 1 };
}

/** Whether the player can still win as many matches as whoever ends first: the difference of
 * points is anyone's until the last one. */
export function canStillWin(tier: Tier, league: League): boolean {
  const rows = standings(tier, league);
  const mine = rows.find((row) => row.team === PLAYER)!;
  const best = mine.won + tier.rivals.length - mine.played;
  return rows.every((row) => row.won <= best);
}

/** The league with one more partido played, and the points each made: whoever has more won. */
export function withPartido(
  league: League,
  { a, b, playoff }: { a: number; b: number; playoff: boolean },
  points: readonly [number, number],
): League {
  const part = playoff ? "playoff" : "matches";
  const before = between(league[part], a, b);
  const first = points[0] > points[1];
  const add = (x: number, y: number, to: [number, number] = [0, 0]): [number, number] => [
    to[0] + x,
    to[1] + y,
  ];
  const match: Match = {
    a,
    b,
    won: add(Number(first), Number(!first), before?.won),
    points: add(points[0], points[1], before?.points),
  };
  const others = league[part].filter((m) => m.a !== a || m.b !== b);
  return { ...league, [part]: [...others, match] };
}

/** A league kept in the browser, or null if it can't be one of this tier's. */
export function parseLeague(tier: Tier, raw: unknown): League | null {
  if (!raw || typeof raw !== "object") return null;
  const { seed, matches, playoff } = raw as Record<string, unknown>;
  if (!Number.isSafeInteger(seed)) return null;
  const read = (list: unknown, need: number): Match[] | null => {
    if (!Array.isArray(list)) return null;
    const seen = new Set<string>();
    const good = list.every((m) => {
      if (!m || typeof m !== "object" || !Array.isArray(m.won) || m.won.length !== 2) return false;
      const teams = [m.a, m.b];
      const key = teams.join();
      const fits =
        teams.every((x) => Number.isInteger(x) && x >= 0 && x < teamsOf(tier)) &&
        m.a < m.b &&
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
      ? list.map(({ a, b, won, points }: Match) => ({
          a,
          b,
          won: [won[0], won[1]],
          points: [points[0], points[1]],
        }))
      : null;
  };
  const played = read(matches, toWin(tier.bestOf));
  const settling = read(playoff, 1);
  return played && settling ? { seed: Number(seed), matches: played, playoff: settling } : null;
}
