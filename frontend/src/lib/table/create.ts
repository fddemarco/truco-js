/**
 * Creating a table of any game and sitting its people, as every setup page does: in this
 * browser (offline, the Pyodide worker) when every person plays on this device, else on the
 * server; the host's token is kept, so are the tokens of the client-side bots this browser
 * plays (`seatBots.ts`), and each person on this device joins their seat.
 */
import { api, errorMessage, offline } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { localGamesAvailable } from "$lib/local/server";
import { joinSeat } from "./session.svelte";
import { pruneGames, saveHost, saveHostedBots } from "./storage";

export interface NewTable {
  /** The game's create route, e.g. `/api/escoba`. */
  path: string;
  body: object;
  /** Who sits where: the people's names; bots are null. */
  people: (string | null)[];
  /** `local`: everyone on this device; `online`: only the first person here, the rest by link. */
  where: "local" | "online";
  /** Client-side bots this browser plays, by seat: their names (`client_bot` in the body). */
  bots?: Record<number, string>;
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
  if ((table.where === "local" || humans.length === 1) && (await localGamesAvailable())) {
    created = await post(offline);
    if (created?.error) created = null;
  }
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
  for (const seat of table.where === "local" ? humans : humans.slice(0, 1)) {
    const joined = await joinSeat(id, seat, table.people[seat] ?? "").catch(() => null);
    if (!joined || "error" in joined) return { error: joined ? joined.error : t("game.offline") };
  }
  return { id };
}
