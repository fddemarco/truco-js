/** A practice game for a level: this device's player against bots, then the table. */
import { goto } from "$app/navigation";
import { api, errorMessage, type Format, type RuleMode, type SeatSetup } from "$lib/api/client";
import { pruneGames, saveAssisted, saveHost, saveHostedBots } from "$lib/table/storage";
import { joinSeat } from "$lib/gameSession.svelte";
import { log } from "$lib/log";
import type { Character } from "$lib/avatar/avatar";
import { profile } from "$lib/profile.svelte";
import { speedOf } from "$lib/animation";
import { ROSTER } from "$lib/bots/roster";

const BOT_PRESET = "prolijo";

/** The seats: the player first, the rest bots playing the balanced preset. */
export function practiceSeats(
  format: Format,
  name: string,
  character: Character | null,
): SeatSetup[] {
  const players = format === "pica_pica" ? 2 : 6;
  return Array.from({ length: players }, (_, i) =>
    i === 0
      ? { kind: "human", name, character, bot_id: null, bot_preset: null }
      : { kind: "bot", name: "", character: null, bot_id: null, bot_preset: BOT_PRESET },
  );
}

/** Creates the game and opens it; returns an error message if it couldn't. */
export async function startPractice(
  format: Format,
  mode: RuleMode,
  level: string,
): Promise<string | null> {
  const seats = practiceSeats(format, profile.name, profile.character);
  const created = await api.POST("/api/games", {
    body: {
      mode,
      format,
      seats,
      team_names: null,
      scoring: null,
      speed: speedOf(profile.timing),
    },
  });
  if (created.error || !created.data) return errorMessage(created.error);
  const id = created.data.id;
  pruneGames();
  saveHost(id, created.data.host_token);
  const joined = await joinSeat(id, 0, profile.name).catch(() => null);
  if (!joined || "error" in joined) return joined ? joined.error : "offline";
  log.info("tutorial.practice", { level, format, mode, game_id: id });
  await goto(`/play/${id}`);
  return null;
}

/**
 * Assisted mode's rivals: the champion at its noise levels (expert to easy). The player sits
 * in the other seat with the champion at full strength suggesting every move.
 */
export const ASSISTED_RIVALS = ROSTER.filter((b) => b.level).sort((a, b) => a.elo - b.elo);

/** The rival assisted mode starts with: the easiest level of the champion. */
export const DEFAULT_ASSISTED_RIVAL = ASSISTED_RIVALS[0]?.key ?? "random";

/** The seats of an assisted game: the player, then the rated bot this browser plays. */
export function assistedSeats(
  rival: string,
  name: string,
  character: Character | null,
): SeatSetup[] {
  const none = { bot_id: null, bot_preset: null };
  const marker = ROSTER.find((b) => b.key === rival)?.marker ?? null;
  return [
    { kind: "human", name, character, ...none, client_bot: null },
    { kind: "client_bot", name: "", character: null, ...none, client_bot: rival, marker },
  ];
}

/**
 * Creates an assisted game (strict pica-pica against `rival`, a rated bot this browser plays)
 * and opens it; returns an error message if it couldn't.
 */
export async function startAssisted(rival: string): Promise<string | null> {
  const seats = assistedSeats(rival, profile.name, profile.character);
  const created = await api.POST("/api/games", {
    body: {
      mode: "strict",
      format: "pica_pica",
      seats,
      team_names: null,
      scoring: null,
      speed: speedOf(profile.timing),
    },
  });
  if (created.error || !created.data) return errorMessage(created.error);
  const id = created.data.id;
  pruneGames();
  saveHost(id, created.data.host_token);
  const token = created.data.bot_tokens?.[1];
  if (token) saveHostedBots(id, { 1: { token, name: rival } });
  saveAssisted(id, "coach");
  const joined = await joinSeat(id, 0, profile.name).catch(() => null);
  if (!joined || "error" in joined) return joined ? joined.error : "offline";
  log.info("tutorial.assisted", { rival, game_id: id });
  await goto(`/play/${id}`);
  return null;
}
