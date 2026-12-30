import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

// The app for phones (`pnpm build:app`): its files are already on the phone, so it is built beside
// the website and has no service worker to keep a copy of them.
const app = process.env.VITE_EDITION === "app";

/** @type {import('@sveltejs/kit').Config} */
export default {
  preprocess: vitePreprocess(),
  kit: {
    // SPA mode: a static site whose routes all fall back to index.html. /api is FastAPI
    // (the Vite proxy locally, the `backend` Vercel service where online play is on; docs/deployment.md).
    adapter: adapter({ fallback: "index.html", pages: app ? "build-app" : "build" }),
    serviceWorker: { register: !app },
    // Absolute asset paths: the service worker serves one cached app shell for every route
    // offline (src/service-worker.ts), so its links can't depend on the page's URL.
    paths: { relative: false },
    // Type-check the workspace packages (packages/*) with the app.
    typescript: {
      config: (config) => {
        config.include.push("../packages/*/src/**/*.ts");
      },
    },
  },
};
