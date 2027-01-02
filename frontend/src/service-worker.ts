/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
/**
 * Keeps the app working without a connection once it has loaded: offline games
 * ($lib/local) need the page, the art and the engine (Pyodide), never the server.
 *
 * - Installing caches the build, the cards, avatars, UI art and Pyodide (one cache per
 *   deploy; older ones are dropped when the new worker takes over), a few files at a time and
 *   copying what hasn't changed from the last deploy's: someone may be playing meanwhile
 *   (src/lib/precache.ts). What only the opt-in camera and voice need, and the avatars' skins, is
 *   cached once used.
 * - Pages: the network first (a new deploy shows at once), the cached app shell when there
 *   is none or it hangs.
 * - Our own files: the cache first; sound and anything else is cached the first time it is
 *   fetched. Art URLs carry `?v=<hash>` (src/lib/art.ts): kept and matched by their path,
 *   without it, since each deploy has its own cache.
 * - Sound: `<audio>` asks for byte ranges. The whole file is fetched once (without the range)
 *   and cached, and each range is answered from it with a 206, as media elements expect.
 * - A request the network can't answer (offline, or aborted: an `<audio>` that stopped)
 *   answers a network error instead of leaving a rejected promise in the worker.
 * - The API: never cached, except the few reads the setup page needs (bot presets, saved
 *   bots, canto points), which fall back to their last answer offline.
 * - Never cached: the voice lab's speech model (tens of MB, fetched on demand).
 * - In development (`pnpm dev`) it caches nothing.
 */
import { version } from "$app/env";
import { assets, immutable } from "$app/manifest";
import { cacheKey, fill, isHashedEngine, onDemand } from "$lib/precache";

// From the site's root: SvelteKit gives them without the slash.
const build = immutable.map((f) => `/${f.path}`);
const files = assets.map((f) => `/${f.path}`);
const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `truco-${version}`;
const API_CACHE = "truco-api";
const SHELL = "/";
const PAGE_TIMEOUT_MS = 4000;

const PRECACHE = [
  SHELL,
  // First, the engine of offline games: the heaviest thing a player waits for.
  ...files.filter((f) => f.startsWith("/pyodide/")),
  ...build.filter((f) => !onDemand(f)),
  ...files.filter(
    (f) =>
      !onDemand(f) &&
      !["/models/", "/audio/", "/comics/", "/pyodide/", "/stickers/", "/licenses.json"].some(
        (dir) => f.startsWith(dir),
      ),
  ),
];
const API_READS = ["/api/bots/presets", "/api/games/scoring"];

async function install(): Promise<void> {
  const before = (await caches.keys()).filter(
    (k) => k.startsWith("truco-") && k !== CACHE && k !== API_CACHE,
  );
  const built = new Set(build);
  await fill({
    cache: await caches.open(CACHE),
    old: await Promise.all(before.map((k) => caches.open(k))),
    urls: PRECACHE,
    optional: [...build, ...files].filter(onDemand),
    immutable: (url) => built.has(url) || isHashedEngine(url),
    fetch: (url, again) => fetch(url, again ? { cache: "no-store" } : undefined),
  });
  await sw.skipWaiting();
}

sw.addEventListener("install", (event) => {
  event.waitUntil(install());
});

sw.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE && k !== API_CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => sw.clients.claim()),
  );
});

/** The network, or a rejection after `ms`. */
function network(request: Request, ms: number): Promise<Response> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    fetch(request).then(
      (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

async function page(request: Request): Promise<Response> {
  try {
    return await network(request, PAGE_TIMEOUT_MS);
  } catch {
    const shell = await caches.match(SHELL, { cacheName: CACHE });
    return shell ?? Response.error();
  }
}

async function apiRead(request: Request): Promise<Response> {
  const cache = await caches.open(API_CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put(request, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw err;
  }
}

async function asset(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  const key = cacheKey(request.url);
  const cached = await cache.match(key);
  if (cached) return cached;
  const res = await fetch(request);
  // Whole files only (a media Range request answers 206, which the cache refuses).
  if (res.status === 200 && res.type === "basic") await cache.put(key, res.clone());
  return res;
}

/** The bytes a `Range: bytes=a-b` header asks for, within `size`; null for anything else. */
function byteRange(header: string, size: number): { start: number; end: number } | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start: number;
  let end: number;
  if (m[1] === "") {
    // the last n bytes
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  return start <= end && start < size ? { start, end } : null;
}

/** A sound file, whole from the cache (fetched once without the range), sliced to the range. */
async function media(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  url.search = "";
  let whole = await cache.match(url.href);
  if (!whole) {
    const res = await fetch(url.href);
    if (res.status !== 200) return res;
    await cache.put(url.href, res.clone());
    whole = res;
  }
  const header = request.headers.get("range");
  if (!header) return whole;
  const body = await whole.arrayBuffer();
  const range = byteRange(header, body.byteLength);
  if (!range) {
    return new Response(null, {
      status: 416,
      headers: { "content-range": `bytes */${body.byteLength}` },
    });
  }
  return new Response(body.slice(range.start, range.end + 1), {
    status: 206,
    headers: {
      "content-type": whole.headers.get("content-type") ?? "audio/ogg",
      "content-range": `bytes ${range.start}-${range.end}/${body.byteLength}`,
      "content-length": String(range.end - range.start + 1),
      "accept-ranges": "bytes",
    },
  });
}

/** The answer, or a network error if it failed (offline, aborted): never a rejection. */
function settled(answer: Promise<Response>): Promise<Response> {
  return answer.catch(() => Response.error());
}

sw.addEventListener("fetch", (event) => {
  // In development `build` is empty and Vite serves modules: leave every request alone.
  if (!build.length) return;
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== sw.location.origin) return;
  if (url.pathname.startsWith("/api/")) {
    if (API_READS.includes(url.pathname)) event.respondWith(settled(apiRead(request)));
    return;
  }
  if (url.pathname.startsWith("/models/")) return;
  if (request.mode === "navigate") event.respondWith(page(request));
  else if (url.pathname.startsWith("/audio/")) event.respondWith(settled(media(request)));
  else event.respondWith(settled(asset(request)));
});
