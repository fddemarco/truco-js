/**
 * A game's rated bots for its setup page, from the roster the lab writes (`pnpm games-lab
 * <game> elo`: every bot's Elo, anchored on random = 1000): the server's levels, played on the
 * server, and the browser bots this game offers, played by the host's browser (`seatBots.ts`).
 * Grouped by tier (by the gap to the game's strongest bot), strongest first, as the setup
 * page's bot grid shows them.
 */

export type RosterBot = {
  name: string;
  spec: { family: string; name?: string; params?: Record<string, number | string | null> };
  elo: number;
  error: number;
  tier: string;
};
export type Roster = { units: number; bots: RosterBot[] };

/** A bot a seat can have: `level:<facil|normal|dificil>` on the server, `bot:<name>` in this
 * browser. */
export type BotChoice = { value: string; name: string; elo?: number; browser: boolean };
export type Tier = "high" | "medium" | "low";
export type BotChoiceGroup = { tier: Tier; bots: BotChoice[] };

/** A game's own tiers, by the gap to its strongest bot: the lab's fixed ones (anchored on
 * random moves) don't fit a game where random moves never win, like chinchón. */
export const TIER_GAPS = { high: 150, medium: 400 };
const tierOf = (elo: number | undefined, best: number): Tier =>
  elo === undefined || best - elo > TIER_GAPS.medium
    ? "low"
    : best - elo > TIER_GAPS.high
      ? "medium"
      : "high";

export const levelChoice = (level: string) => `level:${level}`;
export const browserChoice = (name: string) => `bot:${name}`;

/** The bots of a game that only has the server's levels, strongest first. */
export const levelGroups = (label: (name: string) => string): BotChoiceGroup[] =>
  (
    [
      ["high", "dificil"],
      ["medium", "normal"],
      ["low", "facil"],
    ] as const
  ).map(([tier, level]) => ({
    tier,
    bots: [{ value: levelChoice(level), name: label(level), browser: false }],
  }));

/** What a choice is: a server level or a browser bot's name. */
export function parseChoice(value: string): { level: string } | { bot: string } {
  return value.startsWith("bot:")
    ? { bot: value.slice(4) }
    : { level: value.replace(/^level:/, "") };
}

/**
 * The choices for a seat, strongest first, in tier groups: the server's `levels` (rated by
 * the roster's ports of them, when it has them) and the roster's bots named in `offered`.
 */
export function rosterGroups(
  roster: Roster,
  levels: readonly string[],
  offered: readonly string[],
  label: (name: string) => string,
): BotChoiceGroup[] {
  const elo = new Map(roster.bots.map((b) => [b.name, b]));
  const choices: BotChoice[] = [
    ...levels.map((l) => ({
      value: levelChoice(l),
      name: label(l),
      elo: elo.get(l)?.elo,
      browser: false,
    })),
    ...offered
      .filter((n) => elo.has(n))
      .map((n) => ({
        value: browserChoice(n),
        name: label(n),
        elo: elo.get(n)!.elo,
        browser: true,
      })),
  ].sort((a, b) => (b.elo ?? 0) - (a.elo ?? 0));
  const best = choices[0]?.elo ?? 0;
  return (["high", "medium", "low"] as const).map((tier) => ({
    tier,
    bots: choices.filter((c) => tierOf(c.elo, best) === tier),
  }));
}

/** A roster bot's spec by name, or null. */
export const specIn = (roster: Roster, name: string) =>
  roster.bots.find((b) => b.name === name)?.spec ?? null;
