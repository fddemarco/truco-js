/** A bot's Elo as the player reads it: to the nearest 100, because less than that can't be noticed
 * in play. The exact one still puts the bots in order and in groups. */
export function shownElo(elo: number): number;
export function shownElo(elo: number | undefined): number | undefined;
export function shownElo(elo: number | undefined): number | undefined {
  return elo === undefined ? undefined : Math.round(elo / 100) * 100;
}
