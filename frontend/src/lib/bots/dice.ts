/**
 * The setup page's dice: every bot seat gets a bot drawn at random from everything the table
 * can seat there, and a character drawn from those still free, so bot matches don't repeat.
 * One against one the pool is the rated roster (the RL champion at its four levels included),
 * and with partners the champion's levels, the other nets and every fair team bot (a core × a signal layer). Partners share one draw, so a
 * team speaks one signal layer.
 *
 * Bots that play any legal move at random are left out: they are the lab's baseline, not a
 * rival (they can still be picked by hand).
 */
import { ROSTER } from "./roster.ts";
import { TEAM_CHAMPION, TEAM_CORES, TEAM_LAYERS, TEAM_NET_KEYS, teamKey } from "./teamCatalog.ts";

/** Which bots a table seats: rated (one against one) or team (with partners). */
export type BotPool = "rated" | "team";

const BASELINE = "random";

/** The seat values ("rated:…", "team:…") the dice may draw. */
export function dicePool(pool: BotPool): string[] {
  if (pool === "rated")
    return ROSTER.filter((b) => b.key !== BASELINE).map((b) => `rated:${b.key}`);
  const styles = TEAM_CORES.filter((c) => c.key !== BASELINE);
  return [
    ...TEAM_CHAMPION.levels.map((l) => l.key),
    ...TEAM_NET_KEYS,
    ...styles.flatMap((c) => TEAM_LAYERS.map((l) => teamKey(c.key, l.key))),
  ];
}

/**
 * A bot for each seat where `isBot[i]` (null elsewhere), drawn from `values`. With `byTeam`,
 * the bot seats of a team (seats of one parity) share one draw. An empty pool draws the
 * default preset.
 */
export function drawBots(
  isBot: readonly boolean[],
  values: readonly string[],
  byTeam: boolean,
  rng: () => number = Math.random,
): (string | null)[] {
  const pick = () => (values.length ? values[Math.floor(rng() * values.length)] : "preset:tidy");
  const teams = new Map<number, string>();
  return isBot.map((bot, i) => {
    if (!bot) return null;
    if (!byTeam) return pick();
    const team = i % 2;
    if (!teams.has(team)) teams.set(team, pick());
    return teams.get(team)!;
  });
}

/** `count` different characters drawn from `free` (as many as there are, if fewer). */
export function drawCharacters<C>(
  free: readonly C[],
  count: number,
  rng: () => number = Math.random,
): C[] {
  const left = [...free];
  const out: C[] = [];
  while (out.length < count && left.length)
    out.push(left.splice(Math.floor(rng() * left.length), 1)[0]);
  return out;
}
