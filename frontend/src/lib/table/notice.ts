/**
 * A note the table leaves for the page it sends the player to (the hub), shown there once in
 * a pop-up (NoticeDialog): why they were sent out.
 * Kept in sessionStorage, so it never outlives the tab.
 */
import { isLocalGame } from "$lib/local/localTable";

const KEY = "table.notice";

/**
 * - `lobby_expired`: the game's seats didn't fill in time.
 * - `game_gone`: no such game: a wrong link, or a game over and swept.
 * - `local_gone`: an offline game this browser doesn't have (another one's, or an old one).
 */
const NOTICES = ["lobby_expired", "game_gone", "local_gone"] as const;
export type TableNotice = (typeof NOTICES)[number];

/** Why a game answered 404, from the server's detail. */
export function goneNotice(gameId: string, detail: string): TableNotice {
  if (detail === "lobby_expired") return "lobby_expired";
  return isLocalGame(gameId) ? "local_gone" : "game_gone";
}

export function leaveNotice(notice: TableNotice): void {
  try {
    sessionStorage.setItem(KEY, notice);
  } catch {
    // No storage (private mode): the player only misses the note.
  }
}

/** The note left for this page, if any, taken so it shows once. */
export function takeNotice(): TableNotice | null {
  try {
    const notice = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return NOTICES.find((n) => n === notice) ?? null;
  } catch {
    return null;
  }
}
