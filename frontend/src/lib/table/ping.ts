/**
 * The table's ping: how long the game's own polls take to come back, so a slow table can be
 * told apart: the network (wifi, mobile data) or the server. The server says how long it took
 * in each answer (`Server-Timing: app;dur=<ms>`); the rest of the round trip is the network
 * (and, on Vercel, its routing). Online games only: an offline game never leaves the browser.
 */

/** Polls the ping is the median of, so one slow answer doesn't make it jump. */
export const PING_SAMPLES = 5;
/** Up to here the table feels instant; up to SLOW_MS it lags a little; past it, a lot. */
export const GOOD_MS = 300;
export const SLOW_MS = 800;

export type PingLevel = "good" | "fair" | "bad";

export interface Ping {
  /** The whole round trip, in ms. */
  total: number;
  /** The server's share, in ms (null if the answer didn't say). */
  server: number | null;
  /** The rest: the network's share, in ms (null if the server's isn't known). */
  network: number | null;
  level: PingLevel;
}

/** The server's time from a `Server-Timing` header (`app;dur=12.3`), or null. */
export function serverMs(header: string | null | undefined): number | null {
  if (!header) return null;
  for (const metric of header.split(",")) {
    const [name, ...params] = metric.trim().split(";");
    if (name.trim() !== "app") continue;
    for (const p of params) {
      const [key, value] = p.trim().split("=");
      if (key === "dur" && value !== undefined) {
        const ms = Number(value);
        return Number.isFinite(ms) && ms >= 0 ? ms : null;
      }
    }
  }
  return null;
}

export function pingLevel(totalMs: number): PingLevel {
  return totalMs <= GOOD_MS ? "good" : totalMs <= SLOW_MS ? "fair" : "bad";
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** The last few polls' round trips, summed up as one `Ping`. */
export class PingMeter {
  private samples: { total: number; server: number | null }[] = [];

  add(totalMs: number, serverMs: number | null): Ping {
    this.samples.push({ total: totalMs, server: serverMs });
    if (this.samples.length > PING_SAMPLES) this.samples.shift();
    return this.current();
  }

  current(): Ping {
    const total = Math.round(median(this.samples.map((s) => s.total)));
    const known = this.samples.flatMap((s) => (s.server === null ? [] : [s.server]));
    const server = known.length ? Math.round(median(known)) : null;
    return {
      total,
      server,
      network: server === null ? null : Math.max(0, total - server),
      level: pingLevel(total),
    };
  }
}
