/** The table of Roca's lesson: dealing it, or going back to the one left halfway. */
import { speedOf } from "$lib/animation";
import { api, type SeatSetup } from "$lib/api/client";
import { LESSON_BOT, LESSON_TARGET, lessonDeals } from "$lib/bots/rocaLesson";
import { t } from "$lib/i18n.svelte";
import { log } from "$lib/log";
import { profile } from "$lib/profile.svelte";
import { DEFAULT_SCORING, scoringSetup } from "$lib/scoring";
import { createTable } from "$lib/table/create";
import { look, sitWithRoca, story } from "../story.svelte";

/** Whether the partido left halfway is still on this device, and going on. */
async function goesOn(id: string): Promise<boolean> {
  const res = await api
    .GET("/api/games/{game_id}", { params: { path: { game_id: id } } })
    .catch(() => null);
  // Only a table that is known to be gone, or over, is dealt again.
  if (!res?.data) return res?.response.status !== 404;
  const { ended, result } = res.data as { ended?: unknown; result?: unknown };
  return !ended && !result;
}

/** The lesson's table: its path, or what failed. */
export async function dealLesson(): Promise<{ path: string } | { error: string }> {
  const { lesson } = story();
  if (lesson && (await goesOn(lesson))) return { path: `/play/${lesson}` };
  const seats: SeatSetup[] = [
    { kind: "human", name: profile.name, character: look(), bot_preset: null },
    {
      kind: "client_bot",
      name: "Roca",
      character: "roca",
      bot_preset: null,
      client_bot: LESSON_BOT,
    },
  ];
  const table = await createTable({
    path: "/api/games",
    body: {
      mode: "strict",
      format: "pica_pica",
      seats,
      team_names: [profile.name.slice(0, 24).trim() || t("truco.story.you"), "Roca"],
      scoring: scoringSetup({ ...DEFAULT_SCORING, target: LESSON_TARGET }),
      speed: speedOf(profile.timing),
      deals: lessonDeals(),
    },
    people: [profile.name, null],
    bots: { 1: LESSON_BOT },
  });
  if ("error" in table) return table;
  sitWithRoca(table.id);
  log.info("story.lesson_dealt", { game_id: table.id });
  return { path: `/play/${table.id}` };
}
