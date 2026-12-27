/**
 * The app's name, the one players see: the hub's title, the browser's tab, the logo. Truco is
 * one of its games. The page's metadata (app.html) and the installed app
 * (static/manifest.webmanifest) say it too, and app.test.ts keeps them equal. What the app
 * calls itself inside (storage keys, caches, log globals, the repository) stays `truco`
 * (docs/adr/0021).
 */
export const APP_NAME = "Ignitro";
/** The name laid out with matches, as on the hub (drawn by `pnpm gen-cards`). */
export const APP_LOGO = "/ignitro.svg";
/**
 * The copyright line, as the app shows it and as LICENSE has it (app.test.ts keeps them equal).
 * To change the owner's name, change both. Who that is: docs/licensing.md.
 */
export const COPYRIGHT = "© 2026 Ignitro";
