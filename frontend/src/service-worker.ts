/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
/**
 * Keeps the app working without a connection once it has loaded: offline games
 * ($lib/local) need the page, the art and the engine (Pyodide), never the server.
 *
 * - Installing caches the build, the cards, avatars, UI art and Pyodide (one cache per
 *   deploy; older ones are dropped when the new worker takes over).
 * - Pages: the network first (a new deploy shows at once), the cached app shell when there
 *   is none or it hangs.
 * - Our own files: the cache first; sound and anything else is cached the first time it is
 *   fetched. Art URLs carry `?v=<hash>` (src/lib/art.ts): matched without it, since each
 *   deploy has its own cache.
 * - The API: never cached, except the few reads the setup page needs (bot presets, saved
 *   bots, canto points), which fall back to their last answer offline.
 * - Never cached: the voice lab's speech model (tens of MB, fetched on demand).
 * - In development (`pnpm dev`) it caches nothing.
 */
import { build, files, version } from "$service-worker";

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `truco-${version}`;
const API_CACHE = "truco-api";
const SHELL = "/";
const PAGE_TIMEOUT_MS = 4000;

const PRECACHE = [
  SHELL,
  ...build,
  ...files.filter((f) => !f.startsWith("/models/") && !f.startsWith("/audio/")),
];
const API_READS = ["/api/bots/presets", "/api/bots", "/api/games/scoring"];

sw.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => sw.skipWaiting()),
  );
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
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const res = await fetch(request);
  // Whole files only (a media Range request answers 206, which the cache refuses).
  if (res.status === 200 && res.type === "basic") await cache.put(request, res.clone());
  return res;
}

sw.addEventListener("fetch", (event) => {
  // In development `build` is empty and Vite serves modules: leave every request alone.
  if (!build.length) return;
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== sw.location.origin) return;
  if (url.pathname.startsWith("/api/")) {
    if (API_READS.includes(url.pathname)) event.respondWith(apiRead(request));
    return;
  }
  if (url.pathname.startsWith("/models/")) return;
  if (request.mode === "navigate") event.respondWith(page(request));
  else event.respondWith(asset(request));
});
