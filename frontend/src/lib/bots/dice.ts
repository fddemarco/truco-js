/**
 * The setup page's dice: every bot seat gets a bot drawn at random from everything the table
 * can seat there, and a character drawn from those still free, so bot matches don't repeat.
 * In strict pica-pica the pool is the rated roster (the RL champion at its four levels
 * included), in strict parejas and redonda every fair team bot (a core × a seña layer), and
 * elsewhere the classic server bots. Partners in a team format share one draw, so a team
 * speaks one seña layer.
 *
 * Bots that play any legal move at random are left out: they are the lab's baseline, not a
 * rival (they can still be picked by hand).
 */
import { ROSTER } from "./roster.ts";
import { TEAM_CORES, TEAM_LAYERS, teamKey } from "./teamCatalog.ts";

/** Which bots a table seats: rated (strict pica-pica), team (strict parejas and redonda), or
 * the classic server bots. */
export type BotPool = "rated" | "team" | "classic";

const BASELINE = "random";

/** The seat values ("rated:…", "team:…", "preset:…") the dice may draw. `presets` are the
 * server's preset keys. */
export function dicePool(pool: BotPool, presets: readonly string[]): string[] {
  if (pool === "rated")
    return ROSTER.filter((b) => b.key !== BASELINE).map((b) => `rated:${b.key}`);
  if (pool === "team")
    return TEAM_CORES.filter((c) => c.key !== BASELINE).flatMap((c) =>
      TEAM_LAYERS.map((l) => teamKey(c.key, l.key)),
    );
  return presets.filter((k) => k !== BASELINE).map((k) => `preset:${k}`);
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
  const pick = () => (values.length ? values[Math.floor(rng() * values.length)] : "preset:prolijo");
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
