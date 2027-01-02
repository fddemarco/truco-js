/**
 * Creating a table of any game whose people all play on this device (Match local, a lesson's
 * practice game) and sitting them: in this browser (offline), or on the
 * server where that can't run. An online game starts as a room instead (`$lib/room`). The host's token is kept, so are the tokens of the client-side bots this browser
 * plays (`seatBots.ts`), and each person on this device joins their seat.
 */
import { api, errorMessage, offline } from "$lib/api/client";
import { flags, IN_APP } from "$lib/flags";
import { t } from "$lib/i18n.svelte";
import { gameAt, localGamesAvailable } from "$lib/local/localTable";
import { joinSeat } from "./session.svelte";
import { pruneGames, saveHost, saveHostedBots, saveTeam } from "./storage";

export interface NewTable {
  /** The game's create route, e.g. `/api/escoba`. */
  path: string;
  body: object;
  /** Who sits where: the people's names; bots are null. */
  people: (string | null)[];
  /** Client-side bots this browser plays, by seat: their names (`client_bot` in the body). */
  bots?: Record<number, string>;
  /** The seats one person plays at once: their whole team. */
  team?: number[];
}

type Created = {
  data?: { id: string; host_token: string; bot_tokens?: Record<string, string> };
  error?: unknown;
};

export async function createTable(table: NewTable): Promise<{ id: string } | { error: string }> {
  const humans = table.people.flatMap((p, i) => (p === null ? [] : [i]));
  const post = (init: object) =>
    (api.POST as unknown as (path: string, init: object) => Promise<Created>)(table.path, {
      body: table.body,
      ...init,
    }).catch(() => null);
  let created: Created | null = null;
  if (await localGamesAvailable(gameAt(table.path))) {
    created = await post(offline);
    if (created?.error) created = null;
  }
  if (!created && !flags.online) return { error: t(IN_APP ? "app.noEngine" : "play.noEngine") };
  created ??= await post({});
  if (!created || created.error || !created.data)
    return { error: created ? errorMessage(created.error) : t("play.noServer") };
  const id = created.data.id;
  pruneGames();
  saveHost(id, created.data.host_token);
  const tokens = created.data.bot_tokens ?? {};
  const hosted = Object.entries(table.bots ?? {}).flatMap(([seat, name]) =>
    tokens[seat] ? [[Number(seat), { token: tokens[seat], name }] as const] : [],
  );
  if (hosted.length) saveHostedBots(id, Object.fromEntries(hosted));
  if (table.team?.length) saveTeam(id, table.team);
  for (const seat of humans) {
    const joined = await joinSeat(id, seat, table.people[seat] ?? "").catch(() => null);
    if (!joined || "error" in joined) return { error: joined ? joined.error : t("game.offline") };
  }
  return { id };
}
