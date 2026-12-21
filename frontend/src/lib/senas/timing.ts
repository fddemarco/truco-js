/**
 * How long a seña seen stays on screen: as long as it was held, but at least the player's
 * `Timing.senaMs` (Ajustes > Velocidad), even when it was shorter than that or came between two
 * polls (or two ticks of the table's clock), so no seña flashes by unseen. How long one must be
 * held to count is the input's business ($lib/controls).
 *
 * Pure: no DOM, no clock of its own.
 */
import type { SenaView } from "$lib/api/client";

/**
 * A seña that ended this long before it was first seen (arriving at the table, which shows the
 * last few seconds' señas) is not shown late: only one missed between two polls is, so this is
 * longer than the time between them (`POLL_MS`, 2 s) and an answer's trip.
 */
export const LATE_MS = 3000;

/**
 * The seña each seat shows, keeping every seña seen on screen at least `minMs`. Times are on
 * the server's clock. A seat's later seña replaces its earlier one.
 */
export class SenaDisplay {
  /** Each seña seen (by seat and start): when it leaves the screen. */
  private until = new Map<string, number>();

  at(senas: readonly SenaView[], serverNow: number, minMs: number): Map<number, SenaView> {
    const active = new Map<number, SenaView>();
    const seen = new Set<string>();
    for (const s of senas) {
      if (s.start_ms > serverNow) continue;
      const key = `${s.seat}:${s.start_ms}`;
      seen.add(key);
      let until = this.until.get(key);
      if (until === undefined) {
        const end = s.start_ms + s.duration_ms;
        until = serverNow - end > LATE_MS ? end : Math.max(end, serverNow + minMs);
        this.until.set(key, until);
      }
      if (serverNow <= until) active.set(s.seat, s);
    }
    for (const key of this.until.keys()) if (!seen.has(key)) this.until.delete(key);
    return active;
  }
}
