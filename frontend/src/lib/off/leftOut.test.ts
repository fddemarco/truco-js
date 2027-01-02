// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import {
  closedGames,
  LEFT_OUT,
  needsPython,
  notFound,
  offFor,
  shutPages,
  swaps,
  withoutThem,
} from "../../../scripts/left-out.ts";

const lib = join(process.cwd(), "src/lib");
const none = { site: false, app: false };
const features = { accounts: { site: false, app: true }, online: { ...none, app: true } };

it("swaps the files of what is off, for ones that are there", () => {
  const off = swaps(lib, Object.keys(LEFT_OUT));
  expect(off.size).toBeGreaterThan(0);
  for (const [file, other] of off)
    expect([existsSync(file), existsSync(other)]).toEqual([true, true]);
  expect(swaps(lib, []).size).toBe(0);
});

it("leaves out of each build what its players don't have", () => {
  expect(offFor("site", features)).toEqual(["accounts", "online"]);
  expect(offFor("app", features)).toEqual([]);
  const retired = { ...features, accounts: { site: true, app: true, deprecated: true } };
  expect(offFor("app", retired)).toEqual(["accounts"]);
});

it("names features that are flags", () => {
  const { features } = JSON.parse(readFileSync(join(lib, "published.json"), "utf8"));
  expect(Object.keys(features)).toEqual(expect.arrayContaining(Object.keys(LEFT_OUT)));
});

it("leaves the games the app can't open out of its globs, but for an announced one's box", () => {
  const closed = closedGames(lib, { truco: "ready", house: "soon" });
  expect([closed.has("truco"), closed.get("house"), closed.get("ludo")]).toEqual([
    false,
    true,
    false,
  ]);
  const out = notFound(lib, closed, join(lib, "local"));
  expect(out).toContain("!/src/lib/ludo/label.ts");
  expect(out).toContain("!/src/lib/house/setup.ts");
  expect(out).not.toContain("!/src/lib/house/label.ts");
  expect(out).not.toContain("!/src/lib/ludo/entry.ts");
  expect(out).toContain("!../../../../backend/app/ludo/**");
  expect(out).toContain("!../../../../backend/app/games/ludo/**");
  // The dictionaries' glob starts at their folder, so the exclusion has to name it.
  const words = notFound(lib, new Map([["wordboard", false]]), join(lib, "local"));
  expect(words).toContain("!../../../../backend/app/wordboard/words/**");
});

it("has Python only while an open game needs it", () => {
  const shut = (games: Record<string, string>) => closedGames(lib, games);
  expect(needsPython(lib, shut({ truco: "ready", pig: "soon" }))).toBe(false);
  expect(needsPython(lib, shut({ truco: "ready", pig: "ready" }))).toBe(true);
});

it("adds them to a glob, whichever way it is written", () => {
  const one = withoutThem('import.meta.glob<Map<string, X>>("./*/a.ts", { eager: true })', ["!b"]);
  expect(one).toBe('import.meta.glob<Map<string, X>>(["./*/a.ts", "!b"], { eager: true })');
  const many = withoutThem('import.meta.glob(\n  [\n "./a/*", \n "!./c",\n ],\n {})', ["!b"]);
  expect(many.replace(/\s+/g, " ")).toBe('import.meta.glob( ["./a/*", "!./c", "!b"], {})');
});

it("empties their pages and /dev", () => {
  const shut = shutPages(lib, ["ludo"]);
  const routes = join(lib, "../routes");
  expect(shut.has(join(routes, "ludo/+page.svelte"))).toBe(true);
  expect(shut.has(join(routes, "dev/+page.svelte"))).toBe(true);
  expect(shut.has(join(routes, "truco/+page.svelte"))).toBe(false);
});
