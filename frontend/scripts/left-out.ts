/**
 * What the players' app doesn't have isn't in its files either
 * (docs/adr/2026-12-29-one-purchase-and-no-server.md). In the user build (`pnpm build:app`), each
 * file here is swapped for its stand-in in src/lib/off/ while its feature is off for the app in
 * src/lib/published.json: turning the feature on is all it takes to have it back. Every other build
 * has it all. The Android side does the same (android/app/build.gradle).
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
  online: { "room/RoomPage.svelte": "off/Nothing.svelte" },
};

type Features = Record<string, { app: boolean; deprecated?: boolean }>;

/** The files to swap in a build, by their whole path. */
export function swaps(lib: string, features: Features): Map<string, string> {
  const off = Object.keys(LEFT_OUT).filter((id) => !features[id].app || features[id].deprecated);
  return new Map(
    off.flatMap((id) =>
      Object.entries(LEFT_OUT[id]).map(([file, other]) => [join(lib, file), join(lib, other)]),
    ),
  );
}

export function leftOut(lib: string): Plugin {
  const user = process.env.VITE_EDITION === "app" && process.env.VITE_BUILD === "user";
  const { features } = JSON.parse(readFileSync(join(lib, "published.json"), "utf8"));
  const swapped = user ? swaps(lib, features) : new Map<string, string>();
  return {
    name: "left-out",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!swapped.size || !importer) return null;
      const found = await this.resolve(source, importer, { ...options, skipSelf: true });
      return (found && swapped.get(found.id)) ?? null;
    },
  };
}
