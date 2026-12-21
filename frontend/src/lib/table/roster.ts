/**
 * A game's rated bots for its setup page, from the roster the lab writes (`pnpm games-lab
 * <game> elo`: every bot's Elo, anchored on random = 1000): the server's levels, played on the
 * server, and the browser bots this game offers, played by the host's browser (`seatBots.ts`).
 * Grouped by tier, strongest first, as the setup page's bot grid shows them.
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
export type BotChoiceGroup = { tier: "high" | "medium" | "low"; bots: BotChoice[] };

export const levelChoice = (level: string) => `level:${level}`;
export const browserChoice = (name: string) => `bot:${name}`;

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
  const choices: (BotChoice & { tier: string })[] = [
    ...levels.map((l) => ({
      value: levelChoice(l),
      name: label(l),
      elo: elo.get(l)?.elo,
      tier: elo.get(l)?.tier ?? "low",
      browser: false,
    })),
    ...offered
      .filter((n) => elo.has(n))
      .map((n) => ({
        value: browserChoice(n),
        name: label(n),
        elo: elo.get(n)!.elo,
        tier: elo.get(n)!.tier,
        browser: true,
      })),
  ].sort((a, b) => (b.elo ?? 0) - (a.elo ?? 0));
  return (["high", "medium", "low"] as const).map((tier) => ({
    tier,
    bots: choices.filter((c) => c.tier === tier).map(({ tier: _, ...c }) => c),
  }));
}

/** A roster bot's spec by name, or null. */
export const specIn = (roster: Roster, name: string) =>
  roster.bots.find((b) => b.name === name)?.spec ?? null;
