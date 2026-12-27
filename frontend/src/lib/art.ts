/**
 * URLs for the art in static/avatars, static/cards and static/comics. Vercel serves those folders with a
 * year-long immutable Cache-Control (vercel.json), so every URL carries the art's version: a
 * hash of the files, computed at build time (vite.config.ts), which changes when `pnpm
 * import-art` changes any image. Empty in tests, so paths stay plain.
 *
 * Plain Node scripts import this module too (`pnpm import-art` reads the deck and the avatars
 * from $lib/cards and $lib/avatar/avatar), with no Vite to define the version: there the paths
 * stay plain as well. For the same reason those modules import it by relative path.
 */
declare const __ART_VERSION__: string | undefined;

const ART_VERSION = typeof __ART_VERSION__ === "string" ? __ART_VERSION__ : "";

export function artUrl(path: string): string {
  return ART_VERSION ? `${path}?v=${ART_VERSION}` : path;
}
