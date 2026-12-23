/**
 * How the service worker (src/service-worker.ts) fills a deploy's cache. It runs while someone
 * may be playing, on a phone too, so it asks for a few files at a time instead of all of them at
 * once, and takes from the last deploy's cache what can't have changed.
 */

/** What the caches API gives us that we use (tests stand in for it). */
export type Files = Pick<Cache, "match" | "put">;

interface Fill {
  cache: Files;
  /** The deploys' caches from before, if any. */
  old: Files[];
  /** Every file to have before the new version can run offline. */
  urls: string[];
  /** Files kept only by whoever has them already (used on demand, and heavy). */
  optional: string[];
  /** A file whose name changes with its contents: an old copy of it is as good as new. */
  immutable: (url: string) => boolean;
  fetch: (url: string) => Promise<Response>;
}

/** Files asked for at a time: the game's own requests need the rest of the connection. */
export const AT_ONCE = 4;

/**
 * The key a file of ours is cached under: its path. Art URLs carry `?v=<hash>`, and looking them
 * up with `ignoreSearch` makes the browser go through every file in the cache.
 */
export function cacheKey(url: string): string {
  return new URL(url, "http://x").pathname;
}

async function copyOf(url: string, old: Files[]): Promise<Response | undefined> {
  for (const cache of old) {
    const hit = await cache.match(url);
    if (hit) return hit;
  }
}

/** Rejects if a file can't be fetched: the version isn't complete, so it must not take over. */
export async function fill({ cache, old, urls, optional, immutable, fetch }: Fill) {
  for (const url of optional) {
    const kept = await copyOf(url, old);
    if (kept) await cache.put(url, kept);
  }
  const left = [...urls];
  const next = async () => {
    for (let url = left.shift(); url !== undefined; url = left.shift()) {
      const kept = immutable(url) ? await copyOf(url, old) : undefined;
      const res = kept ?? (await fetch(url));
      if (!res.ok) {
        left.length = 0;
        throw new Error(`${url}: ${res.status}`);
      }
      await cache.put(url, res);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, next));
}
