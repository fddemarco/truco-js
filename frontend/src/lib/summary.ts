/**
 * The numbers of the end's summaries that the server doesn't send: a team's, put together from
 * its players', and how lucky someone was next to the whole table.
 */
import type { PlayerSummary } from "$lib/api/client";

/** What a summary's tiles show: a player's own numbers, or a team's. */
export type Summary = Omit<
  PlayerSummary,
  "seat" | "good_bluffs" | "signals" | "signal_turns" | "signal_hands" | "behind" | "feats"
>;

export function averageStrength(players: Pick<Summary, "strength">[]): number {
  return players.reduce((sum, p) => sum + p.strength, 0) / players.length;
}

/** How much better than the table's their cards were, to one decimal: never -0. */
export function luck(strength: number, average: number): number {
  return Math.round((strength - average) * 10) / 10 || 0;
}

/** The medallion for that luck: next to the table's average, it was neither good nor bad. */
export function luckMedal(luck: number): "luckiest" | "unluckiest" | "even_luck" {
  if (Math.abs(luck) <= 0.3) return "even_luck";
  return luck > 0 ? "luckiest" : "unluckiest";
}

/** "+0.9", "−0.9", "0". */
export function signed(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0";
}

/** A team's numbers: its best hand and best tally, its players' average hand, and the rest added up. */
export function teamSummary(players: Summary[]): Summary {
  const sum = (count: (p: Summary) => number) => players.reduce((n, p) => n + count(p), 0);
  // the first of them on a tie, as the server does
  const best = (hand: (p: Summary) => Summary["best_hand"]) =>
    players.map(hand).reduce((a, b) => ((b.value - a.value || a.hand_no - b.hand_no) > 0 ? b : a));
  return {
    strength: averageStrength(players),
    best_hand: best((p) => p.best_hand),
    best_tally: best((p) => p.best_tally),
    rounds: sum((p) => p.rounds),
    envidos: sum((p) => p.envidos),
    truco_calls: sum((p) => p.truco_calls),
    envido_calls: sum((p) => p.envido_calls),
    bluffs: sum((p) => p.bluffs),
    quieros: sum((p) => p.quieros),
    no_quieros: sum((p) => p.no_quieros),
    decks: sum((p) => p.decks),
    points: players.some((p) => p.points == null) ? null : sum((p) => p.points ?? 0),
  };
}
