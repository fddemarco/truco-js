/**
 * How the service worker (src/service-worker.ts) fills a deploy's cache. It runs while someone
 * may be playing, on a phone too, so it asks for a few files at a time instead of all of them at
 * once, and takes from the last deploy's cache what can't have changed.
 */

import { SKIN_CHARACTERS } from "./avatar/skins";

/** What the caches API gives us that we use (tests stand in for it). */
export type Files = Pick<Cache, "match" | "put">;

interface Fill {
  cache: Files;
  /** The deploys' caches from before, if any. */
  old: Files[];
  /** Every file to have before the new version can run offline. */
  urls: string[];
  /** Files kept only by whoever has them already (used on demand, and heavy): the new version's if
   * it can be had. */
  optional: string[];
  /** A file whose name changes with its contents: an old copy of it is as good as new. */
  immutable: (url: string) => boolean;
  /** `again`: the second try, past the browser's own cache. */
  fetch: (url: string, again: boolean) => Promise<Response>;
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

/** Pyodide's folders are named by a hash of what is in them (scripts/pyodide.mjs). */
export const isHashedEngine = (url: string) => /^\/pyodide\/[^/]+\//.test(url);

const SKINS = new Set<string>(SKIN_CHARACTERS);

/**
 * Heavy files that not every player needs: the camera's face reader (two builds of 15 MB), the
 * voice cantos' recognizer (5.8 MB) and the avatars' skins (9 MB), seen only when someone at the
 * table wears one.
 */
export const onDemand = (url: string) =>
  /\/(vision_wasm_|vosk\.)[^/]*$/.test(url) ||
  SKINS.has(/^\/avatars\/([^/]+)\//.exec(url)?.[1] ?? "");

/** Rejects if a file can't be fetched: the version isn't complete, so it must not take over. */
export async function fill({ cache, old, urls, optional, immutable, fetch }: Fill) {
  for (const url of optional) {
    const kept = await copyOf(url, old);
    if (!kept) continue;
    const fresh = immutable(url) ? undefined : await fetch(url, false).catch(() => undefined);
    await cache.put(url, fresh?.ok ? fresh : kept);
  }
  const save = async (url: string, again: boolean) => {
    const kept = immutable(url) ? await copyOf(url, old) : undefined;
    const res = kept ?? (await fetch(url, again));
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    await cache.put(url, res);
  };
  const left = [...urls];
  const work = async () => {
    for (let next = left.shift(); next !== undefined; next = left.shift()) {
      const url = next;
      try {
        // One file missing would leave the whole version uninstalled, and a failure may be the
        // browser's own cache's: it can't share a big file the page is loading too.
        await save(url, false).catch(() => save(url, true));
      } catch (e) {
        left.length = 0;
        throw e;
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
}
