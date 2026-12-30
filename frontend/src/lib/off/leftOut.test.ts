// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { LEFT_OUT, offFor, swaps } from "../../../scripts/left-out.ts";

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
