/** A match of the story at the table: dealing it, and telling the story how it ended. */
import { CHARACTER_NAMES } from "$lib/avatar/names";
import { speedOf } from "$lib/animation";
import { api, type GameView, type SeatSetup } from "$lib/api/client";
import type { TrucoSession } from "$lib/gameSession.svelte";
import { log } from "$lib/log";
import { nameAs } from "$lib/profile/username";
import { profile } from "$lib/profile.svelte";
import { DEFAULT_SCORING, scoringSetup, type ScoringPrefs } from "$lib/scoring";
import { withVersion } from "$lib/setup/variants";
import { createTable } from "$lib/table/create";
import { loadHostedBots } from "$lib/table/storage";
import { versionFor } from "./league";
import { finish, look, rivalOf, sit, story, versionIn, type Kind } from "./story.svelte";
import { botFaced, Tells } from "./tells.svelte";
import { FINAL_TARGET, TIER_IDS, TIERS, tellsOf, type Rival, type TierId } from "./tiers";

/** Where a table goes when it is over: its league, or null if it isn't the story's. */
export function leagueOf(gameId: string): string | null {
  const { table } = story();
  return table?.id === gameId ? `/truco/story/${table.tier}` : null;
}

/** The points and the version of truco of a match, the rival's own unless another was drawn
 * (`versionIn`). A version is for the league's matches: what settles a tie, the champion's series
 * and the final go by the rulebook. */
export function scoringFor(
  tier: TierId,
  kind: Kind,
  rival: Rival,
  version = rival.version,
): ScoringPrefs {
  const { target, series } = TIERS[tier];
  const points = {
    match: target,
    playoff: target,
    series: series?.target ?? target,
    final: FINAL_TARGET,
  };
  const usual = { ...DEFAULT_SCORING, target: points[kind] };
  return kind === "match" && version ? withVersion(usual, version) : usual;
}

/** Deals a match against someone of the story: its table's id, or what failed. */
function dealTo(who: Rival, scoring: ScoringPrefs): Promise<{ id: string } | { error: string }> {
  const seats: SeatSetup[] = [
    { kind: "human", name: nameAs(look()), character: look(), bot_preset: null },
    {
      kind: "client_bot",
      name: CHARACTER_NAMES[who.character],
      character: who.character,
      bot_preset: null,
      client_bot: who.bot,
    },
  ];
  return createTable({
    path: "/api/games",
    body: {
      mode: "strict",
      format: "pica_pica",
      seats,
      // One against one the teams are the players; a team's name is shorter than a person's.
      team_names: [nameAs(look()).slice(0, 24).trim(), CHARACTER_NAMES[who.character]],
      scoring: scoringSetup(scoring),
      speed: speedOf(profile.timing),
    },
    people: [nameAs(look()), null],
    bots: { 1: who.bot },
  });
}

/** Deals a match against a rival of the tier (`rivalOf`): its table's path, or what failed. */
export async function deal(
  tier: TierId,
  kind: Kind,
  rival: number,
): Promise<{ path: string } | { error: string }> {
  const playing = story().table;
  if (playing) return { path: `/play/${playing.id}` };
  const who = rivalOf(tier, kind, rival);
  const table = await dealTo(who, scoringFor(tier, kind, who, versionIn(tier, rival)));
  if ("error" in table) return table;
  sit({ id: table.id, tier, kind, rival });
  log.info("story.dealt", { game_id: table.id, tier, kind, rival: who.id });
  return { path: `/play/${table.id}` };
}

/** How a league is played, to practise for it. Where there are several versions of truco, one of
 * them at random. */
export function practiceFor(tier: TierId, random = Math.random): ScoringPrefs {
  const { rivals } = TIERS[tier];
  const rival = Math.floor(random() * rivals.length);
  const version = versionFor(TIERS[tier], rival + 1, 0, Math.floor(random() * 2 ** 32));
  return scoringFor(tier, "match", rivals[rival], version);
}

/** Rock's other pupil, who practises with the player. */
export const partner = (): Rival => rivalOf(TIER_IDS[0], "match", 1);

/** Deals a match against the other pupil that is worth nothing: the story doesn't hear of it. */
export async function dealFriendly(
  scoring: ScoringPrefs,
): Promise<{ path: string } | { error: string }> {
  const table = await dealTo(partner(), scoring);
  if ("error" in table) return table;
  log.info("story.friendly", { game_id: table.id });
  return { path: `/play/${table.id}` };
}

/** The rivals' faces at a table with this browser's bots: in a match of the story, as its rival
 * is, and at any other, as good as each bot is. Rock doesn't give his away while he teaches. */
export function tellsAt(game: TrucoSession): Tells | null {
  const { table, lesson } = story();
  const bots = loadHostedBots(game.gameId);
  if (!Object.keys(bots).length || lesson === game.gameId) return null;
  const rival =
    table?.id === game.gameId ? rivalOf(table.tier, table.kind, table.rival) : undefined;
  const chances = rival && (rival.tells ?? TIERS[table!.tier].tells);
  return new Tells({
    id: game.gameId,
    rival: (view) => {
      const seat = botFaced(view, (s) => s in bots);
      return seat === null ? null : { seat, chances: chances ?? tellsOf(bots[seat].name) };
    },
    mirrors: rival?.mirrors,
    hand: (seat) => game.botHand(seat),
    release: () => void game.refresh(),
  });
}

/** Tell the story about a game on the table, whichever it is: it only listens to its own, once
 * it is over. Giving it up loses it with the points it had, and gives the rival all of theirs. */
export async function tell(view: GameView): Promise<void> {
  if (story().table?.id !== view.id) return;
  const mine = view.seats[0].team;
  if (view.ended) await finish(view.id, [view.score[mine], view.target]);
  else if (view.result) await finish(view.id, [view.score[mine], view.score[1 - mine]]);
}

/**
 * How the match left on the table is, when the player comes back to the story without it: it
 * can go on, it had ended, or it is no longer there. A match left for so long that this device
 * dropped it counts as left, so it is lost without a point.
 */
export async function lookBack(): Promise<"open" | "ended" | "gone" | null> {
  const table = story().table;
  if (!table) return null;
  const res = await api
    .GET("/api/games/{game_id}", { params: { path: { game_id: table.id } } })
    .catch(() => null);
  if (res?.data) await tell(res.data as GameView);
  else if (res?.response.status === 404) {
    log.warn("story.match_gone", { game_id: table.id });
    const { tier, kind, rival } = table;
    const scoring = scoringFor(tier, kind, rivalOf(tier, kind, rival), versionIn(tier, rival));
    await finish(table.id, [0, scoring.target]);
    return "gone";
  }
  return story().table ? "open" : "ended";
}
