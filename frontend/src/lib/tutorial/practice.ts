/** A lesson's practice game: this device's player against bots, then the table. */
import { goto } from "$app/navigation";
import type { SeatSetup } from "$lib/api/client";
import { speedOf } from "$lib/animation";
import type { Character } from "$lib/avatar/avatar";
import { ratedBot } from "$lib/bots/roster";
import { log } from "$lib/log";
import { nameAs } from "$lib/profile/username";
import { profile } from "$lib/profile.svelte";
import { createTable } from "$lib/table/create";
import type { Level } from "./levels";

const BOT_PRESET = "prolijo";

/** The seats: the player first, then the level's rival, or bots playing the balanced preset. */
export function practiceSeats(
  { format, rival }: Level["practice"],
  name: string,
  character: Character | null,
): SeatSetup[] {
  const bot: SeatSetup = rival
    ? {
        kind: "client_bot",
        name: "",
        character: null,
        bot_preset: null,
        client_bot: rival,
        marker: ratedBot(rival)?.marker ?? null,
      }
    : { kind: "bot", name: "", character: null, bot_preset: BOT_PRESET };
  const bots = format === "pica_pica" ? 1 : 5;
  return [
    { kind: "human", name, character, bot_preset: null },
    ...Array.from({ length: bots }, () => ({ ...bot })),
  ];
}

/** Creates the game and opens it; returns an error message if it couldn't. */
export async function startPractice({ id: level, practice }: Level): Promise<string | null> {
  const { format, mode, rival } = practice;
  const table = await createTable({
    path: "/api/games",
    body: {
      mode,
      format,
      seats: practiceSeats(practice, nameAs(profile.character), profile.character),
      team_names: null,
      scoring: null,
      speed: speedOf(profile.timing),
    },
    people: [nameAs(profile.character)],
    ...(rival && { bots: { 1: rival } }),
  });
  if ("error" in table) return table.error;
  log.info("tutorial.practice", { level, format, mode, rival, game_id: table.id });
  await goto(`/play/${table.id}`);
  return null;
}
