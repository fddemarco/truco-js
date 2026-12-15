/** A practice game for a level: this device's player against bots, then the table. */
import { goto } from "$app/navigation";
import { api, errorMessage, type Format, type RuleMode, type SeatSetup } from "$lib/api/client";
import { pruneGames, saveHost } from "$lib/game";
import { joinSeat } from "$lib/gameSession.svelte";
import { log } from "$lib/log";
import type { Character } from "$lib/avatar/avatar";
import { profile, speedFor } from "$lib/profile.svelte";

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
      speed: speedFor(seats.length),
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
