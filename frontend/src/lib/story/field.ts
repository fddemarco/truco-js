/**
 * The matches of a league between rivals: their own bots play them in this browser in an
 * instant, so the table of positions is true. Loaded only when some are due, since the bots bring
 * their weights.
 *
 * They go by the rulebook whatever version each rival plays with the player: the sim has no
 * flor (docs/story-mode.md).
 */
import { build, Observation, observe, type Bot } from "../bots/bots/index.ts";
import { botSpec } from "../bots/roster.ts";
import { Match } from "../bots/sim/match.ts";
import { mix, Rng } from "../bots/sim/rng.ts";
import { due, withMatch, type League } from "./league.ts";
import type { Tier } from "./tiers.ts";

function botOf(tier: Tier, team: number): Bot {
  const { bot } = tier.rivals[team - 1];
  const spec = botSpec(bot);
  if (!spec) throw new Error(`no bot for ${bot}`);
  return build(spec);
}

/** The points each of two bots ends a match with. */
export function playMatch(bots: readonly [Bot, Bot], target: number, rng: Rng): [number, number] {
  const match = new Match(target, rng.int(2));
  const seen = new Observation();
  for (const bot of bots) bot.reset?.();
  while (!match.finished) {
    const duel = match.deal(rng);
    while (!duel.finished) {
      const seat = duel.toAct;
      observe(duel, seat, seen);
      const action = bots[seat].act(seen, rng);
      duel.apply(seen.isLegal(action) ? action : seen.legal[0]);
    }
    match.close();
  }
  return [match.score[0], match.score[1]];
}

/** The league with every match between rivals that was due. The same league always gives the
 * same results: closing the app halfway changes nothing. */
export async function playField(tier: Tier, league: League): Promise<League> {
  const bots = new Map<number, Bot>();
  const bot = (team: number) => {
    if (!bots.has(team)) bots.set(team, botOf(tier, team));
    return bots.get(team)!;
  };
  let now = league;
  for (let next = due(tier, now)[0]; next; next = due(tier, now)[0]) {
    const { a, b, leg, playoff } = next;
    const before = (playoff ? now.playoff : now.matches).find(
      (m) => m.a === a && m.b === b && m.leg === leg,
    );
    const game = leg * now.bestOf + (before ? before.won[0] + before.won[1] : 0);
    const rng = new Rng(mix(league.seed, a, b, game, Number(playoff)));
    now = withMatch(now, next, playMatch([bot(a), bot(b)], tier.target, rng));
    await new Promise((resolve) => setTimeout(resolve)); // the page goes on drawing
  }
  return now;
}
