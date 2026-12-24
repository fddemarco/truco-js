import type { CapacitorConfig } from "@capacitor/cli";

/**
 * The app for phones: the web app's own files inside a native one (docs/android.md,
 * docs/adr/2026-12-24-phones-get-the-web-app-inside-capacitor.md).
 */
const config: CapacitorConfig = {
  // Google Play never lets it change once a version is uploaded.
  appId: "app.ignitro",
  appName: "Ignitro",
  // `pnpm build:app`: the app's edition, without what only the website has.
  webDir: "build-app",
  backgroundColor: "#1a0d08",
  android: {
    // Tailwind 4's CSS needs it; Android updates its WebView by itself, like Chrome.
    minWebViewVersion: 111,
  },
  server: { errorPath: "old-webview.html" },
};

export default config;
