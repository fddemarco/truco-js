/// <reference types="vitest/config" />
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { svelteTesting } from "@testing-library/svelte/vite";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { leftOut } from "./scripts/left-out.ts";
import { defineConfig, searchForWorkspaceRoot } from "vite";

// The art's version, appended to its URLs (src/lib/art.ts): a hash of every file in
// static/avatars, static/cards and static/comics, so new art gets new URLs past the year-long cache.
function artVersion(): string {
  const hash = createHash("sha256");
  for (const dir of ["static/avatars", "static/cards", "static/comics"]) {
    const files = readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name))
      .sort();
    for (const file of files) hash.update(file).update(readFileSync(file));
  }
  return hash.digest("hex").slice(0, 10);
}

// The pictures and the sounds in static/, for /dev to show them (src/lib/dev/media.ts).
const mediaFiles = (): string[] =>
  readdirSync("static", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.(ogg|webp|png|svg)$/.test(f.name))
    .map((f) => join(f.parentPath, f.name).split(sep).slice(1).join("/"))
    .sort();

// The app for phones (`pnpm build:app`): its files are already on the phone, so it is built beside
// the website and has no service worker to keep a copy of them.
const app = process.env.VITE_EDITION === "app";

export default defineConfig(({ mode }) => ({
  define: {
    __ART_VERSION__: JSON.stringify(mode === "test" ? "" : artVersion()),
    __MEDIA__: JSON.stringify(mediaFiles()),
  },
  plugins: [
    leftOut(join(import.meta.dirname, "src/lib")),
    tailwindcss(),
    sveltekit({
      preprocess: vitePreprocess(),
      // SPA mode: a static site whose routes all fall back to index.html. /api is FastAPI
      // (the proxy below locally, the `backend` Vercel service where online play is on; docs/deployment.md).
      adapter: adapter({ fallback: "index.html", pages: app ? "build-app" : "build" }),
      serviceWorker: { register: !app },
      // Absolute asset paths: the service worker serves one cached app shell for every route
      // offline (src/service-worker.ts), so its links can't depend on the page's URL.
      paths: { relative: false },
      alias: { $lib: "src/lib" },
    }),
    svelteTesting({ autoCleanup: false }),
  ],
  // The camera's face worker is a module worker (MediaPipe's ES module loader). Workers are built
  // apart: the offline engine's has every game's Python, and the app only needs its own.
  worker: { format: "es", plugins: () => [leftOut(join(import.meta.dirname, "src/lib"))] },
  // Vite warns past 500 kB. The two chunks above that load on demand, never with a page: the
  // truco bots' tables (about 800 kB) and three.js at the 3D tables (about 600 kB).
  build: { chunkSizeWarningLimit: 900 },
  server: {
    // The offline table's worker bundles the backend's game code (src/lib/local/worker.ts).
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), "../backend/app", "../backend/browser"] },
    // `make dev` runs the API on API_PORT; `vercel dev` starts it on a random port and
    // hands it over through the frontend's service binding (vercel.json).
    proxy: {
      "/api": process.env.BACKEND_URL ?? `http://localhost:${process.env.API_PORT ?? 8000}`,
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts", "packages/*/src/**/*.test.ts"],
    setupFiles: ["src/test-setup.ts"],
    // `pnpm test:coverage` (CI): fails below these floors, set just under the suite's numbers
    // now (lines 86.7%, branches 78.0%, functions 85.3%). Vitest 4 counts more branches than 3 did:
    // the same tests were 88% then.
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,svelte}"],
      // The bot lab is a Node CLI with its own tests; the API types are generated.
      exclude: ["src/**/*.test.ts", "src/lib/bots/lab/**", "src/lib/api/schema.d.ts"],
      reporter: ["text-summary"],
      thresholds: { lines: 84, statements: 84, branches: 77, functions: 84 },
    },
  },
}));
