/**
 * Elo ratings for bots now and players later, on the usual 400-point logistic scale: a
 * 400-point gap means the stronger side wins 10 partidos for every 1 it loses.
 *
 * - `fit` rates a field at once from a round robin (Bradley-Terry by maximum likelihood),
 *   so the order of the games doesn't matter: how the lab rates the bots.
 * - `update` is the classic one-game step, for players whose rating moves as they play.
 *
 * The scale is anchored on the random bot at 1000.
 */

export const ANCHOR = { name: "random", rating: 1000 };

/** Tiers for matchmaking and difficulty levels, by rating: low is around the random bot and
 * the server's simplest presets, high is the lab's tuned and learned bots. */
export const TIERS = [
  { name: "low", below: 1200 },
  { name: "medium", below: 1450 },
  { name: "high", below: Infinity },
] as const;

export type Tier = (typeof TIERS)[number]["name"];

export function tierOf(rating: number): Tier {
  return TIERS.find((t) => rating < t.below)!.name;
}

/** The chance that a player rated `a` beats one rated `b`. */
export function expected(a: number, b: number): number {
  return 1 / (1 + 10 ** ((b - a) / 400));
}

/** A's new rating after one partido against B: `score` 1 for a win, 0 for a loss. */
export function update(a: number, b: number, score: number, k = 32): number {
  return a + k * (score - expected(a, b));
}

export type Rated = { name: string; rating: number; error: number; games: number };

/**
 * Ratings from `wins[i][j]`, the partidos i won against j, over `games[i][j]` played. Every
 * pair also gets one virtual win each way, so a 100% record still has a finite rating. `error`
 * is one standard error (from the likelihood's curvature).
 */
export function fit(
  names: string[],
  wins: number[][],
  games: number[][],
  anchor = ANCHOR,
): Rated[] {
  const n = names.length;
  const k = Math.LN10 / 400;
  const r = new Float64Array(n);
  const W = wins.map((row, i) => row.map((w, j) => (i === j ? 0 : w + 1)));
  const G = games.map((row, i) => row.map((g, j) => (i === j ? 0 : g + 2)));
  // Minorization-maximization on strengths (Hunter 2004): converges without a step size.
  const s = new Float64Array(n).fill(1);
  for (let it = 0; it < 10_000; it++) {
    let moved = 0;
    for (let i = 0; i < n; i++) {
      let w = 0;
      let d = 0;
      for (let j = 0; j < n; j++) {
        if (i === j || !G[i][j]) continue;
        w += W[i][j];
        d += G[i][j] / (s[i] + s[j]);
      }
      const next = w / d;
      moved = Math.max(moved, Math.abs(Math.log(next / s[i])));
      s[i] = next;
    }
    if (moved < 1e-10) break;
  }
  for (let i = 0; i < n; i++) r[i] = Math.log(s[i]) / k;
  const a = names.indexOf(anchor.name);
  const shift = anchor.rating - (a >= 0 ? r[a] : 0);
  return names.map((name, i) => {
    let info = 0;
    let played = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const e = expected(r[i], r[j]);
      info += G[i][j] * e * (1 - e) * k * k;
      played += games[i][j];
    }
    return { name, rating: r[i] + shift, error: 1 / Math.sqrt(info), games: played };
  });
}
