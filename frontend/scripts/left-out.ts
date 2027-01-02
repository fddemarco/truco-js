/**
 * What a build doesn't have isn't in its files either
 * (docs/adr/2026-12-30-without-online-play-nothing-needs-a-server.md). In the user build
 * (`pnpm build:app`) and in the site's (`pnpm build`), each file here is swapped for its stand-in in
 * src/lib/off/ while its feature is off for that audience in src/lib/published.json: publishing the
 * feature is all it takes to have it back. `pnpm dev` and the developers' app have it all. The
 * Android side does the same (android/app/build.gradle).
 *
 * The user build doesn't have the games that it can't open either, by the same file: neither their
 * pages, nor what they register with `import.meta.glob`, nor their Python. An announced one
 * ("soon") keeps what its box in the hub needs. And when every open game has its engine in
 * TypeScript, it doesn't have Python (docs/adr/2027-01-02-trucos-table-is-in-typescript.md).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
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

/** What every game keeps, for an old link to it to be known; and what its box in the hub shows. */
const KEPT = ["entry.ts"];
const ON_ITS_BOX = ["label.ts", "painted.json", "messages.ts"];

/** The games in `lib` that the app can't open, and whether it announces each. */
export const closedGames = (lib: string, games: Record<string, string>): Map<string, boolean> =>
  new Map(
    readdirSync(lib)
      .filter((id) => existsSync(join(lib, id, "entry.ts")) && games[id] !== "ready")
      .map((id) => [id, games[id] === "soon"]),
  );

/** The pages of these games, and /dev: with nothing in them. */
export function shutPages(lib: string, closed: Iterable<string>): Map<string, string> {
  const routes = join(lib, "..", "routes");
  const nothing = join(lib, "off", "Nothing.svelte");
  return new Map(
    [...closed, "dev"]
      .filter((id) => existsSync(join(routes, id)))
      .flatMap((id) =>
        readdirSync(join(routes, id), { recursive: true, encoding: "utf8" })
          .filter((file) => file.endsWith("+page.svelte"))
          .map((file) => [join(routes, id, file), nothing]),
      ),
  );
}

/** This folder and every one in it, if it is there. */
const folders = (path: string): string[] =>
  existsSync(path)
    ? [
        path,
        ...readdirSync(path, { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isDirectory() && entry.name !== "__pycache__")
          .map((entry) => join(entry.parentPath, entry.name)),
      ]
    : [];

/**
 * What a glob in the code of `dir` must not find of these games: Vite's own way to say so.
 * Each folder by its name: Vite 8 doesn't heed one that leaves out a folder above the glob's own.
 */
export function notFound(lib: string, closed: Map<string, boolean>, dir: string): string[] {
  const root = join(lib, "..", "..");
  const python = join(root, "..", "backend", "app");
  return [...closed].flatMap(([id, announced]) => [
    ...readdirSync(join(lib, id))
      .filter((file) => /\.(ts|json)$/.test(file) && !KEPT.includes(file))
      .filter((file) => !announced || !ON_ITS_BOX.includes(file))
      .map((file) => `!/${relative(root, join(lib, id, file)).replaceAll("\\", "/")}`),
    ...[join(python, id), join(python, "games", id)]
      .flatMap(folders)
      .map((folder) => `!${relative(dir, folder).replaceAll("\\", "/")}/**`),
  ]);
}

/** The code with those games out of each of its globs. */
export const withoutThem = (code: string, patterns: string[]): string =>
  code.replace(
    /(import\.meta\.glob(?:<[^(]*>)?\(\s*)(\[[^\]]*?,?\s*\]|"[^"]*")/g,
    (_, call: string, first: string) => {
      const given = first.startsWith("[") ? first.slice(1, -1).trim().replace(/,$/, "") : first;
      return `${call}[${[given, ...patterns.map((p) => JSON.stringify(p))].join(", ")}]`;
    },
  );

/** Whether an open table game has its engine only in Python (`backend/app/games/`). */
export const needsPython = (lib: string, closed: { has(id: string): boolean }): boolean =>
  readdirSync(lib).some(
    (id) =>
      !closed.has(id) &&
      existsSync(join(lib, "../../../backend/app/games", id, "entry.py")) &&
      !existsSync(join(lib, id, "offline.ts")),
  );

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
  let closed = new Map<string, boolean>();
  return {
    name: "left-out",
    enforce: "pre",
    config(_, { command }) {
      const { features, games } = JSON.parse(readFileSync(join(lib, "published.json"), "utf8"));
      const app = VITE_EDITION === "app";
      const whole = app ? VITE_BUILD !== "user" : command === "serve";
      const off = whole ? [] : offFor(app ? "app" : "site", features);
      swapped = swaps(lib, off);
      if (app && !whole) {
        closed = closedGames(lib, games);
        for (const [page, nothing] of shutPages(lib, closed.keys())) swapped.set(page, nothing);
        if (!needsPython(lib, closed))
          swapped.set(join(lib, "local/python.ts"), join(lib, "off/python.ts"));
      }
      return { define: { __LEFT_OUT__: JSON.stringify(off) } }; // $lib/flags
    },
    transform(code, id) {
      const file = id.split("?")[0];
      if (!closed.size || !code.includes("import.meta.glob") || !file.startsWith(lib)) return null;
      return { code: withoutThem(code, notFound(lib, closed, dirname(file))), map: null };
    },
    async resolveId(source, importer, options) {
      if (!swapped.size || !importer) return null;
      const found = await this.resolve(source, importer, { ...options, skipSelf: true });
      return (found && swapped.get(found.id)) ?? null;
    },
  };
}
