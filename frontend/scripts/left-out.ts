/**
 * What a build doesn't have isn't in its files either
 * (docs/adr/2026-12-30-without-online-play-nothing-needs-a-server.md). In the user build
 * (`pnpm build:app`) and in the site's (`pnpm build`), each file here is swapped for its stand-in in
 * src/lib/off/ while its feature is off for that audience in src/lib/published.json: publishing the
 * feature is all it takes to have it back. `pnpm dev` and the developers' app have it all. The
 * Android side does the same (android/app/build.gradle).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

/** By feature, and from src/lib: the file, and what stands in for it. */
export const LEFT_OUT: Record<string, Record<string, string>> = {
  accounts: {
    "account/account.svelte.ts": "off/account.ts",
    "account/token.ts": "off/token.ts",
    "account/messages.ts": "off/messages.ts",
    "account/SignIn.svelte": "off/Nothing.svelte",
    "account/AccountSettings.svelte": "off/Nothing.svelte",
    "account/AccountTrouble.svelte": "off/Nothing.svelte",
  },
  online: {
    "room/RoomPage.svelte": "off/Nothing.svelte",
    "room/room.svelte.ts": "off/room.ts",
  },
};

type Audience = "site" | "app";
type Features = Record<string, Record<Audience, boolean> & { deprecated?: boolean }>;

/** The features left out of a build for `who`. */
export const offFor = (who: Audience, features: Features): string[] =>
  Object.keys(LEFT_OUT).filter((id) => !features[id][who] || features[id].deprecated);

/** The files to swap in a build, by their whole path. */
export const swaps = (lib: string, off: string[]): Map<string, string> =>
  new Map(
    off.flatMap((id) =>
      Object.entries(LEFT_OUT[id]).map(([file, other]) => [join(lib, file), join(lib, other)]),
    ),
  );

export function leftOut(lib: string): Plugin {
  const { VITE_EDITION, VITE_BUILD } = process.env;
  let swapped = new Map<string, string>();
  return {
    name: "left-out",
    enforce: "pre",
    config(_, { command }) {
      const { features } = JSON.parse(readFileSync(join(lib, "published.json"), "utf8"));
      const app = VITE_EDITION === "app";
      const whole = app ? VITE_BUILD !== "user" : command === "serve";
      const off = whole ? [] : offFor(app ? "app" : "site", features);
      swapped = swaps(lib, off);
      return { define: { __LEFT_OUT__: JSON.stringify(off) } }; // $lib/flags
    },
    async resolveId(source, importer, options) {
      if (!swapped.size || !importer) return null;
      const found = await this.resolve(source, importer, { ...options, skipSelf: true });
      return (found && swapped.get(found.id)) ?? null;
    },
  };
}
