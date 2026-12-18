import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
export default {
  preprocess: vitePreprocess(),
  kit: {
    // SPA mode: a static site whose routes all fall back to index.html. /api is FastAPI
    // (the Vite proxy locally, the `backend` Vercel service in production; see vercel.json).
    adapter: adapter({ fallback: "index.html" }),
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
