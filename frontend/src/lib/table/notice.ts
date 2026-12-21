/**
 * A note the table leaves for the page it sends the player to (the hub), shown there once:
 * why they were sent out, e.g. a game whose seats didn't fill in time (`lobby_expired`).
 * Kept in sessionStorage, so it never outlives the tab.
 */
const KEY = "table.notice";

export type TableNotice = "lobby_expired";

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
    return notice === "lobby_expired" ? notice : null;
  } catch {
    return null;
  }
}
