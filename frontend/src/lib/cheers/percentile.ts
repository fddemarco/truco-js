/**
 * One way for a game to score its moves ($lib/cheers/grade.ts): by how rare their points are
 * among the bots' plays. The game brings its table of them (`lib/<game>/scores.json`), or one per
 * kind of play when the same points are rarer in some, measured by `tools/scores/measure.py`.
 */
import type { Level, Score } from "./words";

export interface ScoreTable {
  /** How many plays it comes from. */
  plays: number;
  /** [points, their percentile], from the lowest: only the high ones, from the 80th. */
  percentiles: number[][];
}

/** The percentile each level starts at: 10%, 5% and 1% of the plays get there. */
export const PERCENTILES: Record<Level, number> = { 1: 90, 2: 95, 3: 99 };

/** The percentile of a play's points in its game: 0 for too few to be in the table. */
export const percentile = (points: number, { percentiles }: ScoreTable): number =>
  percentiles.findLast(([at]) => points >= at)?.[1] ?? 0;

/** The level of a play by its points. */
export function byPercentile(points: number, table: ScoreTable): Score {
  const at = percentile(points, table);
  return ([3, 2, 1] as const).find((level) => at >= PERCENTILES[level]) ?? 0;
}
