/**
 * Training material: when a player beats the champion one against one (strict pica-pica,
 * without the champion's hints), the partido is sent to the server as a record for training
 * stronger bots. The record comes from `GET /api/games/{id}/record` (the server's game, or
 * this browser's for an offline one) and goes to `POST /api/training/wins`, which replays it
 * before keeping it.
 *
 * It never gets in the way: no network, a refused record or any other failure is logged at
 * debug level and dropped. A game is sent at most once from this browser.
 */
import { api } from "$lib/api/client";
import { flags } from "$lib/flags";
import { log } from "$lib/log";
import { loadAssisted, loadHostedBots, loadKept, saveKept } from "$lib/table/storage";
import { seatHeader } from "$lib/table/session.svelte";

/** The champion's roster key (roster.ts CHAMPION), loaded only when a game may need it: the
 * roster brings the bots' weights. */
async function championKey(): Promise<string> {
  return (await import("$lib/bots/roster")).CHAMPION.key;
}

/**
 * Whether this finished game is a win to keep: this browser hosts the rival seat's bot, that
 * bot is the champion, `seat` won and no hints were on. Cheap checks first.
 */
export async function isChampionWin(
  gameId: string,
  seat: number | null,
  winner: number | null | undefined,
): Promise<boolean> {
  if (!flags.online) return false; // nowhere to send it
  if (seat === null || winner === null || winner === undefined || winner !== seat) return false;
  if (loadAssisted(gameId) !== null || loadKept(gameId)) return false;
  const rivals = Object.entries(loadHostedBots(gameId)).filter(([s]) => Number(s) !== seat);
  if (rivals.length !== 1) return false; // one against one only
  return rivals[0][1].name === (await championKey());
}

/** Sends the partido `seat` won; true once the server keeps it. Never throws. */
export async function keepChampionWin(
  gameId: string,
  seat: number,
  token: string,
): Promise<boolean> {
  try {
    const got = await api.GET("/api/games/{game_id}/record", {
      params: { path: { game_id: gameId }, header: seatHeader(token) },
    });
    const record = got.data;
    if (!record || record.winner !== seat || record.bot !== (await championKey())) {
      log.debug("training.skipped", { game_id: gameId, status: got.response?.status ?? null });
      return false;
    }
    const sent = await api.POST("/api/training/wins", { body: record });
    if (!sent.data) {
      log.debug("training.refused", { game_id: gameId, status: sent.response?.status ?? null });
      return false;
    }
    saveKept(gameId);
    log.info("training.kept", { game_id: gameId, manos: record.manos.length });
    return true;
  } catch (err) {
    // Offline, or the server can't be reached: the win just isn't kept.
    log.debug("training.unsent", { game_id: gameId, error: String(err) });
    return false;
  }
}
